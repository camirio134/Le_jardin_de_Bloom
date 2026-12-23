import { prisma } from "@/lib/db/prisma";
import { getStorageProvider } from "@/lib/storage";

/**
 * Effacement réel des données (RGPD, art. 17). Les fichiers sont supprimés
 * avant les lignes en base : si le stockage échoue, l'erreur remonte et la
 * base garde la trace des fichiers restants, donc l'utilisateur peut
 * réessayer. L'inverse laisserait des photos orphelines introuvables.
 */
async function deleteFiles(storageKeys: string[]): Promise<void> {
  const storage = getStorageProvider();
  await Promise.all(storageKeys.map((key) => storage.delete(key)));
}

/** URLs publiques des photos : une photo partagée illustre une espèce dans Explorer. */
async function publicUrls(storageKeys: string[]): Promise<string[]> {
  const storage = getStorageProvider();
  return Promise.all(storageKeys.map((key) => storage.getSignedUrl(key)));
}

/** Retire d'Explorer les photos que l'utilisateur avait accepté de partager. */
export async function withdrawSharedPhotos(userId: string): Promise<number> {
  const photos = await prisma.plantPhoto.findMany({ where: { plant: { userId } }, select: { storageKey: true } });
  const urls = await publicUrls(photos.map((p) => p.storageKey));
  const { count } = await prisma.plantSpecies.updateMany({ where: { imageUrl: { in: urls } }, data: { imageUrl: null } });
  return count;
}

export async function erasePhotos(userId: string): Promise<void> {
  const photos = await prisma.plantPhoto.findMany({ where: { plant: { userId } }, select: { storageKey: true } });
  await withdrawSharedPhotos(userId);
  await deleteFiles(photos.map((p) => p.storageKey));
  await prisma.plantPhoto.deleteMany({ where: { plant: { userId } } });
}

/** Supprime une plante et tout ce qui s'y rattache. Retourne false si elle n'existe pas. */
export async function erasePlant(userId: string, plantId: string): Promise<boolean> {
  const plant = await prisma.plant.findFirst({
    where: { id: plantId, userId },
    select: { locationId: true, environmentId: true, photos: { select: { storageKey: true } } },
  });
  if (!plant) return false;

  const keys = plant.photos.map((p) => p.storageKey);
  const urls = await publicUrls(keys);
  await prisma.plantSpecies.updateMany({ where: { imageUrl: { in: urls } }, data: { imageUrl: null } });
  await deleteFiles(keys);

  await prisma.$transaction(async (tx) => {
    // Conversation.plantId et GardenItem ne suivent pas la cascade SQL.
    await tx.conversation.deleteMany({ where: { userId, plantId } });
    await tx.gardenItem.deleteMany({ where: { plantId } });
    await tx.plant.delete({ where: { id: plantId } });
    // Emplacement et environnement ne sont supprimés que si aucune autre plante ne les utilise.
    if (plant.locationId) {
      await tx.plantLocation.deleteMany({ where: { id: plant.locationId, plants: { none: {} } } });
    }
    if (plant.environmentId) {
      await tx.environment.deleteMany({ where: { id: plant.environmentId, plants: { none: {} } } });
    }
  });
  return true;
}

export async function eraseAccount(userId: string): Promise<void> {
  const plants = await prisma.plant.findMany({
    where: { userId },
    select: { locationId: true, environmentId: true },
  });
  const { avatarKey } = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } });
  await erasePhotos(userId);
  if (avatarKey) await deleteFiles([avatarKey]);

  const locationIds = plants.flatMap((p) => (p.locationId ? [p.locationId] : []));
  const environmentIds = plants.flatMap((p) => (p.environmentId ? [p.environmentId] : []));

  await prisma.$transaction(async (tx) => {
    // Plantes, soins, analyses, rappels, conversations, badges et jardin : cascade SQL.
    await tx.user.delete({ where: { id: userId } });
    await tx.plantLocation.deleteMany({ where: { id: { in: locationIds }, plants: { none: {} } } });
    await tx.environment.deleteMany({ where: { id: { in: environmentIds }, plants: { none: {} } } });
  });
}

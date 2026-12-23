"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireUserId } from "@/lib/auth/session";
import { toFriendlyMessage } from "@/lib/errors";
import { erasePlant } from "@/server/services/erasure-service";
import { createPlantSchema, createCareActionSchema, type CreatePlantInput, type CreateCareActionInput } from "@/lib/validation/plant";
import { plantLocationSchema, type PlantLocationInput } from "@/lib/validation/environment";

export interface ActionResult {
  success: boolean;
  error?: string;
  id?: string;
}

export async function createPlantAction(input: CreatePlantInput): Promise<ActionResult> {
  const parsed = createPlantSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const userId = await requireUserId();

  const plant = await prisma.$transaction(async (tx) => {
    let speciesId = parsed.data.speciesId;

    // Le Scanner identifie parfois une espèce absente de notre catalogue
    // Explorer : on l'y ajoute automatiquement à partir des infos connues,
    // pour que toute plante identifiée enrichisse la base au fil du temps.
    if (!speciesId && parsed.data.identification) {
      const { scientificName, commonName, family, light, watering, propagation } = parsed.data.identification;
      const existingSpecies = await tx.plantSpecies.findUnique({ where: { scientificName } });
      if (existingSpecies) {
        speciesId = existingSpecies.id;
      } else {
        const newSpecies = await tx.plantSpecies.create({
          data: {
            commonName,
            scientificName,
            family,
            propagation,
            category: "jardin",
            light: light ?? "Non renseigné — espèce ajoutée automatiquement via le Scanner",
            watering: watering ?? "Non renseigné — espèce ajoutée automatiquement via le Scanner",
            difficulty: "modere",
            // Toxicité/sécurité animaux jamais déduite automatiquement des
            // données Plant.id (risque trop important en cas d'erreur) :
            // on garde toujours la valeur prudente par défaut.
            petSafe: false,
            toxicity: "Non vérifiée — renseigne-toi avant d'exposer cette plante à tes animaux",
            indoorOutdoor: "les-deux",
          },
        });
        speciesId = newSpecies.id;
      }
    }

    const created = await tx.plant.create({
      data: {
        userId,
        speciesId,
        name: parsed.data.name,
        nickname: parsed.data.nickname,
        notes: parsed.data.notes,
        locationId: parsed.data.locationId,
        environmentId: parsed.data.environmentId,
      },
    });

    const garden = await tx.virtualGarden.upsert({ where: { userId }, update: {}, create: { userId } });
    await tx.gardenItem.create({
      data: { virtualGardenId: garden.id, plantId: created.id, type: "sprout", originAction: "plant_added" },
    });

    const plantCount = await tx.plant.count({ where: { userId, deletedAt: null } });
    await tx.userAchievement.upsert({
      where: { userId_achievementId: { userId, achievementId: "first_plant" } },
      update: {},
      create: { userId, achievementId: "first_plant" },
    });
    await tx.userAchievement.upsert({
      where: { userId_achievementId: { userId, achievementId: "first_garden_item" } },
      update: {},
      create: { userId, achievementId: "first_garden_item" },
    });
    if (plantCount >= 3) {
      await tx.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: "collection_3" } },
        update: {},
        create: { userId, achievementId: "collection_3" },
      });
    }

    return created;
  });

  revalidatePath("/plants");
  revalidatePath("/explore");
  revalidatePath("/");
  return { success: true, id: plant.id };
}

export async function addCareActionAction(plantId: string, input: CreateCareActionInput): Promise<ActionResult> {
  const parsed = createCareActionSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const userId = await requireUserId();
  const plant = await prisma.plant.findFirst({ where: { id: plantId, userId, deletedAt: null } });
  if (!plant) {
    return { success: false, error: "Plante introuvable" };
  }

  await prisma.$transaction(async (tx) => {
    const careAction = await tx.careAction.create({
      data: {
        plantId,
        type: parsed.data.type,
        note: parsed.data.note,
        performedAt: parsed.data.performedAt ?? new Date(),
      },
    });

    if (parsed.data.type === "watering") {
      await tx.wateringEvent.create({ data: { careActionId: careAction.id, amountMl: parsed.data.amountMl } });
    } else if (parsed.data.type === "fertilizing") {
      await tx.fertilizingEvent.create({ data: { careActionId: careAction.id, product: parsed.data.product } });
    } else if (parsed.data.type === "repotting") {
      await tx.repottingEvent.create({ data: { careActionId: careAction.id, potSizeCm: parsed.data.potSizeCm } });
    } else if (parsed.data.type === "pruning") {
      await tx.pruningEvent.create({ data: { careActionId: careAction.id, partsRemoved: parsed.data.partsRemoved } });
    }

    const careCount = await tx.careAction.count({ where: { plant: { userId } } });
    await tx.userAchievement.upsert({
      where: { userId_achievementId: { userId, achievementId: "first_care" } },
      update: {},
      create: { userId, achievementId: "first_care" },
    });
    if (careCount >= 10) {
      await tx.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: "care_10" } },
        update: {},
        create: { userId, achievementId: "care_10" },
      });
    }
  });

  revalidatePath(`/plants/${plantId}`);
  revalidatePath("/");
  return { success: true };
}

export async function deletePlantAction(plantId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  try {
    if (!(await erasePlant(userId, plantId))) return { success: false, error: "Plante introuvable" };
  } catch (error) {
    return { success: false, error: toFriendlyMessage(error) };
  }

  revalidatePath("/plants");
  revalidatePath("/garden");
  revalidatePath("/explore");
  revalidatePath("/");
  return { success: true };
}

export async function updatePlantLocationAction(
  plantId: string,
  input: PlantLocationInput,
  usedCompassSensor: boolean,
): Promise<ActionResult> {
  const parsed = plantLocationSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Formulaire invalide" };
  }

  const userId = await requireUserId();
  const plant = await prisma.plant.findFirst({ where: { id: plantId, userId, deletedAt: null } });
  if (!plant) {
    return { success: false, error: "Plante introuvable" };
  }

  await prisma.$transaction(async (tx) => {
    if (plant.locationId) {
      await tx.plantLocation.update({ where: { id: plant.locationId }, data: parsed.data });
    } else {
      const location = await tx.plantLocation.create({ data: parsed.data });
      await tx.plant.update({ where: { id: plantId }, data: { locationId: location.id } });
    }

    if (parsed.data.windowOrientation) {
      await tx.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: "first_orientation" } },
        update: {},
        create: { userId, achievementId: "first_orientation" },
      });
    }
    if (usedCompassSensor) {
      await tx.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: "first_compass" } },
        update: {},
        create: { userId, achievementId: "first_compass" },
      });
    }
  });

  revalidatePath(`/plants/${plantId}`);
  return { success: true };
}

"use server";

import { revalidatePath } from "next/cache";
import { signOut } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { requireUserId } from "@/lib/auth/session";
import { toFriendlyMessage } from "@/lib/errors";
import { eraseAccount, erasePhotos, withdrawSharedPhotos } from "@/server/services/erasure-service";

export interface ActionResult {
  success: boolean;
  error?: string;
}

/** Exporte toutes les données de l'utilisateur au format JSON (RGPD, art. 15 et 20). */
export async function exportUserDataAction(): Promise<{ success: true; data: string } | { success: false; error: string }> {
  const userId = await requireUserId();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      plants: {
        include: {
          species: true,
          location: true,
          environment: true,
          photos: true,
          healthAnalyses: { include: { symptoms: true } },
          careActions: {
            include: { wateringEvent: true, fertilizingEvent: true, repottingEvent: true, pruningEvent: true },
          },
        },
      },
      reminders: true,
      notifications: true,
      conversations: { include: { messages: true } },
      achievements: { include: { achievement: true } },
      virtualGarden: { include: { items: true } },
    },
  });

  if (!user) return { success: false, error: "Utilisateur introuvable" };

  const { passwordHash: _passwordHash, ...safeUser } = user;
  return { success: true, data: JSON.stringify(safeUser, null, 2) };
}

/** Supprime toutes les photos de l'utilisateur (stockage + base + Explorer). */
export async function deleteAllPhotosAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  try {
    await erasePhotos(userId);
  } catch (error) {
    return { success: false, error: toFriendlyMessage(error) };
  }
  revalidatePath("/", "layout");
  return { success: true };
}

/** Retire le consentement au partage public : les photos restent dans le jardin de l'utilisateur. */
export async function withdrawSharedPhotosAction(): Promise<ActionResult & { count?: number }> {
  const userId = await requireUserId();
  try {
    const count = await withdrawSharedPhotos(userId);
    revalidatePath("/explore", "layout");
    return { success: true, count };
  } catch (error) {
    return { success: false, error: toFriendlyMessage(error) };
  }
}

/** Supprime l'historique de soins, d'analyses et de conversations (conserve les plantes elles-mêmes). */
export async function deleteHistoryAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  try {
    await prisma.$transaction([
      prisma.careAction.deleteMany({ where: { plant: { userId } } }),
      prisma.healthAnalysis.deleteMany({ where: { plant: { userId } } }),
      prisma.conversation.deleteMany({ where: { userId } }),
      // Le dernier score affiché sur la plante vient des analyses supprimées.
      prisma.plant.updateMany({ where: { userId }, data: { healthScore: null, status: "unknown" } }),
    ]);
  } catch (error) {
    return { success: false, error: toFriendlyMessage(error) };
  }
  revalidatePath("/", "layout");
  return { success: true };
}

/** Supprime définitivement le compte et toutes les données associées. */
export async function deleteAccountAction(): Promise<ActionResult> {
  const userId = await requireUserId();
  try {
    await eraseAccount(userId);
  } catch (error) {
    return { success: false, error: toFriendlyMessage(error) };
  }
  // Hors du try : signOut lève une exception de redirection, à laisser passer.
  await signOut({ redirectTo: "/register" });
  return { success: true };
}

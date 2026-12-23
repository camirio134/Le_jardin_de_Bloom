import { prisma } from "@/lib/db/prisma";
import { SPECIES_SUMMARY } from "@/server/queries/species";

/** Toutes ces fonctions filtrent systématiquement par userId — jamais de confiance dans un id seul. */

export async function getUserPlants(userId: string) {
  return prisma.plant.findMany({
    where: { userId, deletedAt: null },
    include: {
      species: { select: SPECIES_SUMMARY },
      location: true,
      photos: { orderBy: { takenAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPlantById(userId: string, plantId: string) {
  return prisma.plant.findFirst({
    where: { id: plantId, userId, deletedAt: null },
    include: {
      species: { select: SPECIES_SUMMARY },
      location: true,
      environment: true,
      photos: { orderBy: { takenAt: "desc" } },
      careActions: {
        orderBy: { performedAt: "desc" },
        include: { wateringEvent: true, fertilizingEvent: true, repottingEvent: true, pruningEvent: true },
      },
      reminders: { where: { status: "pending" }, orderBy: { scheduledFor: "asc" } },
    },
  });
}

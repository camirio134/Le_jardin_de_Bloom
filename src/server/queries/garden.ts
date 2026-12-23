import { prisma } from "@/lib/db/prisma";

export async function countPlants(userId: string) {
  return prisma.plant.count({ where: { userId, deletedAt: null } });
}

export async function getVirtualGarden(userId: string) {
  return prisma.virtualGarden.findUnique({
    where: { userId },
    include: {
      items: { include: { plant: { select: { id: true, name: true } } }, orderBy: { unlockedAt: "desc" } },
    },
  });
}

export async function getUserAchievements(userId: string) {
  const [allAchievements, unlocked] = await Promise.all([
    prisma.achievement.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.userAchievement.findMany({ where: { userId } }),
  ]);
  const unlockedIds = new Set(unlocked.map((u) => u.achievementId));

  return allAchievements.map((achievement) => ({
    ...achievement,
    unlocked: unlockedIds.has(achievement.id),
    unlockedAt: unlocked.find((u) => u.achievementId === achievement.id)?.unlockedAt,
  }));
}

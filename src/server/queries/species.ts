import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { normalizeName, searchTokens } from "@/lib/botanics/normalize";
import { parseNaturalSearch } from "@/lib/botanics/natural-search";
import type { SpeciesSearchInput } from "@/lib/validation/species";

/** Catalogue en lecture seule : aucune fonction d'écriture ici, voir scripts/import-species.mjs. */

/** Tout sauf `details`, trop lourd pour les listes. */
export const SPECIES_SUMMARY = {
  id: true,
  commonName: true,
  scientificName: true,
  category: true,
  categories: true,
  light: true,
  watering: true,
  humidity: true,
  fertilizing: true,
  toxicity: true,
  imageUrl: true,
} satisfies Prisma.PlantSpeciesSelect;

export type SpeciesSummary = Prisma.PlantSpeciesGetPayload<{ select: typeof SPECIES_SUMMARY }>;

export const SPECIES_PAGE_SIZE = 21;

const EXPOSURES: Record<NonNullable<SpeciesSearchInput["light"]>, string[]> = {
  faible: ["shade", "part_shade", "indirect_medium"],
  indirecte: ["indirect_bright", "indirect_medium"],
  vive: ["full_sun"],
};
const WATER_NEEDS: Record<NonNullable<SpeciesSearchInput["water"]>, string> = { faible: "low", eleve: "high" };

export async function getSpeciesById(id: string) {
  return prisma.plantSpecies.findUnique({ where: { id } });
}

/** Retrouve une fiche par son nom latin actuel ou un ancien nom (synonyme). */
export async function findSpeciesByLatinName(latinName: string) {
  const exact = await prisma.plantSpecies.findUnique({ where: { scientificName: latinName }, select: SPECIES_SUMMARY });
  const name = normalizeName(latinName);
  if (exact || !name) return exact;
  return prisma.plantSpecies.findFirst({
    where: { searchText: { contains: `| ${name} |` } },
    select: SPECIES_SUMMARY,
    orderBy: { sortName: "asc" },
  });
}

export const PHOTO_CREDITS_PAGE_SIZE = 50;

/** Auteurs des photos, pour une plante ou page par page. */
export async function getPhotoCredits({ speciesId, page }: { speciesId?: string; page: number }) {
  const where: Prisma.PlantSpeciesWhereInput = { imageUrl: { not: null }, ...(speciesId && { id: speciesId }) };
  const total = await prisma.plantSpecies.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PHOTO_CREDITS_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const items = await prisma.plantSpecies.findMany({
    where,
    select: { id: true, commonName: true, scientificName: true, details: true },
    orderBy: [{ sortName: "asc" }, { scientificName: "asc" }],
    skip: (safePage - 1) * PHOTO_CREDITS_PAGE_SIZE,
    take: PHOTO_CREDITS_PAGE_SIZE,
  });
  return { items, page: safePage, totalPages };
}

function filtersToWhere(filters: SpeciesSearchInput): Prisma.PlantSpeciesWhereInput[] {
  const where: Prisma.PlantSpeciesWhereInput[] = [];
  if (filters.category) where.push({ categories: { has: filters.category } });
  if (filters.letter) where.push({ sortName: { startsWith: filters.letter } });
  if (filters.petSafe) where.push({ petSafe: true });
  if (filters.light) where.push({ exposure: { in: EXPOSURES[filters.light] } });
  if (filters.water) where.push({ waterNeed: WATER_NEEDS[filters.water] });
  return where;
}

export async function searchSpecies(filters: SpeciesSearchInput, page = 1) {
  let where: Prisma.PlantSpeciesWhereInput = { AND: filtersToWhere(filters) };
  let total: number;

  if (filters.query) {
    const tokens = searchTokens(filters.query);
    const byName = { AND: [...filtersToWhere(filters), ...tokens.map((token) => ({ searchText: { contains: token } }))] };
    total = tokens.length ? await prisma.plantSpecies.count({ where: byName }) : 0;
    where = byName;
    if (total === 0) {
      // Aucun nom ne correspond : c'est peut-être une phrase (« plante d'ombre »).
      const natural = parseNaturalSearch(filters.query);
      if (Object.keys(natural).length > 0) {
        where = { AND: [...filtersToWhere(filters), ...filtersToWhere(natural)] };
        total = await prisma.plantSpecies.count({ where });
      }
    }
  } else {
    total = await prisma.plantSpecies.count({ where });
  }

  const totalPages = Math.max(1, Math.ceil(total / SPECIES_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const items =
    total === 0
      ? []
      : await prisma.plantSpecies.findMany({
          where,
          select: SPECIES_SUMMARY,
          orderBy: [{ sortName: "asc" }, { scientificName: "asc" }],
          skip: (safePage - 1) * SPECIES_PAGE_SIZE,
          take: SPECIES_PAGE_SIZE,
        });

  return { items, total, page: safePage, pageSize: SPECIES_PAGE_SIZE, totalPages };
}

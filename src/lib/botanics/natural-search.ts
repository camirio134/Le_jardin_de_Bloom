import type { SpeciesSearchInput } from "@/lib/validation/species";

type NaturalFilters = Pick<SpeciesSearchInput, "category" | "petSafe" | "light" | "water">;

const LIGHT_KEYWORDS: Array<{ match: RegExp; light: NaturalFilters["light"] }> = [
  { match: /peu de lumière|ombre|sombre/i, light: "faible" },
  { match: /lumière indirecte|sans soleil/i, light: "indirecte" },
  { match: /plein soleil|soleil direct|très lumineux/i, light: "vive" },
];

const WATER_KEYWORDS: Array<{ match: RegExp; water: NaturalFilters["water"] }> = [
  { match: /peu d['’](eau|arrosage)|sécheresse|sans arrosage/i, water: "faible" },
  { match: /beaucoup d['’](eau|arrosage)|sol humide/i, water: "eleve" },
];

const CATEGORY_KEYWORDS: Array<{ match: RegExp; category: NaturalFilters["category"] }> = [
  { match: /succulente|cactus|plantes? grasses?/i, category: "succulentes" },
  { match: /aromatique|cuisine/i, category: "aromatiques" },
  { match: /potager|légume/i, category: "potager" },
  { match: /fruit/i, category: "fruits" },
  { match: /tropicale/i, category: "tropicales" },
  { match: /salle de bain|humidité/i, category: "tropicales" },
  { match: /méditerran/i, category: "mediterraneennes" },
  { match: /fleur/i, category: "fleuries" },
];

const PET_SAFE_KEYWORDS = /sans danger|pet.?safe|\bchats?\b|\bchiens?\b|animaux/i;

/**
 * Traduit une recherche en langage naturel (« plante d'ombre sans danger pour
 * mon chat ») en filtres. Heuristique par mots-clés, utilisée seulement quand
 * aucun nom de plante ne correspond.
 */
export function parseNaturalSearch(query: string): NaturalFilters {
  const filters: NaturalFilters = {};
  const light = LIGHT_KEYWORDS.find((k) => k.match.test(query))?.light;
  const water = WATER_KEYWORDS.find((k) => k.match.test(query))?.water;
  const category = CATEGORY_KEYWORDS.find((k) => k.match.test(query))?.category;
  if (light) filters.light = light;
  if (water) filters.water = water;
  if (category) filters.category = category;
  if (PET_SAFE_KEYWORDS.test(query)) filters.petSafe = true;
  return filters;
}

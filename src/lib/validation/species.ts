import { z } from "zod";

export const plantCategorySchema = z.enum([
  "succulentes",
  "palmiers",
  "fleuries",
  "aromatiques",
  "potager",
  "fruits",
  "arbres",
  "arbustes",
  "grimpantes",
  "retombantes",
  "tropicales",
  "mediterraneennes",
  "jardin",
  "bulbes",
  "fougeres",
  "carnivores",
  "aquatiques",
  "bonsais",
]);

export const speciesSearchSchema = z.object({
  query: z.string().trim().max(200).optional(),
  category: plantCategorySchema.optional(),
  /** Première lettre du nom. */
  letter: z.string().regex(/^[a-z]$/).optional(),
  light: z.enum(["faible", "indirecte", "vive"]).optional(),
  water: z.enum(["faible", "eleve"]).optional(),
  petSafe: z
    .union([z.boolean(), z.enum(["true", "false"]).transform((value) => value === "true")])
    .optional(),
});
export type SpeciesSearchInput = z.infer<typeof speciesSearchSchema>;

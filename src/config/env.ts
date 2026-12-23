import { z } from "zod";

/**
 * Lecture typée et validée des variables d'environnement serveur.
 * N'importer ce module que depuis du code serveur (lib/, server/, route
 * handlers) — jamais depuis un Client Component.
 */
/** Convertit une variable laissée vide dans un dashboard d'hébergement en absente. */
const emptyToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(1),
  AUTH_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  STORAGE_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["mock", "s3", "supabase", "vercel-blob"]).default("mock")),
  STORAGE_ENDPOINT: z.string().optional(),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
  STORAGE_BUCKET: z.string().optional(),
  AI_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["mock", "real", "bloom", "gemini"]).default("mock")),
  AI_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  // Clés séparées de AI_API_KEY (Plant.id) : plusieurs fournisseurs peuvent
  // coexister pendant la phase de comparaison (étape 9 du plan de refonte IA).
  ANTHROPIC_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  GEMINI_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  WEATHER_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["mock", "real"]).default("real")),
  WEATHER_API_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
}).refine((data) => data.AI_PROVIDER !== "real" || Boolean(data.AI_API_KEY), {
  message: "AI_API_KEY est requis quand AI_PROVIDER=real (clé de l'API Plant.id).",
  path: ["AI_API_KEY"],
}).refine((data) => data.AI_PROVIDER !== "bloom" || Boolean(data.ANTHROPIC_API_KEY), {
  message: "ANTHROPIC_API_KEY est requis quand AI_PROVIDER=bloom.",
  path: ["ANTHROPIC_API_KEY"],
}).refine((data) => data.AI_PROVIDER !== "gemini" || Boolean(data.GEMINI_API_KEY), {
  message: "GEMINI_API_KEY est requis quand AI_PROVIDER=gemini.",
  path: ["GEMINI_API_KEY"],
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Variables d'environnement invalides : ${parsed.error.message}`);
  }
  cached = parsed.data;
  return cached;
}

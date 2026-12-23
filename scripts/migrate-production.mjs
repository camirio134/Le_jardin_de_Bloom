/**
 * Applique les migrations en attente pendant le build de production Vercel.
 * Sans effet en local, en CI et sur les déploiements d'aperçu, qui partagent
 * la base de production et ne doivent pas en changer la structure.
 */
import { spawnSync } from "node:child_process";

if (process.env.VERCEL_ENV !== "production") {
  console.log("Migrations ignorées : ce n'est pas un build de production.");
  process.exit(0);
}

const url = new URL(process.env.DATABASE_URL);
// Prisma Migrate pose un verrou de session, incompatible avec le pooler Neon :
// la connexion directe a le même nom d'hôte, sans « -pooler ».
url.hostname = url.hostname.replace("-pooler.", ".");

const { status } = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url.toString() },
});
process.exit(status ?? 1);

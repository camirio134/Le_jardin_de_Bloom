/**
 * Charge prisma/data/species.json.gz dans la table PlantSpecies.
 *
 * Seul endroit qui écrit le catalogue. Relançable sans risque : une fiche déjà
 * présente (même nom latin) est mise à jour et garde son identifiant, donc les
 * plantes des utilisateurs restent reliées. Une fiche absente du fichier est
 * supprimée, sauf si une plante d'un utilisateur s'en sert. Ne fait rien si le fichier n'a pas
 * changé depuis le dernier import.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import pg from "pg";

const BATCH_SIZE = 500;
const COLUMNS = {
  id: "text",
  commonName: "text",
  scientificName: "text",
  sortName: "text",
  searchText: "text",
  family: "text",
  origin: "text",
  category: '"PlantCategory"',
  categories: '"PlantCategory"[]',
  exposure: "text",
  waterNeed: "text",
  light: "text",
  watering: "text",
  temperatureRange: "text",
  humidity: "text",
  fertilizing: "text",
  pruning: "text",
  repotting: "text",
  propagation: "text",
  commonProblems: "text[]",
  pests: "text[]",
  toxicity: "text",
  petSafe: "boolean",
  indoorOutdoor: "text",
  imageUrl: "text",
  details: "jsonb",
};

export async function importSpecies(connectionString) {
  const file = readFileSync(new URL("../prisma/data/species.json.gz", import.meta.url));
  const version = createHash("sha256").update(file).digest("hex");
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(`SELECT "version" FROM "CatalogueImport" WHERE "id" = 'species'`);
    if (rows[0]?.version === version) {
      await client.query("ROLLBACK");
      console.log("Catalogue de plantes déjà à jour.");
      return;
    }

    const species = JSON.parse(gunzipSync(file).toString("utf8"));
    const names = Object.keys(COLUMNS).map((name) => `"${name}"`);
    const definition = Object.entries(COLUMNS).map(([name, type]) => `"${name}" ${type}`);
    const updates = names.filter((name) => name !== '"id"').map((name) => `${name} = EXCLUDED.${name}`);
    const sql = `
      INSERT INTO "PlantSpecies" (${names.join(", ")}, "updatedAt")
      SELECT ${names.join(", ")}, now() FROM jsonb_to_recordset($1::jsonb) AS record(${definition.join(", ")})
      ON CONFLICT ("scientificName") DO UPDATE SET ${updates.join(", ")}, "updatedAt" = now()`;
    for (let i = 0; i < species.length; i += BATCH_SIZE) {
      await client.query(sql, [JSON.stringify(species.slice(i, i + BATCH_SIZE))]);
    }
    const removed = await client.query(
      `DELETE FROM "PlantSpecies" s
       WHERE NOT (s."scientificName" = ANY($1::text[]))
         AND NOT EXISTS (SELECT 1 FROM "Plant" p WHERE p."speciesId" = s."id")`,
      [species.map((s) => s.scientificName)],
    );
    await client.query(
      `INSERT INTO "CatalogueImport" ("id", "version") VALUES ('species', $1)
       ON CONFLICT ("id") DO UPDATE SET "version" = EXCLUDED."version", "importedAt" = now()`,
      [version],
    );
    await client.query("COMMIT");
    console.log(`${species.length} fiches de plantes chargées, ${removed.rowCount} supprimées.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  await importSpecies(process.env.DATABASE_URL);
}

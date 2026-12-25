// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import config from "@/config/scanner-ia.json";
import { average, interpret, KNOWN_SPECIES_IDS } from "@/lib/scanner/interpret";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => readFileSync(path.join(root, file));
const plants: Array<string | null> = config.plantes;
const unsure = plants.find((id) => id !== null && !config.fiables.includes(id))!;
/** « autre » désigne la première sortie sans plante. */
const probabilities = (values: Record<string, number>) =>
  plants.map((id, index) => (id === null ? (index === plants.indexOf(null) ? (values.autre ?? 0) : 0) : (values[id] ?? 0)));

describe("Scanner", () => {
  it("donne les trois plantes les plus probables, dans l'ordre", () => {
    const result = interpret(
      probabilities({ "monstera-deliciosa": 0.8, autre: 0.1, "aloe-vera": 0.06, "ficus-elastica": 0.03, "crassula-ovata": 0.01 }),
    );
    expect(result.recognized).toBe(true);
    expect(result.guesses.map((g) => g.speciesId)).toEqual(["monstera-deliciosa", "aloe-vera", "ficus-elastica"]);
  });

  it("dit qu'il ne connaît pas la plante quand il doute ou voit autre chose", () => {
    const unknown = { recognized: false, guesses: [] };
    expect(interpret(probabilities({ "monstera-deliciosa": config.seuil - 0.01 }))).toEqual(unknown);
    expect(interpret(probabilities({ autre: 0.95, "aloe-vera": 0.05 }))).toEqual(unknown);
    expect(interpret(probabilities({ [unsure]: 0.95 }))).toEqual(unknown); // plante apprise, mais pas assez fiable
    expect(interpret(plants.map(() => NaN))).toEqual(unknown);
  });

  it("est livré avec un modèle, des fiches et un moteur cohérents", () => {
    expect(createHash("sha256").update(read("public/scanner-ia/modele.onnx")).digest("hex")).toMatch(new RegExp(`^${config.version}`));
    const species: Array<{ id: string }> = JSON.parse(gunzipSync(read("prisma/data/species.json.gz")).toString("utf8"));
    const ids = new Set(species.map((s) => s.id));
    expect(plants.filter((id) => id !== null && !ids.has(id))).toEqual([]);
    expect(KNOWN_SPECIES_IDS.filter((id) => !plants.includes(id))).toEqual([]);
    const engine = JSON.parse(read("node_modules/onnxruntime-web/package.json").toString("utf8")).version;
    expect(read("src/lib/scanner/recognize.ts").toString("utf8")).toContain(`ENGINE_VERSION = "${engine}"`);
    expect(existsSync(path.join(root, "public/scanner-ia/credits.csv.gz"))).toBe(true);
  });
});

describe("deux regards sur la photo", () => {
  it("fait la moyenne des deux réponses", () => {
    expect(average([[0.8, 0.2], [0, 1]])).toEqual([0.4, 0.6]);
  });
});

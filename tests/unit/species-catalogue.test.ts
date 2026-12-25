// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { PLANT_CATEGORIES } from "@/constants/plant-categories";
import { normalizeName } from "@/lib/botanics/normalize";
import { isCataloguePhoto } from "@/lib/images/catalogue-photo";
import type { SpeciesDetails } from "@/types/species";

interface Row {
  id: string;
  commonName: string;
  scientificName: string;
  sortName: string;
  category: string;
  categories: string[];
  petSafe: boolean;
  toxicity: string;
  imageUrl: string | null;
  details: SpeciesDetails;
}

const file = path.resolve(__dirname, "../../prisma/data/species.json.gz");
const species: Row[] = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8"));

describe("Catalogue de plantes livré", () => {
  it("contient 7 891 fiches uniques, classées de A à Z", () => {
    expect(species).toHaveLength(7891);
    expect(new Set(species.map((s) => s.id)).size).toBe(7891);
    expect(species.every((s) => /^[a-z]/.test(s.sortName) && s.sortName === normalizeName(s.commonName))).toBe(true);
    expect(species.every((s, i) => i === 0 || species[i - 1]!.sortName <= s.sortName)).toBe(true);
  });

  it("range chaque plante dans au moins une des 18 catégories, sans catégorie vide", () => {
    const known = Object.keys(PLANT_CATEGORIES);
    expect(species.every((s) => s.categories.length > 0 && s.categories[0] === s.category)).toBe(true);
    expect([...new Set(species.flatMap((s) => s.categories))].sort()).toEqual([...known].sort());
  });

  it("ne présente jamais une toxicité inconnue comme sans danger", () => {
    for (const s of species) {
      const { dogs, cats, human } = s.details.toxicity;
      expect(s.petSafe).toBe(dogs.state === "notReported" && cats.state === "notReported");
      if ([dogs, cats, human].some((t) => t.state !== "notReported")) expect(s.toxicity).not.toMatch(/^Non signalée/);
    }
  });

  it("garde les plantes très toxiques hors des aromatiques", () => {
    const wrong = species.filter(
      (s) => s.categories.includes("aromatiques") && ["élevée", "mortelle"].includes(s.details.toxicity.human.level ?? ""),
    );
    expect(wrong).toEqual([]);
  });

  it("crédite chaque photo et n'utilise que les hôtes prévus", () => {
    for (const s of species) {
      if (s.imageUrl) expect(isCataloguePhoto(s.imageUrl)).toBe(true);
      for (const photo of s.details.photos ?? []) {
        expect(photo.author && photo.license && photo.page).toBeTruthy();
        expect(isCataloguePhoto(photo.url)).toBe(true);
      }
    }
  });
});

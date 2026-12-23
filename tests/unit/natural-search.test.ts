import { describe, expect, it } from "vitest";
import { normalizeName, searchTokens } from "@/lib/botanics/normalize";
import { parseNaturalSearch } from "@/lib/botanics/natural-search";

describe("parseNaturalSearch", () => {
  it("extrait la lumière, l'eau et les animaux", () => {
    expect(parseNaturalSearch("plante d'ombre avec peu d'arrosage, sans danger pour mon chat")).toEqual({
      light: "faible",
      water: "faible",
      petSafe: true,
    });
  });

  it("détecte une catégorie évoquée en langage naturel", () => {
    expect(parseNaturalSearch("une plante adaptée à une salle de bain").category).toBe("tropicales");
  });

  it("ne voit pas un chat dans « achat », ni rien dans une phrase quelconque", () => {
    expect(parseNaturalSearch("achat")).toEqual({});
    expect(parseNaturalSearch("bonjour")).toEqual({});
  });
});

describe("recherche par nom", () => {
  it("ignore accents, ligatures et petits mots", () => {
    expect(normalizeName("Œillet d’Inde")).toBe("oeillet d inde");
    expect(searchTokens("les Érables du Japon")).toEqual(["erable", "japon"]);
  });
});

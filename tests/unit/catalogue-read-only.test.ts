// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Le catalogue de plantes est fourni par la responsable du site et ne doit
 * jamais être modifié depuis le site, même indirectement par le Scanner.
 */
describe("Catalogue de plantes", () => {
  it("n'est jamais écrit par le code du site", () => {
    const root = path.resolve(__dirname, "../../src");
    const writers = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) =>
        /plantSpecies\s*\.\s*(create|update|upsert|delete)|species:\s*\{\s*(create|update|upsert|delete|connectOrCreate)/.test(
          readFileSync(path.join(root, file), "utf8"),
        ),
      );
    expect(writers).toEqual([]);
  });
});

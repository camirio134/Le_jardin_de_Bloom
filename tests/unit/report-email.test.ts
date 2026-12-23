import { describe, expect, it } from "vitest";
import { buildReportMailto } from "@/components/support/report-email";

describe("Signalement par email", () => {
  it("transmet le sujet et le texte sans les déformer", () => {
    const link = new URL(
      buildReportMailto("contact@exemple.fr", { topic: "Météo", description: "Pluie & vent = 100 % faux ?\nÀ Lyon", browser: "Test" }),
    );
    expect(link.pathname).toBe("contact@exemple.fr");
    expect(link.href).not.toContain("+");
    expect(link.searchParams.get("subject")).toBe("[Le Jardin de Bloom] Météo");
    expect(link.searchParams.get("body")).toBe("Pluie & vent = 100 % faux ?\nÀ Lyon\n\n---\nAppareil : Test");
  });
});

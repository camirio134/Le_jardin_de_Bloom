"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { SpeciesPicker } from "@/components/explore/SpeciesPicker";
import { PLANT_CATEGORIES } from "@/constants/plant-categories";
import type { SpeciesSummary } from "@/server/queries/species";

const ROWS: Array<{ key: keyof SpeciesSummary; label: string; icon: string }> = [
  { key: "light", label: "Lumière", icon: "☀️" },
  { key: "watering", label: "Eau", icon: "💧" },
  { key: "humidity", label: "Humidité", icon: "💦" },
  { key: "toxicity", label: "Toxicité", icon: "⚠️" },
  { key: "fertilizing", label: "Engrais", icon: "🌸" },
];

export function SpeciesComparison() {
  const [speciesA, setSpeciesA] = useState<SpeciesSummary | null>(null);
  const [speciesB, setSpeciesB] = useState<SpeciesSummary | null>(null);

  return (
    <div className="space-y-4">
      <Card className="grid gap-4 sm:grid-cols-2">
        <SpeciesPicker label="Espèce 1" value={speciesA} onChange={setSpeciesA} />
        <SpeciesPicker label="Espèce 2" value={speciesB} onChange={setSpeciesB} />
      </Card>

      {speciesA && speciesB && (
        <>
          {/* Desktop : tableau comparatif */}
          <Card className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-cocoa/10">
                  <th className="pb-2 text-cocoa/50">Critère</th>
                  <th className="pb-2 text-cocoa">
                    {PLANT_CATEGORIES[speciesA.category].icon} {speciesA.commonName}
                  </th>
                  <th className="pb-2 text-cocoa">
                    {PLANT_CATEGORIES[speciesB.category].icon} {speciesB.commonName}
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.key} className="border-b border-cocoa/5 last:border-none">
                    <td className="py-2 text-cocoa/60">
                      {row.icon} {row.label}
                    </td>
                    <td className="py-2 text-cocoa">{String(speciesA[row.key] ?? "—")}</td>
                    <td className="py-2 text-cocoa">{String(speciesB[row.key] ?? "—")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Mobile : cartes empilées */}
          <div className="space-y-3 sm:hidden">
            {[speciesA, speciesB].map((species) => (
              <Card key={species.id} className="space-y-2">
                <h3 className="font-heading text-h4 text-cocoa">
                  {PLANT_CATEGORIES[species.category].icon} {species.commonName}
                </h3>
                <dl className="space-y-1.5">
                  {ROWS.map((row) => (
                    <div key={row.key} className="flex justify-between gap-2 text-small">
                      <dt className="text-cocoa/60">
                        {row.icon} {row.label}
                      </dt>
                      <dd className="text-right text-cocoa">{String(species[row.key] ?? "—")}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

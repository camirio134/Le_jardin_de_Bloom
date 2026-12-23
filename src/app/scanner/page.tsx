import type { Metadata } from "next";
import { Scanner } from "@/components/scanner/Scanner";
import { requireUserId } from "@/lib/auth/session";
import { KNOWN_SPECIES_IDS } from "@/lib/scanner/interpret";
import { getUserPlants } from "@/server/queries/plants";
import { getSpeciesSummaries } from "@/server/queries/species";

export const metadata: Metadata = { title: "Scanner" };

export default async function ScannerPage() {
  const userId = await requireUserId();
  const [plants, knownSpecies] = await Promise.all([getUserPlants(userId), getSpeciesSummaries(KNOWN_SPECIES_IDS)]);

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-h1 text-ivory">Scanner</h1>
      <Scanner
        existingPlants={plants.map((p) => ({ id: p.id, name: p.name }))}
        knownSpecies={knownSpecies.map(({ id, commonName, scientificName }) => ({ id, commonName, scientificName }))}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { SpeciesComparison } from "@/components/explore/SpeciesComparison";

export const metadata: Metadata = { title: "Comparer des espèces" };

export default function ComparePage() {
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-h1 text-ivory">Comparer deux espèces</h1>
      <SpeciesComparison />
    </div>
  );
}

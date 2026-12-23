import Link from "next/link";
import type { Metadata } from "next";
import { searchSpecies } from "@/server/queries/species";
import { speciesSearchSchema } from "@/lib/validation/species";
import { SpeciesCard } from "@/components/explore/SpeciesCard";
import { ExploreFilters } from "@/components/explore/ExploreFilters";
import { LetterNav } from "@/components/explore/LetterNav";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";

export const metadata: Metadata = {
  title: "Explorer",
  description: "Découvre de nouvelles espèces de plantes et trouve celle qui te correspond.",
};

const FILTER_KEYS = ["query", "category", "letter", "petSafe"] as const;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const parsed = speciesSearchSchema.safeParse(params);
  const filters = parsed.success ? parsed.data : {};
  const hasFilters = FILTER_KEYS.some((key) => params[key]);
  const { items: species, total, page, totalPages } = await searchSpecies(filters, Number(params.page) || 1);

  function buildHref(changes: Record<string, string | null>): string {
    const query = new URLSearchParams();
    for (const key of FILTER_KEYS) {
      const value = key in changes ? changes[key] : params[key];
      if (value) query.set(key, value);
    }
    if (changes.page) query.set("page", changes.page);
    return `/explore?${query.toString()}`;
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-h1 text-ivory">Explorer</h1>
        <p className="text-small text-ivory">Découvre de nouvelles plantes et trouve celle qui te correspond.</p>
      </header>

      {(total > 0 || hasFilters) && (
        <>
          <ExploreFilters />
          <LetterNav active={filters.letter} buildHref={(letter) => buildHref({ letter })} />
        </>
      )}

      {filters.petSafe && (
        <p className="rounded-card bg-ivory p-4 text-small text-cocoa">
          🐾 Ces plantes ne sont pas signalées toxiques pour le chien et le chat. Ce n&apos;est pas une garantie : un animal qui en
          mange beaucoup peut quand même être malade.
        </p>
      )}

      {species.length === 0 ? (
        <EmptyState
          title={hasFilters ? "Aucune plante ne correspond à ta recherche" : "Aucune fiche pour l'instant"}
          description={
            hasFilters ? "Essaie d'autres mots-clés ou retire un filtre." : "Bloom prépare de nouvelles fiches. Reviens bientôt !"
          }
          bloomEmotion="surprised"
        />
      ) : (
        <>
          <p className="text-small font-semibold text-ivory">
            {total.toLocaleString("fr-FR")} {total > 1 ? "plantes" : "plante"}, de A à Z
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {species.map((s) => (
              <SpeciesCard key={s.id} species={s} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} buildHref={(target) => buildHref({ page: String(target) })} />
          <div className="flex justify-center">
            <Link href="/explore/compare">
              <Button variant="secondary">Comparer deux espèces</Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { getPhotoCredits } from "@/server/queries/species";
import type { SpeciesDetails } from "@/types/species";

export const metadata: Metadata = { title: "Crédits photos" };

/** Auteur, licence et lien d'origine de chaque photo, exigés par les licences Creative Commons. */
export default async function PhotoCreditsPage({
  searchParams,
}: {
  searchParams: Promise<{ plante?: string; page?: string }>;
}) {
  const params = await searchParams;
  const { items, page, totalPages } = await getPhotoCredits({ speciesId: params.plante, page: Number(params.page) || 1 });

  return (
    <LegalPage title="Crédits photos" backHref={params.plante ? `/explore/${encodeURIComponent(params.plante)}` : "/mentions-legales"}>
      <p>Les photos des fiches plantes sont redimensionnées pour l&apos;affichage, sans autre modification.</p>
      {items.length === 0 && <p>Aucune photo pour cette plante.</p>}
      <ul className="space-y-4 text-small">
        {items.map((species) => (
          <li key={species.id}>
            <p className="font-semibold">
              {species.commonName}
              {species.commonName !== species.scientificName && <em> ({species.scientificName})</em>}
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {(species.details as unknown as SpeciesDetails).photos?.map((photo) => (
                <li key={photo.url} className="break-words">
                  <a href={photo.page} className="underline" target="_blank" rel="noreferrer">
                    Photo
                  </a>{" "}
                  : {photo.author},{" "}
                  {photo.licenseUrl ? (
                    <a href={photo.licenseUrl} className="underline" target="_blank" rel="noreferrer">
                      {photo.license.toUpperCase()}
                    </a>
                  ) : (
                    photo.license.toUpperCase()
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {params.plante ? (
        <Link href="/credits-photos" className="underline">
          Tous les crédits photos
        </Link>
      ) : (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3 text-small">
          {page > 1 ? (
            <Link href={`/credits-photos?page=${page - 1}`} className="underline">
              ← Précédent
            </Link>
          ) : (
            <span />
          )}
          <span>
            Page {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={`/credits-photos?page=${page + 1}`} className="underline">
              Suivant →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </LegalPage>
  );
}

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { getSpeciesById } from "@/server/queries/species";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SpeciesSafety } from "@/components/explore/SpeciesSafety";
import { Estimated, SpeciesSheet } from "@/components/explore/SpeciesSheet";
import { PLANT_CATEGORIES } from "@/constants/plant-categories";
import type { CataloguePhoto, SpeciesDetails } from "@/types/species";

const loadSpecies = cache(getSpeciesById);

export async function generateMetadata({ params }: { params: Promise<{ speciesId: string }> }): Promise<Metadata> {
  const species = await loadSpecies((await params).speciesId);
  return {
    title: species?.commonName ?? "Espèce",
    description: species ? `Tout savoir sur ${species.commonName} (${species.scientificName})` : undefined,
  };
}

export default async function SpeciesDetailPage({ params }: { params: Promise<{ speciesId: string }> }) {
  const species = await loadSpecies((await params).speciesId);
  if (!species?.details) notFound();
  const details = species.details as unknown as SpeciesDetails;
  const [mainPhoto, ...otherPhotos] = details.photos ?? [];
  const { commonName, scientificName } = species;

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-card bg-ivory shadow-soft">
        <div className="relative aspect-[16/9] bg-ivory">
          {mainPhoto ? (
            <Image src={mainPhoto.url} alt={commonName} fill unoptimized referrerPolicy="no-referrer" className="object-cover" priority />
          ) : (
            <Image src={PLANT_CATEGORIES[species.category].avatarUrl} alt="" fill className="object-contain p-6" priority />
          )}
        </div>
        {mainPhoto && <PhotoCredit photo={mainPhoto} className="px-5 pt-2" />}
        <div className="space-y-2 p-5 pt-3">
          <h1 className="font-heading text-h2 text-cocoa">{commonName}</h1>
          <p className="text-small text-cocoa">
            <em>{scientificName}</em> · {species.family}
          </p>
          {details.otherNames && <p className="text-small text-cocoa">Aussi appelée : {details.otherNames.join(", ")}</p>}
          {details.genusName && <p className="text-small text-cocoa">Nom français du genre : {details.genusName}</p>}
          <div className="flex flex-wrap gap-2 pt-1">
            {species.categories.map((value) => (
              <Link key={value} href={`/explore?category=${value}`}>
                <Badge tone="info" icon={PLANT_CATEGORIES[value].icon}>
                  {PLANT_CATEGORIES[value].label}
                </Badge>
              </Link>
            ))}
          </div>
          {details.description && <p className="pt-1 text-small text-cocoa">{details.description}</p>}
          {species.origin && <p className="text-small text-cocoa">Origine : {species.origin}</p>}
        </div>
      </div>

      {details.euInvasive && (
        <Card>
          <p className="text-small text-cocoa">
            🚫 <strong>Espèce envahissante</strong> inscrite sur la liste de l&apos;Union européenne : il est interdit de la cultiver, de
            la vendre ou de la relâcher dans la nature.
          </p>
        </Card>
      )}

      <SpeciesSafety details={details} scientificName={scientificName} />

      <div className="grid gap-4 sm:grid-cols-2">
        <InfoCard title="☀️ Lumière" text={species.light} estimated={details.lightEstimated} />
        <InfoCard title="💧 Quand arroser" text={species.watering} estimated={details.wateringEstimated} />
      </div>

      <SpeciesSheet details={details} />

      {otherPhotos.length > 0 && (
        <Card className="space-y-3">
          <h2 className="font-heading text-h4 text-cocoa">📷 Autres photos</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {otherPhotos.map((photo) => (
              <figure key={photo.url} className="space-y-1">
                <div className="relative aspect-[4/3] overflow-hidden rounded-button">
                  <Image
                    src={photo.url.replace("/large.", "/medium.")}
                    alt={commonName}
                    fill
                    unoptimized
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <PhotoCredit photo={photo} />
              </figure>
            ))}
          </div>
        </Card>
      )}

      <Card className="space-y-2 text-caption text-cocoa">
        <p>
          <strong>Fiabilité.</strong> « Estimé » : valeur calculée d&apos;après des plantes proches ou le type de plante, à vérifier.
          Aucun botaniste ni toxicologue n&apos;a relu cette fiche.
        </p>
        {details.conservation && <p>{details.conservation}</p>}
        {details.synonyms && (
          <p>
            Anciens noms latins : <em>{details.synonyms.join(", ")}</em>
          </p>
        )}
        {details.sources && (
          <p>
            Sources :{" "}
            {details.sources.map(([publisher, url], index) => (
              <span key={url}>
                {index > 0 && ", "}
                <a href={url} className="underline" target="_blank" rel="noreferrer">
                  {publisher}
                </a>
              </span>
            ))}
          </p>
        )}
      </Card>

      <div className="text-center">
        <Link href="/explore/compare" className="text-small font-semibold text-ivory underline">
          Comparer avec une autre espèce
        </Link>
      </div>
    </div>
  );
}

function InfoCard({ title, text, estimated }: { title: string; text: string; estimated?: boolean }) {
  return (
    <Card>
      <h2 className="font-heading text-h4 text-cocoa">{title}</h2>
      <p className="mt-1 text-small text-cocoa">
        {text}
        {estimated && <Estimated />}
      </p>
    </Card>
  );
}

/** Auteur et licence : obligatoires pour les photos Creative Commons. */
function PhotoCredit({ photo, className }: { photo: CataloguePhoto; className?: string }) {
  return (
    <p className={`break-words text-caption text-cocoa ${className ?? ""}`}>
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
    </p>
  );
}

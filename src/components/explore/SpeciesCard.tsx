import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PLANT_CATEGORIES } from "@/constants/plant-categories";
import { isCataloguePhoto } from "@/lib/images/catalogue-photo";
import type { SpeciesSummary } from "@/server/queries/species";

export function SpeciesCard({ species }: { species: SpeciesSummary }) {
  const { id, commonName, scientificName, category, categories, light, imageUrl } = species;
  return (
    <Link href={`/explore/${id}`} className="block h-full">
      <Card padded={false} className="flex h-full flex-col overflow-hidden" lift>
        <div className="relative aspect-[4/3] shrink-0 bg-ivory">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={commonName}
              fill
              unoptimized={isCataloguePhoto(imageUrl)}
              referrerPolicy="no-referrer"
              className="object-cover"
              sizes="(min-width: 640px) 300px, 50vw"
            />
          ) : (
            <Image
              src={PLANT_CATEGORIES[category].avatarUrl}
              alt=""
              fill
              className="object-contain p-4"
              sizes="(min-width: 640px) 300px, 50vw"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <h3 className="break-words font-heading text-h4 text-cocoa">{commonName}</h3>
          {commonName !== scientificName && <p className="text-caption italic text-cocoa">{scientificName}</p>}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {categories.slice(0, 2).map((value) => (
              <Badge key={value} tone="info" icon={PLANT_CATEGORIES[value].icon}>
                {PLANT_CATEGORIES[value].label}
              </Badge>
            ))}
          </div>
          <p className="mt-auto pt-1 text-caption text-cocoa">☀️ {light}</p>
        </div>
      </Card>
    </Link>
  );
}

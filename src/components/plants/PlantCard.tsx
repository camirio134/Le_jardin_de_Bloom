import Image from "next/image";
import { isCataloguePhoto } from "@/lib/images/catalogue-photo";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

export interface PlantCardProps {
  id: string;
  name: string;
  speciesCommonName?: string | null;
  photoUrl?: string | null;
  locationName?: string | null;
  nextAction?: string | null;
}

/** Carte de la liste "Mes plantes" (section 13). */
export function PlantCard({ id, name, speciesCommonName, photoUrl, locationName, nextAction }: PlantCardProps) {
  return (
    <Link href={`/plants/${id}`} className="block">
      <Card padded={false} className="overflow-hidden" lift>
        <div className="relative aspect-[4/3] bg-peach-light">
          {photoUrl ? (
            <Image src={photoUrl} unoptimized={isCataloguePhoto(photoUrl)} alt={name} fill className="object-cover" sizes="(min-width: 640px) 300px, 50vw" />
          ) : (
            <div className="flex h-full items-center justify-center text-h1" aria-hidden="true">
              🌿
            </div>
          )}
        </div>
        <div className="space-y-1 p-4">
          <h3 className="font-heading text-h4 text-cocoa">{name}</h3>
          {speciesCommonName && <p className="text-caption italic text-cocoa/60">{speciesCommonName}</p>}
          <div className="flex items-center justify-between pt-1 text-caption text-cocoa/70">
            {locationName && <span>📍 {locationName}</span>}
          </div>
          {nextAction && <p className="pt-1 text-caption text-cocoa/70">{nextAction}</p>}
        </div>
      </Card>
    </Link>
  );
}

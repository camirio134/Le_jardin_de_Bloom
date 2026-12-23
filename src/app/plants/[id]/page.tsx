import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { isCataloguePhoto } from "@/lib/images/catalogue-photo";
import type { Metadata } from "next";
import { requireUserId } from "@/lib/auth/session";
import { getPlantById } from "@/server/queries/plants";
import { resolvePhotoUrl } from "@/server/queries/photos";
import { recommendationEngine } from "@/server/services/recommendation-engine";
import { bloomService } from "@/server/services/bloom-service";
import { Tabs } from "@/components/ui/Tabs";
import { Card } from "@/components/ui/Card";
import { EnvironmentCard } from "@/components/plants/EnvironmentCard";
import { LocationEditor } from "@/components/plants/LocationEditor";
import { CareHistory } from "@/components/plants/CareHistory";
import { PlantTimeline, type TimelineEntry } from "@/components/plants/PlantTimeline";
import { PlantPhoto } from "@/components/plants/PlantPhoto";
import { QuickCareActions } from "@/components/plants/QuickCareActions";
import { DeletePlantButton } from "@/components/plants/DeletePlantButton";
import { BloomAdvice } from "@/components/bloom/BloomAdvice";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const userId = await requireUserId();
  const plant = await getPlantById(userId, id);
  return { title: plant?.name ?? "Plante" };
}

export default async function PlantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await requireUserId();
  const plant = await getPlantById(userId, id);

  if (!plant) notFound();

  const photosWithUrls = await Promise.all(
    plant.photos.map(async (photo) => ({ ...photo, url: await resolvePhotoUrl(photo.storageKey) })),
  );
  const heroUrl = photosWithUrls[0]?.url ?? plant.species?.imageUrl ?? null;

  const lastWatering = plant.careActions.find((a) => a.type === "watering");
  const lastWateredDaysAgo = lastWatering
    ? Math.floor((Date.now() - new Date(lastWatering.performedAt).getTime()) / (1000 * 60 * 60 * 24))
    : undefined;

  const recommendation = recommendationEngine.build({
    plantStatus: "unknown", // le site n'évalue pas la santé des plantes
    lastWateredDaysAgo,
    speciesWateringNote: plant.species?.watering,
    indoorOutdoor: plant.location?.indoorOutdoor as "interieur" | "exterieur" | undefined,
  });

  const bloomMessage = await bloomService.getMessage({ plantName: plant.name });

  const timelineEntries: TimelineEntry[] = plant.careActions.map((a) => ({
    id: a.id,
    type: a.type,
    date: a.performedAt,
    note: a.note,
  }));

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-card bg-ivory shadow-soft">
        <div className="relative aspect-[16/9] bg-peach-light">
          {heroUrl ? (
            <Image src={heroUrl} unoptimized={isCataloguePhoto(heroUrl)} alt={plant.name} fill className="object-cover" priority />
          ) : (
            <div className="flex h-full items-center justify-center text-h1" aria-hidden="true">
              🌿
            </div>
          )}
        </div>
        <div className="space-y-2 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-h2 text-cocoa">{plant.name}</h1>
          </div>
          {plant.species && (
            <p className="text-small text-cocoa">
              {plant.species.commonName} · <em>{plant.species.scientificName}</em> ·{" "}
              <Link href={`/explore/${plant.species.id}`} className="font-semibold underline">
                Voir la fiche
              </Link>
            </p>
          )}
          <QuickCareActions plantId={plant.id} />
        </div>
      </div>

      <BloomAdvice recommendation={recommendation} emotion={bloomMessage.emotion} />

      <Tabs
        items={[
          {
            id: "environnement",
            label: "Environnement",
            content: (
              <div className="space-y-4">
                <LocationEditor
                  plantId={plant.id}
                  initial={
                    plant.location
                      ? {
                          name: plant.location.name,
                          room: plant.location.room,
                          indoorOutdoor: plant.location.indoorOutdoor,
                          windowOrientation: plant.location.windowOrientation,
                        }
                      : null
                  }
                />
                {plant.environment && (
                  <EnvironmentCard
                    temperatureC={plant.environment.temperatureC}
                    humidityPct={plant.environment.humidityPct}
                    lightDescription={plant.environment.lightDescription}
                    notes={plant.environment.notes}
                  />
                )}
              </div>
            ),
          },
          {
            id: "historique",
            label: "Historique",
            content: (
              <div className="space-y-4">
                <PlantTimeline entries={timelineEntries} />
                <CareHistory
                  items={plant.careActions.map((a) => ({ id: a.id, type: a.type, performedAt: a.performedAt, note: a.note }))}
                />
              </div>
            ),
          },
          {
            id: "photos",
            label: "Photos",
            content:
              photosWithUrls.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {photosWithUrls.map((photo) => (
                    <PlantPhoto key={photo.id} url={photo.url} alt={plant.name} caption={new Date(photo.takenAt).toLocaleDateString("fr-FR")} />
                  ))}
                </div>
              ) : (
                <Card>
                  <p className="text-small text-cocoa">
                    Aucune photo pour le moment. Tu peux en ajouter une depuis{" "}
                    <Link href="/scanner" className="underline">
                      le Scanner
                    </Link>
                    .
                  </p>
                </Card>
              ),
          },
        ]}
      />

      <div className="flex justify-end">
        <DeletePlantButton plantId={plant.id} plantName={plant.name} />
      </div>
    </div>
  );
}

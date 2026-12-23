import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { countPlants, getVirtualGarden } from "@/server/queries/garden";
import { getTodayReminders } from "@/server/queries/reminders";
import { getWeatherProvider } from "@/lib/weather";
import { bloomService } from "@/server/services/bloom-service";
import { Card } from "@/components/ui/Card";
import { WeatherCard } from "@/components/weather/WeatherCard";
import { ReminderCard } from "@/components/plants/ReminderCard";
import { BloomMessage } from "@/components/bloom/BloomMessage";

export default async function HomePage() {
  const userId = await requireUserId();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  if (!user.onboardedAt) {
    redirect("/onboarding");
  }

  const [plantCount, reminders, virtualGarden] = await Promise.all([
    countPlants(userId),
    getTodayReminders(userId),
    getVirtualGarden(userId),
  ]);

  // Une panne météo ne doit jamais empêcher d'afficher le jardin.
  const weather = user.city
    ? await getWeatherProvider()
        .getWeatherContext({ city: user.city })
        .catch((error: unknown) => {
          console.error("Météo indisponible :", error);
          return null;
        })
    : null;

  const bloomMessage = await bloomService.getMessage({
    plantName: "ton jardin",
    weatherCondition: weather?.current.condition,
  });

  const firstName = user.name?.split(" ")[0] ?? "toi";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-small font-semibold text-ivory">Bonjour {firstName} 👋</p>
        <h1 className="font-heading text-h1 text-ivory">Bienvenue dans ton jardin</h1>
      </header>

      <Link href="/plants" className="block">
        <Card padded className="flex items-center justify-between !py-3">
          <span className="text-body text-cocoa">
            🌿 {plantCount === 0 ? "Aucune plante pour l'instant" : `${plantCount} ${plantCount > 1 ? "plantes" : "plante"} dans ton jardin`}
          </span>
          <span aria-hidden="true">→</span>
        </Card>
      </Link>

      {reminders.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-heading text-h4 text-ivory sm:text-cocoa">Aujourd&apos;hui</h2>
          <div className="space-y-2">
            {reminders.map((reminder) => (
              <ReminderCard
                key={reminder.id}
                message={reminder.message}
                plantId={reminder.plantId}
                plantName={reminder.plant?.name}
              />
            ))}
          </div>
        </section>
      )}

      {weather && <WeatherCard weather={weather} />}
      {!weather && user.city && (
        <Card>
          <p className="text-small text-cocoa">
            La météo de {user.city} est indisponible pour le moment. Vérifie ta ville dans{" "}
            <Link href="/settings" className="underline">
              les paramètres
            </Link>{" "}
            ou reviens un peu plus tard.
          </p>
        </Card>
      )}

      <BloomMessage bloom={{ ...bloomMessage, emotion: "focused" }} />

      {virtualGarden && (
        <Link href="/garden">
          <Card className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-h4 text-cocoa">Ton jardin virtuel</h2>
              <p className="text-small text-cocoa/60">{virtualGarden.items.length} éléments · niveau {virtualGarden.level}</p>
            </div>
            <span aria-hidden="true" className="text-h2">
              🌳
            </span>
          </Card>
        </Link>
      )}
    </div>
  );
}

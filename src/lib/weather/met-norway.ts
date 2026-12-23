import type { WeatherCondition, WeatherContext, WeatherForecastDay } from "@/types";
import { LEGAL } from "@/config/legal";
import { fetchJson } from "./fetch-json";
import type { Place } from "./geocode";

interface Period {
  summary?: { symbol_code?: string };
  details?: { precipitation_amount?: number; air_temperature_max?: number; air_temperature_min?: number };
}

interface Entry {
  time: string;
  data: {
    instant: { details: { air_temperature: number; relative_humidity: number; wind_speed: number } };
    next_1_hours?: Period;
    next_6_hours?: Period;
    next_12_hours?: Period;
  };
}

export interface MetNorwayResponse {
  properties: { timeseries: Entry[] };
}

/** Codes de MET Norway (« lightrainshowers_day », « clearsky_night »…) regroupés en nos conditions. */
export function mapSymbol(symbol: string): WeatherCondition {
  if (symbol.includes("thunder")) return "stormy";
  if (symbol.includes("snow") || symbol.includes("sleet")) return "snowy";
  if (symbol.includes("rain")) return "rainy";
  if (symbol.startsWith("clearsky")) return "sunny";
  if (symbol.startsWith("fair") || symbol.startsWith("partlycloudy")) return "partly_cloudy";
  return "cloudy";
}

/** Date (AAAA-MM-JJ) et heure d'un instant dans le fuseau de la ville. */
function localTime(iso: string | Date, timeZone: string): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

export function toWeatherContext(response: MetNorwayResponse, city: string, timeZone: string, now: Date): WeatherContext {
  const { timeseries } = response.properties;
  // La réponse peut sortir du cache : on prend l'heure en cours, pas la première ligne.
  const current = timeseries.filter((e) => new Date(e.time) <= now).at(-1) ?? timeseries[0];
  if (!current) throw new Error("Prévisions MET Norway vides");

  const days = new Map<string, Array<Entry & { hour: number }>>();
  for (const entry of timeseries) {
    if (entry !== current && new Date(entry.time) < now) continue;
    const { date, hour } = localTime(entry.time, timeZone);
    days.set(date, [...(days.get(date) ?? []), { ...entry, hour }]);
  }

  const today = localTime(now, timeZone).date;
  const rainAmountMm = (days.get(today) ?? []).reduce(
    (sum, e) => sum + ((e.data.next_1_hours ?? e.data.next_6_hours)?.details?.precipitation_amount ?? 0),
    0,
  );

  const forecast: WeatherForecastDay[] = [...days]
    .filter(([date]) => date > today)
    .slice(0, 5)
    .map(([date, entries]) => {
      const temperatures = entries.flatMap((e) => {
        // Une période de 6 h commencée après 18 h déborde sur le lendemain.
        const period = e.hour <= 18 ? e.data.next_6_hours?.details : undefined;
        return [e.data.instant.details.air_temperature, period?.air_temperature_max, period?.air_temperature_min].filter(
          (t): t is number => t !== undefined,
        );
      });
      const closestTo = (hour: number) =>
        [...entries].sort((a, b) => Math.abs(a.hour - hour) - Math.abs(b.hour - hour))[0]!;
      const symbol =
        closestTo(8).data.next_12_hours?.summary?.symbol_code ?? closestTo(12).data.next_6_hours?.summary?.symbol_code ?? "cloudy";
      return {
        date,
        condition: mapSymbol(symbol),
        temperatureMaxC: Math.max(...temperatures),
        temperatureMinC: Math.min(...temperatures),
      };
    });

  const details = current.data.instant.details;
  const symbol = (current.data.next_1_hours ?? current.data.next_6_hours)?.summary?.symbol_code ?? "cloudy";
  return {
    current: {
      city,
      temperatureC: details.air_temperature,
      humidityPct: details.relative_humidity,
      rainAmountMm: Math.round(rainAmountMm * 10) / 10,
      windSpeedKmh: details.wind_speed * 3.6, // m/s → km/h
      condition: mapSymbol(symbol),
      timestamp: now.toISOString(),
    },
    forecast,
    timeZone,
    source: { name: "MET Norway", url: "https://www.met.no/en" },
  };
}

export async function getMetNorwayWeather(city: string, place: Place): Promise<WeatherContext> {
  // Conditions d'utilisation : 4 décimales au plus et un contact dans User-Agent.
  const lat = place.latitude.toFixed(4);
  const lon = place.longitude.toFixed(4);
  const response = await fetchJson<MetNorwayResponse>(
    `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat}&lon=${lon}`,
    1800,
    { "User-Agent": `${LEGAL.siteUrl} ${LEGAL.contactEmail}` },
  );
  return toWeatherContext(response, city, place.timeZone, new Date());
}

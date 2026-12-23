import type { WeatherCondition, WeatherContext, WeatherData, WeatherForecastDay } from "@/types";
import { fetchJson } from "./fetch-json";
import type { Place } from "./geocode";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

interface ForecastResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
    precipitation?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
  };
}

/** Codes WMO (norme utilisée par Open-Meteo) regroupés en nos conditions. */
function mapWeatherCode(code: number): WeatherCondition {
  if (code === 0) return "sunny";
  if (code === 1 || code === 2) return "partly_cloudy";
  if (code === 3 || code === 45 || code === 48) return "cloudy";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rainy";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snowy";
  if ([95, 96, 99].includes(code)) return "stormy";
  return "cloudy";
}

/**
 * Source de secours. Son quota gratuit est compté par adresse IP, partagée
 * avec d'autres sites chez un hébergeur : elle ne peut pas être la principale.
 */
export async function getOpenMeteoWeather(city: string, place: Place): Promise<WeatherContext> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum",
    timezone: "auto",
    forecast_days: "6",
  });
  const data = await fetchJson<ForecastResponse>(`${FORECAST_URL}?${params}`, 1800);

  const current = data.current;
  // Sans température, mieux vaut ne rien afficher qu'un faux 0 °C.
  if (current?.temperature_2m === undefined) throw new Error("Réponse Open-Meteo incomplète");
  const daily = data.daily ?? {};
  const currentWeather: WeatherData = {
    city,
    temperatureC: current.temperature_2m,
    humidityPct: current.relative_humidity_2m ?? 0,
    // Probabilité du jour : Open-Meteo n'en donne pas pour l'instant présent.
    rainProbability: (daily.precipitation_probability_max?.[0] ?? 0) / 100,
    rainAmountMm: daily.precipitation_sum?.[0] ?? current.precipitation ?? 0,
    windSpeedKmh: current.wind_speed_10m ?? 0,
    condition: mapWeatherCode(current.weather_code ?? 0),
    timestamp: new Date().toISOString(),
  };

  // daily.time[0] est aujourd'hui : la prévision commence donc à l'indice 1.
  const forecast: WeatherForecastDay[] = (daily.time ?? []).slice(1).map((date, i) => ({
    date,
    condition: mapWeatherCode(daily.weather_code?.[i + 1] ?? 0),
    temperatureMaxC: daily.temperature_2m_max?.[i + 1] ?? 0,
    temperatureMinC: daily.temperature_2m_min?.[i + 1] ?? 0,
  }));

  return {
    current: currentWeather,
    forecast,
    timeZone: place.timeZone,
    source: { name: "Open-Meteo", url: "https://open-meteo.com/" },
  };
}

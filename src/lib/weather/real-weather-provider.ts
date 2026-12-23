import type { WeatherContext, WeatherData, WeatherForecastDay } from "@/types";
import { geocodeCity } from "./geocode";
import { getMetNorwayWeather } from "./met-norway";
import { getOpenMeteoWeather } from "./open-meteo";
import type { WeatherProvider } from "./types";

/**
 * Météo réelle, sans clé API : MET Norway (institut météorologique
 * norvégien, couverture mondiale), puis Open-Meteo s'il ne répond pas.
 */
export class RealWeatherProvider implements WeatherProvider {
  async getCurrentWeather(input: { city: string }): Promise<WeatherData> {
    return (await this.getWeatherContext(input)).current;
  }

  async getForecast(input: { city: string; days?: number }): Promise<WeatherForecastDay[]> {
    return (await this.getWeatherContext(input)).forecast.slice(0, input.days ?? 5);
  }

  async getWeatherContext({ city }: { city: string }): Promise<WeatherContext> {
    const place = await geocodeCity(city);
    try {
      return await getMetNorwayWeather(city, place);
    } catch (error) {
      console.error("Météo MET Norway indisponible, passage à Open-Meteo :", error);
      return getOpenMeteoWeather(city, place);
    }
  }
}

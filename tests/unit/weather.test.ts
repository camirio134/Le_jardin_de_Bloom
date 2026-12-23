import { afterEach, describe, expect, it, vi } from "vitest";
import { geocodeCity, parseCity } from "@/lib/weather/geocode";
import { mapSymbol, toWeatherContext, type MetNorwayResponse } from "@/lib/weather/met-norway";
import { RealWeatherProvider } from "@/lib/weather/real-weather-provider";

function entry(time: string, temperature: number, symbol: string, rain = 0) {
  const period = { summary: { symbol_code: symbol }, details: { precipitation_amount: rain } };
  return {
    time,
    data: {
      instant: { details: { air_temperature: temperature, relative_humidity: 80, wind_speed: 5 } },
      next_1_hours: period,
      next_6_hours: period,
      next_12_hours: period,
    },
  };
}

const response: MetNorwayResponse = {
  properties: {
    timeseries: [
      entry("2026-12-23T09:00:00Z", 5, "fog", 1),
      entry("2026-12-23T10:00:00Z", 7.2, "lightrain", 0.4),
      entry("2026-12-23T11:00:00Z", 7.7, "cloudy", 0.1),
      entry("2026-12-23T23:00:00Z", 3, "clearsky_night"), // 0 h le 24 à Paris
      entry("2026-12-24T07:00:00Z", 6, "partlycloudy_day"),
      entry("2026-12-24T14:00:00Z", 10.6, "cloudy"),
    ],
  },
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

describe("Météo MET Norway", () => {
  it("prend l'heure en cours et la pluie restante de la journée", () => {
    const { current } = toWeatherContext(response, "Paris (75)", "Europe/Paris", new Date("2026-12-23T10:40:00Z"));
    expect(current.temperatureC).toBe(7.2);
    expect(current.condition).toBe("rainy");
    expect(current.windSpeedKmh).toBe(18);
    expect(current.rainAmountMm).toBe(0.5);
  });

  it("regroupe les prévisions selon le fuseau de la ville", () => {
    const { forecast } = toWeatherContext(response, "Paris (75)", "Europe/Paris", new Date("2026-12-23T10:40:00Z"));
    expect(forecast).toEqual([{ date: "2026-12-24", condition: "partly_cloudy", temperatureMaxC: 10.6, temperatureMinC: 3 }]);
  });

  it("traduit les symboles", () => {
    expect(mapSymbol("clearsky_day")).toBe("sunny");
    expect(mapSymbol("rainandthunder")).toBe("stormy");
    expect(mapSymbol("lightsnowshowers_day")).toBe("snowy");
    expect(mapSymbol("fog")).toBe("cloudy");
  });
});

describe("Position de la ville", () => {
  it("sépare le département du nom", () => {
    expect(parseCity("Saint-Denis (93)")).toEqual({ name: "Saint-Denis", department: "93" });
    expect(parseCity("Ajaccio (2A)")).toEqual({ name: "Ajaccio", department: "2A" });
    expect(parseCity("Lyon")).toEqual({ name: "Lyon" });
  });

  it("ne remplace pas une ville étrangère par une commune au nom proche", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json([{ nom: "Bruxerolles", centre: { coordinates: [0, 0] } }]))
      .mockResolvedValueOnce(json({ results: [{ latitude: 50.85, longitude: 4.35, timezone: "Europe/Brussels" }] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await geocodeCity("Bruxelles")).toEqual({ latitude: 50.85, longitude: 4.35, timeZone: "Europe/Brussels" });
  });
});

describe("Source de secours", () => {
  it("utilise Open-Meteo quand MET Norway ne répond pas", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("geo.api.gouv.fr")) return json([{ nom: "Lyon", codeDepartement: "69", centre: { coordinates: [4.8, 45.7] } }]);
        if (url.includes("api.met.no")) return json({}, 503);
        return json({ current: { temperature_2m: 12, weather_code: 0 }, daily: { time: ["2026-12-23"] } });
      }),
    );
    const weather = await new RealWeatherProvider().getWeatherContext({ city: "Lyon (69)" });
    expect(weather.source?.name).toBe("Open-Meteo");
    expect(weather.current.temperatureC).toBe(12);
  });
});

import { fetchJson } from "./fetch-json";

export interface Place {
  latitude: number;
  longitude: number;
  timeZone: string;
}

interface Commune {
  nom: string;
  codeDepartement?: string;
  centre?: { coordinates: [number, number] };
}

interface OpenMeteoPlaces {
  results?: Array<{ latitude: number; longitude: number; timezone?: string }>;
}

const OVERSEAS_TIME_ZONES: Record<string, string> = {
  "971": "America/Guadeloupe",
  "972": "America/Martinique",
  "973": "America/Cayenne",
  "974": "Indian/Reunion",
  "975": "America/Miquelon",
  "976": "Indian/Mayotte",
  "977": "America/St_Barthelemy",
  "978": "America/Marigot",
  "987": "Pacific/Tahiti",
  "988": "Pacific/Noumea",
};

/** Sépare « Saint-Denis (93) » en nom et département. */
export function parseCity(city: string): { name: string; department?: string } {
  const match = city.trim().match(/^(.*?)\s*\((\d{2,3}|2[AB])\)$/i);
  return match ? { name: match[1]!, department: match[2]!.toUpperCase() } : { name: city.trim() };
}

function normalize(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Position d'une ville. Les communes françaises viennent du service officiel
 * de l'État (le même que la saisie de ville) : le département évite de
 * confondre deux communes homonymes. Les autres villes passent par Open-Meteo.
 */
export async function geocodeCity(city: string): Promise<Place> {
  const { name, department } = parseCity(city);

  try {
    const params = new URLSearchParams({ nom: name, boost: "population", limit: "5", fields: "nom,codeDepartement,centre" });
    if (department) params.set("codeDepartement", department);
    const communes = await fetchJson<Commune[]>(`https://geo.api.gouv.fr/communes?${params}`, 86_400);
    const commune = communes.find((c) => normalize(c.nom) === normalize(name) && c.centre);
    if (commune?.centre) {
      const [longitude, latitude] = commune.centre.coordinates;
      return { latitude, longitude, timeZone: OVERSEAS_TIME_ZONES[commune.codeDepartement ?? ""] ?? "Europe/Paris" };
    }
  } catch {
    // service indisponible : on tente le géocodage mondial
  }

  const params = new URLSearchParams({ name, count: "1", language: "fr", format: "json" });
  const data = await fetchJson<OpenMeteoPlaces>(`https://geocoding-api.open-meteo.com/v1/search?${params}`, 86_400);
  const place = data.results?.[0];
  if (!place) throw new Error("Ville introuvable pour la météo");
  return { latitude: place.latitude, longitude: place.longitude, timeZone: place.timezone ?? "Europe/Paris" };
}

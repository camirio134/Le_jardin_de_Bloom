/** Une ligne de fiche : [libellé, texte, valeur estimée ?]. */
export type SheetLine = [label: string, text: string, estimated: boolean];

export type ToxicitySubject = "human" | "dogs" | "cats" | "horses";

export interface ToxicityInfo {
  /** « unknown » ne veut jamais dire « sans danger ». */
  state: "toxic" | "notReported" | "unknown";
  level?: string;
  parts?: string;
  symptoms?: string;
  contact?: string;
  precautions?: string;
  /** Avis donné pour tout le genre, pas pour l'espèce précise. */
  genusLevel?: boolean;
  /** Avis inconnu, mais une plante du même genre est toxique. */
  genusWarning?: boolean;
}

export interface HealthProblem {
  name: string;
  symptoms: string;
  treatment: string;
  /** Signalé sur des plantes proches, pas sur cette espèce. */
  nearby: boolean;
}

export interface CataloguePhoto {
  url: string;
  page: string;
  author: string;
  license: string;
  licenseUrl: string | null;
}

/** Contenu de PlantSpecies.details, écrit par scripts/catalogue/build_catalogue.py. */
export interface SpeciesDetails {
  otherNames?: string[];
  genusName?: string;
  description?: string;
  lifeCycle?: string;
  synonyms?: string[];
  lightEstimated?: boolean;
  wateringEstimated?: boolean;
  care?: SheetLine[];
  calendar?: SheetLine[];
  signs?: SheetLine[];
  appearance?: SheetLine[];
  toxicity: Record<ToxicitySubject, ToxicityInfo>;
  edible?: Array<{ part: string; conditions: string | null }>;
  diseases?: HealthProblem[];
  pests?: HealthProblem[];
  lookalikes?: Array<{ name: string; id: string | null; difference: string | null; toxicRisk: string | null }>;
  euInvasive?: boolean;
  conservation?: string;
  photos?: CataloguePhoto[];
  sources?: Array<[publisher: string, url: string]>;
}

import config from "@/config/scanner-ia.json";

export interface PlantGuess {
  speciesId: string;
  /** 0 à 1. */
  confidence: number;
}

export interface ScanResult {
  /** Faux quand l'IA doute, ou pense voir autre chose qu'une plante connue. */
  recognized: boolean;
  /** Les trois plantes les plus probables, vide si `recognized` est faux. */
  guesses: PlantGuess[];
}

/** Plantes que l'IA a apprises. */
export const KNOWN_SPECIES_IDS = config.plantes.filter((id): id is string => id !== null);

export function interpret(probabilities: ArrayLike<number>): ScanResult {
  const ranked = config.plantes
    .map((speciesId, index) => ({ speciesId, confidence: probabilities[index] ?? 0 }))
    .sort((a, b) => b.confidence - a.confidence);
  const best = ranked[0]!;
  if (best.speciesId === null || !(best.confidence >= config.seuil)) return { recognized: false, guesses: [] };
  return {
    recognized: true,
    guesses: ranked.filter((guess): guess is PlantGuess => guess.speciesId !== null).slice(0, 3),
  };
}

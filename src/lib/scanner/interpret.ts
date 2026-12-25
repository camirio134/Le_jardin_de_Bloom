import config from "@/config/scanner-ia.json";

export interface PlantGuess {
  speciesId: string;
  /** 0 à 1. */
  confidence: number;
}

export interface ScanResult {
  /** Faux quand l'IA doute, ou pense voir autre chose qu'une plante qu'elle connaît bien. */
  recognized: boolean;
  /** Les trois plantes les plus probables, vide si `recognized` est faux. */
  guesses: PlantGuess[];
}

/** Plantes que l'IA reconnaît assez bien pour les nommer. */
export const KNOWN_SPECIES_IDS: string[] = config.fiables;

const reliable = new Set(KNOWN_SPECIES_IDS);

/** Moyenne des réponses données pour plusieurs cadrages d'une même photo. */
export function average(answers: ArrayLike<number>[]): number[] {
  return Array.from(answers[0]!, (_, i) => answers.reduce((sum, answer) => sum + answer[i]!, 0) / answers.length);
}

export function interpret(probabilities: ArrayLike<number>): ScanResult {
  const ranked = (config.plantes as Array<string | null>)
    .map((speciesId, index) => ({ speciesId, confidence: probabilities[index] ?? 0 }))
    .sort((a, b) => b.confidence - a.confidence);
  const best = ranked[0]!;
  if (best.speciesId === null || !reliable.has(best.speciesId) || !(best.confidence >= config.seuil)) {
    return { recognized: false, guesses: [] };
  }
  return {
    recognized: true,
    guesses: ranked.filter((guess): guess is PlantGuess => guess.speciesId !== null).slice(0, 3),
  };
}

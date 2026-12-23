/** Même normalisation que `fold` dans scripts/catalogue/build_catalogue.py : sans accent, minuscules. */
export function normalizeName(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const STOP_WORDS = new Set(["a", "au", "aux", "avec", "d", "de", "des", "du", "en", "et", "l", "la", "le", "les", "pour", "un", "une"]);

/** Mots utiles d'une recherche par nom ; « roses » trouve aussi « rose ». */
export function searchTokens(query: string): string[] {
  return normalizeName(query)
    .split(" ")
    .filter((word) => word && !STOP_WORDS.has(word))
    .map((word) => (word.length > 4 ? word.replace(/[sx]$/, "") : word));
}

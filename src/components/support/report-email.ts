export const REPORT_TOPICS = [
  "Bug ou page qui ne marche pas",
  "Connexion ou compte",
  "Photo ou Scanner",
  "Météo",
  "Information fausse sur une plante",
  "Autre",
] as const;

export interface Report {
  topic: string;
  description: string;
  browser: string;
}

export function buildReportBody({ description, browser }: Report): string {
  return `${description.trim()}\n\n---\nAppareil : ${browser}`;
}

/** Lien qui ouvre la messagerie avec le signalement déjà rédigé. */
export function buildReportMailto(contactEmail: string, report: Report): string {
  const subject = `[Le Jardin de Bloom] ${report.topic}`;
  // encodeURIComponent et non URLSearchParams : ce dernier écrirait « + » à la place des espaces.
  return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildReportBody(report))}`;
}

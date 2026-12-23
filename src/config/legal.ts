/**
 * Informations légales affichées dans /confidentialite et /mentions-legales.
 * À mettre à jour si le responsable, l'hébergeur ou les régions changent.
 */
export const LEGAL = {
  /** Personne responsable des données (article 13 du RGPD). */
  controllerName: "Camille",
  /** Adresse à laquelle les utilisateurs exercent leurs droits. */
  contactEmail: "bardocamillerio@gmail.com",
  siteUrl: "https://le-jardin-de-bloom.vercel.app",
  lastUpdated: "23 décembre 2026",
  /** Âge à partir duquel un mineur consent seul en France (loi Informatique et Libertés, art. 45). */
  minimumAge: 15,
  host: {
    name: "Vercel Inc.",
    address: "440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis",
    website: "https://vercel.com",
  },
} as const;

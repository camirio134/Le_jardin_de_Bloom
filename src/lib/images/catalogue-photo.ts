/**
 * Les photos du catalogue sont chargées directement chez iNaturalist ou
 * Wikimedia : les 8 700 images dépasseraient le quota d'optimisation de Vercel.
 */
export function isCataloguePhoto(url: string): boolean {
  return /^https:\/\/(inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|upload\.wikimedia\.org)\//.test(url);
}

import sharp from "sharp";
import { AppError } from "@/lib/errors";

/**
 * Ré-encode la photo sans ses métadonnées (position GPS, modèle de
 * téléphone, date…). Un smartphone inscrit souvent les coordonnées du
 * domicile dans le fichier : elles ne doivent être ni stockées, ni
 * transmises à un service d'analyse.
 *
 * `rotate()` applique d'abord l'orientation EXIF, sinon la photo
 * apparaîtrait couchée une fois cette information retirée. sharp ne recopie
 * aucune métadonnée dans le fichier produit par défaut.
 */
export async function sanitizeImage(input: Buffer, mimeType: string): Promise<Buffer> {
  try {
    const image = sharp(input).rotate();
    if (mimeType === "image/png") return await image.png().toBuffer();
    if (mimeType === "image/webp") return await image.webp({ quality: 88 }).toBuffer();
    return await image.jpeg({ quality: 88 }).toBuffer();
  } catch (error) {
    throw new AppError(String(error), "Cette photo est illisible. Essaie avec une autre image. 🐰");
  }
}

const AVATAR_SIZE_PX = 512;

/** Photo de profil : carré centré, réduit et sans métadonnées. */
export async function createAvatar(input: Buffer): Promise<Buffer> {
  try {
    return await sharp(input).rotate().resize(AVATAR_SIZE_PX, AVATAR_SIZE_PX, { fit: "cover" }).webp({ quality: 85 }).toBuffer();
  } catch (error) {
    throw new AppError(String(error), "Cette photo est illisible. Essaie avec une autre image. 🐰");
  }
}

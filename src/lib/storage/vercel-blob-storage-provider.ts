import { randomUUID } from "node:crypto";
import path from "node:path";
import { put, del } from "@vercel/blob";
import type { StorageProvider } from "./types";

/**
 * Stockage de production basé sur Vercel Blob. Aucune inscription tierce :
 * il suffit d'activer un "Blob store" dans l'onglet Storage du projet
 * Vercel, qui injecte automatiquement BLOB_READ_WRITE_TOKEN. Contrairement
 * au mock (écriture disque locale), fonctionne sur le système de fichiers
 * en lecture seule des fonctions serverless Vercel.
 *
 * Les URLs Vercel Blob sont publiques mais non énumérables (suffixe
 * aléatoire), donc `key` stocke directement l'URL complète et
 * `getSignedUrl` la retourne telle quelle plutôt que de générer une vraie
 * signature temporaire (Vercel Blob ne propose pas d'URLs privées côté
 * plan gratuit/hobby).
 */
export class VercelBlobStorageProvider implements StorageProvider {
  async upload({
    buffer,
    fileName,
    mimeType,
    ownerId,
  }: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    ownerId: string;
  }): Promise<{ key: string }> {
    const ext = path.extname(fileName) || ".jpg";
    const pathname = `${ownerId}/${randomUUID()}${ext}`;
    const blob = await put(pathname, buffer, {
      access: "public",
      contentType: mimeType,
      addRandomSuffix: false,
      // Par défaut 1 mois : une photo supprimée resterait lisible dans les
      // caches. Une heure suffit et respecte le droit à l'effacement.
      cacheControlMaxAge: 60 * 60,
    });
    return { key: blob.url };
  }

  async getSignedUrl(key: string): Promise<string> {
    if (key.startsWith("demo:")) {
      return key.slice("demo:".length);
    }
    return key;
  }

  async delete(key: string): Promise<void> {
    if (key.startsWith("demo:")) return;
    // del() ne lève pas d'erreur si le fichier est déjà absent. Une vraie panne
    // doit remonter : sinon on annoncerait effacée une photo encore en ligne.
    await del(key);
  }
}

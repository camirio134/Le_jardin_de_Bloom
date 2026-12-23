/**
 * Réduit une photo dans le navigateur : une photo de téléphone dépasse souvent
 * la taille acceptée par l'hébergeur, et l'image d'origine n'a pas à partir.
 */
export async function shrinkImage(file: File, shortSidePx: number): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, shortSidePx / Math.min(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("Conversion impossible");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

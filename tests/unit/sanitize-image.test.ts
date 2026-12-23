// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { sanitizeImage } from "@/lib/images/sanitize-image";

async function photoWithGps() {
  return sharp({ create: { width: 60, height: 40, channels: 3, background: "#33aa77" } })
    .withExif({
      IFD0: { Make: "PhoneX" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "48/1 51/1 24/1", GPSLongitudeRef: "E", GPSLongitude: "2/1 21/1 7/1" },
    })
    .jpeg()
    .toBuffer();
}

describe("sanitizeImage", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("retire la position GPS et les métadonnées (%s)", async (type) => {
    const original = await photoWithGps();
    expect((await sharp(original).metadata()).exif).toBeDefined();

    const metadata = await sharp(await sanitizeImage(original, type)).metadata();
    expect(metadata.exif).toBeUndefined();
    expect(metadata.format).toBe(type.replace("image/", ""));
  });

  it("applique l'orientation avant de la retirer", async () => {
    const rotated = await sharp(await photoWithGps()).withMetadata({ orientation: 6 }).toBuffer();
    const metadata = await sharp(await sanitizeImage(rotated, "image/jpeg")).metadata();
    expect([metadata.width, metadata.height]).toEqual([40, 60]);
  });

  it("refuse un fichier illisible", async () => {
    await expect(sanitizeImage(Buffer.from("pas une image"), "image/jpeg")).rejects.toThrow();
  });
});

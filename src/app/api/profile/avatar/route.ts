import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { toFriendlyMessage } from "@/lib/errors";
import { createAvatar } from "@/lib/images/sanitize-image";
import { getStorageProvider } from "@/lib/storage";
import { validateImageFile } from "@/lib/validation/upload";

/** Remplace la photo de profil, puis supprime l'ancien fichier. */
async function replaceAvatar(userId: string, avatarKey: string | null): Promise<void> {
  const { avatarKey: previous } = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { avatarKey: true } });
  // Retrait : le fichier part d'abord, pour ne pas annoncer effacée une photo encore en ligne.
  if (previous && !avatarKey) await getStorageProvider().delete(previous);
  await prisma.user.update({ where: { id: userId }, data: { avatarKey } });
  if (previous && avatarKey) await getStorageProvider().delete(previous);
  revalidatePath("/", "layout");
}

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Aucune photo reçue." }, { status: 400 });
    const validation = validateImageFile(file);
    if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });

    const buffer = await createAvatar(Buffer.from(await file.arrayBuffer()));
    const { key } = await getStorageProvider().upload({ buffer, fileName: "avatar.webp", mimeType: "image/webp", ownerId: userId });
    await replaceAvatar(userId, key);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: toFriendlyMessage(error) }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await replaceAvatar(await requireUserId(), null);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: toFriendlyMessage(error) }, { status: 500 });
  }
}

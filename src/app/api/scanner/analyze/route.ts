import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth/session";
import { getVisionProvider } from "@/lib/ai";
import { bloomService } from "@/server/services/bloom-service";
import { sanitizeImage } from "@/lib/images/sanitize-image";
import { validateImageFile } from "@/lib/validation/upload";
import { toFriendlyMessage } from "@/lib/errors";

// Au-delà de la limite par défaut (10s sur le plan Hobby) : le fournisseur
// IA retente automatiquement en cas de surcharge temporaire (ex. 503 "high
// demand" sur le palier gratuit de Gemini), ce qui peut dépasser 10s.
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    await requireUserId();

    const formData = await request.formData();
    const file = formData.get("file");
    const plantName = (formData.get("plantName") as string | null) ?? "cette plante";
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Aucune photo reçue." }, { status: 400 });
    }

    const validation = validateImageFile(file);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const imageBase64 = (await sanitizeImage(Buffer.from(await file.arrayBuffer()), file.type)).toString("base64");
    const health = await getVisionProvider().analyzePlantHealth({ imageBase64, mimeType: file.type });

    const needsQuestions = health.confidence < 0.65;
    const questions = needsQuestions
      ? await bloomService.getDiagnosisQuestions({ plantName, observations: health.flags })
      : [];
    const recommendation = await bloomService.getRecommendation({ plantName, observations: health.flags });
    const bloomMessage = await bloomService.getMessage({ plantName, observations: health.flags });

    return NextResponse.json({ health, questions, recommendation, bloomMessage });
  } catch (error) {
    return NextResponse.json({ error: toFriendlyMessage(error) }, { status: 500 });
  }
}

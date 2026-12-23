"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

const UPLOAD_SIZE_PX = 1024;

/**
 * Réduit la photo dans le navigateur : une photo de téléphone dépasse souvent
 * la taille acceptée par l'hébergeur, et l'image d'origine n'a pas à partir.
 */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, UPLOAD_SIZE_PX / Math.min(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("Conversion impossible");
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

export function AvatarEditor({ name, imageUrl }: { name: string; imageUrl?: string }) {
  const router = useRouter();
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);

  async function send(request: () => Promise<Response>, message: string) {
    setPending(true);
    try {
      const response = await request();
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error);
      showToast(message, "success");
      router.refresh();
    } catch (error) {
      const serverMessage = error instanceof Error && error.message.includes(" ") ? error.message : null;
      showToast(serverMessage ?? "Cette photo n'a pas pu être enregistrée. Essaie avec une autre image.", "error");
    } finally {
      setPending(false);
    }
  }

  function handleSelect(file: File) {
    void send(async () => {
      let small: File;
      try {
        small = await shrink(file);
      } catch {
        throw new Error("Cette image est illisible. Choisis une photo JPEG, PNG ou WEBP.");
      }
      const form = new FormData();
      form.append("file", small);
      return fetch("/api/profile/avatar", { method: "POST", body: form });
    }, "Photo de profil enregistrée 🌿");
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Avatar name={name} imageUrl={imageUrl} size="xl" />
      <div className="flex flex-col items-start gap-1">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          aria-label="Choisir une photo de profil"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = ""; // permet de rechoisir le même fichier
            if (file) handleSelect(file);
          }}
        />
        <Button variant="secondary" size="sm" disabled={pending} onClick={() => inputRef.current?.click()}>
          {pending ? "Un instant…" : imageUrl ? "Changer la photo" : "Ajouter une photo"}
        </Button>
        {imageUrl && (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => void send(() => fetch("/api/profile/avatar", { method: "DELETE" }), "Photo de profil supprimée")}
          >
            Supprimer la photo
          </Button>
        )}
      </div>
    </div>
  );
}

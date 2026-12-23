"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { shrinkImage } from "@/lib/images/shrink-image";

const UPLOAD_SIZE_PX = 1024;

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
        small = await shrinkImage(file, UPLOAD_SIZE_PX);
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

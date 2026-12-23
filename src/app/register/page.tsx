"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { LEGAL } from "@/config/legal";
import { registerAction, type ActionResult } from "@/server/actions/auth-actions";

const initialState: ActionResult = { success: false };

export default function RegisterPage() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(registerAction, initialState);

  useEffect(() => {
    if (state.success) {
      router.push("/onboarding");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <AuthShell
      title="Rejoins Le Jardin de Bloom"
      subtitle="Petite plante, grande aventure !"
      bloomEmotion="excited"
      footer={
        <>
          Déjà un compte ?{" "}
          <Link href="/login" className="font-semibold underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form action={formAction} className="space-y-4">
        <Input label="Prénom" name="name" autoComplete="given-name" required />
        <Input label="Email" name="email" type="email" autoComplete="email" required />
        <Input
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          pattern="(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{12,}"
          title="12 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial"
          hint="12 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial"
          required
        />
        <label className="flex items-start gap-2 text-small text-cocoa">
          <input type="checkbox" name="ageConfirmed" required className="mt-1 h-4 w-4 shrink-0 accent-leaf" />
          <span>J&apos;ai au moins {LEGAL.minimumAge} ans.</span>
        </label>
        <p className="text-caption text-cocoa/70">
          Tes données servent uniquement à faire fonctionner ton jardin. Tu peux les récupérer ou les supprimer à tout moment :
          voir la{" "}
          <Link href="/confidentialite" className="underline">
            politique de confidentialité
          </Link>
          .
        </p>
        {state.error && <p className="text-small text-coral">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Création…" : "Créer mon compte"}
        </Button>
      </form>
    </AuthShell>
  );
}

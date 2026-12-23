import Link from "next/link";
import { cn } from "@/lib/utils";

/** Liens légaux, présents sur chaque page de collecte et dans les paramètres. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Informations légales et aide" className={cn("flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption", className)}>
      <Link href="/confidentialite" className="underline">
        Politique de confidentialité
      </Link>
      <Link href="/mentions-legales" className="underline">
        Mentions légales
      </Link>
      <Link href="/signaler" className="underline">
        Signaler un problème
      </Link>
    </nav>
  );
}

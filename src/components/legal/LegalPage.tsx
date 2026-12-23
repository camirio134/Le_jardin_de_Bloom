import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUserId } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

/** Mise en page commune aux textes légaux, lisibles avec ou sans compte. */
export async function LegalPage({
  title,
  updated,
  backHref = "/settings/privacy",
  children,
}: {
  title: string;
  updated?: string;
  /** Page de retour pour une personne connectée. */
  backHref?: string;
  children: ReactNode;
}) {
  const isLoggedIn = Boolean(await getCurrentUserId());
  return (
    <div className={cn(!isLoggedIn && "min-h-dvh bg-taupe px-4 py-10")}>
      <article className="mx-auto max-w-3xl space-y-6 rounded-card bg-ivory p-6 text-body text-cocoa shadow-lift sm:p-8">
        <header>
          <Link href={isLoggedIn ? backHref : "/login"} className="text-small underline">
            ← Retour
          </Link>
          <h1 className="mt-3 font-heading text-h2 font-bold">{title}</h1>
          {updated && <p className="mt-1 text-caption text-cocoa/70">Dernière mise à jour : {updated}</p>}
        </header>
        {children}
      </article>
    </div>
  );
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="space-y-2">
      <h2 className="font-heading text-h4 font-bold">{title}</h2>
      {children}
    </section>
  );
}

import Link from "next/link";
import { cn } from "@/lib/utils";

const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

/** Accès direct à une lettre du catalogue, classé de A à Z. */
export function LetterNav({ active, buildHref }: { active?: string; buildHref: (letter: string | null) => string }) {
  const linkClass = (selected: boolean) =>
    cn(
      "flex h-9 min-w-9 items-center justify-center rounded-pill px-2 text-small font-semibold",
      selected ? "bg-sage text-ivory" : "bg-ivory text-cocoa",
    );
  return (
    <nav aria-label="Classement alphabétique" className="flex flex-wrap gap-1.5">
      <Link href={buildHref(null)} className={linkClass(!active)} aria-current={!active || undefined}>
        Tout
      </Link>
      {LETTERS.map((letter) => (
        <Link key={letter} href={buildHref(letter)} className={linkClass(letter === active)} aria-current={letter === active || undefined}>
          {letter.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}

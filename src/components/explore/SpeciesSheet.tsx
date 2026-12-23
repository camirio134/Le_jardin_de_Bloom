import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { SheetLine, SpeciesDetails } from "@/types/species";

/** Présentes dans les données, mais volontairement absentes de la fiche. */
const HIDDEN_CARE_LINES = new Set(["Froid", "Hauteur adulte", "Largeur adulte", "Croissance"]);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="space-y-3">
      <h2 className="font-heading text-h4 text-cocoa">{title}</h2>
      {children}
    </Card>
  );
}

function Lines({ lines }: { lines: SheetLine[] }) {
  return (
    <dl className="space-y-2 text-small text-cocoa">
      {lines.map(([label, text]) => (
        <div key={label} className="sm:flex sm:gap-3">
          <dt className="font-semibold sm:w-44 sm:shrink-0">{label}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Entretien et calendrier. Les valeurs estimées et les sources sont expliquées
 * dans les mentions légales, pas ici.
 */
export function SpeciesSheet({ details }: { details: SpeciesDetails }) {
  const care = details.care?.filter(([label]) => !HIDDEN_CARE_LINES.has(label)) ?? [];
  return (
    <>
      {care.length > 0 && (
        <Section title="🌱 Entretien">
          <Lines lines={care} />
        </Section>
      )}
      {details.calendar && (
        <Section title="📅 Calendrier">
          <Lines lines={details.calendar} />
        </Section>
      )}
    </>
  );
}

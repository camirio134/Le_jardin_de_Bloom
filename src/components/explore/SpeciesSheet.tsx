import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { HealthProblem, SheetLine, SpeciesDetails } from "@/types/species";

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
      {lines.map(([label, text, estimated]) => (
        <div key={label} className="sm:flex sm:gap-3">
          <dt className="font-semibold sm:w-44 sm:shrink-0">{label}</dt>
          <dd>
            {text}
            {estimated && <Estimated />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Estimated() {
  return <span className="whitespace-nowrap text-caption italic"> (estimé)</span>;
}

function Problems({ problems }: { problems: HealthProblem[] }) {
  return (
    <ul className="space-y-3 text-small text-cocoa">
      {problems.map((problem) => (
        <li key={problem.name}>
          <p className="font-semibold">{problem.name}</p>
          <p>Signes : {problem.symptoms}.</p>
          <p>Que faire : {problem.treatment}.</p>
          {problem.nearby && <p className="text-caption italic">Signalé sur des plantes proches.</p>}
        </li>
      ))}
    </ul>
  );
}

/** Corps de la fiche ; les parties sans information ne s'affichent pas. */
export function SpeciesSheet({ details }: { details: SpeciesDetails }) {
  return (
    <>
      {details.care && (
        <Section title="🌱 Entretien">
          <Lines lines={details.care} />
        </Section>
      )}
      {details.calendar && (
        <Section title="📅 Calendrier">
          <Lines lines={details.calendar} />
          <p className="text-caption text-cocoa">Mois donnés pour l&apos;hémisphère nord.</p>
        </Section>
      )}
      {details.signs && (
        <Section title="🔎 Signes à surveiller">
          <Lines lines={details.signs} />
        </Section>
      )}
      {(details.diseases || details.pests) && (
        <Section title="🐛 Maladies et parasites possibles">
          <Problems problems={[...(details.diseases ?? []), ...(details.pests ?? [])]} />
        </Section>
      )}
      {details.appearance && (
        <Section title="🌿 Reconnaître la plante">
          <Lines lines={details.appearance} />
        </Section>
      )}
      {details.lookalikes && (
        <Section title="👯 À ne pas confondre">
          <ul className="space-y-3 text-small text-cocoa">
            {details.lookalikes.map((other) => (
              <li key={other.name}>
                <p className="font-semibold italic">
                  {other.id ? (
                    <Link href={`/explore/${other.id}`} className="underline">
                      {other.name}
                    </Link>
                  ) : (
                    other.name
                  )}
                </p>
                {other.difference && <p>{other.difference}</p>}
                {other.toxicRisk && <p>⚠️ Risque en cas de confusion : {other.toxicRisk}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

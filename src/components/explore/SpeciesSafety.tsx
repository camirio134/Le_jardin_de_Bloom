import { Card } from "@/components/ui/Card";
import type { SpeciesDetails, ToxicityInfo, ToxicitySubject } from "@/types/species";

const SUBJECTS: Array<{ key: ToxicitySubject; label: string }> = [
  { key: "human", label: "Humain" },
  { key: "dogs", label: "Chien" },
  { key: "cats", label: "Chat" },
  { key: "horses", label: "Cheval" },
];

const STATES: Record<ToxicityInfo["state"], string> = {
  toxic: "⚠️ Toxique",
  notReported: "Non signalée toxique",
  unknown: "❔ Non renseigné",
};

function describe(info: ToxicityInfo, genus: string): string[] {
  if (info.state === "unknown") {
    return info.genusWarning ? [`Prudence : une autre plante du genre ${genus} est toxique.`] : [];
  }
  return [
    info.level && `Gravité ${info.level}.`,
    info.parts && `Parties concernées : ${info.parts}.`,
    info.symptoms && `Effets : ${info.symptoms}.`,
    info.contact && `Contact : ${info.contact}.`,
    info.precautions && `${info.precautions}.`,
    info.genusLevel && `Avis donné pour tout le genre ${genus}.`,
  ].filter((text): text is string => Boolean(text));
}

/** Toujours avant l'entretien : un danger se lit en premier. */
export function SpeciesSafety({ details, scientificName }: { details: SpeciesDetails; scientificName: string }) {
  const genus = scientificName.split(" ")[0] ?? scientificName;
  return (
    <Card className="space-y-3">
      <h2 className="font-heading text-h4 text-cocoa">🛡️ Sécurité</h2>
      <dl className="space-y-3 text-small text-cocoa">
        {SUBJECTS.map(({ key, label }) => {
          const info = details.toxicity[key];
          return (
            <div key={key}>
              <dt className="font-semibold">
                {label} : {STATES[info.state]}
              </dt>
              <dd>{describe(info, genus).join(" ")}</dd>
            </div>
          );
        })}
        {details.edible?.map((edible) => (
          <div key={edible.part}>
            <dt className="font-semibold">Partie consommable citée : {edible.part}</dt>
            <dd>{edible.conditions}.</dd>
          </div>
        ))}
      </dl>
      <p className="text-caption text-cocoa">
        « Non renseigné » ne veut pas dire sans danger. Ne mange jamais une plante en te fiant seulement à ce site. Si une personne en
        a avalé ou se sent mal : appelle tout de suite le 15, le 112 ou un centre antipoison. Pour un animal, appelle un vétérinaire.
      </p>
    </Card>
  );
}

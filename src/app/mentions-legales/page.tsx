import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { LEGAL } from "@/config/legal";
import { PLANT_SOURCES } from "@/config/plant-sources";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <LegalSection title="Éditeur">
        <p>
          {SITE_CONFIG.name} est édité à titre non professionnel par {LEGAL.controllerName}, également responsable de la
          publication.
        </p>
        <p>
          Contact :{" "}
          <a href={`mailto:${LEGAL.contactEmail}`} className="underline">
            {LEGAL.contactEmail}
          </a>
        </p>
      </LegalSection>
      <LegalSection title="Hébergeur">
        <p>
          {LEGAL.host.name}, {LEGAL.host.address} —{" "}
          <a href={LEGAL.host.website} className="underline" rel="noreferrer" target="_blank">
            vercel.com
          </a>
        </p>
      </LegalSection>
      <LegalSection title="Conseils sur les plantes">
        <p>
          Les identifications, analyses et conseils sont donnés à titre indicatif. Ne consomme jamais une plante et ne
          l&apos;expose pas à un animal en te fiant uniquement à ce site.
        </p>
      </LegalSection>
      <LegalSection title="Fiabilité des fiches plantes">
        <p>
          Une grande partie des données des fiches (lumière, arrosage, température, sol, engrais, calendrier…) est estimée : ces
          valeurs sont calculées d&apos;après des plantes proches ou le type de plante. Elles servent de repère et peuvent être fausses
          pour une plante précise. Les mois du calendrier sont donnés pour l&apos;hémisphère nord.
        </p>
        <p>
          La toxicité n&apos;est jamais estimée : elle vient des sources ci-dessous, ou la fiche indique « Non renseigné ». Aucun botaniste
          ni toxicologue n&apos;a relu les fiches.
        </p>
      </LegalSection>
      <LegalSection id="sources" title="Sources des fiches plantes">
        <p>Les informations ont été reprises, traduites et mises en forme à partir de ces sources :</p>
        {PLANT_SOURCES.map(({ topic, sources }) => (
          <div key={topic} className="space-y-1">
            <h3 className="font-semibold">{topic}</h3>
            <ul className="list-disc space-y-1 pl-5 text-small">
              {sources.map((source) => (
                <li key={source.title}>
                  {source.publisher},{" "}
                  <a href={source.url} className="underline" rel="noreferrer" target="_blank">
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p>
          Les photos appartiennent à leurs auteurs et sont publiées sous licence Creative Commons :{" "}
          <Link href="/credits-photos" className="underline">
            voir les auteurs et les licences
          </Link>
          .
        </p>
      </LegalSection>
      <LegalSection title="IA du Scanner">
        <p>
          L&apos;IA a appris à partir de photos iNaturalist et Pl@ntNet sous licences CC0, CC BY et CC BY-SA :{" "}
          <a href="/scanner-ia/credits.csv.gz" className="underline" download>
            télécharger la liste des auteurs
          </a>
          . Elle s&apos;appuie sur le modèle MobileNetV3 (licence Apache 2.0) et le moteur ONNX Runtime (licence MIT).
        </p>
      </LegalSection>
      <LegalSection id="meteo" title="Source de la météo">
        <p>
          Données météo :{" "}
          <a href="https://www.met.no/en" className="underline" rel="noreferrer" target="_blank">
            MET Norway
          </a>{" "}
          et, en secours,{" "}
          <a href="https://open-meteo.com/" className="underline" rel="noreferrer" target="_blank">
            Open-Meteo.com
          </a>
          , sous licence{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" className="underline" rel="noreferrer" target="_blank">
            CC BY 4.0
          </a>
          , résumées par jour et mises en forme.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

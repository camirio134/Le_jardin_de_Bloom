import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { LEGAL } from "@/config/legal";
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
      <LegalSection title="Sources des fiches plantes">
        <p>
          Noms et répartition :{" "}
          <a href="https://doi.org/10.34885/nswv-8994" className="underline" rel="noreferrer" target="_blank">
            World Checklist of Vascular Plants, Royal Botanic Gardens, Kew
          </a>
          , traduits et mis en forme. Les autres sources sont citées en bas de chaque fiche.
        </p>
        <p>
          Les photos appartiennent à leurs auteurs et sont publiées sous licence Creative Commons ; l&apos;auteur et la licence
          figurent sur la fiche de chaque plante.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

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
    </LegalPage>
  );
}

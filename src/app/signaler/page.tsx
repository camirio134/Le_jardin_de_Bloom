import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { ReportForm } from "@/components/support/ReportForm";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = { title: "Signaler un problème" };

export default function ReportPage() {
  return (
    <LegalPage title="Signaler un problème" backHref="/profile">
      <p>Quelque chose ne marche pas, ou une information est fausse ? Décris-le ici, ton message part par email.</p>
      <ReportForm contactEmail={LEGAL.contactEmail} />
    </LegalPage>
  );
}

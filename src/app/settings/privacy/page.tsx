import type { Metadata } from "next";
import { requireUserId } from "@/lib/auth/session";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { PrivacyPanel } from "@/components/settings/PrivacyPanel";

export const metadata: Metadata = { title: "Confidentialité & données" };

export default async function PrivacyPage() {
  await requireUserId();

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-h1 text-ivory sm:text-cocoa">Confidentialité &amp; données</h1>
      <PrivacyPanel />
      <LegalLinks className="text-ivory sm:text-cocoa" />
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { buildReportBody, buildReportMailto, REPORT_TOPICS } from "./report-email";

/**
 * Le message part de la messagerie de la personne : rien n'est enregistré par
 * le site, et le responsable peut répondre directement.
 */
export function ReportForm({ contactEmail }: { contactEmail: string }) {
  const { showToast } = useToast();
  const [topic, setTopic] = useState<string>(REPORT_TOPICS[0]);
  const [description, setDescription] = useState("");
  const [opened, setOpened] = useState(false);

  const report = () => ({ topic, description, browser: navigator.userAgent });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    window.location.href = buildReportMailto(contactEmail, report());
    setOpened(true);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`${topic}\n\n${buildReportBody(report())}`);
      showToast("Message copié", "success");
    } catch {
      showToast("La copie n'a pas marché : sélectionne ton texte et copie-le à la main.", "error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Select label="De quoi s'agit-il ?" value={topic} onChange={(event) => setTopic(event.target.value)}>
        {REPORT_TOPICS.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </Select>
      <Textarea
        label="Que s'est-il passé ?"
        placeholder="Sur quelle page étais-tu ? Qu'est-ce qui s'est affiché ?"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={1500}
        required
      />
      <Button type="submit" className="w-full">
        ✉️ Envoyer par email
      </Button>
      {opened && (
        <div className="space-y-2" role="status">
          <p className="text-small">
            Ta messagerie s&apos;est ouverte ? Il reste à appuyer sur <strong>Envoyer</strong>. Sinon, copie ton message et
            envoie-le à <strong className="break-all">{contactEmail}</strong>.
          </p>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            Copier mon message
          </Button>
        </div>
      )}
      <p className="text-caption">Ton message indique aussi ton type d&apos;appareil, pour aider à comprendre le problème.</p>
    </form>
  );
}

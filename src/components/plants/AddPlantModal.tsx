"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { SpeciesPicker, type PickedSpecies } from "@/components/explore/SpeciesPicker";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { createPlantAction } from "@/server/actions/plant-actions";

export interface AddPlantModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddPlantModal({ open, onClose }: AddPlantModalProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PickedSpecies | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    const result = await createPlantAction({
      name,
      speciesId: species?.id,
      notes: notes || undefined,
    });
    setSubmitting(false);

    if (!result.success) {
      setError(result.error ?? "Une erreur est survenue");
      return;
    }

    showToast("Bienvenue à ta nouvelle plante ! 🌱", "success");
    setName("");
    setSpecies(null);
    setNotes("");
    onClose();
    router.push(`/plants/${result.id}`);
  }

  return (
    <Modal open={open} onClose={onClose} title="Ajouter une plante">
      <div className="space-y-4">
        <Input label="Nom de ta plante" value={name} onChange={(e) => setName(e.target.value)} placeholder="Mon Monstera" required />
        <SpeciesPicker label="Espèce (si connue)" value={species} onChange={setSpecies} />
        <Textarea label="Notes (facultatif)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        {error && <p className="text-small text-coral">{error}</p>}
        <Button className="w-full" onClick={handleSubmit} disabled={submitting || !name.trim()}>
          {submitting ? "Ajout…" : "Ajouter au jardin"}
        </Button>
      </div>
    </Modal>
  );
}

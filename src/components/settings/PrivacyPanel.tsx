"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import {
  exportUserDataAction,
  deleteAllPhotosAction,
  deleteHistoryAction,
  deleteAccountAction,
  withdrawSharedPhotosAction,
} from "@/server/actions/privacy-actions";

export function PrivacyPanel() {
  const { showToast } = useToast();
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  function handleWithdrawShared() {
    startTransition(async () => {
      const result = await withdrawSharedPhotosAction();
      if (!result.success) showToast(result.error ?? "Erreur", "error");
      else showToast(result.count ? "Tes photos ne sont plus visibles dans Explorer" : "Aucune photo partagée à retirer", "info");
    });
  }

  async function handleExport() {
    const result = await exportUserDataAction();
    if (!result.success) {
      showToast(result.error, "error");
      return;
    }
    const blob = new Blob([result.data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jardin-de-bloom-mes-donnees.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDeletePhotos() {
    startTransition(async () => {
      const result = await deleteAllPhotosAction();
      showToast(result.success ? "Toutes tes photos ont été supprimées" : (result.error ?? "Erreur"), result.success ? "info" : "error");
    });
  }

  function handleDeleteHistory() {
    startTransition(async () => {
      const result = await deleteHistoryAction();
      showToast(result.success ? "Ton historique a été supprimé" : (result.error ?? "Erreur"), result.success ? "info" : "error");
    });
  }

  function handleDeleteAccount() {
    startTransition(async () => {
      const result = await deleteAccountAction();
      // En cas de succès, le serveur redirige : on n'arrive ici qu'en cas d'échec.
      if (result && !result.success) {
        setConfirmDelete(false);
        showToast(result.error ?? "Erreur", "error");
      }
    });
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <h2 className="font-heading text-h4 text-cocoa">Photo partagée dans Explorer</h2>
        <p className="text-small text-cocoa/70">
          Si tu as accepté qu&apos;une photo illustre une espèce, tu peux revenir sur ce choix. La photo reste dans ton jardin.
        </p>
        <Button variant="secondary" onClick={handleWithdrawShared} disabled={pending}>
          Retirer mes photos d&apos;Explorer
        </Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-heading text-h4 text-cocoa">Tes données</h2>
        <p className="text-small text-cocoa/70">
          Récupère une copie de tout ce que le site sait sur toi. Pour modifier ton prénom ou effacer ta ville, passe par{" "}
          <Link href="/settings" className="underline">
            les paramètres
          </Link>
          .
        </p>
        <Button variant="secondary" onClick={handleExport} disabled={pending}>
          📤 Exporter mes données
        </Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-heading text-h4 text-cocoa">Supprimer des données</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="tertiary" onClick={handleDeletePhotos} disabled={pending}>
            Supprimer mes photos
          </Button>
          <Button variant="tertiary" onClick={handleDeleteHistory} disabled={pending}>
            Supprimer mon historique
          </Button>
        </div>
        <p className="text-caption text-cocoa/70">
          L&apos;historique comprend les soins, les analyses et les messages échangés avec Bloom. Ces suppressions sont
          définitives.
        </p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-heading text-h4 text-cocoa">Supprimer mon compte</h2>
        <p className="text-small text-cocoa/70">
          Cette action est définitive : toutes tes plantes, photos et données seront supprimées.
        </p>
        <Button variant="danger" onClick={() => setConfirmDelete(true)}>
          Supprimer définitivement mon compte
        </Button>
      </Card>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Confirmer la suppression">
        <p className="text-small text-cocoa/70">
          Es-tu sûr·e de vouloir supprimer définitivement ton compte et toutes tes données ? Cette action est
          irréversible.
        </p>
        <div className="mt-4 flex gap-3">
          <Button variant="tertiary" onClick={() => setConfirmDelete(false)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={handleDeleteAccount} disabled={pending}>
            {pending ? "Suppression…" : "Oui, supprimer"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

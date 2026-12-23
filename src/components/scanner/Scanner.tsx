"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BloomCharacter } from "@/components/bloom/BloomCharacter";
import { SpeciesPicker, type PickedSpecies } from "@/components/explore/SpeciesPicker";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { isCataloguePhoto } from "@/lib/images/catalogue-photo";
import { shrinkImage } from "@/lib/images/shrink-image";
import type { ScanResult } from "@/lib/scanner/interpret";
import { prepareScanner, recognizePlant } from "@/lib/scanner/recognize";
import { createPlantAction } from "@/server/actions/plant-actions";
import type { SpeciesSummary } from "@/server/queries/species";

const UPLOAD_SIZE_PX = 1200;

type ScannerState = "idle" | "analyzing" | "result" | "error";

export interface ScannerProps {
  existingPlants: Array<{ id: string; name: string }>;
  /** Plantes que l'IA sait nommer, de A à Z. */
  knownSpecies: PickedSpecies[];
}

export function Scanner({ existingPlants, knownSpecies }: ScannerProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [state, setState] = useState<ScannerState>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [guessedSpecies, setGuessedSpecies] = useState<SpeciesSummary[]>([]);
  const [chosen, setChosen] = useState<PickedSpecies | null>(null);
  const [saveTarget, setSaveTarget] = useState("new");
  const [plantName, setPlantName] = useState("");
  const [saving, setSaving] = useState(false);

  async function analyze(photo: File) {
    setState("analyzing");
    try {
      const scan = await recognizePlant(photo);
      if (scan.recognized) {
        // Seuls les identifiants des trois fiches partent, jamais la photo.
        const response = await fetch(`/api/species/search?ids=${scan.guesses.map((guess) => guess.speciesId).join(",")}`);
        if (!response.ok) throw new Error(`Fiches indisponibles (${response.status})`);
        setGuessedSpecies(((await response.json()) as { species: SpeciesSummary[] }).species);
      }
      setResult(scan);
      setState("result");
    } catch (error) {
      console.error("Scanner :", error);
      setState("error");
    }
  }

  function handleFileSelected(selected: File) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setResult(null);
    choose(null);
    void analyze(selected);
  }

  function choose(species: PickedSpecies | null) {
    setChosen(species);
    setPlantName(species?.commonName ?? "");
  }

  async function handleSave() {
    if (!file) return;
    setSaving(true);
    try {
      const form = new FormData();
      form.append("file", await shrinkImage(file, UPLOAD_SIZE_PX));
      form.append("fromScanner", "true");

      let plantId = saveTarget;
      if (saveTarget === "new") {
        const created = await createPlantAction({ name: plantName, speciesId: chosen?.id });
        if (!created.success || !created.id) throw new Error(created.error);
        plantId = created.id;
      }
      const response = await fetch(`/api/plants/${plantId}/photos`, { method: "POST", body: form });
      showToast(
        response.ok ? "Ajoutée à ton jardin 🌿" : "Ta plante est ajoutée, mais la photo n'a pas pu être enregistrée.",
        response.ok ? "success" : "error",
      );
      router.push(`/plants/${plantId}`);
    } catch (error) {
      console.error("Enregistrement du scan :", error);
      showToast("Impossible d'enregistrer pour le moment. Réessaie dans quelques instants.", "error");
      setSaving(false);
    }
  }

  function reset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setState("idle");
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    choose(null);
  }

  const guesses = (result?.guesses ?? []).flatMap((guess) => {
    const species = guessedSpecies.find((s) => s.id === guess.speciesId);
    return species ? [{ species, percent: Math.round(guess.confidence * 100) }] : [];
  });

  return (
    <div className="space-y-5">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        aria-label="Choisir une photo de plante"
        // Pas d'attribut `capture` : sur beaucoup de téléphones, il masque la galerie.
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          event.target.value = ""; // permet de rechoisir le même fichier
          if (selected) handleFileSelected(selected);
        }}
      />

      {state === "idle" && (
        <>
          <Card className="flex flex-col items-center gap-4 text-center">
            <BloomCharacter emotion="advising" size="lg" />
            <div>
              <h2 className="font-heading text-h3 text-cocoa">Montre ta plante à Bloom</h2>
              <p className="mt-1 text-small text-cocoa">
                Bloom apprend encore : il reconnaît {knownSpecies.length} plantes d&apos;intérieur et tropicales pour l&apos;instant.
              </p>
            </div>
            <Button
              onClick={() => {
                prepareScanner().catch(() => undefined); // l'erreur sera montrée au moment du scan
                inputRef.current?.click();
              }}
            >
              📷 Prendre ou choisir une photo
            </Button>
            <p className="text-caption text-cocoa">
              La photo est analysée dans ton appareil. Elle n&apos;est envoyée au site que si tu ajoutes la plante à ton jardin. Le
              premier scan télécharge environ 14 Mo : préfère le Wi-Fi.
            </p>
          </Card>
          <Card>
            <details>
              <summary className="cursor-pointer font-heading text-h4 text-cocoa">
                Voir les {knownSpecies.length} plantes que Bloom connaît
              </summary>
              <ul className="mt-3 grid gap-1 text-small text-cocoa sm:grid-cols-2">
                {knownSpecies.map((species) => (
                  <li key={species.id}>
                    <Link href={`/explore/${species.id}`} prefetch={false} className="underline">
                      {species.commonName}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </Card>
        </>
      )}

      {state !== "idle" && previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="Ta photo" className="max-h-96 w-full rounded-card object-contain" />
      )}

      {state === "analyzing" && (
        <Card className="flex flex-col items-center gap-4 text-center">
          <BloomCharacter emotion="focused" size="lg" animated />
          <p className="text-body text-cocoa" role="status">
            Bloom regarde ta photo… Le premier scan peut prendre un peu de temps.
          </p>
        </Card>
      )}

      {state === "error" && file && (
        <Card className="flex flex-col items-center gap-4 text-center">
          <BloomCharacter emotion="worried" size="lg" />
          <p className="text-body text-cocoa" role="status">
            Bloom n&apos;a pas pu regarder cette photo. Vérifie ta connexion, ou essaie avec une photo JPEG ou PNG.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => void analyze(file)}>Réessayer</Button>
            <Button variant="tertiary" onClick={reset}>
              Changer de photo
            </Button>
          </div>
        </Card>
      )}

      {state === "result" && result && (
        <>
          {result.recognized ? (
            <Card className="space-y-4">
              <div role="status">
                <h2 className="font-heading text-h3 text-cocoa">Laquelle est-ce ?</h2>
                <p className="mt-1 text-small text-cocoa">
                  Compare avec ta plante, puis choisis. Bloom peut se tromper : ne mange jamais une plante d&apos;après cette réponse.
                </p>
              </div>
              <ul className="space-y-3">
                {guesses.map(({ species, percent }) => (
                  <li
                    key={species.id}
                    className={`flex gap-3 rounded-button border-2 p-3 ${chosen?.id === species.id ? "border-sage" : "border-peach-light"}`}
                  >
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-button bg-peach-light">
                      {species.imageUrl && (
                        <Image
                          src={species.imageUrl}
                          alt=""
                          fill
                          unoptimized={isCataloguePhoto(species.imageUrl)}
                          referrerPolicy="no-referrer"
                          className="object-cover"
                          sizes="96px"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-semibold text-cocoa">{species.commonName}</p>
                      <p className="text-caption italic text-cocoa">{species.scientificName}</p>
                      <p className="text-caption text-cocoa">
                        Ressemblance : {percent < 1 ? "moins de 1" : percent} %
                      </p>
                      {species.toxicity?.startsWith("Toxique") && <p className="text-caption text-cocoa">⚠️ {species.toxicity}</p>}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button size="sm" variant={chosen?.id === species.id ? "primary" : "secondary"} onClick={() => choose(species)}>
                          {chosen?.id === species.id ? "✓ C'est elle" : "C'est elle"}
                        </Button>
                        <Link href={`/explore/${species.id}`} className="text-small font-semibold text-cocoa underline">
                          Voir la fiche
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Card className="flex flex-col items-center gap-3 text-center">
              <BloomCharacter emotion="surprised" size="lg" />
              <h2 className="font-heading text-h3 text-cocoa" role="status">
                Je ne connais pas encore cette plante
              </h2>
              <p className="text-small text-cocoa">
                Essaie une photo plus proche et bien éclairée. Si tu connais son nom, cherche-la ci-dessous.
              </p>
            </Card>
          )}

          <Card className="space-y-4">
            <SpeciesPicker
              label={result.recognized ? "Ce n'est aucune des trois ? Cherche par nom" : "Chercher la plante par nom"}
              value={chosen && !guesses.some((guess) => guess.species.id === chosen.id) ? chosen : null}
              onChange={choose}
            />
            <Select label="Ajouter la photo à" value={saveTarget} onChange={(event) => setSaveTarget(event.target.value)}>
              <option value="new">Une nouvelle plante</option>
              {existingPlants.map((plant) => (
                <option key={plant.id} value={plant.id}>
                  {plant.name}
                </option>
              ))}
            </Select>
            {saveTarget === "new" && (
              <Input
                label="Nom de ta plante"
                value={plantName}
                maxLength={80}
                onChange={(event) => setPlantName(event.target.value)}
                placeholder="Choisis une plante ou écris un nom"
              />
            )}
            <div className="flex gap-3">
              <Button variant="tertiary" onClick={reset} disabled={saving}>
                Recommencer
              </Button>
              <Button className="flex-1" onClick={handleSave} disabled={saving || (saveTarget === "new" && !plantName.trim())}>
                {saving ? "Enregistrement…" : "Ajouter à mon jardin"}
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

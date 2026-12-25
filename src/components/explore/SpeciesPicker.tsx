"use client";

import { useEffect, useId, useState } from "react";
import { normalizeName } from "@/lib/botanics/normalize";

export interface PickedSpecies {
  id: string;
  commonName: string;
  scientificName: string;
}

export interface SpeciesPickerProps<T extends PickedSpecies> {
  label: string;
  value: T | null;
  onChange: (species: T | null) => void;
}

/** Recherche d'une fiche par nom : près de 8 000 plantes ne tiennent pas dans une liste déroulante. */
export function SpeciesPicker<T extends PickedSpecies>({ label, value, onChange }: SpeciesPickerProps<T>) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<T[] | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      try {
        const response = await fetch(`/api/species/search?query=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!response.ok) return;
        // Les noms qui commencent par le texte tapé d'abord ; le reste garde l'ordre alphabétique.
        const start = normalizeName(query);
        const rank = (species: T) => (normalizeName(species.commonName).startsWith(start) ? 0 : 1);
        const { species } = (await response.json()) as { species: T[] };
        setResults([...species].sort((a, b) => rank(a) - rank(b)).slice(0, 8));
      } catch {
        // recherche annulée ou réseau indisponible : l'espèce reste facultative
      }
    }, 250);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  if (value) {
    return (
      <div className="space-y-1.5">
        <p className="text-small font-semibold text-cocoa">{label}</p>
        <div className="flex items-center justify-between gap-2 rounded-button border border-sage bg-ivory px-4 py-3 text-small text-cocoa">
          <span>
            {value.commonName}
            {value.commonName !== value.scientificName && <em> ({value.scientificName})</em>}
          </span>
          <button type="button" className="shrink-0 font-semibold underline" onClick={() => onChange(null)}>
            Changer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="text-small font-semibold text-cocoa">
        {label}
      </label>
      <input
        id={inputId}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Tape un nom : tomate, monstera…"
        autoComplete="off"
        className="w-full rounded-button border border-cocoa/20 bg-ivory px-4 py-3 text-body text-cocoa placeholder:text-cocoa/40 focus:border-sage"
      />
      {results && (
        <ul className="max-h-56 overflow-y-auto rounded-button border border-cocoa/20 bg-ivory" aria-live="polite">
          {results.length === 0 && <li className="px-4 py-2.5 text-small text-cocoa">Aucune fiche à ce nom.</li>}
          {results.map((species) => (
            <li key={species.id}>
              <button
                type="button"
                className="w-full px-4 py-2.5 text-left text-small text-cocoa hover:bg-peach-light"
                onClick={() => {
                  onChange(species);
                  setQuery("");
                }}
              >
                {species.commonName}
                {species.commonName !== species.scientificName && <em> ({species.scientificName})</em>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

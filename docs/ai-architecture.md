# IA du Scanner

- **Où elle tourne** : dans le navigateur (`src/lib/scanner/recognize.ts`, moteur
  onnxruntime-web). La photo ne quitte l'appareil que si la personne ajoute la
  plante à son jardin.
- **Ce qu'elle sait faire** : nommer les plantes de `src/config/scanner-ia.json`,
  ou dire qu'elle ne sait pas (`src/lib/scanner/interpret.ts`). Seules les plantes
  de la liste `fiables` peuvent arriver en tête. Elle n'évalue pas
  la santé des plantes, et aucune partie du site ne doit le laisser croire.
- **Entraînement** : `scripts/scanner-ia/LISEZMOI.md`. Départ : MobileNetV3
  pré-entraîné (Apache-2.0), dont la fin est réentraînée. Le score de
  `src/config/scanner-ia.json` est mesuré sur des photographes et des plantes
  absents de l'apprentissage.
- **Photos d'apprentissage** : iNaturalist, CC0, CC BY et CC BY-SA. Les auteurs sont dans
  `public/scanner-ia/credits.csv.gz`, lié depuis les mentions légales.
- **Limite connue** : elle nomme parfois à tort une plante ressemblante qu'elle n'a
  pas apprise ; la personne choisit et confirme toujours elle-même.

Les messages et conseils de Bloom (`src/lib/ai/bloom`) sont des phrases écrites
d'avance, sans IA.

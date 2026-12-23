# IA du Scanner

- **Où elle tourne** : dans le navigateur (`src/lib/scanner/recognize.ts`, moteur
  onnxruntime-web). La photo ne quitte l'appareil que si la personne ajoute la
  plante à son jardin.
- **Ce qu'elle sait faire** : nommer les plantes de `src/config/scanner-ia.json`,
  ou dire qu'elle ne sait pas (`src/lib/scanner/interpret.ts`). Elle n'évalue pas
  la santé des plantes, et aucune partie du site ne doit le laisser croire.
- **Entraînement** : `scripts/scanner-ia/entrainer.py`. Départ : MobileNetV3
  pré-entraîné (Apache-2.0) ; seule la dernière couche est apprise. Le score est
  écrit dans `src/config/scanner-ia.json`, mesuré sur des photographes absents de
  l'apprentissage.
- **Photos d'apprentissage** : iNaturalist, CC0, CC BY et CC BY-SA. Les auteurs sont dans
  `public/scanner-ia/credits.txt`, lié depuis les mentions légales.
- **Limite connue** : elle nomme parfois à tort une plante ressemblante qu'elle n'a
  pas apprise ; la personne choisit et confirme toujours elle-même.

Les messages et conseils de Bloom (`src/lib/ai/bloom`) sont des phrases écrites
d'avance, sans IA.

# Entraîner l'IA du Scanner

Trois étapes, dans un dossier de travail vide (pour 680 000 photos : 35 Go libres, une dizaine d'heures sur 2 cœurs) :

```bash
pip install torch torchvision timm onnx onnxruntime pillow numpy
# Modèle de départ, licence Apache-2.0 :
curl -LO https://github.com/rwightman/pytorch-image-models/releases/download/v0.1-tresnet/mobilenetv3_large_100_in21k_miil-d71cc17b.pth

python3 1_preparer.py <poids.pth> <dossier de photos> [autre dossier…]
python3 2_entrainer.py <poids.pth>
python3 3_exporter.py <poids.pth>
```

Chaque dossier de photos contient `credits.csv` et `photos/<nom latin>/*.jpg`.
`photos/autre/` contient des images sans plante, ou des plantes nommées dans la
colonne `contenu`.

- Une plante est apprise à partir de 50 photos. Les autres servent d'exemples de
  plantes inconnues.
- `courantes.txt` liste les plantes dont le score est doublé.
- Un sixième des photographes et la moitié des plantes rares ne servent qu'au test.
- `3_exporter.py` ne laisse proposer que les plantes assez fiables au test et
  écrit le score dans `src/config/scanner-ia.json`. Ce score est mesuré en
  choisissant les plantes sur une moitié du test et en notant sur l'autre.
- Le site regarde chaque photo deux fois (en entier, puis à 70 % vers le haut) et
  fait la moyenne. Le score de `3_exporter.py` est mesuré de la même façon, avec un
  second cadrage pris au hasard.
- Pour le modèle en ligne, les photos de plantes en pot, cultivées ou d'intérieur ont
  compté 2,5 fois plus, et les plantes courantes ont été apprises dès 15 photos.

Le modèle en ligne a été entraîné en plusieurs fois, à mesure que les photos arrivaient :
chaque entraînement est reparti du précédent. Un entraînement complet avec ces scripts
donnera donc un score proche, pas identique.

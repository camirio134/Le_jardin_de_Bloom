# Entraîner l'IA du Scanner

Trois étapes, dans un dossier de travail vide (7 Go libres, environ 1 h 15 sur 2 cœurs) :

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

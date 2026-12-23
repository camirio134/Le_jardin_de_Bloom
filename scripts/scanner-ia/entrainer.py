"""Entraîne l'IA du Scanner et l'exporte pour le navigateur.

Usage :
  pip install torch torchvision timm onnx onnxscript onnxruntime scikit-learn pillow numpy
  python3 scripts/scanner-ia/entrainer.py <poids.pth> <dossier de photos> [autre dossier…]

- Chaque dossier contient credits.csv et photos/<nom latin>/*.jpg, plus photos/autre/.
- Seules les plantes de src/config/scanner-ia.json sont apprises, ou celles de
  PLANTES="Aloe vera,Monstera deliciosa". Les autres servent d'exemples d'« autre chose ».
- Poids de départ : MobileNetV3 pré-entraîné (Apache-2.0),
  https://github.com/rwightman/pytorch-image-models/releases/download/v0.1-tresnet/mobilenetv3_large_100_in21k_miil-d71cc17b.pth

Seule la dernière couche est apprise. Le score affiché vient d'une validation
croisée où aucun photographe n'est à la fois dans l'apprentissage et le test.
"""
import csv
import gzip
import hashlib
import json
import os
import sys

import numpy as np
import onnx
import timm
import torch
from onnx import TensorProto, helper, numpy_helper
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedGroupKFold

WEIGHTS, FOLDERS = sys.argv[1], sys.argv[2:]
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
OUT = os.environ.get("SORTIE", os.path.join(REPO, "public/scanner-ia"))
CONFIG = os.environ.get("CONFIG", os.path.join(REPO, "src/config/scanner-ia.json"))
SIZE, SCALE, THRESHOLD, UNKNOWN = 224, 10.0, 0.7, "autre"


def views(path):
    """Centre, centre en miroir, et deux gros plans pour varier l'apprentissage."""
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    w, h = image.size
    side, zoom = min(w, h), int(min(w, h) * 0.7)
    left, top = (w - side) // 2, (h - side) // 2
    center = image.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.BICUBIC)
    crops = [center, ImageOps.mirror(center)]
    for x, y in ((0, 0), (w - zoom, h - zoom)):
        crops.append(image.crop((x, y, x + zoom, y + zoom)).resize((SIZE, SIZE), Image.BICUBIC))
    return torch.stack([torch.from_numpy(np.array(c)).permute(2, 0, 1) / 255.0 for c in crops])


def unit(a):
    return a / np.linalg.norm(a, axis=-1, keepdims=True)


def fit(x, y):
    return LogisticRegression(C=0.1, max_iter=3000).fit(
        unit(x).reshape(-1, x.shape[-1]) * SCALE, np.repeat(y, x.shape[1]))


def predict(model, x):
    return model.predict_proba(unit(x[:, :2]).mean(1) * SCALE)


class Scanner(torch.nn.Module):
    """Entrée : la photo et son miroir [2, 3, 224, 224], valeurs 0 à 1. Sortie : probabilités."""

    def __init__(self, backbone, classifier):
        super().__init__()
        self.backbone = backbone
        self.head = torch.nn.Linear(classifier.coef_.shape[1], classifier.coef_.shape[0])
        self.head.weight.data = torch.tensor(classifier.coef_, dtype=torch.float32)
        self.head.bias.data = torch.tensor(classifier.intercept_, dtype=torch.float32)

    def forward(self, photo):
        f = self.backbone.forward_head(self.backbone.forward_features(photo), pre_logits=True)
        f = f / f.norm(dim=1, keepdim=True)
        return self.head(f.mean(0, keepdim=True) * SCALE).softmax(1)[0]


def halve(path):
    """Range les poids en 16 bits : fichier deux fois plus léger, calcul inchangé."""
    model = onnx.load(path)
    graph, casts = model.graph, []
    for init in list(graph.initializer):
        if init.data_type != TensorProto.FLOAT or np.prod(init.dims) < 1000:
            continue
        name = init.name
        small = numpy_helper.from_array(numpy_helper.to_array(init).astype(np.float16), name + "_16")
        graph.initializer.remove(init)
        graph.initializer.append(small)
        casts.append(helper.make_node("Cast", [small.name], [name], to=TensorProto.FLOAT))
    for i, node in enumerate(casts):
        graph.node.insert(i, node)
    onnx.checker.check_model(model)
    onnx.save(model, path)


catalogue = {s["scientificName"]: s["id"] for s in json.load(gzip.open(f"{REPO}/prisma/data/species.json.gz"))}
if os.environ.get("PLANTES"):
    learned = set(os.environ["PLANTES"].split(","))
else:
    current = set(json.load(open(os.path.join(REPO, "src/config/scanner-ia.json")))["plantes"])
    learned = {name for name, slug in catalogue.items() if slug in current}

rows, seen = [], set()
for folder in FOLDERS:
    for row in csv.DictReader(open(f"{folder}/credits.csv", encoding="utf-8-sig"), delimiter=";"):
        number = os.path.basename(row["fichier"])
        if number not in seen:  # une même photo peut être dans deux dossiers
            seen.add(number)
            content = row["contenu"].replace(" (en pot)", "")
            rows.append({**row, "chemin": f"{folder}/{row['fichier']}", "plante": content if content in learned else UNKNOWN,
                         "contenu": content, "pot": "(en pot)" in row["contenu"]})
excluded = set(filter(None, os.environ.get("EXCLURE", "").split(",")))  # fichiers réservés à un test
backbone = timm.create_model("mobilenetv3_large_100", pretrained=False, num_classes=11221)
backbone.load_state_dict(torch.load(WEIGHTS, weights_only=True))
backbone.eval()
with torch.inference_mode():
    X = np.array([backbone.forward_head(backbone.forward_features(views(r["chemin"])), pre_logits=True).numpy()
                  for r in rows])
y = np.array([r["plante"] for r in rows])
content = np.array([r["contenu"] for r in rows])
potted = np.array([r["pot"] for r in rows])
authors = np.array([r["page"] if "non indiqué" in r["auteur"] else r["auteur"] for r in rows])

proba = np.empty((len(y), len(set(y))))
folds = list(StratifiedGroupKFold(5, shuffle=True, random_state=0).split(X, y, authors))
for train, test in folds:
    # Une espèce inconnue du test ne doit jamais avoir servi d'exemple : c'est le cas réel.
    unseen = set(content[test][y[test] == UNKNOWN])
    train = train[[y[i] != UNKNOWN or content[i] not in unseen for i in train]]
    proba[test] = predict(fit(X[train], y[train]), X[test])
labels = np.array(sorted(set(y)))
known, best = y != UNKNOWN, labels[proba.argmax(1)]
named = (proba.max(1) >= THRESHOLD) & (best != UNKNOWN)
score = {
    "premiereReponseJuste": round(float((best[known] == y[known]).mean()), 3),
    "plantesConnuesNommees": round(float(named[known].mean()), 3),
    "dontJustes": round(float((best[known & named] == y[known & named]).mean()), 3),
    "enPotPremiereReponseJuste": round(float((best[known & potted] == y[known & potted]).mean()), 3) if potted.any() else None,
    "autresPlantesNommeesATort": round(float(named[~known].mean()), 3),
}
print(score)

keep = np.array([r["fichier"] not in excluded for r in rows])
final = fit(X[keep], y[keep])
assert list(final.classes_) == list(labels)
os.makedirs(OUT, exist_ok=True)
target = f"{OUT}/modele.onnx"
backbone.reset_classifier(0)
torch.onnx.export(Scanner(backbone, final).eval(), (torch.rand(2, 3, SIZE, SIZE),), target, input_names=["photo"],
                  output_names=["probabilites"], opset_version=17, dynamo=False)
halve(target)

json.dump({
    # Change à chaque entraînement : les téléphones rechargent alors le modèle.
    "version": hashlib.sha256(open(target, "rb").read()).hexdigest()[:12],
    "seuil": THRESHOLD,
    # Dans l'ordre des sorties du modèle ; null = « autre chose ».
    "plantes": [None if n == UNKNOWN else catalogue[n] for n in labels],
    "photos": int(keep.sum()),
    "score": score,
}, open(CONFIG, "w"), indent=2)
with open(f"{OUT}/credits.txt", "w", encoding="utf-8") as credits:
    credits.write("contenu ; auteur ; licence ; page\n")
    for r in sorted(rows, key=lambda r: r["contenu"]):
        credits.write(f"{r['contenu']} ; {r['auteur']} ; {r['licence']} ; {r['page']}\n")
print(round(os.path.getsize(target) / 1e6, 1), "Mo")
if os.environ.get("PLI"):  # liste des photos du premier pli, pour un essai dans un vrai navigateur
    json.dump([[rows[i]["chemin"], rows[i]["plante"]] for i in folds[0][1]], open(os.environ["PLI"], "w"))

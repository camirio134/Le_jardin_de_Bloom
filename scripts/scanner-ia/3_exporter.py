"""Étape 3 : choisit les plantes à proposer et exporte le modèle pour le navigateur."""
import gzip
import hashlib
import json
import os
import sys

import numpy as np
import onnx
import torch
from onnx import TensorProto, helper, numpy_helper

from reseau import Scanner, Tail, load_net

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
OUT, CONFIG = f"{REPO}/public/scanner-ia", f"{REPO}/src/config/scanner-ia.json"
THRESHOLD, MIN_RECALL, MIN_PRECISION = 0.45, 0.8, 0.7
COMMON_WEIGHT, COMMON_RECALL, COMMON_PRECISION = 2.0, 0.6, 0.4

rows = json.load(open("photos.json"))
t = np.load("test.npz")
names, y, unknown, held_out = t["noms"], t["y"], t["inconnue"], t["garde"]
plants = len(names) - 2
listed = {line.strip() for line in open(f"{os.path.dirname(os.path.abspath(__file__))}/courantes.txt", encoding="utf-8")}
common = np.isin(names, sorted(listed))
# Deux cadrages par photo, comme sur le site (src/lib/scanner/recognize.ts).
views = [np.load(f"proba{v}.npy", mmap_mode="r") for v in range(2)]
best, top, in_three = np.zeros(len(y), int), np.zeros(len(y)), np.zeros(len(y), bool)
for start in range(0, len(y), 2000):  # par morceaux : le tableau entier ne tient pas en mémoire
    part = slice(start, start + 2000)
    proba = 0
    for view in views:
        weighted = view[part].astype(np.float32) * np.where(common, COMMON_WEIGHT, 1.0)
        proba = proba + weighted / weighted.sum(1, keepdims=True) / len(views)
    best[part], top[part] = proba.argmax(1), proba.max(1)
    in_three[part] = (np.argpartition(-proba, 3, 1)[:, :3] == y[part, None]).any(1)
sure = top >= THRESHOLD
known = held_out & ~unknown & (y < plants)
objects = held_out & (y == plants + 1)
subject = np.array([rows[i]["sujet"] for i in t["ligne"]])
strangers = unknown & (subject != "OBJET")


def reliable(part):
    """Plantes retrouvées dans les 3 premières réponses, et rarement nommées à la place d'une autre."""
    size = len(names)
    mine, named = part & known, part & (known | strangers) & sure
    shown = np.bincount(y[mine], minlength=size)
    answered = np.bincount(best[named], minlength=size)
    recall = np.bincount(y[mine & in_three], minlength=size) / shown.clip(1)
    precision = np.bincount(best[named & (best == y)], minlength=size) / answered.clip(1)
    strict = (recall >= MIN_RECALL) & (precision >= MIN_PRECISION) & (answered >= 2)
    ok = (strict | (common & (recall >= COMMON_RECALL) & (precision >= COMMON_PRECISION))) & (shown >= 3)
    ok[plants:] = False
    return ok


# Note honnête : plantes choisies sur une moitié du test, notées sur l'autre, vingt fois.
rng, results = np.random.default_rng(0), []
for _ in range(20):
    half = rng.random(len(y)) < 0.5
    ok = reliable(half)
    answer = sure & ok[best]
    mine = ~half & known & ok[y]
    results.append([
        answer[mine].mean(), (best == y)[mine & answer].mean(), in_three[mine & answer].mean(),
        answer[~half & strangers].mean(), answer[~half & objects].mean()])
score = dict(zip(["connuesNommees", "dontJustes", "dontDansLesTrois", "inconnuesNommeesATort", "objetsNommesATort"],
                 (round(float(v), 3) for v in np.mean(results, 0))))
chosen = reliable(np.ones(len(y), bool))
print(int(chosen.sum()), "plantes proposées", score)

saved = torch.load("modele.pt", weights_only=True)
assert list(names) == saved["noms"]
tail = Tail(load_net(sys.argv[1]), len(names))
tail.load_state_dict(saved["poids"])
with torch.no_grad():
    tail.fc.bias += torch.tensor(np.where(common, np.log(COMMON_WEIGHT), 0.0), dtype=torch.float32)
os.makedirs(OUT, exist_ok=True)
target = f"{OUT}/modele.onnx"
torch.onnx.export(Scanner(load_net(sys.argv[1]), tail).eval(), (torch.rand(1, 3, 224, 224),), target, input_names=["photo"],
                  output_names=["probabilites"], opset_version=17, dynamo=False)

# Poids allégés pour le téléchargement : 8 bits pour la couche finale (une échelle par plante), 16 bits ailleurs.
model = onnx.load(target)
nodes = []
for init in list(model.graph.initializer):
    if init.data_type != TensorProto.FLOAT or np.prod(init.dims) < 1000:
        continue
    value, short = numpy_helper.to_array(init), init.name + "_court"
    model.graph.initializer.remove(init)
    if value.shape == (len(names), 1280):
        scale = np.abs(value).max(1) / 127
        model.graph.initializer.extend([
            numpy_helper.from_array(np.round(value / scale[:, None]).astype(np.int8), short),
            numpy_helper.from_array(scale.astype(np.float32), short + "_echelle"),
            numpy_helper.from_array(np.zeros(len(names), np.int8), short + "_zero")])
        nodes.append(helper.make_node("DequantizeLinear", [short, short + "_echelle", short + "_zero"], [init.name], axis=0))
    else:
        model.graph.initializer.append(numpy_helper.from_array(value.astype(np.float16), short))
        nodes.append(helper.make_node("Cast", [short], [init.name], to=TensorProto.FLOAT))
for i, node in enumerate(nodes):
    model.graph.node.insert(i, node)
onnx.checker.check_model(model)
onnx.save(model, target)

catalogue = {s["scientificName"]: s["id"] for s in json.load(gzip.open(f"{REPO}/prisma/data/species.json.gz"))}
json.dump({
    # Change à chaque entraînement : les téléphones rechargent alors le modèle.
    "version": hashlib.sha256(open(target, "rb").read()).hexdigest()[:12],
    "seuil": THRESHOLD,
    "photos": len(rows) - int(t["ecartee"].sum()),
    "score": score,
    # Dans l'ordre des sorties du modèle ; null = plante inconnue ou objet.
    "plantes": [catalogue[n] for n in names[:plants]] + [None, None],
    # Seules celles-ci peuvent arriver en tête ; les autres servent à éviter les confusions.
    "fiables": [catalogue[n] for n in names[chosen]],
}, open(CONFIG, "w"), indent=1)
with gzip.open(f"{OUT}/credits.csv.gz", "wt", encoding="utf-8") as credits:
    credits.write("sujet;auteur;licence;page\n")
    for r in sorted((r for r, out in zip(rows, t["ecartee"]) if not out), key=lambda r: r["sujet"]):
        credits.write(";".join(r[k].replace(";", ",") for k in ("sujet", "auteur", "licence", "page")) + "\n")
print(round(os.path.getsize(target) / 1e6, 1), "Mo")

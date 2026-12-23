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
THRESHOLD, MIN_RECALL, MIN_PRECISION = 0.4, 0.8, 0.7
# Très courante en appartement ; confondue surtout avec des cousines sauvages rares.
ALWAYS = {"Chlorophytum comosum"}

rows = json.load(open("photos.json"))
t = np.load("test.npz")
proba, names, y, unknown, held_out = t["proba"], t["noms"], t["y"], t["inconnue"], t["garde"]
plants = len(names) - 2
order = np.argsort(-proba, 1)
best, sure = order[:, 0], proba.max(1) >= THRESHOLD
known = held_out & ~unknown & (y < plants)
objects = held_out & (y == plants + 1)
subject = np.array([rows[i]["sujet"] for i in t["ligne"]])
strangers = unknown & (subject != "OBJET")


def reliable(part):
    """Plantes retrouvées dans les 3 premières réponses, et rarement nommées à la place d'une autre."""
    ok = np.zeros(len(names), bool)
    for c in range(plants):
        shown = part & known & (y == c)
        named = part & (known | strangers) & (best == c) & sure
        ok[c] = (shown.sum() >= 3 and named.sum() >= 2 and (order[shown, :3] == c).any(1).mean() >= MIN_RECALL
                 and (y[named] == c).mean() >= MIN_PRECISION) or names[c] in ALWAYS
    return ok


# Note honnête : plantes choisies sur une moitié du test, notées sur l'autre, vingt fois.
rng, results = np.random.default_rng(0), []
for _ in range(20):
    half = rng.random(len(y)) < 0.5
    ok = reliable(half)
    answer = sure & ok[best]
    mine = ~half & known & ok[y]
    results.append([
        answer[mine].mean(), (best == y)[mine & answer].mean(), (order[:, :3] == y[:, None]).any(1)[mine & answer].mean(),
        answer[~half & strangers].mean(), answer[~half & objects].mean()])
score = dict(zip(["connuesNommees", "dontJustes", "dontDansLesTrois", "inconnuesNommeesATort", "objetsNommesATort"],
                 (round(float(v), 3) for v in np.mean(results, 0))))
chosen = reliable(np.ones(len(y), bool))
print(int(chosen.sum()), "plantes proposées", score)

saved = torch.load("modele.pt", weights_only=True)
assert list(names) == saved["noms"]
tail = Tail(load_net(sys.argv[1]), len(names))
tail.load_state_dict(saved["poids"])
os.makedirs(OUT, exist_ok=True)
target = f"{OUT}/modele.onnx"
torch.onnx.export(Scanner(load_net(sys.argv[1]), tail).eval(), (torch.rand(1, 3, 224, 224),), target, input_names=["photo"],
                  output_names=["probabilites"], opset_version=17, dynamo=False)

# Poids rangés en 16 bits : fichier deux fois plus léger, calcul inchangé.
model = onnx.load(target)
casts = []
for init in list(model.graph.initializer):
    if init.data_type == TensorProto.FLOAT and np.prod(init.dims) >= 1000:
        small = numpy_helper.from_array(numpy_helper.to_array(init).astype(np.float16), init.name + "_16")
        casts.append(helper.make_node("Cast", [small.name], [init.name], to=TensorProto.FLOAT))
        model.graph.initializer.remove(init)
        model.graph.initializer.append(small)
for i, node in enumerate(casts):
    model.graph.node.insert(i, node)
onnx.checker.check_model(model)
onnx.save(model, target)

catalogue = {s["scientificName"]: s["id"] for s in json.load(gzip.open(f"{REPO}/prisma/data/species.json.gz"))}
json.dump({
    # Change à chaque entraînement : les téléphones rechargent alors le modèle.
    "version": hashlib.sha256(open(target, "rb").read()).hexdigest()[:12],
    "seuil": THRESHOLD,
    "photos": len(rows),
    "score": score,
    # Dans l'ordre des sorties du modèle ; null = plante inconnue ou objet.
    "plantes": [catalogue[n] for n in names[:plants]] + [None, None],
    # Seules celles-ci peuvent arriver en tête ; les autres servent à éviter les confusions.
    "fiables": [catalogue[n] for n in names[chosen]],
}, open(CONFIG, "w"), indent=1)
with open(f"{OUT}/credits.txt", "w", encoding="utf-8") as credits:
    credits.write("sujet ; auteur ; licence ; page\n")
    for r in sorted(rows, key=lambda r: r["sujet"]):
        credits.write(f"{r['sujet']} ; {r['auteur']} ; {r['licence']} ; {r['page']}\n")
print(round(os.path.getsize(target) / 1e6, 1), "Mo")

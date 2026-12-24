"""Étape 1 : liste les photos et enregistre ce qu'en voit le début du réseau, qui reste figé."""
import csv
import json
import os
import random
import sys

import numpy as np
import timm
import torch
from PIL import Image, ImageOps

WEIGHTS, FOLDERS = sys.argv[1], sys.argv[2:]
SIZE, VIEWS, BATCH = 224, 2, 8

rows, seen = [], set()
for folder in FOLDERS:
    for r in csv.DictReader(open(f"{folder}/credits.csv", encoding="utf-8-sig"), delimiter=";"):
        number = os.path.basename(r["fichier"])
        if number in seen:  # une même photo peut être dans deux dossiers
            continue
        seen.add(number)
        if r["dossier"] != "autre":
            subject = r["dossier"]
        else:
            subject = "OBJET" if r["identification_confirmee"] == "sans objet" else r["contenu"]
        rows.append({
            "chemin": f"{folder}/{r['fichier']}", "sujet": subject.replace(" (en pot)", ""), "pot": "(en pot)" in r["contenu"],
            "photographe": r["page"] if "non indiqué" in r["auteur"] else r["auteur"],
            "auteur": r["auteur"], "licence": r["licence"], "page": r["page"],
        })
json.dump(rows, open("photos.json", "w"), ensure_ascii=False)
print(len(rows), "photos")

net = timm.create_model("mobilenetv3_large_100", pretrained=False, num_classes=11221)
net.load_state_dict(torch.load(WEIGHTS, weights_only=True))
net.eval()


def crop(image, side, x, y):
    view = image.crop((x, y, x + side, y + side)).resize((SIZE, SIZE), Image.BICUBIC)
    return torch.from_numpy(np.array(view)).permute(2, 0, 1) / 255.0


def views(index):
    """Le carré central, puis des recadrages au hasard pour varier l'apprentissage."""
    rng = random.Random(index)
    image = ImageOps.exif_transpose(Image.open(rows[index]["chemin"])).convert("RGB")
    w, h = image.size
    side = min(w, h)
    out = [crop(image, side, (w - side) // 2, (h - side) // 2)]
    for _ in range(VIEWS - 1):
        zoom = int(side * rng.uniform(0.55, 0.95))
        out.append(crop(image, zoom, rng.randint(0, w - zoom), rng.randint(0, h - zoom)))
    return out


def start_of_net(batch):
    x = net.bn1(net.conv_stem(torch.stack([v for i in batch for v in views(i)])))
    for block in net.blocks[:5]:
        x = block(x)
    return x


# Rangé en 8 bits, une échelle par canal : deux fois moins de place, écart moyen sous 1 %.
with torch.inference_mode():
    sample = start_of_net(random.Random(0).sample(range(len(rows)), min(160, len(rows)))).transpose(0, 1).flatten(1).numpy()
low, high = np.percentile(sample, 0.02, 1), np.percentile(sample, 99.98, 1)
low, step = low.astype(np.float32)[:, None, None], ((high - low) / 255).astype(np.float32)[:, None, None]
np.savez("echelle.npz", bas=low, pas=step)

maps = np.lib.format.open_memmap("cartes.npy", "w+", np.uint8, (len(rows), VIEWS, 112, 14, 14))
with torch.inference_mode():
    for start in range(0, len(rows), BATCH):
        batch = range(start, min(start + BATCH, len(rows)))
        x = np.clip(np.round((start_of_net(batch).numpy() - low) / step), 0, 255).astype(np.uint8)
        maps[batch.start:batch.stop] = x.reshape(len(batch), VIEWS, *x.shape[1:])
maps.flush()

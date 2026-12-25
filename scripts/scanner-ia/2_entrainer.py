"""Étape 2 : apprend les plantes, puis note le modèle sur ce qu'il n'a jamais vu."""
import collections
import json
import random
import sys

import numpy as np
import torch
import torch.nn.functional as F
from torch import nn

from reseau import Tail, load_net

EPOCHS, BATCH, MIN_PHOTOS = 6, 128, 50
# Photos lues par paquets de 4 voisines, 6 000 paquets mélangés à la fois. Avec moins, le réseau
# ne voit que quelques plantes d'affilée et oublie les autres.
PACK, PACKS = 4, 6000
torch.manual_seed(0)
random.seed(0)
np.random.seed(0)

rows = json.load(open("photos.json"))
subject = np.array([r["sujet"] for r in rows])
author = np.array([r["photographe"] for r in rows])
counts = collections.Counter(subject)
plants = sorted(str(s) for s, n in counts.items() if n >= MIN_PHOTOS and s != "OBJET")
labels = plants + ["AUTRE", "OBJET"]
index = {s: i for i, s in enumerate(labels)}
y = np.array([index.get(s, index["AUTRE"]) for s in subject])

rare = sorted(set(subject) - set(plants) - {"OBJET"})
random.shuffle(rare)
unknown = np.isin(subject, rare[::2])
authors = sorted(set(author))
random.shuffle(authors)
held_out = np.isin(author, authors[: len(authors) // 6])
train = np.where(~held_out & ~unknown)[0]
print(len(plants), "plantes,", len(train), "photos d'apprentissage")

maps = np.load("cartes.npy", mmap_mode="r")
scale = np.load("echelle.npz")
low, step = torch.from_numpy(scale["bas"]), torch.from_numpy(scale["pas"])
learned = np.zeros(len(rows), bool)
learned[train] = True
starts = np.arange(0, len(rows), PACK)


def read(packs):
    x, target = [], []
    for start in np.sort(packs):
        keep = np.where(learned[start : start + PACK])[0]
        if len(keep):
            part = np.array(maps[start : start + PACK])
            x.append(part[keep, np.random.randint(0, maps.shape[1], len(keep))])
            target.append(y[start : start + PACK][keep])
    return np.concatenate(x), np.concatenate(target)


model = Tail(load_net(sys.argv[1]), len(labels))
head = list(model.fc.parameters())
body = [p for name, p in model.named_parameters() if not name.startswith("fc.")]
steps = EPOCHS * (len(train) // BATCH + 1)
optimizer = torch.optim.AdamW([{"params": head}, {"params": body}], weight_decay=0.02)
schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, [3e-3, 4e-4], total_steps=steps, pct_start=0.15)
weight = 1 / np.sqrt(np.bincount(y[train], minlength=len(labels)).clip(1))
weight = torch.tensor(weight / weight[y[train]].mean(), dtype=torch.float32)

for epoch in range(EPOCHS):
    model.train()
    for module in model.modules():  # statistiques d'origine conservées
        if isinstance(module, nn.BatchNorm2d):
            module.eval()
    order = np.random.permutation(starts)
    for group in range(0, len(order), PACKS):
        x_all, y_all = read(order[group : group + PACKS])
        mixed = np.random.permutation(len(y_all))
        for start in range(0, len(mixed) - BATCH + 1, BATCH):
            batch = mixed[start : start + BATCH]
            x = torch.from_numpy(x_all[batch]).float() * step + low
            if random.random() < 0.5:
                x = x.flip(3)
            target = torch.from_numpy(y_all[batch])
            loss = (F.cross_entropy(model(x), target, label_smoothing=0.1, reduction="none") * weight[target]).mean()
            optimizer.zero_grad()
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 5)
            optimizer.step()
            schedule.step()
    print("passage", epoch + 1, round(loss.item(), 2), flush=True)

model.eval()
test = np.where(held_out | unknown)[0]
for view in range(2):  # la photo entière, puis un cadrage plus serré
    proba = np.lib.format.open_memmap(f"proba{view}.npy", "w+", np.float16, (len(test), len(labels)))
    with torch.inference_mode():
        for start in range(0, len(test), 128):
            x = torch.from_numpy(np.array(maps[test[start : start + 128], view])).float() * step + low
            f = (model.features(x) + model.features(x.flip(3))) / 2
            proba[start : start + 128] = model.fc(f).softmax(1).numpy()
    proba.flush()
torch.save({"poids": model.state_dict(), "noms": labels}, "modele.pt")
np.savez("test.npz", noms=np.array(labels), y=y[test], inconnue=unknown[test], garde=held_out[test], ligne=test,
         ecartee=np.zeros(len(rows), bool))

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

EPOCHS, BATCH, MIN_PHOTOS = 8, 64, 50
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
model = Tail(load_net(sys.argv[1]), len(labels))
head = list(model.fc.parameters())
body = [p for name, p in model.named_parameters() if not name.startswith("fc.")]
steps = EPOCHS * (len(train) // BATCH)
optimizer = torch.optim.AdamW([{"params": head}, {"params": body}], weight_decay=0.02)
schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, [3e-3, 4e-4], total_steps=steps, pct_start=0.15)
weight = 1 / np.sqrt(np.bincount(y[train], minlength=len(labels))[y[train]])
weight /= weight.sum()

for epoch in range(EPOCHS):
    model.train()
    for module in model.modules():  # statistiques d'origine conservées
        if isinstance(module, nn.BatchNorm2d):
            module.eval()
    order = train[np.random.choice(len(train), (len(train) // BATCH) * BATCH, p=weight)]
    for start in range(0, len(order), BATCH):
        batch = order[start : start + BATCH]
        x = torch.from_numpy(np.stack([maps[i, random.randrange(maps.shape[1])] for i in batch]).astype(np.float32))
        if random.random() < 0.5:
            x = x.flip(3)
        loss = F.cross_entropy(model(x), torch.from_numpy(y[batch]), label_smoothing=0.1)
        optimizer.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 5)
        optimizer.step()
        schedule.step()
    print("passage", epoch + 1, round(loss.item(), 2), flush=True)

model.eval()
test = np.where(held_out | unknown)[0]
proba = []
with torch.inference_mode():
    for start in range(0, len(test), 128):
        x = torch.from_numpy(np.array(maps[test[start : start + 128], 0], dtype=np.float32))
        f = (model.features(x) + model.features(x.flip(3))) / 2
        proba.append(model.fc(f).softmax(1).numpy())
torch.save({"poids": model.state_dict(), "noms": labels}, "modele.pt")
np.savez("test.npz", proba=np.concatenate(proba), noms=np.array(labels), y=y[test], inconnue=unknown[test], garde=held_out[test], ligne=test)

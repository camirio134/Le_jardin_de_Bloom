"""Fin du réseau, réentraînée sur les plantes."""
import timm
import torch
import torch.nn.functional as F
from torch import nn


def load_net(weights):
    net = timm.create_model("mobilenetv3_large_100", pretrained=False, num_classes=11221)
    net.load_state_dict(torch.load(weights, weights_only=True))
    return net


class Tail(nn.Module):
    def __init__(self, net, classes):
        super().__init__()
        self.b5, self.b6 = net.blocks[5], net.blocks[6]
        self.pool, self.conv, self.norm, self.act = net.global_pool, net.conv_head, getattr(net, "norm_head", nn.Identity()), net.act2
        self.fc = nn.Linear(1280, classes)
        self.drop = nn.Dropout(0.3)

    def features(self, x):
        x = self.act(self.norm(self.conv(self.pool(self.b6(self.b5(x)))))).flatten(1)
        return F.normalize(x, dim=1) * 16

    def forward(self, x):
        return self.fc(self.drop(self.features(x)))


class Scanner(nn.Module):
    """Entrée : une photo [1, 3, 224, 224], valeurs 0 à 1. Sortie : probabilités, moyenne de l'image et de son miroir."""

    def __init__(self, net, tail):
        super().__init__()
        self.net, self.tail = net, tail

    def forward(self, photo):
        x = self.net.bn1(self.net.conv_stem(photo))
        for block in self.net.blocks[:5]:
            x = block(x)
        f = (self.tail.features(x) + self.tail.features(x.flip(3))) / 2
        return self.tail.fc(f).softmax(1)[0]

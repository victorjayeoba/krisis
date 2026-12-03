"""Ternary-weight network in numpy: weights in {-1, 0, +1}, step activations, straight-through
gradients. A 0 weight ignores that input, which also saves gates. Exports to the bnn2tape format,
where neuron j fires when matches(x, w_j) >= threshold_j, counting only non-zero weights."""

import math

import numpy as np


DEAD_ZONE = 0.33


def sign(a):
    return np.where(a >= 0, 1.0, -1.0)


def tern(w):
    return np.where(np.abs(w) > DEAD_ZONE, sign(w), 0.0)


class Bnn:
    def __init__(self, n_in: int, hidden: int, n_out: int, rng: np.random.Generator):
        self.p = {
            "w1": rng.uniform(-1, 1, (hidden, n_in)),
            "b1": np.zeros(hidden),
            "w2": rng.uniform(-1, 1, (n_out, hidden)),
            "b2": np.zeros(n_out),
        }
        self.m = {k: np.zeros_like(v) for k, v in self.p.items()}
        self.v = {k: np.zeros_like(v) for k, v in self.p.items()}
        self.t = 0

    def forward(self, bits):
        p = self.p
        xs = 2 * bits - 1
        z1 = xs @ tern(p["w1"]).T + p["b1"]
        h = sign(z1)
        z2 = h @ tern(p["w2"]).T + p["b2"]
        return xs, z1, h, z2

    def step(self, bits, y, pos_weight, lr=0.01, bias_lr=0.2):
        """One Adam step on weighted BCE. Logits are scaled so the sigmoid does not saturate."""
        p = self.p
        xs, z1, h, z2 = self.forward(bits)
        n_in, hid = p["w1"].shape[1], p["w1"].shape[0]
        a2 = 1 / math.sqrt(hid)
        q = 1 / (1 + np.exp(-z2 * a2))
        w = np.where(y == 1, pos_weight, 1.0)
        dz2 = w * (q - y) * a2 / len(bits)
        g = {
            "w2": (dz2.T @ h) * (np.abs(p["w2"]) <= 1),
            "b2": dz2.sum(0),
        }
        dh = dz2 @ tern(p["w2"])
        dz1 = dh * (np.abs(z1 / math.sqrt(n_in)) <= 1)
        g["w1"] = (dz1.T @ xs) * (np.abs(p["w1"]) <= 1)
        g["b1"] = dz1.sum(0)
        self.t += 1
        for k in p:
            self.m[k] = 0.9 * self.m[k] + 0.1 * g[k]
            self.v[k] = 0.999 * self.v[k] + 0.001 * g[k] ** 2
            mh = self.m[k] / (1 - 0.9**self.t)
            vh = self.v[k] / (1 - 0.999**self.t)
            # biases live on the integer scale of match counts, so they need a bigger step
            p[k] -= (bias_lr if k[0] == "b" else lr) * mh / (np.sqrt(vh) + 1e-8)
        p["w1"].clip(-1, 1, out=p["w1"])
        p["w2"].clip(-1, 1, out=p["w2"])
        loss = -(w * (y * np.log(q + 1e-9) + (1 - y) * np.log(1 - q + 1e-9))).mean()
        return loss

    def predict(self, bits):
        return (self.forward(bits)[3] >= 0).astype(int)


def export(model: Bnn) -> dict:
    """Over the nnz non-zero weights: 2*matches - nnz + b >= 0  <=>  matches >= ceil((nnz - b) / 2)."""
    layers = []
    for w, b in ((model.p["w1"], model.p["b1"]), (model.p["w2"], model.p["b2"])):
        t = tern(w).astype(int)
        nnz = (t != 0).sum(1)
        th = [
            min(max(math.ceil((n - bj) / 2), 0), n + 1)
            for n, bj in zip(nnz.tolist(), b.tolist())
        ]
        layers.append({"weights": t.tolist(), "thresholds": th})
    return {"inputs": model.p["w1"].shape[1], "layers": layers}


def forward_exported(net: dict, x: list[int]) -> list[int]:
    """Same rule as bnn2tape's forward(), for checking the export."""
    a = x
    for layer in net["layers"]:
        a = [
            int(sum(wi != 0 and (wi == 1) == (ai == 1) for wi, ai in zip(w, a)) >= t)
            for w, t in zip(layer["weights"], layer["thresholds"])
        ]
    return a

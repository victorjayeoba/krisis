"""Train the detector on data/vectors.json and write weights.json for bnn2tape.

vectors.json: [{"token", "x": [bits], "risky": 0|1, "scam": 0|1, "split": "train"|"test"}]
Two outputs on the same label: "risky" tuned for recall (catch more), "scam" for precision (sure calls).
Usage: uv run python train.py [hidden]
"""

import json
import sys
from pathlib import Path

import numpy as np

from bnn import Bnn, export, forward_exported

HERE = Path(__file__).parent
HIDDEN = int(sys.argv[1]) if len(sys.argv) > 1 else 8
EPOCHS = 3000
SEED = 7


def load():
    rows = json.loads((HERE / "data" / "vectors.json").read_text())
    train = [r for r in rows if r["split"] == "train"]
    test = [r for r in rows if r["split"] == "test"]
    x = np.array([r["x"] for r in train], dtype=float)
    y = np.array([[r["risky"], r["scam"]] for r in train], dtype=float)
    return x, y, train, test


def metrics(net, rows, k):
    tp = fp = fn = tn = 0
    for r in rows:
        p, y = forward_exported(net, r["x"])[k], [r["risky"], r["scam"]][k]
        tp += p and y
        fp += p and not y
        fn += (not p) and y
        tn += (not p) and not y
    prec = tp / (tp + fp) if tp + fp else 0.0
    rec = tp / (tp + fn) if tp + fn else 0.0
    return {
        "precision": round(prec, 3),
        "recall": round(rec, 3),
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn,
    }


def main():
    rng = np.random.default_rng(SEED)
    x, y, train, test = load()
    model = Bnn(x.shape[1], HIDDEN, 2, rng)
    pos = y.mean(0).clip(1e-3, 1 - 1e-3)
    pos_weight = (1 - pos) / pos * np.array([3.0, 0.5])
    for _ in range(EPOCHS):
        model.step(x, y, pos_weight)

    net = export(model)
    trained = model.predict(x).tolist()
    exported = [forward_exported(net, row) for row in x.astype(int).tolist()]
    if trained != exported:
        raise SystemExit("export disagrees with the trained model")

    report = {
        "hidden": HIDDEN,
        "train_rows": len(train),
        "test_rows": len(test),
        "test": {"risky": metrics(net, test, 0), "scam": metrics(net, test, 1)},
        "train": {"risky": metrics(net, train, 0), "scam": metrics(net, train, 1)},
    }
    (HERE / "weights.json").write_text(json.dumps(net))
    # Every row's prediction, so the compiled circuit can be checked against Python exactly.
    rows = json.loads((HERE / "data" / "vectors.json").read_text())
    preds = [
        {"token": r["token"], "x": r["x"], "out": forward_exported(net, r["x"])}
        for r in rows
    ]
    (HERE / "data" / "preds.json").write_text(json.dumps(preds))
    (HERE / "report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report["test"], indent=2))


if __name__ == "__main__":
    main()

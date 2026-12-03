import numpy as np

from bnn import Bnn, export, forward_exported


def test_export_matches_model():
    rng = np.random.default_rng(0)
    model = Bnn(21, 8, 2, rng)
    model.p["b1"] = rng.normal(0, 3, 8)
    model.p["b2"] = rng.normal(0, 3, 2)
    x = rng.integers(0, 2, (2000, 21)).astype(float)
    net = export(model)
    assert model.predict(x).tolist() == [
        forward_exported(net, r) for r in x.astype(int).tolist()
    ]


def test_learns_a_simple_rule():
    rng = np.random.default_rng(1)
    x = rng.integers(0, 2, (800, 10)).astype(float)
    y = np.stack([x[:, 0], x[:, 0]], 1)
    model = Bnn(10, 4, 2, rng)
    for _ in range(500):
        model.step(x, y, np.array([1.0, 1.0]))
    assert (model.predict(x) == y).mean() > 0.95

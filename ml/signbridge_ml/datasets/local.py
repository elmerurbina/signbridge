"""The project's own dataset: landmarks captured by collect.py + build_dataset.py."""
from __future__ import annotations

import pickle
from pathlib import Path

import numpy as np

from ..paths import LOCAL_DATASET


def load_local(path: Path | str = LOCAL_DATASET):
    """Return (points, labels). ``points`` has shape (n, 21, 2).

    ``data.pickle`` stores the legacy ``x - min(x), y - min(y)`` vectors. That is
    a pure translation of the raw landmarks, so the hand geometry survives and
    the new features (which re-centre on the wrist) can be computed from it.
    """
    with open(path, "rb") as f:
        d = pickle.load(f)
    pts = np.asarray(d["data"], dtype=np.float64).reshape(-1, 21, 2)
    return pts, [str(y) for y in d["labels"]]

"""Hand-landmark feature engineering.

The original pipeline fed the classifier raw ``x - min(x)`` / ``y - min(y)``
coordinates. Those values change whenever the hand moves closer to or further
from the camera, rotates slightly, or is captured at a different resolution,
so the model learned "where the hand was" as much as "what shape it made".

This module turns 21 MediaPipe landmarks into a pose descriptor that is
invariant to translation and scale and robust to small rotations:

* wrist-centred, palm-size-normalised coordinates (42 values)
* pairwise distances between the wrist and the five fingertips (15 values)
* the bend angle at every finger joint (15 values)
* the spread angle between adjacent fingers (4 values)
"""
from __future__ import annotations

import numpy as np

N_LANDMARKS = 21
WRIST = 0
MIDDLE_MCP = 9
TIPS = (4, 8, 12, 16, 20)
# (a, b, c) triples: angle at b between segments b->a and b->c
FINGER_CHAINS = (
    (0, 1, 2, 3, 4),
    (0, 5, 6, 7, 8),
    (0, 9, 10, 11, 12),
    (0, 13, 14, 15, 16),
    (0, 17, 18, 19, 20),
)
JOINTS = tuple((ch[i - 1], ch[i], ch[i + 1]) for ch in FINGER_CHAINS for i in (1, 2, 3))
SPREAD = ((5, 9), (9, 13), (13, 17), (1, 5))  # MCP base points of adjacent fingers
_TIP_PAIRS = tuple((a, b) for i, a in enumerate((WRIST,) + TIPS) for b in ((WRIST,) + TIPS)[i + 1:])

FEATURE_DIM = 2 * N_LANDMARKS + len(_TIP_PAIRS) + len(JOINTS) + len(SPREAD)


def to_points(raw) -> np.ndarray:
    """Accept MediaPipe landmarks, a flat [x0, y0, x1, y1, ...] list or an (21, 2+) array."""
    if hasattr(raw, "landmark"):
        raw = [(lm.x, lm.y) for lm in raw.landmark]
    arr = np.asarray(raw, dtype=np.float64)
    if arr.ndim == 1:
        arr = arr.reshape(N_LANDMARKS, -1)
    return arr[:, :2]


def _angle(u: np.ndarray, v: np.ndarray) -> float:
    nu, nv = np.linalg.norm(u), np.linalg.norm(v)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    return float(np.arccos(np.clip(np.dot(u, v) / (nu * nv), -1.0, 1.0)))


def normalize(points: np.ndarray, aspect: float = 1.0) -> np.ndarray:
    """Centre on the wrist and divide by palm size.

    ``aspect`` is image width / height. MediaPipe normalises x by width and y by
    height, so multiplying x by the aspect ratio restores square pixels.
    """
    p = np.array(points, dtype=np.float64)
    p[:, 0] *= aspect
    p -= p[WRIST]
    scale = np.linalg.norm(p[MIDDLE_MCP])
    if scale < 1e-9:
        scale = np.abs(p).max() or 1.0
    return p / scale


def extract(raw, aspect: float = 1.0) -> np.ndarray:
    p = normalize(to_points(raw), aspect)
    dists = [np.linalg.norm(p[a] - p[b]) for a, b in _TIP_PAIRS]
    joints = [_angle(p[a] - p[b], p[c] - p[b]) for a, b, c in JOINTS]
    spread = [_angle(p[a] - p[WRIST], p[b] - p[WRIST]) for a, b in SPREAD]
    return np.concatenate([p.ravel(), dists, joints, spread]).astype(np.float32)


def extract_many(rows, aspect: float = 1.0) -> np.ndarray:
    return np.stack([extract(r, aspect) for r in rows]) if len(rows) else np.empty((0, FEATURE_DIM), np.float32)


def legacy(raw) -> list[float]:
    """The original 42-value feature, kept so ``data.pickle`` stays readable."""
    p = to_points(raw)
    return list((p - p.min(axis=0)).ravel())

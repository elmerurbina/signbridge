"""Landmark-space data augmentation.

Each class in the local dataset comes from a single short recording session,
so the model never sees the same sign at a different angle, distance or with
the other hand. Augmenting the 2D landmarks directly is cheap and simulates
those conditions without re-running MediaPipe on images.
"""
from __future__ import annotations

import numpy as np

from .features import to_points


def augment_points(points: np.ndarray, rng: np.random.Generator, mirror: bool = True) -> np.ndarray:
    p = to_points(points).copy()
    centre = p.mean(axis=0)
    p -= centre
    theta = rng.uniform(-np.pi / 12, np.pi / 12)  # ±15°
    c, s = np.cos(theta), np.sin(theta)
    p = p @ np.array([[c, -s], [s, c]]).T
    p *= rng.uniform(0.85, 1.15, size=2)  # mild anisotropic scale / perspective
    p += rng.normal(0, 0.006, size=p.shape)  # landmark jitter
    if mirror and rng.random() < 0.5:
        p[:, 0] = -p[:, 0]  # left hand <-> right hand
    return p + centre


def augment_dataset(rows, labels, copies: int = 3, seed: int = 0, mirror: bool = True):
    rng = np.random.default_rng(seed)
    out_rows, out_labels = [], []
    for r, y in zip(rows, labels):
        base = to_points(r)
        out_rows.append(base)
        out_labels.append(y)
        for _ in range(copies):
            out_rows.append(augment_points(base, rng, mirror))
            out_labels.append(y)
    return out_rows, out_labels

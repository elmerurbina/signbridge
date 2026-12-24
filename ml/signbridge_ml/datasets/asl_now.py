"""ASLNow! fingerspelling dataset (MIT licence).

https://huggingface.co/datasets/sid220/asl-now-fingerspelling

~2,100 samples of the 26 ASL letters recorded by several participants with the
MediaPipe Hand Landmarker. Each sample is a JSON list of 21 {x, y, z} points
stored in a folder named after its letter. Because it comes from many people
and cameras, it is the most useful signal we have for how well the model
generalises beyond the two people who recorded the local dataset.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np

from ..paths import EXTERNAL_DIR

REPO_ID = "sid220/asl-now-fingerspelling"
DEFAULT_DIR = EXTERNAL_DIR / "asl-now"


def download_asl_now(target: Path | str = DEFAULT_DIR) -> Path:
    from huggingface_hub import snapshot_download

    target = Path(target)
    snapshot_download(REPO_ID, repo_type="dataset", local_dir=str(target))
    return target


def load_asl_now(root: Path | str = DEFAULT_DIR, download: bool = True):
    """Return (points, labels) with points shaped (n, 21, 2)."""
    root = Path(root)
    if download and not any(root.glob("*/*.json")):
        download_asl_now(root)
    pts, labels = [], []
    for label_dir in sorted(p for p in root.iterdir() if p.is_dir() and not p.name.startswith(".")):
        for f in sorted(label_dir.glob("*.json")):
            lm = json.loads(f.read_text())
            if len(lm) != 21:
                continue
            pts.append([(p["x"], p["y"]) for p in lm])
            labels.append(label_dir.name.upper())
    return np.asarray(pts, dtype=np.float64), labels

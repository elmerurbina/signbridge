"""Export model stats + sample hand skeletons for the landing page.

    python -m signbridge_ml.export_web

Writes apps/landing/src/data/model.json so the site always shows the numbers
of the model that was actually trained.
"""
from __future__ import annotations

import json

import numpy as np

from . import features as F
from .datasets import load_local
from .paths import ML_DIR, MODEL_PATH, REPORTS_DIR

OUT = ML_DIR.parent / "apps" / "landing" / "src" / "data" / "model.json"
SHOWCASE = ["HOLA", "L", "V", "Y", "W", "B"]


def main():
    report = json.loads((REPORTS_DIR / "training_report.json").read_text())
    from .inference import SignModel

    model = SignModel()
    pts, labels = load_local()
    labels = np.asarray(labels)
    hands = []
    for lbl in SHOWCASE:
        sel = pts[labels == lbl]
        if not len(sel):
            continue
        # medoid: the most typical sample of the class
        feats = F.extract_many(list(sel))
        i = int(np.argmin(np.linalg.norm(feats - feats.mean(0), axis=1)))
        pred = model.predict(sel[i])
        p = F.normalize(sel[i])
        p[:, 1] *= -1  # y up
        p = (p - p.min(0)) / (p.max(0) - p.min(0)).max()
        hands.append({"label": lbl, "predicted": pred.label, "confidence": round(pred.confidence, 3),
                      "points": np.round(p, 4).tolist()})

    c = report["candidates"][report["model"]]
    out = {
        "model": report["model"],
        "classes": len(report["classes"]),
        "localSamples": report["local_samples"],
        "publicSamples": report.get("public_samples", 0),
        "trainedSamples": report["trained_samples"],
        "mergedLetters": report.get("merged_letters", []),
        "featureDim": report["feature_dim"],
        "accuracy": {"local": c["local"], "signers": c.get("signers")},
        "baseline": report.get("baseline", {}),
        "sizeMb": round(MODEL_PATH.stat().st_size / 1e6, 2),
        "legacySizeMb": 35.2,
        "connections": [list(e) for e in sorted(__import__("mediapipe").solutions.hands.HAND_CONNECTIONS)],
        "hands": hands,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=1))
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()

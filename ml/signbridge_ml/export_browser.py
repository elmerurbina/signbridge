"""Export the trained model so the web app can run it in the browser.

    python -m signbridge_ml.export_browser

Writes
* apps/web/public/model/signbridge-mlp.json  scaler + MLP weights (pure JSON, no runtime deps)
* apps/web/src/data/signs.json              one typical hand shape per class, used to *show*
                                            signs to the deaf person (speech -> sign)
* apps/web/tests/parity.json                landmarks + expected Python output, so the
                                            TypeScript port is tested against scikit-learn
"""
from __future__ import annotations

import json

import joblib
import numpy as np

from . import features as F
from .datasets import load_local
from .paths import ML_DIR, MODEL_PATH

WEB = ML_DIR.parent / "apps" / "web"


def _r(a, d=5):
    return np.round(np.asarray(a, dtype=np.float64), d).tolist()


def main():
    bundle = joblib.load(MODEL_PATH)
    pipe = bundle["model"]
    scaler, mlp = pipe.steps[0][1], pipe.steps[-1][1]
    if mlp.__class__.__name__ != "MLPClassifier" or mlp.activation != "relu":
        raise SystemExit("Browser export supports the relu MLP model only (train with --models mlp)")

    model = {
        "version": 2, "featureDim": F.FEATURE_DIM, "classes": [str(c) for c in mlp.classes_],
        "mean": _r(scaler.mean_, 6), "scale": _r(scaler.scale_, 6),
        "layers": [{"W": _r(W), "b": _r(b)} for W, b in zip(mlp.coefs_, mlp.intercepts_)],
        "meta": {k: bundle["meta"].get(k) for k in ("model", "public_dataset", "merged_letters", "candidates")},
    }
    (WEB / "public" / "model").mkdir(parents=True, exist_ok=True)
    (WEB / "public" / "model" / "signbridge-mlp.json").write_text(json.dumps(model, separators=(",", ":")))

    pts, labels = load_local()
    labels = np.asarray(labels)
    signs = {}
    for lbl in sorted(set(labels)):
        sel = pts[labels == lbl]
        feats = F.extract_many(list(sel))
        i = int(np.argmin(np.linalg.norm(feats - feats.mean(0), axis=1)))  # medoid
        p = F.normalize(sel[i])
        p = (p - p.min(0)) / (p.max(0) - p.min(0)).max()  # fit to unit box, y down (image coords)
        signs[lbl] = _r(p, 4)
    (WEB / "src" / "data").mkdir(parents=True, exist_ok=True)
    (WEB / "src" / "data" / "signs.json").write_text(json.dumps(signs, separators=(",", ":")))

    rng = np.random.default_rng(0)
    idx = rng.choice(len(pts), 40, replace=False)
    cases = []
    for i in idx:
        raw = pts[i]
        probs = pipe.predict_proba(F.extract(raw)[None])[0]
        cases.append({"points": _r(raw, 7), "features": _r(F.extract(raw), 6),
                      "label": str(mlp.classes_[int(np.argmax(probs))]), "prob": round(float(probs.max()), 6)})
    (WEB / "tests").mkdir(parents=True, exist_ok=True)
    (WEB / "tests" / "parity.json").write_text(json.dumps(cases))
    size = (WEB / "public" / "model" / "signbridge-mlp.json").stat().st_size / 1e6
    print(f"Exported browser model ({size:.2f} MB), {len(signs)} sign shapes, {len(cases)} parity cases")


if __name__ == "__main__":
    main()

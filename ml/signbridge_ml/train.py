"""Train the SignBridge hand-sign classifier.

    python -m signbridge_ml.train                 # local + compatible ASLNow! letters
    python -m signbridge_ml.train --public off    # local data only
    python -m signbridge_ml.train --public all    # merge every ASLNow! letter

Pipeline
--------
1. Load the local dataset (data/data.pickle) and, optionally, the public ASLNow!
   fingerspelling dataset (downloaded from Hugging Face on first use).
2. Decide which public letters are compatible with the local alphabet. The
   local data is not ASL, so some letters (L, M, P, ...) are signed differently.
   A public letter is merged only if a model trained on the public data
   recognises the local samples of that letter at least ``--min-agreement``
   of the time. Merging an incompatible letter would teach the model a wrong hand shape.
3. Augment landmarks (rotation, scale, jitter, mirroring), extract
   invariant features and compare several classifiers on two hold-out sets:
   * ``local``   - unseen frames from the local recordings
   * ``signers`` - unseen public samples from other people (generalisation)
4. Refit the best classifier on all data and save it with its metadata.
"""
from __future__ import annotations

import argparse
import io
import json
import time
from dataclasses import dataclass, field

import joblib
import numpy as np
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from . import features as F
from .augment import augment_dataset
from .datasets import load_asl_now, load_local
from .paths import MODEL_PATH, MODELS_DIR, REPORTS_DIR

CANDIDATES = {
    "extra_trees": lambda: ExtraTreesClassifier(n_estimators=150, min_samples_leaf=3, n_jobs=-1, random_state=0),
    "random_forest": lambda: RandomForestClassifier(n_estimators=150, min_samples_leaf=3, n_jobs=-1, random_state=0),
    "mlp": lambda: make_pipeline(
        StandardScaler(),
        MLPClassifier((256, 128), alpha=1e-3, max_iter=500, early_stopping=True, random_state=0),
    ),
}


@dataclass
class Split:
    train_pts: list = field(default_factory=list)
    train_y: list = field(default_factory=list)
    tests: dict = field(default_factory=dict)  # name -> (pts, labels)
    n_local: int = 0  # the first n_local training samples are local data


def compatible_letters(local_pts, local_y, pub_pts, pub_y, min_agreement: float) -> dict[str, float]:
    """Per-letter agreement: how often a public-trained model recognises local samples."""
    shared = sorted(set(local_y) & set(pub_y))
    if not shared:
        return {}
    p, y = augment_dataset(list(pub_pts), pub_y, copies=2, seed=1)
    m = ExtraTreesClassifier(n_estimators=200, n_jobs=-1, random_state=0).fit(F.extract_many(p), y)
    local_y = np.asarray(local_y)
    mask = np.isin(local_y, shared)
    pred = m.predict(F.extract_many(list(local_pts[mask])))
    truth = local_y[mask]
    return {L: float(np.mean(pred[truth == L] == L)) for L in shared}


def build_split(public: str, min_agreement: float, seed: int = 42):
    local_pts, local_y = load_local()
    lp_tr, lp_te, ly_tr, ly_te = train_test_split(
        list(local_pts), local_y, test_size=0.2, random_state=seed, stratify=local_y)
    split = Split(list(lp_tr), list(ly_tr), {"local": (lp_te, ly_te)}, n_local=len(ly_tr))
    info = {"local_samples": len(local_y), "local_classes": len(set(local_y)), "public": public}

    if public != "off":
        pub_pts, pub_y = load_asl_now()
        agreement = compatible_letters(local_pts, local_y, pub_pts, pub_y, min_agreement)
        keep = set(pub_y) if public == "all" else {L for L, a in agreement.items() if a >= min_agreement}
        sel = [i for i, y in enumerate(pub_y) if y in keep]
        pts = [pub_pts[i] for i in sel]
        ys = [pub_y[i] for i in sel]
        if sel:
            pp_tr, pp_te, py_tr, py_te = train_test_split(pts, ys, test_size=0.25, random_state=seed, stratify=ys)
            split.train_pts += pp_tr
            split.train_y += py_tr
            split.tests["signers"] = (pp_te, py_te)
        info.update(public_dataset="sid220/asl-now-fingerspelling (MIT)", public_samples=len(sel),
                    merged_letters=sorted(keep), letter_agreement={k: round(v, 3) for k, v in agreement.items()})
    return split, info


def artifact_mb(model) -> float:
    buf = io.BytesIO()
    joblib.dump(model, buf, compress=3)
    return len(buf.getvalue()) / 1e6


def featurize(pts, ys, copies: int, seed: int):
    if copies:
        pts, ys = augment_dataset(pts, ys, copies=copies, seed=seed)
    return F.extract_many(list(pts)), np.asarray(ys)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--public", choices=["compatible", "all", "off"], default="compatible")
    ap.add_argument("--min-agreement", type=float, default=0.6)
    ap.add_argument("--augment", type=int, default=3, help="augmented copies per sample")
    ap.add_argument("--tolerance", type=float, default=0.005,
                    help="accuracy a smaller model may give up versus the best one")
    ap.add_argument("--models", nargs="+", default=list(CANDIDATES), choices=list(CANDIDATES))
    args = ap.parse_args(argv)

    split, info = build_split(args.public, args.min_agreement)
    if "merged_letters" in info:
        print(f"Public letters merged ({len(info['merged_letters'])}): {' '.join(info['merged_letters'])}")
    X, y = featurize(split.train_pts, split.train_y, args.augment, seed=0)
    tests = {k: (F.extract_many(list(p)), np.asarray(t)) for k, (p, t) in split.tests.items()}

    # Baseline: the original pipeline (legacy features, default RandomForest, local data only)
    base_pts = split.train_pts[:split.n_local]
    base_y = split.train_y[:split.n_local]
    base = RandomForestClassifier(random_state=0, n_jobs=-1).fit([F.legacy(p) for p in base_pts], base_y)
    baseline = {k: float(base.score([F.legacy(q) for q in split.tests[k][0]], split.tests[k][1])) for k in tests}
    print("baseline       " + "  ".join(f"{k}={v:.4f}" for k, v in baseline.items()) + "  (original pipeline)")

    results = {}
    for name in args.models:
        t0 = time.time()
        m = CANDIDATES[name]().fit(X, y)
        scores = {k: float(m.score(Xt, yt)) for k, (Xt, yt) in tests.items()}
        results[name] = {**scores, "fit_seconds": round(time.time() - t0, 1), "size_mb": round(artifact_mb(m), 1)}
        print(f"{name:14s} " + "  ".join(f"{k}={v:.4f}" for k, v in scores.items())
              + f"  {results[name]['size_mb']} MB  ({results[name]['fit_seconds']}s)")

    # Score = mean hold-out accuracy. Among models within --tolerance of the best,
    # ship the smallest: it loads faster, runs faster and keeps the repo light.
    score = {n: float(np.mean([r[k] for k in tests])) for n, r in results.items()}
    top = max(score.values())
    best = min((n for n in score if score[n] >= top - args.tolerance), key=lambda n: results[n]["size_mb"])
    print(f"Best: {best} (mean hold-out accuracy {score[best]:.4f}, top {top:.4f})")

    # detailed report on the hold-out sets, then refit on everything
    m = CANDIDATES[best]().fit(X, y)
    reports = {k: classification_report(yt, m.predict(Xt), output_dict=True, zero_division=0)
               for k, (Xt, yt) in tests.items()}
    all_pts = split.train_pts + [p for pts, _ in split.tests.values() for p in pts]
    all_y = split.train_y + [l for _, ys in split.tests.values() for l in ys]
    Xa, ya = featurize(all_pts, all_y, args.augment, seed=1)
    final = CANDIDATES[best]().fit(Xa, ya)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    meta = {**info, "model": best, "feature_dim": F.FEATURE_DIM, "augment_copies": args.augment,
            "classes": sorted(set(ya)), "candidates": results, "baseline": baseline, "trained_samples": int(len(ya))}
    joblib.dump({"model": final, "labels": meta["classes"], "meta": meta, "version": 2}, MODEL_PATH, compress=3)
    (REPORTS_DIR / "training_report.json").write_text(json.dumps({**meta, "per_class": reports}, indent=2))
    print(f"Saved {MODEL_PATH} ({MODEL_PATH.stat().st_size / 1e6:.1f} MB) and reports/training_report.json")


if __name__ == "__main__":
    main()

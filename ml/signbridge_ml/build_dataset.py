"""Extract MediaPipe hand landmarks from images captured by ``collect.py``.

    python -m signbridge_ml.build_dataset [--images data/raw] [--out data/data.pickle]

Writes the same format as before ({"data": [...42 floats...], "labels": [...]})
so older tooling keeps working; ``train.py`` derives its features from it.
"""
from __future__ import annotations

import argparse
import pickle
from pathlib import Path

import cv2

from . import features as F
from .paths import LOCAL_DATASET, RAW_IMAGES_DIR


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--images", type=Path, default=RAW_IMAGES_DIR)
    ap.add_argument("--out", type=Path, default=LOCAL_DATASET)
    ap.add_argument("--append", action="store_true", help="add to the existing dataset instead of replacing it")
    args = ap.parse_args(argv)

    import mediapipe as mp

    data, labels = [], []
    if args.append and args.out.exists():
        with open(args.out, "rb") as f:
            old = pickle.load(f)
        data, labels = list(old["data"]), list(old["labels"])

    skipped = 0
    with mp.solutions.hands.Hands(static_image_mode=True, max_num_hands=1, min_detection_confidence=0.5) as hands:
        for label_dir in sorted(p for p in args.images.iterdir() if p.is_dir()):
            n = 0
            for img_path in sorted(label_dir.iterdir()):
                img = cv2.imread(str(img_path))
                if img is None:
                    continue
                res = hands.process(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
                if not res.multi_hand_landmarks:
                    skipped += 1
                    continue
                data.append(F.legacy(res.multi_hand_landmarks[0]))
                labels.append(label_dir.name)
                n += 1
            print(f"{label_dir.name:20s} {n} samples")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "wb") as f:
        pickle.dump({"data": data, "labels": labels}, f)
    print(f"Saved {len(data)} samples to {args.out} ({skipped} images without a detectable hand)")


if __name__ == "__main__":
    main()

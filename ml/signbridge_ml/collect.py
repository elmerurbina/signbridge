"""Capture webcam images for one or more sign labels.

    python -m signbridge_ml.collect HOLA GRACIAS --count 200

Tips for a model that generalises: record each sign in several short sessions,
move the hand around the frame, vary distance and lighting, and ideally record
more than one person. The capture pauses every ``--pause-every`` frames so
you can change position.
"""
from __future__ import annotations

import argparse

import cv2

from .paths import RAW_IMAGES_DIR


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("labels", nargs="+")
    ap.add_argument("--count", type=int, default=100)
    ap.add_argument("--pause-every", type=int, default=50)
    ap.add_argument("--camera", type=int, default=0)
    ap.add_argument("--overwrite", action="store_true")
    args = ap.parse_args(argv)

    cap = cv2.VideoCapture(args.camera)
    try:
        for label in args.labels:
            out = RAW_IMAGES_DIR / label
            out.mkdir(parents=True, exist_ok=True)
            start = 0 if args.overwrite else len(list(out.glob("*.jpg")))
            counter = 0
            while counter < args.count:
                # wait for the user before each batch
                while True:
                    ok, frame = cap.read()
                    if not ok:
                        raise SystemExit("Could not read from the camera")
                    view = cv2.flip(frame, 1)
                    cv2.putText(view, f'{label}: {counter}/{args.count} - "Q" para comenzar', (20, 40),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
                    cv2.imshow("SignBridge capture", view)
                    if cv2.waitKey(1) & 0xFF == ord("q"):
                        break
                batch_end = min(args.count, counter + args.pause_every)
                while counter < batch_end:
                    ok, frame = cap.read()
                    if not ok:
                        break
                    cv2.imwrite(str(out / f"{start + counter}.jpg"), frame)  # store unmirrored
                    view = cv2.flip(frame, 1)
                    cv2.putText(view, f"Capturando {counter + 1}/{args.count}", (10, 30),
                                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
                    cv2.imshow("SignBridge capture", view)
                    counter += 1
                    if cv2.waitKey(1) & 0xFF == 27:
                        raise SystemExit("Cancelled")
            print(f"{label}: saved {counter} images to {out}")
    finally:
        cap.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()

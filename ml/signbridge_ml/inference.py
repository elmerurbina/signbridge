"""Real-time hand-sign classification.

Compared with the original classifier this adds:

* invariant features (see ``features.py``), so distance to the camera and
  small rotations no longer change the prediction
* a confidence threshold: low-confidence frames return ``None`` instead of a
  random guess
* temporal smoothing: probabilities are averaged over the last few frames,
  which removes the flicker between similar signs during transitions
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass

import cv2
import joblib
import numpy as np

from . import features as F
from .paths import MODEL_PATH


@dataclass
class Prediction:
    label: str | None
    confidence: float
    top: list[tuple[str, float]]


class SignModel:
    """Frame-independent model wrapper: landmarks in, probabilities out."""

    def __init__(self, model_path=MODEL_PATH):
        bundle = joblib.load(model_path)
        self.model = bundle["model"]
        self.labels = list(self.model.classes_)
        self.meta = bundle.get("meta", {})

    def proba(self, landmarks) -> np.ndarray:
        return self.model.predict_proba(F.extract(landmarks)[None, :])[0]

    def predict(self, landmarks, k: int = 3) -> Prediction:
        p = self.proba(landmarks)
        idx = np.argsort(p)[::-1][:k]
        top = [(self.labels[i], float(p[i])) for i in idx]
        return Prediction(top[0][0], top[0][1], top)


class HandSignClassifier:
    """Webcam-frame classifier with smoothing. ``process_frame`` keeps the old API."""

    def __init__(self, model_path=MODEL_PATH, threshold: float = 0.55, window: int = 6, draw: bool = True):
        import mediapipe as mp

        self.sign_model = SignModel(model_path)
        self.labels = self.sign_model.labels
        self.threshold = threshold
        self.history: deque[np.ndarray] = deque(maxlen=window)
        self.draw = draw
        self.mp_hands = mp.solutions.hands
        self.mp_drawing = mp.solutions.drawing_utils
        self.hands = self.mp_hands.Hands(
            static_image_mode=False, max_num_hands=1,
            min_detection_confidence=0.6, min_tracking_confidence=0.5)
        self.last = Prediction(None, 0.0, [])

    def classify(self, frame_bgr) -> tuple[Prediction, object | None]:
        result = self.hands.process(cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB))
        if not result.multi_hand_landmarks:
            self.history.clear()
            self.last = Prediction(None, 0.0, [])
            return self.last, None
        hand = result.multi_hand_landmarks[0]
        self.history.append(self.sign_model.proba(hand))
        p = np.mean(self.history, axis=0)
        idx = np.argsort(p)[::-1][:3]
        top = [(self.labels[i], float(p[i])) for i in idx]
        label = top[0][0] if top[0][1] >= self.threshold else None
        self.last = Prediction(label, top[0][1], top)
        return self.last, hand

    def process_frame(self, frame):
        """Classify a raw (unmirrored) BGR frame; returns (mirrored annotated frame, label)."""
        pred, hand = self.classify(frame)
        out = frame.copy()
        if hand is not None and self.draw:
            self.mp_drawing.draw_landmarks(out, hand, self.mp_hands.HAND_CONNECTIONS)
        out = cv2.flip(out, 1)  # selfie view for display only
        if hand is None:
            cv2.putText(out, "No se detecto mano", (10, 100), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
        return out, pred.label

    def close(self):
        self.hands.close()

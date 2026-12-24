"""Two-panel desktop demo: sign recognition (left) + speech-to-sign (right).

    python -m signbridge_ml.app
"""
from __future__ import annotations

import threading

import cv2
import numpy as np

from .inference import HandSignClassifier

FONT = cv2.FONT_HERSHEY_SIMPLEX


def main():
    from .speech import SpeechToSign

    hand_classifier = HandSignClassifier()
    speech_to_sign = SpeechToSign()
    state = {"audio": "Esperando entrada de voz..."}

    def audio_loop():
        while True:
            state["audio"] = "Escuchando..."
            ok = speech_to_sign.listen_and_update()
            state["audio"] = (f"Frase reconocida: {speech_to_sign.last_recognized_phrase}" if ok
                              else "No se reconocio frase. Intentando nuevamente...")

    threading.Thread(target=audio_loop, daemon=True).start()

    cap = cv2.VideoCapture(0)
    print("Iniciando camara. Presiona 'Q' para salir.")
    while True:
        ok, frame = cap.read()
        if not ok:
            print("No se pudo acceder a la camara.")
            break

        left, _ = hand_classifier.process_frame(frame)
        pred = hand_classifier.last
        cv2.putText(left, "Persona sorda", (10, 30), FONT, 1, (255, 0, 0), 2)
        sign = cv2.resize(speech_to_sign.last_sign_image, (150, 150))
        left[10:160, left.shape[1] - 160:left.shape[1] - 10] = sign

        right = np.zeros_like(left)
        cv2.putText(right, "Persona oyente", (10, 30), FONT, 1, (255, 0, 0), 2)
        cv2.putText(right, state["audio"], (10, 70), FONT, 0.6, (255, 0, 0), 2)
        if pred.label is None:
            msg = "No se detecto expresion de mano." if not pred.top else "Sena poco clara..."
            cv2.putText(right, msg, (10, 140), FONT, 0.6, (255, 0, 0), 2)
        else:
            cv2.putText(right, f"Expresion detectada: {pred.label}", (10, 140), FONT, 0.8, (0, 200, 255), 2)
        for i, (lbl, p) in enumerate(pred.top):
            y = 190 + i * 32
            cv2.rectangle(right, (10, y - 18), (10 + int(300 * p), y + 4), (80, 160, 60), -1)
            cv2.putText(right, f"{lbl} {p:.0%}", (320, y), FONT, 0.6, (220, 220, 220), 1)

        cv2.imshow("SignBridge (Mano + Voz)", cv2.hconcat([left, right]))
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()

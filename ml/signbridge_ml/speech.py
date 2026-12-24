"""Speech -> sign image. Listens in Spanish and shows the matching sign."""
import os
import time

import cv2
import numpy as np
import speech_recognition as sr

from .paths import SIGN_IMAGES_DIR


class SpeechToSign:
    # Longer phrases first so "bien y tú" wins over "bien".
    phrase_to_image = {
        "estoy bien gracias": "BIEN.png",
        "buenos días": "BUENOS_DIAS.png",
        "cómo estás": "COMO_ESTAS.png",
        "bien y tú": "BIEN_Y_TU.png",
        "mucho gusto": "MUCHO_GUSTO.png",
        "gracias": "GRACIAS.png",
        "adiós": "ADIOS.png",
        "hola": "HOLA.jpeg",
    }

    def __init__(self, sign_images_dir=SIGN_IMAGES_DIR):
        self.sign_images_dir = str(sign_images_dir)
        self.recognizer = sr.Recognizer()
        self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)
        self.last_recognized_phrase = ""
        self.failed_attempts = 0

    def listen_and_update(self) -> bool:
        """Listen once. Returns True when a known phrase was recognised."""
        matched = None
        try:
            with sr.Microphone() as source:
                print("🎤 Ajustando al ruido ambiental...")
                self.recognizer.adjust_for_ambient_noise(source, duration=1)
                print("🎤 Escuchando (5 seg)...")
                audio = self.recognizer.listen(source, timeout=5, phrase_time_limit=5)

            text = self.recognizer.recognize_google(audio, language='es-ES').lower()
            print(f"🗣️ Dijiste: {text}")
            self.last_recognized_phrase = text

            for phrase in self.phrase_to_image:
                if phrase in text:
                    matched = phrase
                    break

            if matched:
                print(f"✔️ Frase reconocida: {matched}")
                img_path = os.path.join(self.sign_images_dir, self.phrase_to_image[matched])
                if os.path.exists(img_path):
                    img = cv2.imread(img_path)
                    img = cv2.resize(img, (640, 480))
                    self.last_sign_image = img
                    self.failed_attempts = 0
                else:
                    print(f"⚠️ Imagen no encontrada para '{matched}'")
                    self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)
            else:
                print("❓ Frase no reconocida en el conjunto disponible.")
                self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)
                self.failed_attempts += 1

            if self.failed_attempts >= 5:
                print("❌ Demasiados intentos fallidos. Deteniendo la grabación.")
                self.failed_attempts = 0
                self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)

        except sr.UnknownValueError:
            print("😕 No entendí lo que dijiste.")
            self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)
        except sr.RequestError:
            print("❌ Error con el servicio de reconocimiento de voz.")
            self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)
        except sr.WaitTimeoutError:
            print("⏰ Tiempo de espera agotado sin detectar voz.")
            self.last_sign_image = np.zeros((480, 640, 3), dtype=np.uint8)

        time.sleep(1)
        return matched is not None

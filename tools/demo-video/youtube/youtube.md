# YouTube upload: SignBridge demo

## Title (77 of 100 characters)

SignBridge: IA que traduce lengua de señas a voz y voz a señas en tiempo real

## Description

SignBridge es una aplicación de inteligencia artificial que permite conversar a una persona sorda y a una persona oyente en la misma pantalla, en tiempo real y desde el navegador.

✋ Señas → texto → voz: la cámara sigue 21 puntos de la mano, una red neuronal reconoce cada seña, arma la frase y la lee en voz alta.
🎤 Voz → texto → señas: lo que dice la persona oyente se transcribe y se muestra como señas, con deletreo para las palabras nuevas.

En este video, un firmante virtual y voces sintéticas mantienen una conversación con la app real. Cada seña la reconoce en vivo el modelo, que corre completamente en el dispositivo: el video de la cámara nunca sale del navegador.

⏱ Capítulos
0:00 Introducción
0:06 Saludo: "Hola, buenos días"
0:20 Presentaciones y deletreo de nombres
0:42 ¿Cómo estás?
0:58 Buscando el aula 12
1:18 Despedida

🧠 Cómo funciona
• MediaPipe Hand Landmarker para el seguimiento de la mano
• 76 rasgos invariantes a posición y escala: forma de la mano, distancias y ángulos de los dedos
• Red neuronal compacta (0,7 MB) entrenada con scikit-learn y ejecutada en TypeScript
• 98,6 % de precisión con personas que el modelo nunca vio (letras compartidas con el dataset público ASLNow!)
• Web Speech API para el reconocimiento y la síntesis de voz
• React + Vite, sitio en Astro + Tailwind CSS y API en Django, desplegados en Vercel

🌍 Hacia dónde va
Complementos para Google Meet, Microsoft Teams y Zoom, apoyo en escuelas y universidades, atención en hospitales y oficinas públicas, y apps móviles.

💻 Código abierto: https://github.com/elmerurbina/signbridge
🔗 Pruébalo: [enlace a la app]

Nota: en esta demostración la mano es un firmante virtual generado a partir de las formas de señas del dataset, y las frases de la persona oyente se envían a la app como lo haría el reconocimiento de voz del navegador. El reconocimiento de señas, la construcción de frases, la lectura en voz alta y la conversión de voz a señas funcionan en vivo.

#SignBridge #LenguaDeSeñas #InteligenciaArtificial #Accesibilidad #Inclusión

## Tags (467 of 500 characters, as YouTube counts them)

SignBridge, lengua de señas, lenguaje de señas, traductor de lengua de señas, inteligencia artificial, IA, accesibilidad, inclusión, personas sordas, comunidad sorda, reconocimiento de señas, sign language, sign language recognition, sign language translator, machine learning, visión por computadora, computer vision, MediaPipe, hand tracking, red neuronal, scikit-learn, TypeScript, React, voz a texto, texto a voz, educación inclusiva, deletreo, Nicaragua

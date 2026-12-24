export type Lang = "en" | "es";

export const REPO_URL = "https://github.com/elmerurbina/signbridge";
export const EMAIL = "elmerurbina570@gmail.com";
export const WHATSAPP = "https://wa.me/50577966272";
/** Where the live conversation app is hosted. Set PUBLIC_APP_URL when deploying. */
export const APP_URL: string = import.meta.env.PUBLIC_APP_URL ?? `${REPO_URL}/tree/main/apps/web`;

const en = {
  meta: {
    title: "SignBridge: real-time sign language ↔ speech",
    description:
      "SignBridge connects deaf and hearing people: it reads hand signs from a webcam and turns spoken words into signs, all in real time.",
  },
  nav: { how: "How it works", model: "Model", demo: "Demo", team: "About", contact: "Contact", github: "GitHub" },
  hero: {
    eyebrow: "Open source · Built in Nicaragua",
    title: ["Conversation,", "without the barrier."],
    lead:
      "SignBridge reads hand signs through a webcam and turns spoken words into signs, so deaf and hearing people can talk face to face in real time.",
    ctaDemo: "Watch the demo",
    ctaCode: "View the code",
    live: "Live prediction",
  },
  twoWay: {
    title: "Two people. Two languages. One screen.",
    sign: {
      tag: "Sign → Text",
      title: "For the person who signs",
      body: "The camera tracks 21 points on the hand and the model names the sign it sees, from letters and numbers to everyday phrases.",
    },
    voice: {
      tag: "Voice → Sign",
      title: "For the person who speaks",
      body: "Speech recognition listens in Spanish and shows the matching sign illustration, so the reply is understood without an interpreter.",
    },
  },
  how: {
    title: "How it works",
    lead: "Every frame goes through a light, fast pipeline that runs on a normal laptop CPU.",
    steps: [
      { t: "Capture", d: "A standard webcam frame, 30 times per second." },
      { t: "Track", d: "MediaPipe finds the hand and its 21 landmarks." },
      { t: "Describe", d: "76 features: wrist-centred shape, finger distances and joint angles. Position and scale don't matter." },
      { t: "Classify", d: "A compact neural network scores 63 signs." },
      { t: "Stabilise", d: "Scores are averaged across frames, and the app only shows a sign once it is confident." },
    ],
  },
  model: {
    title: "A model that generalises",
    lead:
      "The first version learned from two people in one room. It was near-perfect on them and lost on everyone else. I rebuilt the features, added augmentation, and trained with a public dataset recorded by many signers.",
    stats: {
      signers: "accuracy on signers it has never seen",
      local: "accuracy on held-out frames",
      classes: "signs: letters, numbers, phrases",
      size: "model size, down from",
    },
    before: "Original pipeline",
    after: "SignBridge v2",
    unseen: "Accuracy on unseen signers",
    note: "Unseen signers: held-out ASLNow! samples recorded by other people, for the letters both alphabets share.",
    dataset: "Public training data",
    datasetBody:
      "I added samples from the MIT-licensed ASLNow! fingerspelling dataset. The local alphabet is not ASL, so a compatibility check merges only the letters both alphabets sign the same way:",
  },
  demo: {
    title: "See it in action",
    lead: "A real conversation, recorded live with the app: one person signs, the other speaks.",
    tryTitle: "Try a conversation yourself",
    tryBody: "Runs in your browser. The sign model never leaves your device. Use Chrome or Edge for speech.",
    tryCta: "Open the live app",
  },
  story: {
    title: "A personal project",
    body: [
      "I'm Elmer Urbina, a developer from Nicaragua. I build SignBridge because a conversation shouldn't depend on whether both people know the same language.",
      "It started as a demo at the UNI Mathematics Fair in Juigalpa, to show how mathematics powers artificial intelligence. Since then I have rebuilt the model, trained it with public data and moved the whole experience into the browser. Next: mobile and video calls.",
    ],
    author: "Elmer Urbina",
    role: "Creator and developer",
    githubLabel: "GitHub profile",
  },
  contact: {
    title: "Let's talk",
    lead: "Questions, partnerships or want to help build the dataset? I would love to hear from you.",
    email: "Send an email",
    whatsapp: "Chat on WhatsApp",
  },
  footer: { rights: "SignBridge. Made with care in Nicaragua." },
  langSwitch: { label: "Español", href: "/es/" },
};

const es: typeof en = {
  meta: {
    title: "SignBridge: lengua de señas ↔ voz en tiempo real",
    description:
      "SignBridge conecta a personas sordas y oyentes: reconoce señas con la cámara y convierte la voz en señas, en tiempo real.",
  },
  nav: { how: "Cómo funciona", model: "Modelo", demo: "Demo", team: "Acerca de", contact: "Contacto", github: "GitHub" },
  hero: {
    eyebrow: "Código abierto · Hecho en Nicaragua",
    title: ["Conversar,", "sin barreras."],
    lead:
      "SignBridge reconoce señas con la cámara web y convierte la voz en señas, para que personas sordas y oyentes conversen cara a cara en tiempo real.",
    ctaDemo: "Ver la demo",
    ctaCode: "Ver el código",
    live: "Predicción en vivo",
  },
  twoWay: {
    title: "Dos personas. Dos lenguas. Una pantalla.",
    sign: {
      tag: "Seña → Texto",
      title: "Para quien se comunica con señas",
      body: "La cámara sigue 21 puntos de la mano y el modelo identifica la seña: letras, números y frases de uso diario.",
    },
    voice: {
      tag: "Voz → Seña",
      title: "Para quien habla",
      body: "El reconocimiento de voz escucha en español y muestra la ilustración de la seña correspondiente, sin necesidad de intérprete.",
    },
  },
  how: {
    title: "Cómo funciona",
    lead: "Cada fotograma pasa por un proceso ligero y rápido que funciona en el CPU de una laptop común.",
    steps: [
      { t: "Captura", d: "Un fotograma de cámara web, 30 veces por segundo." },
      { t: "Seguimiento", d: "MediaPipe detecta la mano y sus 21 puntos." },
      { t: "Descripción", d: "76 rasgos: forma centrada en la muñeca, distancias y ángulos de los dedos. La posición y la escala no importan." },
      { t: "Clasificación", d: "Una red neuronal compacta evalúa 63 señas." },
      { t: "Estabilización", d: "Las puntuaciones se promedian entre fotogramas y la app solo muestra una seña cuando está segura." },
    ],
  },
  model: {
    title: "Un modelo que generaliza",
    lead:
      "La primera versión aprendió de dos personas en una sola sala: casi perfecta con ellas y perdida con cualquier otra. Rediseñé los rasgos, añadí aumento de datos y entrené con un dataset público grabado por muchas personas.",
    stats: {
      signers: "de precisión con personas que nunca vio",
      local: "de precisión con fotogramas reservados",
      classes: "señas: letras, números y frases",
      size: "de tamaño, antes",
    },
    before: "Versión original",
    after: "SignBridge v2",
    unseen: "Precisión con personas nuevas",
    note: "Personas nuevas: muestras reservadas de ASLNow! grabadas por otras personas, en las letras que ambos alfabetos comparten.",
    dataset: "Datos públicos de entrenamiento",
    datasetBody:
      "Añadí muestras del dataset ASLNow! (licencia MIT). El alfabeto local no es ASL, así que una verificación de compatibilidad solo incorpora las letras que ambos alfabetos señan igual:",
  },
  demo: {
    title: "Míralo en acción",
    lead: "Una conversación real, grabada en vivo con la app: una persona hace señas y la otra habla.",
    tryTitle: "Prueba una conversación",
    tryBody: "Funciona en tu navegador. El modelo de señas nunca sale de tu dispositivo. Usa Chrome o Edge para la voz.",
    tryCta: "Abrir la app en vivo",
  },
  story: {
    title: "Un proyecto personal",
    body: [
      "Soy Elmer Urbina, desarrollador nicaragüense. Construyo SignBridge porque una conversación no debería depender de que ambas personas sepan la misma lengua.",
      "Empezó como una demostración en la Feria de Matemáticas de la UNI en Juigalpa, para mostrar cómo las matemáticas impulsan la inteligencia artificial. Desde entonces reconstruí el modelo, lo entrené con datos públicos y llevé toda la experiencia al navegador. Lo próximo: el móvil y las videollamadas.",
    ],
    author: "Elmer Urbina",
    role: "Creador y desarrollador",
    githubLabel: "Perfil de GitHub",
  },
  contact: {
    title: "Conversemos",
    lead: "¿Preguntas, alianzas o quieres ayudar a construir el dataset? Me encantaría saber de ti.",
    email: "Enviar un correo",
    whatsapp: "Escribir por WhatsApp",
  },
  footer: { rights: "SignBridge. Hecho con cariño en Nicaragua." },
  langSwitch: { label: "English", href: "/" },
};

export const content = { en, es };

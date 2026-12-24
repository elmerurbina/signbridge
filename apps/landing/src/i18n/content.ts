export type Lang = "en" | "es";

export const REPO_URL = "https://github.com/elmerurbina/signbridge";
export const EMAIL = "elmerurbina570@gmail.com";
export const WHATSAPP = "https://wa.me/50577966272";
export const DEMO_VIDEO_URL = "https://youtu.be/rr9yke9TE0k";
/** The live conversation app: served at /app/ by the same Vercel project (vercel.json). */
export const APP_URL: string =
  import.meta.env.PUBLIC_APP_URL ?? (import.meta.env.DEV ? "http://localhost:3000/app/" : "/app/");

const en = {
  meta: {
    title: "SignBridge: real-time sign language ↔ speech",
    description:
      "SignBridge translates between sign language and speech in real time, in the browser. Built for conversations, classrooms and video calls.",
  },
  nav: { how: "How it works", stack: "Technology", impact: "Impact", integrations: "Integrations", demo: "Demo", app: "Open the app" },
  hero: {
    eyebrow: "Real-time sign language AI · Open source",
    title: ["Every conversation,", "understood."],
    lead:
      "SignBridge turns hand signs into text and voice, and spoken words into signs, live in the browser. No interpreter booking, no special hardware: just a webcam and a microphone.",
    ctaApp: "Try it live",
    ctaDemo: "Watch the demo",
    live: "Live prediction",
    facts: [
      ["On-device", "sign recognition"],
      ["< 1 MB", "AI model"],
      ["63", "signs today"],
    ],
  },
  impact: {
    title: "Why it matters",
    lead:
      "Most hearing people don't sign, and interpreters are scarce and expensive. Everyday moments like a class, a doctor's visit or a meeting become barriers.",
    stats: [
      { v: "430M+", l: "people live with disabling hearing loss", s: "World Health Organization" },
      { v: "70M+", l: "deaf people worldwide", s: "World Federation of the Deaf" },
      { v: "300+", l: "different sign languages are used around the world", s: "World Federation of the Deaf" },
    ],
    points: [
      { t: "Independence", d: "Deaf users can talk directly with anyone, without waiting for an interpreter." },
      { t: "Inclusion in class", d: "Students follow what the teacher says, and can answer in their own language." },
      { t: "Privacy by design", d: "The camera feed is processed on the device. No video is uploaded." },
    ],
  },
  how: {
    title: "How it works",
    lead: "Two directions, one screen. Each side sees the conversation in the language they understand.",
    sign: {
      tag: "Sign → Text → Voice",
      body: "The webcam tracks 21 points on the hand. A neural network recognises each sign, builds the sentence and reads it aloud for the hearing person.",
    },
    voice: {
      tag: "Voice → Text → Sign",
      body: "Speech recognition transcribes the hearing person. Known phrases are shown as their sign and other words are fingerspelled, large enough to read from a distance.",
    },
    stepsTitle: "Inside every frame",
    steps: [
      { t: "Capture", d: "A normal webcam frame, around 30 times per second." },
      { t: "Track", d: "MediaPipe locates the hand and its 21 landmarks." },
      { t: "Describe", d: "76 features: hand shape, finger distances and joint angles. Position and distance don't matter." },
      { t: "Classify", d: "A compact neural network scores every sign it knows." },
      { t: "Stabilise", d: "Predictions are smoothed, and a sign is accepted only when it is held with confidence." },
    ],
  },
  stack: {
    title: "The technology",
    lead: "A complete AI product, from data to deployment, built with open tools.",
    groups: [
      {
        t: "Machine learning",
        items: [
          ["MediaPipe Hand Landmarker", "21-point hand tracking, in real time"],
          ["scikit-learn", "Feature pipeline, model selection and training"],
          ["Public data", "ASLNow! fingerspelling dataset (MIT), merged after a compatibility check"],
        ],
      },
      {
        t: "In the browser",
        items: [
          ["TypeScript inference", "The trained network runs locally, tested against Python for identical results"],
          ["Web Speech API", "Speech recognition and natural voice output"],
          ["React + Vite", "The live conversation app"],
        ],
      },
      {
        t: "Platform",
        items: [
          ["Astro + Tailwind CSS", "This site, in English and Spanish"],
          ["Django REST", "API service for accounts and integrations"],
          ["Vercel Services", "Site, app and API deployed as one project"],
        ],
      },
    ],
    model: {
      title: "Measured honestly",
      body: "The model is evaluated on people it has never seen, not only on frames from its own training sessions.",
      before: "First version",
      after: "Current model",
      unseen: "Accuracy on unseen signers",
      note: "Unseen signers: held-out samples from other people, for the letters both alphabets share.",
      cards: { local: "accuracy on held-out frames", size: "model size, down from" },
    },
  },
  integrations: {
    title: "Where SignBridge can go",
    lead: "The core works anywhere there is a camera and a microphone. These are the integrations it is designed for next.",
    badge: "Possible integration",
    items: [
      { t: "Google Meet, Microsoft Teams and Zoom", d: "A meeting add-on that adds signs as live captions for everyone, and shows what others say as signs for deaf participants." },
      { t: "Schools and universities", d: "Teacher speech shown as signs on a student's screen, inclusive group work, and fingerspelling practice with instant feedback." },
      { t: "Hospitals and public offices", d: "A tablet at the counter, so patients and citizens can be served directly at reception, pharmacies and government offices." },
      { t: "Customer service", d: "Banks, shops and transport can offer sign-language service at kiosks and on their websites." },
      { t: "Mobile apps", d: "The same on-device model packaged for phones, for conversations anywhere." },
      { t: "Developers", d: "An API and an embeddable widget, so other products can add sign language support." },
    ],
  },
  demo: {
    title: "See it in action",
    lead: "The real app, running live. A virtual signer and synthetic voices hold a conversation, and every sign is recognised by the model in the browser.",
    tryTitle: "Try a conversation yourself",
    tryBody: "Runs in your browser. The sign model never leaves your device. Use Chrome or Edge for speech.",
    tryCta: "Open the live app",
  },
  contact: {
    title: "Bring SignBridge to your school or platform",
    lead: "Interested in a pilot, an integration, or helping to build the dataset? Get in touch.",
    email: "Send an email",
    whatsapp: "Chat on WhatsApp",
    code: "View the code",
  },
  footer: { rights: "SignBridge. Real-time sign language AI." },
  langSwitch: { label: "Español", href: "/es/" },
};

const es: typeof en = {
  meta: {
    title: "SignBridge: lengua de señas ↔ voz en tiempo real",
    description:
      "SignBridge traduce entre lengua de señas y voz en tiempo real, en el navegador. Pensado para conversaciones, aulas y videollamadas.",
  },
  nav: { how: "Cómo funciona", stack: "Tecnología", impact: "Impacto", integrations: "Integraciones", demo: "Demo", app: "Abrir la app" },
  hero: {
    eyebrow: "IA de lengua de señas en tiempo real · Código abierto",
    title: ["Cada conversación,", "comprendida."],
    lead:
      "SignBridge convierte las señas en texto y voz, y la voz en señas, en vivo y en el navegador. Sin reservar intérpretes ni equipos especiales: solo una cámara web y un micrófono.",
    ctaApp: "Probar en vivo",
    ctaDemo: "Ver la demo",
    live: "Predicción en vivo",
    facts: [
      ["Local", "reconocimiento en el dispositivo"],
      ["< 1 MB", "modelo de IA"],
      ["63", "señas hoy"],
    ],
  },
  impact: {
    title: "Por qué importa",
    lead:
      "La mayoría de las personas oyentes no conoce la lengua de señas, y los intérpretes son escasos y costosos. Momentos cotidianos como una clase, una consulta médica o una reunión se vuelven barreras.",
    stats: [
      { v: "430M+", l: "personas viven con pérdida auditiva discapacitante", s: "Organización Mundial de la Salud" },
      { v: "70M+", l: "personas sordas en el mundo", s: "Federación Mundial de Sordos" },
      { v: "300+", l: "lenguas de señas distintas se usan en el mundo", s: "Federación Mundial de Sordos" },
    ],
    points: [
      { t: "Autonomía", d: "Las personas sordas pueden hablar directamente con cualquiera, sin esperar a un intérprete." },
      { t: "Inclusión en el aula", d: "El estudiantado sigue lo que dice el docente y puede responder en su propia lengua." },
      { t: "Privacidad desde el diseño", d: "La cámara se procesa en el dispositivo. No se sube ningún video." },
    ],
  },
  how: {
    title: "Cómo funciona",
    lead: "Dos direcciones, una pantalla. Cada persona ve la conversación en la lengua que entiende.",
    sign: {
      tag: "Seña → Texto → Voz",
      body: "La cámara sigue 21 puntos de la mano. Una red neuronal reconoce cada seña, arma la frase y la lee en voz alta para la persona oyente.",
    },
    voice: {
      tag: "Voz → Texto → Seña",
      body: "El reconocimiento de voz transcribe a la persona oyente. Las frases conocidas se muestran como su seña y las demás palabras se deletrean, en grande para leerlas a distancia.",
    },
    stepsTitle: "Dentro de cada fotograma",
    steps: [
      { t: "Captura", d: "Un fotograma normal de cámara web, unas 30 veces por segundo." },
      { t: "Seguimiento", d: "MediaPipe localiza la mano y sus 21 puntos." },
      { t: "Descripción", d: "76 rasgos: forma de la mano, distancias y ángulos de los dedos. La posición y la distancia no importan." },
      { t: "Clasificación", d: "Una red neuronal compacta evalúa cada seña que conoce." },
      { t: "Estabilización", d: "Las predicciones se suavizan y una seña solo se acepta cuando se mantiene con seguridad." },
    ],
  },
  stack: {
    title: "La tecnología",
    lead: "Un producto de IA completo, de los datos al despliegue, construido con herramientas abiertas.",
    groups: [
      {
        t: "Aprendizaje automático",
        items: [
          ["MediaPipe Hand Landmarker", "Seguimiento de 21 puntos de la mano en tiempo real"],
          ["scikit-learn", "Rasgos, selección de modelo y entrenamiento"],
          ["Datos públicos", "Dataset ASLNow! (MIT), integrado tras una verificación de compatibilidad"],
        ],
      },
      {
        t: "En el navegador",
        items: [
          ["Inferencia en TypeScript", "La red entrenada se ejecuta localmente, verificada contra Python"],
          ["Web Speech API", "Reconocimiento de voz y voz natural"],
          ["React + Vite", "La app de conversación en vivo"],
        ],
      },
      {
        t: "Plataforma",
        items: [
          ["Astro + Tailwind CSS", "Este sitio, en inglés y español"],
          ["Django REST", "Servicio de API para cuentas e integraciones"],
          ["Vercel Services", "Sitio, app y API desplegados como un solo proyecto"],
        ],
      },
    ],
    model: {
      title: "Medido con honestidad",
      body: "El modelo se evalúa con personas que nunca vio, no solo con fotogramas de sus propias sesiones de entrenamiento.",
      before: "Primera versión",
      after: "Modelo actual",
      unseen: "Precisión con personas nuevas",
      note: "Personas nuevas: muestras reservadas de otras personas, en las letras que ambos alfabetos comparten.",
      cards: { local: "de precisión con fotogramas reservados", size: "de tamaño, antes" },
    },
  },
  integrations: {
    title: "Hacia dónde puede llegar SignBridge",
    lead: "El núcleo funciona donde haya una cámara y un micrófono. Estas son las integraciones para las que está pensado.",
    badge: "Integración posible",
    items: [
      { t: "Google Meet, Microsoft Teams y Zoom", d: "Un complemento de reuniones que muestra las señas como subtítulos para todos, y lo que dicen los demás como señas para participantes sordos." },
      { t: "Escuelas y universidades", d: "La voz del docente como señas en la pantalla del estudiante, trabajo en grupo inclusivo y práctica de deletreo con retroalimentación inmediata." },
      { t: "Hospitales y oficinas públicas", d: "Una tableta en la ventanilla para atender directamente a pacientes y ciudadanos en recepción, farmacias y oficinas de gobierno." },
      { t: "Atención al cliente", d: "Bancos, tiendas y transporte pueden ofrecer atención en lengua de señas en quioscos y en sus sitios web." },
      { t: "Apps móviles", d: "El mismo modelo en el dispositivo, empaquetado para teléfonos, para conversar en cualquier lugar." },
      { t: "Desarrolladores", d: "Una API y un widget integrable para que otros productos sumen soporte de lengua de señas." },
    ],
  },
  demo: {
    title: "Míralo en acción",
    lead: "La app real, funcionando en vivo. Un firmante virtual y voces sintéticas conversan, y el modelo reconoce cada seña en el navegador.",
    tryTitle: "Prueba una conversación",
    tryBody: "Funciona en tu navegador. El modelo de señas nunca sale de tu dispositivo. Usa Chrome o Edge para la voz.",
    tryCta: "Abrir la app en vivo",
  },
  contact: {
    title: "Lleva SignBridge a tu escuela o plataforma",
    lead: "¿Te interesa un piloto, una integración o ayudar a construir el dataset? Escríbenos.",
    email: "Enviar un correo",
    whatsapp: "Escribir por WhatsApp",
    code: "Ver el código",
  },
  footer: { rights: "SignBridge. IA de lengua de señas en tiempo real." },
  langSwitch: { label: "English", href: "/" },
};

export const content = { en, es };

// A short, realistic first meeting at the university library, written only
// with signs the model knows (phrases, numbers and fingerspelled names).
// Shown in the app's "Guion" panel so two people can perform it for a demo.
export interface ScriptLine { who: "signer" | "speaker"; say: string; signs?: string }

export const DEMO_SCRIPT: ScriptLine[] = [
  { who: "speaker", say: "Hola, buenos días." },
  { who: "signer", say: "Hola. Buenos días.", signs: "HOLA · BUENOS DÍAS" },
  { who: "speaker", say: "Mucho gusto. Soy Luis." },
  { who: "signer", say: "Mucho gusto. Ana.", signs: "MUCHO GUSTO · A-N-A" },
  { who: "speaker", say: "¿Cómo estás, Ana?" },
  { who: "signer", say: "Estoy bien, gracias. ¿Cómo estás?", signs: "ESTOY BIEN GRACIAS · CÓMO ESTÁS" },
  { who: "speaker", say: "Estoy bien, gracias. ¿Qué aula?" },
  { who: "signer", say: "12. Por favor.", signs: "12 · POR FAVOR" },
  { who: "speaker", say: "Aula 12. Adiós, Ana." },
  { who: "signer", say: "Adiós.", signs: "ADIÓS" },
];

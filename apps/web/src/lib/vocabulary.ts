// Mapping between model labels and Spanish text, in both directions.

/** Whole-phrase signs the model knows, with how they read in Spanish. */
export const PHRASES: Record<string, string> = {
  HOLA: "Hola",
  BUENOS_DIAS: "Buenos días",
  BUENAS_NOCHES: "Buenas noches",
  COMO_ESTAS: "¿Cómo estás?",
  ESTOY_BIEN_GRACIAS: "Estoy bien, gracias",
  MUCHO_GUSTO: "Mucho gusto",
  POR_FAVOR: "Por favor",
  ADIOS: "Adiós",
};

const NUMBER_WORDS: Record<string, string> = { "1MILLON": "1 millón" };

export const isLetter = (label: string) => /^[A-ZÑ]$/.test(label);
export const isNumber = (label: string) => /^\d+$/.test(label) || label in NUMBER_WORDS;

export function labelText(label: string): string {
  return PHRASES[label] ?? NUMBER_WORDS[label] ?? label;
}

/**
 * Builds the sentence a deaf user is signing. Consecutive letters form one
 * fingerspelled word; phrases and numbers are their own words.
 */
export function composeMessage(tokens: string[]): string {
  // words: phrases/numbers as-is, consecutive letters as one fingerspelled word
  const words: { text: string; phrase: boolean }[] = [];
  let spelling = "";
  const flush = () => {
    if (spelling) words.push({ text: spelling.charAt(0) + spelling.slice(1).toLowerCase(), phrase: false });
    spelling = "";
  };
  for (const t of tokens) {
    if (isLetter(t)) spelling += t;
    else { flush(); words.push({ text: labelText(t), phrase: t in PHRASES }); }
  }
  flush();
  // a phrase sign starts a new sentence
  let s = "";
  words.forEach((w, i) => {
    if (i === 0) s = w.text;
    else if (w.phrase) s += (/[.?!]$/.test(s) ? " " : ". ") + w.text;
    else s += " " + w.text;
  });
  if (s && !/[.?!]$/.test(s)) s += ".";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zñ0-9 ]/g, " ").replace(/\s+/g, " ").trim();

const PHRASE_INDEX = Object.entries(PHRASES)
  .map(([label, text]) => ({ label, words: fold(text).split(" ") }))
  .sort((a, b) => b.words.length - a.words.length);

export interface SignToken { label: string; caption: string; kind: "phrase" | "letter" | "number" }

/**
 * Converts what the hearing person said into signs: known phrases become
 * their sign, numbers the model knows become number signs, and every other
 * word is fingerspelled letter by letter.
 */
export function textToSigns(text: string, known: Set<string>): SignToken[] {
  const words = fold(text.replace(/ñ/gi, "n")).split(" ").filter(Boolean);
  const out: SignToken[] = [];
  let i = 0;
  while (i < words.length) {
    const match = PHRASE_INDEX.find((p) => known.has(p.label) && p.words.every((w, k) => words[i + k] === w));
    if (match) {
      out.push({ label: match.label, caption: PHRASES[match.label], kind: "phrase" });
      i += match.words.length;
      continue;
    }
    const w = words[i++];
    if (/^\d+$/.test(w) && known.has(w)) { out.push({ label: w, caption: w, kind: "number" }); continue; }
    for (const ch of w.toUpperCase()) if (known.has(ch)) out.push({ label: ch, caption: ch, kind: "letter" });
  }
  return out;
}

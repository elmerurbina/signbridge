// Thin wrappers over the browser's Web Speech API.
// Recognition: Chrome / Edge (sends audio to the browser vendor's service).
// Synthesis: every modern browser, using the voices installed on the device.

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null;
};

export const speechRecognitionSupported = () =>
  typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

export class Listener {
  private rec: Rec | null = null;
  private wanted = false;

  constructor(
    private handlers: { onInterim: (t: string) => void; onFinal: (t: string) => void; onState: (listening: boolean, error?: string) => void },
    public lang = "es-ES",
  ) {}

  start() {
    const Ctor = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!Ctor) return this.handlers.onState(false, "Este navegador no permite reconocimiento de voz. Usa Chrome o Edge.");
    this.wanted = true;
    const rec: Rec = new Ctor();
    rec.lang = this.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) this.handlers.onFinal(r[0].transcript.trim());
        else interim += r[0].transcript;
      }
      this.handlers.onInterim(interim.trim());
    };
    rec.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") this.handlers.onState(false, `Micrófono: ${e.error}`); };
    rec.onend = () => { if (this.wanted) rec.start(); else this.handlers.onState(false); }; // Chrome stops after silence
    rec.start();
    this.rec = rec;
    this.handlers.onState(true);
  }

  stop() {
    this.wanted = false;
    this.rec?.stop();
    this.rec = null;
    this.handlers.onInterim("");
  }

  /** Pause while the app itself is speaking, so it doesn't transcribe its own voice. */
  async whileMuted(fn: () => Promise<void>) {
    const was = this.wanted;
    if (was) { this.wanted = false; this.rec?.abort(); }
    try { await fn(); } finally { if (was) this.start(); }
  }
}

export function speak(text: string, lang = "es-ES"): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith(lang.slice(0, 2)));
    if (voice) u.voice = voice;
    u.rate = 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

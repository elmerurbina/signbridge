import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { CameraPanel } from "./components/CameraPanel";
import { HandGlyph, knownShapes } from "./components/HandGlyph";
import { SignPlayer } from "./components/SignPlayer";
import { DEMO_SCRIPT } from "./demoScript";
import { createHandTracker } from "./lib/handTracker";
import { SignMLP } from "./lib/mlp";
import { VirtualSigner } from "./lib/virtualSigner";
import { DemoRecorder, MAX_DEMO_SECONDS } from "./lib/recorder";
import { Listener, speak, speechRecognitionSupported } from "./lib/speech";
import { composeMessage, labelText, textToSigns, type SignToken } from "./lib/vocabulary";

interface Message { id: number; from: "signer" | "speaker"; text: string; signs?: SignToken[]; tokens?: string[]; at: Date }

const AUTO_SEND_MS = 2200; // send the signed message after the hand has been down this long
// ?virtual: a drawn signer replaces the camera (demos, or trying the app without a webcam)
const VIRTUAL = new URLSearchParams(location.search).has("virtual");
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function App() {
  const [model, setModel] = useState<SignMLP | null>(null);
  const [tracker, setTracker] = useState<HandLandmarker | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [virtual, setVirtual] = useState<VirtualSigner | null>(null);

  useEffect(() => {
    Promise.all([SignMLP.load(), VIRTUAL ? null : createHandTracker()])
      .then(([m, t]) => { setModel(m); setTracker(t); })
      .catch((e) => setLoadError(String(e?.message ?? e)));
  }, []);

  const start = async () => {
    if (VIRTUAL) {
      const v = new VirtualSigner();
      setVirtual(v); setTracker(v.tracker); setStream(v.stream);
      return;
    }
    try {
      setCamError(null);
      setStream(await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }, audio: false }));
    } catch (e: any) {
      setCamError(e?.name === "NotAllowedError" ? "Necesitamos permiso para usar la cámara." : `No se pudo abrir la cámara (${e?.message ?? e}).`);
    }
  };

  const ready = model && (tracker || VIRTUAL);
  if (!stream || !ready) {
    return (
      <main className="grid h-full place-items-center p-6">
        <div className="w-full max-w-xl text-center">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="mx-auto size-24 rounded-[1.6rem] ring-1 ring-white/15" />
          <h1 className="mt-6 text-4xl font-bold tracking-tight">SignBridge</h1>
          <p className="mt-3 text-lg text-white/70">Una conversación en tiempo real entre una persona que usa lengua de señas y una persona que habla.</p>
          <ol className="mx-auto mt-8 max-w-md space-y-3 text-left text-white/80">
            <li className="flex gap-3"><span className="font-mono text-sun">1</span>Quien hace señas se coloca frente a la cámara.</li>
            <li className="flex gap-3"><span className="font-mono text-sun">2</span>Quien habla usa el micrófono; ve lo que se dice en texto y lo escucha en voz alta.</li>
            <li className="flex gap-3"><span className="font-mono text-sun">3</span>Lo que se dice aparece como señas para la persona sorda.</li>
          </ol>
          <button onClick={start} disabled={!ready}
            className="mt-10 rounded-full bg-sun px-8 py-4 text-lg font-semibold text-ink transition enabled:hover:-translate-y-0.5 disabled:opacity-50">
            {ready ? "Iniciar conversación" : loadError ? "Error al cargar" : "Cargando modelo…"}
          </button>
          {(loadError || camError) && <p className="mt-4 text-sm text-red-300" role="alert">{loadError ?? camError}</p>}
          <p className="mt-8 text-xs text-white/40">Todo el reconocimiento de señas ocurre en este dispositivo. El reconocimiento de voz usa el servicio del navegador.</p>
        </div>
      </main>
    );
  }
  return <Conversation model={model!} tracker={tracker!} stream={stream} virtual={virtual} />;
}

function Conversation({ model, tracker, stream, virtual }: { model: SignMLP; tracker: HandLandmarker; stream: MediaStream; virtual: VirtualSigner | null }) {
  const known = useMemo(() => { const s = knownShapes(); return new Set(model.classes.filter((c) => s.has(c))); }, [model]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState<string[]>([]);
  const [handVisible, setHandVisible] = useState(false);
  const [autoSendAt, setAutoSendAt] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string>();
  const [interim, setInterim] = useState("");
  const [forSigner, setForSigner] = useState<{ tokens: SignToken[]; key: number }>({ tokens: [], key: 0 });
  const [showScript, setShowScript] = useState(false);
  const [recording, setRecording] = useState<number | null>(null);
  const [recorded, setRecorded] = useState<{ url: string; name: string } | null>(null);
  const idRef = useRef(0);
  const listener = useRef<Listener | null>(null);
  const recorder = useRef<DemoRecorder | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const push = (m: Omit<Message, "id" | "at">) => setMessages((ms) => [...ms, { ...m, id: ++idRef.current, at: new Date() }]);

  // ---- the person who signs ----
  const onCommit = useCallback((label: string) => setDraft((d) => [...d, label]), []);

  const sendDraft = useCallback(async () => {
    const tokens = draftRef.current;
    if (!tokens.length) return;
    const text = composeMessage(tokens);
    setDraft([]);
    setAutoSendAt(null);
    push({ from: "signer", text, tokens });
    const say = () => speak(text, "es-ES");
    await (listener.current ? listener.current.whileMuted(say) : say());
  }, []);

  // auto-send when the hand rests for a moment after signing
  useEffect(() => {
    if (handVisible || !draft.length) { setAutoSendAt(null); return; }
    const at = Date.now() + AUTO_SEND_MS;
    setAutoSendAt(at);
    const t = window.setTimeout(sendDraft, AUTO_SEND_MS);
    return () => window.clearTimeout(t);
  }, [handVisible, draft, sendDraft]);

  // ---- the person who speaks ----
  const onFinal = useCallback((text: string) => {
    if (!text) return;
    const signs = textToSigns(text, known);
    const pretty = text.charAt(0).toUpperCase() + text.slice(1);
    push({ from: "speaker", text: pretty, signs });
    setForSigner((f) => ({ tokens: signs, key: f.key + 1 }));
  }, [known]);

  const toggleMic = () => {
    if (listening) { listener.current?.stop(); listener.current = null; setListening(false); return; }
    const l = new Listener({ onInterim: setInterim, onFinal, onState: (on, err) => { setListening(on); setMicError(err); } }, "es-ES");
    listener.current = l;
    l.start();
  };
  useEffect(() => () => listener.current?.stop(), []);

  // Automation hooks (development, or virtual-signer demos): inject speech and drive the signer.
  useEffect(() => {
    if (!import.meta.env.DEV && !virtual) return;
    (window as any).__signbridge = {
      hear: onFinal, sign: onCommit, send: sendDraft, interim: setInterim, listening: setListening,
      perform: (labels: string[]) => virtual?.perform(labels),
    };
  }, [onFinal, onCommit, sendDraft, virtual]);

  // ---- recording the demo ----
  const toggleRecord = async () => {
    if (recorder.current) { recorder.current.stop(); return; }
    const r = new DemoRecorder();
    recorder.current = r;
    try {
      setRecorded(null);
      await r.start((s) => setRecording(s), (file) => {
        recorder.current = null;
        setRecording(null);
        const url = URL.createObjectURL(file);
        setRecorded({ url, name: file.name });
        const a = document.createElement("a");
        a.href = url; a.download = file.name; a.click();
      });
      setRecording(0);
    } catch {
      recorder.current = null;
      setRecording(null);
    }
  };

  // keyboard: Enter send, Backspace undo last sign, M microphone
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "Enter") sendDraft();
      else if (e.key === "Backspace") setDraft((d) => d.slice(0, -1));
      else if (e.key.toLowerCase() === "m") toggleMic();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => { thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: "smooth" }); }, [messages, interim]);

  const autoSendLeft = autoSendAt ? Math.max(0, autoSendAt - Date.now()) : 0;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3">
        <div className="flex items-center gap-3">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="size-9 rounded-[0.6rem] ring-1 ring-white/15" />
          <span className="text-lg font-bold">SignBridge</span>
          <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70 sm:inline">Conversación en vivo</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <button onClick={() => setShowScript((s) => !s)} className="rounded-full px-3 py-1.5 text-white/75 hover:bg-white/10">Guion</button>
          <button onClick={() => { setMessages([]); setDraft([]); setForSigner({ tokens: [], key: 0 }); }} className="rounded-full px-3 py-1.5 text-white/75 hover:bg-white/10">Nueva</button>
          <button onClick={toggleRecord} className={`flex items-center gap-2 rounded-full px-4 py-1.5 font-semibold ${recording != null ? "bg-red-500 text-white" : "bg-white/10 hover:bg-white/15"}`}>
            <span className={`size-2.5 rounded-full ${recording != null ? "animate-pulse bg-white" : "bg-red-400"}`} />
            {recording != null ? `${fmt(recording)} / ${fmt(MAX_DEMO_SECONDS)}` : "Grabar demo"}
          </button>
        </div>
      </header>

      {recorded && (
        <div className="flex items-center justify-center gap-3 bg-mint/20 px-4 py-2 text-sm">
          Video guardado: <a className="font-semibold underline" href={recorded.url} download={recorded.name}>{recorded.name}</a>
          <button className="text-white/60" onClick={() => setRecorded(null)} aria-label="Cerrar">✕</button>
        </div>
      )}

      <main className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-[1.45fr_1fr]">
        {/* LEFT: the person who signs */}
        <section className="flex min-h-0 flex-col gap-3" aria-label="Persona que hace señas">
          <RoleTag color="bg-sun" title="Persona sorda" subtitle="Hace señas a la cámara" />
          <div className="min-h-0 flex-1">
            <CameraPanel tracker={tracker} model={model} stream={stream} onCommit={onCommit} onHandChange={setHandVisible}>
              {virtual && (
                <span className="absolute top-14 left-3 rounded-full bg-sun px-3 py-1 text-xs font-semibold text-ink">Firmante virtual</span>
              )}
              {forSigner.tokens.length > 0 && (
                <div className="absolute top-4 right-4 rounded-3xl bg-ink/90 p-4 shadow-2xl backdrop-blur">
                  <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-sky">Te dicen</p>
                  <SignPlayer tokens={forSigner.tokens} playKey={forSigner.key} size={190} />
                </div>
              )}
            </CameraPanel>
          </div>
          <div className="rounded-2xl bg-ink-2 p-3">
            <div className="flex items-center gap-3">
              <div className="flex min-h-12 flex-1 flex-wrap items-center gap-1.5">
                {draft.length === 0 ? (
                  <span className="text-white/45">Haz una seña y mantenla un momento…</span>
                ) : (
                  draft.map((t, i) => <span key={i} className="animate-pop rounded-lg bg-white/10 px-2 py-1 font-mono text-sm">{labelText(t)}</span>)
                )}
              </div>
              <button onClick={() => setDraft((d) => d.slice(0, -1))} disabled={!draft.length} className="rounded-full px-3 py-2 text-sm text-white/70 hover:bg-white/10 disabled:opacity-30">Borrar</button>
              <button onClick={sendDraft} disabled={!draft.length} className="rounded-full bg-sun px-5 py-2 font-semibold text-ink disabled:opacity-30">Enviar</button>
            </div>
            {draft.length > 0 && (
              <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                <span className="text-white/85">“{composeMessage(draft)}”</span>
                {autoSendAt && <span className="font-mono text-xs text-white/50">baja la mano: se envía en {Math.ceil(autoSendLeft / 1000)} s</span>}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: shared conversation + the person who speaks */}
        <section className="flex min-h-0 flex-col gap-3" aria-label="Conversación">
          <RoleTag color="bg-sky" title="Persona oyente" subtitle="Habla al micrófono · escucha las señas" />
          <div ref={thread} className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-3xl bg-ink-2 p-4" aria-live="polite">
            {messages.length === 0 && !interim && (
              <p className="mt-10 text-center text-white/40">La conversación aparecerá aquí.</p>
            )}
            {messages.map((m) => <Bubble key={m.id} m={m} />)}
            {interim && (
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md border border-dashed border-sky/40 px-4 py-2 text-white/60">{interim}…</div>
            )}
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-ink-2 p-3">
            <button onClick={toggleMic} disabled={!speechRecognitionSupported()}
              className={`grid size-14 shrink-0 place-items-center rounded-full transition ${listening ? "bg-sky text-ink shadow-[0_0_0_8px_rgba(142,202,230,.18)]" : "bg-white/10 hover:bg-white/15"}`}
              aria-label={listening ? "Detener micrófono" : "Activar micrófono"}>
              <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm7 9a7 7 0 0 1-14 0m7 7v3" /></svg>
            </button>
            <div className="text-sm">
              <p className="font-semibold">{listening ? "Escuchando en español…" : "Micrófono apagado"}</p>
              <p className="text-white/55">{micError ?? (speechRecognitionSupported() ? "Pulsa M o el botón para hablar" : "Usa Chrome o Edge para el reconocimiento de voz")}</p>
            </div>
          </div>
        </section>
      </main>

      {showScript && <ScriptPanel onClose={() => setShowScript(false)} />}
    </div>
  );
}

function RoleTag({ color, title, subtitle }: { color: string; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <span className={`size-2.5 rounded-full ${color}`} />
      <span className="font-semibold">{title}</span>
      <span className="text-sm text-white/50">{subtitle}</span>
    </div>
  );
}

function Bubble({ m }: { m: Message }) {
  const time = m.at.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
  if (m.from === "signer") {
    return (
      <div className="animate-pop max-w-[85%]">
        <div className="rounded-2xl rounded-bl-md bg-sun px-4 py-2.5 text-lg font-medium text-ink">{m.text}</div>
        <p className="mt-1 px-1 text-xs text-white/45">✋ Señas · leído en voz alta · {time}</p>
      </div>
    );
  }
  return (
    <div className="animate-pop ml-auto max-w-[85%]">
      <div className="rounded-2xl rounded-br-md bg-sky px-4 py-2.5 text-lg font-medium text-ink">{m.text}</div>
      {m.signs && m.signs.length > 0 && (
        <div className="mt-1.5 flex flex-wrap justify-end gap-1">
          {m.signs.map((s, i) => (
            <span key={i} className="flex flex-col items-center rounded-lg bg-white/90 px-1 pt-0.5" title={s.caption}>
              <HandGlyph label={s.label} size={34} dark />
              <span className="pb-0.5 font-mono text-[9px] text-ink">{s.kind === "phrase" ? s.caption.replace(/[¿?,]/g, "").split(" ")[0] : s.caption}</span>
            </span>
          ))}
        </div>
      )}
      <p className="mt-1 px-1 text-right text-xs text-white/45">🎤 Voz → señas · {time}</p>
    </div>
  );
}

function ScriptPanel({ onClose }: { onClose: () => void }) {
  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-96 overflow-y-auto border-l border-white/10 bg-ink p-5 shadow-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Guion de demostración</h2>
        <button onClick={onClose} className="text-white/60" aria-label="Cerrar">✕</button>
      </div>
      <p className="mt-2 text-sm text-white/60">Primer encuentro en la biblioteca. Unos 90 segundos. Pulsa “Grabar demo”, comparte esta pestaña y cierra este panel.</p>
      <ol className="mt-5 space-y-3">
        {DEMO_SCRIPT.map((l, i) => (
          <li key={i} className="rounded-xl bg-white/5 p-3">
            <p className={`text-xs font-semibold ${l.who === "signer" ? "text-sun" : "text-sky"}`}>{l.who === "signer" ? "✋ Ana (señas)" : "🎤 Luis (voz)"}</p>
            <p className="mt-1">{l.say}</p>
            {l.signs && <p className="mt-1 font-mono text-xs text-white/50">{l.signs}</p>}
          </li>
        ))}
      </ol>
    </aside>
  );
}

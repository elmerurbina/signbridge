import { useEffect, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { extract, type Pt } from "../lib/features";
import type { SignMLP } from "../lib/mlp";
import { SignRecognizer, type RecognizerState } from "../lib/recognizer";
import { HAND_CONNECTIONS } from "../lib/handTracker";
import { labelText } from "../lib/vocabulary";

const TRAIN_ASPECT = 4 / 3; // the local dataset was captured at 640x480
const TIPS = new Set([4, 8, 12, 16, 20]);

interface Props {
  tracker: HandLandmarker;
  model: SignMLP;
  stream: MediaStream;
  onCommit: (label: string) => void;
  onHandChange?: (visible: boolean) => void;
  children?: React.ReactNode; // overlays (sign player for the deaf person)
}

export function CameraPanel({ tracker, model, stream, onCommit, onHandChange, children }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<RecognizerState | null>(null);
  const [fps, setFps] = useState(0);
  const commitRef = useRef(onCommit);
  const handRef = useRef(onHandChange);
  commitRef.current = onCommit;
  handRef.current = onHandChange;

  useEffect(() => {
    const v = video.current!, c = canvas.current!;
    v.srcObject = stream;
    v.play().catch(() => {});
    const ctx = c.getContext("2d")!;
    const recognizer = new SignRecognizer(model.classes);
    let raf = 0, lastTs = -1, frames = 0, fpsT0 = performance.now(), lastVisible = false, stopped = false;
    // Run once per *new camera frame* when the browser supports it, else per animation frame.
    const hasRVFC = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
    const schedule = () => {
      if (stopped) return;
      raf = hasRVFC ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop);
    };

    const loop = () => {
      schedule();
      if (v.readyState < 2 || !v.videoWidth) return;
      const now = performance.now();
      if (now === lastTs) return;
      lastTs = now;
      const W = v.videoWidth, H = v.videoHeight;
      if (c.width !== W) { c.width = W; c.height = H; }

      const res = tracker.detectForVideo(v, now);
      const lm = res.landmarks[0];
      let probs: Float32Array | null = null;
      if (lm) {
        const pts: Pt[] = lm.map((p) => [p.x, p.y]);
        probs = model.predict(extract(pts, W / H / TRAIN_ASPECT));
      }
      const st = recognizer.update(probs);
      if (st.committed) commitRef.current(st.committed);
      if (st.handVisible !== lastVisible) { lastVisible = st.handVisible; handRef.current?.(st.handVisible); }
      setState(st);

      // draw mirrored (selfie) view; the model always sees the raw frame
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(v, 0, 0, W, H);
      if (lm) {
        const s = W / 640;
        ctx.lineWidth = 3.2 * s;
        ctx.lineCap = "round";
        ctx.strokeStyle = st.label ? "rgba(142,202,230,.95)" : "rgba(255,255,255,.7)";
        for (const [a, b] of HAND_CONNECTIONS) {
          ctx.beginPath();
          ctx.moveTo(lm[a].x * W, lm[a].y * H);
          ctx.lineTo(lm[b].x * W, lm[b].y * H);
          ctx.stroke();
        }
        lm.forEach((p, i) => {
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, (TIPS.has(i) ? 5.5 : 3.8) * s, 0, Math.PI * 2);
          ctx.fillStyle = TIPS.has(i) ? "#ffb703" : "#ffffff";
          ctx.fill();
        });
      }
      ctx.restore();

      frames++;
      if (now - fpsT0 > 1000) { setFps(Math.round((frames * 1000) / (now - fpsT0))); frames = 0; fpsT0 = now; }
    };
    schedule();
    return () => {
      stopped = true;
      if (hasRVFC) v.cancelVideoFrameCallback(raf);
      else cancelAnimationFrame(raf);
    };
  }, [tracker, model, stream]);

  const ring = 2 * Math.PI * 26;
  return (
    <div className="relative h-full min-h-0 overflow-hidden rounded-3xl bg-black">
      <video ref={video} className="hidden" muted playsInline />
      <canvas ref={canvas} className="size-full object-cover" />

      {/* live prediction */}
      <div className="absolute bottom-4 left-4 flex items-center gap-4 rounded-2xl bg-ink/85 px-4 py-3 backdrop-blur">
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="6" />
          <circle cx="32" cy="32" r="26" fill="none" stroke="#2a9d8f" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={ring} strokeDashoffset={ring * (1 - (state?.hold ?? 0))} transform="rotate(-90 32 32)" />
        </svg>
        <div className="min-w-44">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-sky">
            {state?.handVisible ? (state.label ? "Reconociendo" : "Seña poco clara") : "Muestra tu mano"}
          </p>
          <p className="font-mono text-3xl font-bold leading-tight">{state?.label ? labelText(state.label) : "—"}</p>
        </div>
        <ul className="hidden w-44 space-y-1 lg:block">
          {(state?.top ?? []).map(([l, p]) => (
            <li key={l} className="flex items-center gap-2 font-mono text-xs">
              <span className="w-16 truncate text-white/80">{l}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded bg-white/10"><span className="block h-full bg-mint" style={{ width: `${p * 100}%` }} /></span>
              <span className="w-9 text-right text-white/60">{Math.round(p * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-black/50 px-2.5 py-1 font-mono text-[11px] text-white/70">{fps} fps · en vivo</span>
      {children}
    </div>
  );
}

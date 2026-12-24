// A virtual signer for demos and for trying the app without a camera.
//
// It animates a drawn hand through real sign shapes (the most typical sample
// of each sign in the training data, see signs.json) and publishes it as a
// camera stream. It also stands in for the hand tracker, reporting where the
// hand's 21 landmarks are on every frame. Everything after tracking (features,
// the neural network, the recogniser, sentence building and speech) is the
// same code a real webcam goes through.
import type { HandLandmarker, HandLandmarkerResult } from "@mediapipe/tasks-vision";
import SIGNS from "../data/signs.json";
import type { Pt } from "./features";

const SHAPES = SIGNS as unknown as Record<string, Pt[]>;
const W = 1280, H = 720;
const SIZE = 400;                  // hand height in pixels
const CENTER: Pt = [W * 0.54, H * 0.5];
const X_STRETCH = 4 / 3;           // shapes are stored in 640x480-normalised units
const MOVE_MS = 340, HOLD_MS = 1050, ENTER_MS = 520, EXIT_MS = 480;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: Pt[], b: Pt[], t: number): Pt[] => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A sign shape placed in the frame, in pixels, with the wrist anchored so signs flow naturally. */
function place(label: string): Pt[] {
  const s = SHAPES[label];
  if (!s) throw new Error(`No shape for sign ${label}`);
  const xs = s.map((p) => p[0]), ys = s.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return s.map(([x, y]) => [CENTER[0] + (x - cx) * SIZE * X_STRETCH, CENTER[1] + (y - cy) * SIZE]);
}

export class VirtualSigner {
  readonly stream: MediaStream;
  readonly tracker: HandLandmarker;
  private canvas = document.createElement("canvas");
  private g: CanvasRenderingContext2D;
  private pose: Pt[] | null = null;  // current landmark positions in pixels (null = no hand)
  private offsetY = 0;               // > 0 while the hand enters or leaves the frame
  private busy: Promise<void> = Promise.resolve();
  private t0 = performance.now();

  constructor() {
    this.canvas.width = W;
    this.canvas.height = H;
    this.g = this.canvas.getContext("2d")!;
    const tick = () => { this.draw(); requestAnimationFrame(tick); };
    tick();
    this.stream = this.canvas.captureStream(30);
    // Stands in for MediaPipe's HandLandmarker: reports the drawn hand's landmarks.
    this.tracker = {
      detectForVideo: (): HandLandmarkerResult => {
        const pts = this.visiblePose();
        return {
          landmarks: pts ? [pts.map(([x, y]) => ({ x: x / W, y: y / H, z: 0, visibility: 1 }))] : [],
          worldLandmarks: [], handedness: [], handednesses: [],
        } as unknown as HandLandmarkerResult;
      },
    } as unknown as HandLandmarker;
  }

  /** Signs a sequence of labels (e.g. ["MUCHO_GUSTO", "A", "N", "A"]), then lowers the hand. */
  perform(labels: string[]): Promise<void> {
    this.busy = this.busy.then(() => this.run(labels));
    return this.busy;
  }

  private async run(labels: string[]) {
    let cur = place(labels[0]);
    await this.animate(ENTER_MS, (t) => { this.pose = cur; this.offsetY = (1 - ease(t)) * H * 0.75; });
    this.offsetY = 0;
    for (let i = 0; i < labels.length; i++) {
      const next = place(labels[i]);
      if (i > 0) {
        const from = cur;
        await this.animate(MOVE_MS, (t) => { this.pose = lerp(from, next, ease(t)); });
      }
      cur = next;
      this.pose = cur;
      await sleep(HOLD_MS);
    }
    await this.animate(EXIT_MS, (t) => { this.offsetY = ease(t) * H * 0.75; });
    this.pose = null;
    this.offsetY = 0;
  }

  private animate(ms: number, step: (t: number) => void) {
    return new Promise<void>((resolve) => {
      const start = performance.now();
      const f = () => {
        const t = Math.min(1, (performance.now() - start) / ms);
        step(t);
        if (t < 1) requestAnimationFrame(f); else resolve();
      };
      f();
    });
  }

  /** What the tracker reports: the swaying pose, only while the hand is mostly in frame. */
  private visiblePose(): Pt[] | null {
    return this.pose && this.offsetY <= H * 0.35 ? this.swaying() : null;
  }

  /** The pose with a little natural sway and tremor, like a hand held in the air. */
  private swaying(): Pt[] {
    const t = (performance.now() - this.t0) / 1000;
    const dx = Math.sin(t * 1.3) * 5 + Math.sin(t * 3.1) * 1.2;
    const dy = Math.cos(t * 1.1) * 4 + this.offsetY;
    return this.pose!.map(([x, y], i) => [x + dx + Math.sin(t * 7 + i) * 0.6, y + dy + Math.cos(t * 6 + i) * 0.6]);
  }

  private draw() {
    const g = this.g;
    drawRoom(g);
    if (this.pose && this.offsetY < H * 0.75) drawHand(g, this.swaying());
  }
}

// ---- drawing ----

const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const WIDTH = [0.13, 0.105, 0.11, 0.104, 0.09];
const SKIN = { light: "#f2c9a6", base: "#dba27c", dark: "#b07a57", line: "rgba(110,70,45,.45)", nail: "#f6dccd" };

function drawRoom(g: CanvasRenderingContext2D) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#efe9df");
  bg.addColorStop(1, "#d8cfc2");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // bookshelf behind the signer (a library)
  const shelfX = W * 0.06, shelfW = W * 0.24;
  g.fillStyle = "#c9b79f"; g.fillRect(shelfX, H * 0.1, shelfW, H * 0.62);
  const books = ["#8e5a3c", "#3d5a80", "#c49a3a", "#6b8f71", "#9c4f5a", "#4a4e69", "#b5838d"];
  for (let r = 0; r < 3; r++) {
    let x = shelfX + 8;
    const y0 = H * 0.13 + r * H * 0.2;
    for (let i = 0; x < shelfX + shelfW - 18; i++) {
      const bw = 12 + ((i * 7 + r * 5) % 9), bh = H * 0.15 - ((i * 13 + r) % 5) * 4;
      g.fillStyle = books[(i + r * 3) % books.length];
      g.fillRect(x, y0 + H * 0.16 - bh, bw, bh);
      x += bw + 2;
    }
    g.fillStyle = "#a8957c"; g.fillRect(shelfX, y0 + H * 0.16, shelfW, 6);
  }
  // window light and desk
  const light = g.createRadialGradient(W * 0.8, H * 0.15, 20, W * 0.8, H * 0.15, W * 0.45);
  light.addColorStop(0, "rgba(255,255,255,.55)");
  light.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = light; g.fillRect(0, 0, W, H);
  g.fillStyle = "#b9a58b"; g.fillRect(0, H * 0.86, W, H * 0.14);
}

function capsule(g: CanvasRenderingContext2D, a: Pt, b: Pt, wa: number, wb: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const ang = Math.atan2(ny, nx);
  g.beginPath();
  g.moveTo(a[0] + nx * wa, a[1] + ny * wa);
  g.lineTo(b[0] + nx * wb, b[1] + ny * wb);
  g.arc(b[0], b[1], wb, ang, ang + Math.PI, true);
  g.lineTo(a[0] - nx * wa, a[1] - ny * wa);
  g.arc(a[0], a[1], wa, ang + Math.PI, ang, true);
  g.closePath();
}

function drawHand(g: CanvasRenderingContext2D, p: Pt[]) {
  const palm = Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]) || 1;
  const shade = (a: Pt, b: Pt, w: number) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const gr = g.createLinearGradient(a[0] - nx * w, a[1] - ny * w, a[0] + nx * w, a[1] + ny * w);
    gr.addColorStop(0, SKIN.dark); gr.addColorStop(0.35, SKIN.base); gr.addColorStop(0.6, SKIN.light); gr.addColorStop(1, SKIN.dark);
    return gr;
  };
  g.save();
  g.shadowColor = "rgba(60,40,25,.25)"; g.shadowBlur = 24; g.shadowOffsetY = 10;
  // forearm and sleeve
  const w0 = p[0], m = p[9], ax = w0[0] - m[0], ay = w0[1] - m[1], aL = Math.hypot(ax, ay) || 1;
  const elbow: Pt = [w0[0] + (ax / aL) * palm * 3, w0[1] + (ay / aL) * palm * 3];
  const cuff: Pt = [w0[0] + (ax / aL) * palm * 0.75, w0[1] + (ay / aL) * palm * 0.75];
  g.fillStyle = shade(cuff, w0, palm * 0.4);
  capsule(g, cuff, w0, palm * 0.42, palm * 0.4); g.fill();
  g.fillStyle = "#2f4a6d";
  capsule(g, elbow, cuff, palm * 0.62, palm * 0.52); g.fill();
  g.shadowColor = "transparent";
  // palm: rounded hull of the base joints
  const hull = [0, 1, 2, 5, 9, 13, 17].map((i) => p[i]);
  g.fillStyle = shade(p[5], p[17], palm * 0.5);
  g.strokeStyle = g.fillStyle; g.lineJoin = "round"; g.lineWidth = palm * 0.42;
  g.beginPath(); g.moveTo(hull[0][0], hull[0][1]);
  for (const q of hull.slice(1)) g.lineTo(q[0], q[1]);
  g.closePath(); g.fill(); g.stroke();
  // fingers, pinky first so nearer fingers overlap
  for (let f = 4; f >= 0; f--) {
    const ch = FINGERS[f].map((i) => p[i]);
    const wd = WIDTH[f] * palm;
    const segs: [Pt, Pt][] = [[ch[0], ch[1]], [ch[1], ch[2]], [ch[2], ch[3]]];
    segs.forEach(([a, b], s) => {
      g.fillStyle = shade(a, b, wd);
      capsule(g, a, b, wd * (1 - s * 0.07), wd * (0.93 - s * 0.07));
      g.fill();
      g.strokeStyle = SKIN.line; g.lineWidth = Math.max(1, palm * 0.012); g.stroke();
    });
    const [t, q] = [ch[3], ch[2]], dx = t[0] - q[0], dy = t[1] - q[1], L = Math.hypot(dx, dy) || 1;
    g.fillStyle = SKIN.nail; g.globalAlpha = 0.8;
    g.beginPath();
    g.ellipse(t[0] - (dx / L) * wd * 0.45, t[1] - (dy / L) * wd * 0.45, wd * 0.48, wd * 0.62, Math.atan2(dy, dx) + Math.PI / 2, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  g.restore();
}

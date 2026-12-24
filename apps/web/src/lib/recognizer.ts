// Turns noisy per-frame probabilities into deliberate, committed signs.
//
// A sign is committed when the smoothed prediction stays on the same label
// with enough confidence for `holdMs` milliseconds. To sign the same thing
// twice the hand has to "release" first (leave the frame, or show something
// else), which is how a person would naturally separate repeated letters.
export interface RecognizerState {
  label: string | null;      // current smoothed best guess (null = unsure / no hand)
  confidence: number;
  top: [string, number][];
  hold: number;              // 0..1 progress towards committing `label`
  committed: string | null;  // set on the frame a sign is committed
  handVisible: boolean;
}

export class SignRecognizer {
  private history: Float32Array[] = [];
  private streakLabel: string | null = null;
  private streak = 0;          // frames on the current label
  private streakStart = 0;     // ms timestamp when the current label started
  private absentSince = 0;
  private lastCommitted: string | null = null;
  private released = true;

  constructor(
    private classes: string[],
    private opts = { window: 6, threshold: 0.7, holdMs: 550, releaseMs: 180 },
  ) {}

  /** Call once per video frame with the model output, or null when no hand is visible. */
  update(probs: Float32Array | null, now = performance.now()): RecognizerState {
    if (!probs) {
      this.history = [];
      this.streak = 0;
      this.streakLabel = null;
      if (!this.absentSince) this.absentSince = now;
      if (now - this.absentSince >= this.opts.releaseMs) this.released = true;
      return { label: null, confidence: 0, top: [], hold: 0, committed: null, handVisible: false };
    }
    this.absentSince = 0;
    this.history.push(probs);
    if (this.history.length > this.opts.window) this.history.shift();
    const avg = new Float32Array(probs.length);
    for (const h of this.history) for (let i = 0; i < h.length; i++) avg[i] += h[i] / this.history.length;

    const order = Array.from(avg.keys()).sort((a, b) => avg[b] - avg[a]).slice(0, 3);
    const top = order.map((i) => [this.classes[i], avg[i]] as [string, number]);
    const [best, conf] = top[0];
    const label = conf >= this.opts.threshold ? best : null;

    if (label && label === this.streakLabel) this.streak++;
    else { this.streakLabel = label; this.streak = label ? 1 : 0; this.streakStart = now; }
    const held = label ? now - this.streakStart : 0;

    if (label !== this.lastCommitted && held >= this.opts.releaseMs) this.released = true;

    let committed: string | null = null;
    const canCommit = label && (this.released || label !== this.lastCommitted);
    // require a few frames too, so a single lucky frame on a slow camera can't commit
    if (canCommit && held >= this.opts.holdMs && this.streak >= 3) {
      committed = label;
      this.lastCommitted = label;
      this.released = false;
      this.streak = 0;
      this.streakStart = now;
    }
    const hold = canCommit ? Math.min(1, held / this.opts.holdMs) : 0;
    return { label, confidence: conf, top, hold, committed, handVisible: true };
  }

  reset() {
    this.history = [];
    this.streak = 0;
    this.streakLabel = null;
    this.lastCommitted = null;
    this.released = true;
  }
}

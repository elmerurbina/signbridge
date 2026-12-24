// Runs the scikit-learn MLP exported by `python -m signbridge_ml.export_browser`.
export interface ModelJson {
  classes: string[];
  featureDim: number;
  mean: number[];
  scale: number[];
  layers: { W: number[][]; b: number[] }[];
}

interface Layer { W: Float32Array; b: Float32Array; nin: number; nout: number }

export class SignMLP {
  readonly classes: string[];
  private mean: Float32Array;
  private scale: Float32Array;
  private layers: Layer[];

  constructor(json: ModelJson) {
    this.classes = json.classes;
    this.mean = Float32Array.from(json.mean);
    this.scale = Float32Array.from(json.scale);
    this.layers = json.layers.map(({ W, b }) => ({ W: Float32Array.from(W.flat()), b: Float32Array.from(b), nin: W.length, nout: b.length }));
  }

  static async load(url = `${import.meta.env.BASE_URL}model/signbridge-mlp.json`) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not load model (${res.status})`);
    return new SignMLP(await res.json());
  }

  predict(features: ArrayLike<number>): Float32Array {
    let x = new Float32Array(features.length);
    for (let i = 0; i < x.length; i++) x[i] = (features[i] - this.mean[i]) / this.scale[i];
    this.layers.forEach((L, li) => {
      const y = new Float32Array(L.nout);
      y.set(L.b);
      for (let i = 0; i < L.nin; i++) {
        const xi = x[i];
        if (xi === 0) continue;
        const row = i * L.nout;
        for (let j = 0; j < L.nout; j++) y[j] += xi * L.W[row + j];
      }
      if (li < this.layers.length - 1) for (let j = 0; j < y.length; j++) y[j] = Math.max(0, y[j]);
      x = y;
    });
    // softmax
    let m = -Infinity;
    for (const v of x) m = Math.max(m, v);
    let s = 0;
    for (let j = 0; j < x.length; j++) { x[j] = Math.exp(x[j] - m); s += x[j]; }
    for (let j = 0; j < x.length; j++) x[j] /= s;
    return x;
  }
}

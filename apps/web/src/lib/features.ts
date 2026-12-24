// Exact port of ml/signbridge_ml/features.py: the browser and Python must
// produce identical features, which tests/parity.test.ts checks.
export type Pt = [number, number];

const WRIST = 0;
const MIDDLE_MCP = 9;
const NODES = [WRIST, 4, 8, 12, 16, 20];
const TIP_PAIRS: [number, number][] = [];
for (let i = 0; i < NODES.length; i++) for (let j = i + 1; j < NODES.length; j++) TIP_PAIRS.push([NODES[i], NODES[j]]);
const CHAINS = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [0, 9, 10, 11, 12],
  [0, 13, 14, 15, 16],
  [0, 17, 18, 19, 20],
];
const JOINTS: [number, number, number][] = CHAINS.flatMap((c) => [1, 2, 3].map((i) => [c[i - 1], c[i], c[i + 1]] as [number, number, number]));
const SPREAD: [number, number][] = [[5, 9], [9, 13], [13, 17], [1, 5]];

export const FEATURE_DIM = 42 + TIP_PAIRS.length + JOINTS.length + SPREAD.length; // 76

function angle(ux: number, uy: number, vx: number, vy: number): number {
  const nu = Math.hypot(ux, uy), nv = Math.hypot(vx, vy);
  if (nu < 1e-9 || nv < 1e-9) return 0;
  return Math.acos(Math.min(1, Math.max(-1, (ux * vx + uy * vy) / (nu * nv))));
}

export function normalize(points: Pt[], aspect = 1): Pt[] {
  const p = points.map(([x, y]) => [x * aspect, y] as Pt);
  const [wx, wy] = p[WRIST];
  for (const q of p) { q[0] -= wx; q[1] -= wy; }
  let scale = Math.hypot(p[MIDDLE_MCP][0], p[MIDDLE_MCP][1]);
  if (scale < 1e-9) scale = Math.max(...p.flat().map(Math.abs)) || 1;
  return p.map(([x, y]) => [x / scale, y / scale] as Pt);
}

export function extract(points: Pt[], aspect = 1): Float64Array {
  const p = normalize(points, aspect);
  const out = new Float64Array(FEATURE_DIM);
  let k = 0;
  for (const [x, y] of p) { out[k++] = x; out[k++] = y; }
  for (const [a, b] of TIP_PAIRS) out[k++] = Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]);
  for (const [a, b, c] of JOINTS) out[k++] = angle(p[a][0] - p[b][0], p[a][1] - p[b][1], p[c][0] - p[b][0], p[c][1] - p[b][1]);
  for (const [a, b] of SPREAD) out[k++] = angle(p[a][0] - p[WRIST][0], p[a][1] - p[WRIST][1], p[b][0] - p[WRIST][0], p[b][1] - p[WRIST][1]);
  return out;
}

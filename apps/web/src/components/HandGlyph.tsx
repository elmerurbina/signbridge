import signs from "../data/signs.json";

const SHAPES = signs as unknown as Record<string, [number, number][]>;
const CONN: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];
const TIPS = new Set([4, 8, 12, 16, 20]);

export const hasShape = (label: string) => label in SHAPES;
export const knownShapes = () => new Set(Object.keys(SHAPES));

/** Draws the typical hand shape of a sign, taken from the real training data. */
export function HandGlyph({ label, size = 120, dark = false }: { label: string; size?: number; dark?: boolean }) {
  const pts = SHAPES[label];
  if (!pts) return null;
  const pad = 12, S = 100;
  const P = pts.map(([x, y]) => [pad + x * (S - 2 * pad), pad + y * (S - 2 * pad)]);
  const stroke = dark ? "#0b2545" : "#e8f3fb";
  return (
    <svg viewBox={`0 0 ${S} ${S}`} width={size} height={size} role="img" aria-label={`Seña ${label}`}>
      <g stroke={stroke} strokeWidth={2.4} strokeLinecap="round">
        {CONN.map(([a, b], i) => <line key={i} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} />)}
      </g>
      {P.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={TIPS.has(i) ? 3.4 : 2.4} fill={TIPS.has(i) ? "#ffb703" : dark ? "#fff" : "#0b2545"} stroke={stroke} strokeWidth={1.2} />
      ))}
    </svg>
  );
}

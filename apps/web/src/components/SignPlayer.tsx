import { useEffect, useState } from "react";
import type { SignToken } from "../lib/vocabulary";
import { HandGlyph } from "./HandGlyph";

const DURATION = { phrase: 1700, number: 1200, letter: 850 };

/** Plays a sequence of signs one after another, large enough to read from a distance. */
export function SignPlayer({ tokens, playKey, size = 220 }: { tokens: SignToken[]; playKey: number; size?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
    if (!tokens.length) return;
    let idx = 0, t: number;
    const next = () => {
      t = window.setTimeout(() => {
        idx++;
        if (idx < tokens.length) { setI(idx); next(); }
      }, DURATION[tokens[idx].kind]);
    };
    next();
    return () => window.clearTimeout(t);
  }, [tokens, playKey]);

  if (!tokens.length) return null;
  const tok = tokens[Math.min(i, tokens.length - 1)];
  return (
    <div className="flex flex-col items-center">
      <div key={`${playKey}-${i}`} className="animate-pop grid place-items-center rounded-3xl bg-white" style={{ width: size, height: size }}>
        <HandGlyph label={tok.label} size={size * 0.86} dark />
      </div>
      <p className="mt-3 text-center text-2xl font-bold tracking-tight">{tok.caption}</p>
      <div className="mt-2 flex max-w-full flex-wrap justify-center gap-1">
        {tokens.map((t, k) => (
          <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-sun" : k < i ? "w-2 bg-sky" : "w-2 bg-white/25"}`} />
        ))}
      </div>
    </div>
  );
}

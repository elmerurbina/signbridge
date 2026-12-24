import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extract, type Pt } from "../src/lib/features";
import { SignMLP } from "../src/lib/mlp";

const cases: { points: Pt[]; features: number[]; label: string; prob: number }[] = JSON.parse(readFileSync(new URL("./parity.json", import.meta.url), "utf8"));
const model = new SignMLP(JSON.parse(readFileSync(new URL("../public/model/signbridge-mlp.json", import.meta.url), "utf8")));

describe("browser model matches Python", () => {
  it("features are identical", () => {
    for (const c of cases) {
      const f = extract(c.points);
      c.features.forEach((v, i) => expect(f[i]).toBeCloseTo(v, 3));
    }
  });
  it("predictions are identical", () => {
    for (const c of cases) {
      const p = model.predict(extract(c.points));
      const best = p.indexOf(Math.max(...p));
      expect(model.classes[best]).toBe(c.label);
      expect(p[best]).toBeCloseTo(c.prob, 2);
    }
  });
});

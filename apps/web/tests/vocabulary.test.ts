import { describe, expect, it } from "vitest";
import { composeMessage, textToSigns } from "../src/lib/vocabulary";
import { SignRecognizer } from "../src/lib/recognizer";

const known = new Set(["HOLA", "BUENOS_DIAS", "COMO_ESTAS", "MUCHO_GUSTO", "ADIOS", "12", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]);

describe("vocabulary", () => {
  it("composes fingerspelled words and phrases", () => {
    expect(composeMessage(["HOLA", "A", "N", "A"])).toBe("Hola Ana.");
    expect(composeMessage(["12", "POR_FAVOR"])).toBe("12. Por favor.");
    expect(composeMessage(["ESTOY_BIEN_GRACIAS", "COMO_ESTAS"])).toBe("Estoy bien, gracias. ¿Cómo estás?");
  });
  it("turns speech into phrase signs, numbers and fingerspelling", () => {
    const s = textToSigns("Hola, buenos días. Mucho gusto Ana, aula 12", known);
    expect(s.map((t) => t.label)).toEqual(["HOLA", "BUENOS_DIAS", "MUCHO_GUSTO", "A", "N", "A", "A", "U", "L", "A", "12"]);
  });
  it("ignores accents and punctuation", () => {
    expect(textToSigns("¿Como estás? adios", known).map((t) => t.label)).toEqual(["COMO_ESTAS", "ADIOS"]);
  });
});

describe("recognizer", () => {
  const classes = ["A", "B"];
  const pA = Float32Array.from([0.95, 0.05]);
  it("commits once after holding, then needs a release to repeat", () => {
    const r = new SignRecognizer(classes);
    let t = 0;
    const frame = (p: Float32Array | null) => r.update(p, (t += 33)).committed; // 30 fps
    const commits = Array.from({ length: 60 }, () => frame(pA)).filter(Boolean);
    expect(commits).toEqual(["A"]);
    for (let i = 0; i < 8; i++) frame(null);
    const again = Array.from({ length: 30 }, () => frame(pA)).filter(Boolean);
    expect(again).toEqual(["A"]);
  });
  it("timing is the same on a slow camera", () => {
    const r = new SignRecognizer(classes);
    let t = 0;
    const commits = Array.from({ length: 12 }, () => r.update(pA, (t += 100)).committed).filter(Boolean); // 10 fps
    expect(commits).toEqual(["A"]);
  });
});

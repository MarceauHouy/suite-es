import { describe, it, expect } from "vitest";
import { nearestNote, noteLabel, midiToFreq, cents, pythagorean, GAMME, COMMA, PRESETS, synth, detectPitch, peakNear, triggerIndex } from "./music";

const SR = 48000;

describe("notes (gamme tempérée, la3 = 440 Hz)", () => {
  it("note(440) = la3, note(261,63) = do3", () => {
    expect(nearestNote(440).label).toBe("la3");
    expect(nearestNote(440).cents).toBeCloseTo(0, 9);
    const d = nearestNote(261.63);
    expect(d.label).toBe("do3");
    expect(Math.abs(d.cents)).toBeLessThan(0.1);
  });
  it("noms français et octaves", () => {
    expect(noteLabel(60)).toBe("do3");
    expect(noteLabel(57)).toBe("la2");
    expect(noteLabel(72)).toBe("do4");
    expect(noteLabel(70)).toBe("la♯3");
    expect(midiToFreq(60)).toBeCloseTo(261.626, 3);
    expect(midiToFreq(81)).toBeCloseTo(880, 9);
  });
  it("écart en cents", () => {
    const n = nearestNote(445);
    expect(n.label).toBe("la3");
    expect(n.cents).toBeCloseTo(1200 * Math.log2(445 / 440), 9);
    expect(n.cents).toBeCloseTo(19.56, 2);
    expect(nearestNote(452.5).label).toBe("la3"); // + 48,5 cents
    expect(nearestNote(453.5).label).toBe("la♯3");
  });
});

describe("gammes", () => {
  it("demi-ton tempéré 2^(1/12) ≈ 1,059 46, octave = 2", () => {
    expect(2 ** (1 / 12)).toBeCloseTo(1.05946, 5);
    expect(GAMME[1].tempere).toBeCloseTo(1.05946, 5);
    expect(GAMME[0].tempere * 2 ** (12 / 12)).toBe(2);
  });
  it("quinte tempérée 2^(7/12) ≈ 1,498 3 contre 3/2 : écart ≈ 1,96 cent", () => {
    const sol = GAMME[7];
    expect(sol.tempere).toBeCloseTo(1.4983, 4);
    expect(sol.pytha).toEqual({ num: 3, den: 2, value: 1.5 });
    expect(cents(1.5, sol.tempere)).toBeCloseTo(1.955, 3);
  });
  it("rapports pythagoriciens exacts", () => {
    expect(pythagorean(2)).toMatchObject({ num: 9, den: 8 });
    expect(pythagorean(3)).toMatchObject({ num: 27, den: 16 });
    expect(pythagorean(4)).toMatchObject({ num: 81, den: 64 });
    expect(pythagorean(5)).toMatchObject({ num: 243, den: 128 });
    expect(pythagorean(-1)).toMatchObject({ num: 4, den: 3 });
    for (const n of GAMME) { expect(n.pytha.value).toBeGreaterThanOrEqual(1); expect(n.pytha.value).toBeLessThan(2); }
  });
  it("écart pythagoricien − tempéré = q × 1,955 cent ; comma ≈ 23,46 cents", () => {
    for (const n of GAMME) expect(cents(n.pytha.value, n.tempere)).toBeCloseTo(n.q * cents(1.5, 2 ** (7 / 12)), 9);
    expect(COMMA).toBeCloseTo(1.01364, 5);
    expect(cents(COMMA)).toBeCloseTo(23.46, 2);
  });
});

describe("amplitudes théoriques", () => {
  it("carré : 1/n pour n impair, 0 sinon ; dent de scie : 1/n", () => {
    expect(PRESETS.carre).toEqual([1, 0, 1 / 3, 0, 1 / 5, 0, 1 / 7, 0]);
    expect(PRESETS.scie).toEqual([1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6, 1 / 7, 1 / 8]);
    expect(PRESETS.clarinette.filter((_, i) => i % 2 === 1).every((a) => a === 0)).toBe(true);
  });
});

describe("détection de la fondamentale (± 1 %)", () => {
  const near = (f: number | undefined, ref: number) => expect(Math.abs((f ?? 0) - ref) / ref).toBeLessThan(0.01);
  it("sinus 440 Hz", () => near(detectPitch(synth(PRESETS.sinus, 440, SR, 16384), SR)?.f, 440));
  it("carré 220 Hz (série de Fourier et créneau idéal)", () => {
    near(detectPitch(synth(PRESETS.carre, 220, SR, 16384), SR)?.f, 220);
    const sq = Float32Array.from({ length: 16384 }, (_, i) => (Math.sin((2 * Math.PI * 220 * i) / SR) >= 0 ? 0.5 : -0.5));
    near(detectPitch(sq, SR)?.f, 220);
  });
  it("dent de scie 110 Hz, clarinette 147 Hz, 44,1 kHz", () => {
    near(detectPitch(synth(PRESETS.scie, 110, 44100, 16384), 44100)?.f, 110);
    near(detectPitch(synth(PRESETS.clarinette, 147, 44100, 16384), 44100)?.f, 147);
  });
  it("fondamentale absente : harmoniques 2 à 5 de 200 Hz → 200 Hz", () => {
    near(detectPitch(synth([0, 1, 1, 1, 1], 200, SR, 16384), SR)?.f, 200);
  });
  it("extrêmes de la plage : 30 Hz et 5 kHz", () => {
    near(detectPitch(synth(PRESETS.sinus, 30, SR, 16384), SR)?.f, 30);
    near(detectPitch(synth(PRESETS.sinus, 5000, SR, 16384), SR)?.f, 5000);
  });
  it("silence et bruit → null", () => {
    expect(detectPitch(new Float32Array(16384), SR)).toBeNull();
    let s = 1;
    const noise = Float32Array.from({ length: 16384 }, () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 0.5);
    expect(detectPitch(noise, SR)).toBeNull();
  });
});

describe("pic du spectre et déclenchement", () => {
  it("interpolation parabolique d'un pic", () => {
    const binHz = 10;
    // parabole en dB centrée sur 443 Hz, sommet −6 dB
    const db = Array.from({ length: 100 }, (_, k) => -6 - 0.5 * (k - 44.3) ** 2);
    const p = peakNear(db, binHz, 440, 30)!;
    expect(p.f).toBeCloseTo(443, 6);
    expect(p.db).toBeCloseTo(-6, 6);
  });
  it("front montant : instant du passage par zéro", () => {
    const x = synth(PRESETS.sinus, 100, 1000, 100); // période 10 échantillons
    expect(triggerIndex(x, 3, 20)).toBeCloseTo(10, 6);
    // carré + harmonique 2 (plusieurs passages par période) : même phase d'une période à l'autre
    const y = synth([1, 0.8], 50, 1000, 200);
    const t1 = triggerIndex(y, 1, 20), t2 = triggerIndex(y, 21, 20);
    expect(t2 - t1).toBeCloseTo(20, 6);
  });
});

import { describe, it, expect } from "vitest";
import { niveau, intensite, somme, niveauDistance, dureeAdmissible, dose, lex8h } from "./model";

describe("niveaux sonores", () => {
  it("10⁻¹² W·m⁻² → 0 dB ; 1 W·m⁻² → 120 dB ; aller-retour", () => {
    expect(niveau(1e-12)).toBeCloseTo(0, 12);
    expect(niveau(1)).toBeCloseTo(120, 12);
    expect(niveau(intensite(73.4))).toBeCloseTo(73.4, 12);
  });
  it("deux sources de 80 dB → 83,0 dB ; dix sources de 70 dB → 80 dB", () => {
    expect(somme([80, 80])).toBeCloseTo(83.0, 1);
    expect(somme(Array(10).fill(70))).toBeCloseTo(80, 12);
    expect(somme([80, 60])).toBeCloseTo(80.04, 2); // une source faible ne change presque rien
  });
  it("−6 dB par doublement de la distance, −20 dB pour ×10", () => {
    expect(niveauDistance(90, 1, 2)).toBeCloseTo(83.98, 2);
    expect(niveauDistance(90, 1, 10)).toBeCloseTo(70, 12);
  });
});

describe("exposition", () => {
  it("80 dB → 8 h ; 83 → 4 h ; 89 → 1 h ; 100 → 4,7 min environ", () => {
    expect(dureeAdmissible(80)).toBe(8);
    expect(dureeAdmissible(83)).toBeCloseTo(4, 12);
    expect(dureeAdmissible(89)).toBeCloseTo(1, 12);
    expect(dureeAdmissible(100) * 60).toBeCloseTo(4.72, 2);
  });
  it("dose : 4 h à 83 dB = 100 % ; 1 h à 89 dB + 4 h à 80 dB = 150 %", () => {
    expect(dose([{ L: 83, h: 4 }])).toBeCloseTo(1, 12);
    expect(dose([{ L: 89, h: 1 }, { L: 80, h: 4 }])).toBeCloseTo(1.5, 12);
  });
  it("dose et L_EX,8h cohérents : dose 100 % ↔ L_EX,8h ≈ 80 dB (règle des 3 dB ≈ 10·log 2)", () => {
    const e = [{ L: 86, h: 2 }];
    expect(dose(e)).toBeCloseTo(1, 12);
    expect(lex8h(e)).toBeCloseTo(80, 0);
  });
});

import { seuilISO226, decalageAge, interpLog } from "./audition";
import { ISO226_F, ISO226_TF } from "./data";
describe("audiogramme", () => {
  it("ISO 226:2003 : 29 fréquences, seuil ≈ 2,4 dB à 1 kHz, minimum vers 3–4 kHz, NaN hors tableau", () => {
    expect(ISO226_F.length).toBe(29);
    expect(ISO226_TF.length).toBe(29);
    expect(seuilISO226(1000)).toBeCloseTo(2.4, 9);
    const imin = ISO226_TF.indexOf(Math.min(...ISO226_TF));
    expect(ISO226_F[imin]).toBeGreaterThanOrEqual(3000);
    expect(ISO226_F[imin]).toBeLessThanOrEqual(4000);
    expect(seuilISO226(15000)).toBeNaN();
  });
  it("interpolation en log f : au milieu (en log) de 1 et 100, on obtient la moyenne", () => {
    expect(interpLog([1, 100], [0, 10], 10)).toBeCloseTo(5, 12);
  });
  it("presbyacousie : nulle à 18 ans, croît avec l'âge, plus forte dans les aigus", () => {
    expect(decalageAge(4000, 18, "hommes")).toBe(0);
    expect(decalageAge(4000, 60, "hommes")).toBeGreaterThan(decalageAge(4000, 40, "hommes"));
    expect(decalageAge(8000, 60, "femmes")).toBeGreaterThan(decalageAge(500, 60, "femmes"));
  });
});

import { describe, expect, it } from "vitest";
import { createRng, mean, variance } from "../../core/math";
import { chapman, chapmanVariance, ciChapman, ciProgramme, ciWilson, contains, lincolnPetersen, sampleWeighted, simulateOnce, trial, type Scenario } from "./model";

const base: Scenario = { N: 500, M: 100, C: 100, violation: "aucune", intensity: 0 };

describe("estimateurs", () => {
  it("M = 100, C = 100, R = 20 : Lincoln-Petersen 500, Chapman 10 201/21 − 1 ≈ 484,76", () => {
    expect(lincolnPetersen(100, 100, 20)).toBe(500);
    expect(chapman(100, 100, 20)).toBeCloseTo(10201 / 21 - 1, 10);
    expect(chapman(100, 100, 20)).toBeCloseTo(484.76, 2);
  });
  it("cas à la main M = 10, C = 8, R = 2 : LP 40, Chapman 99/3 − 1 = 32", () => {
    expect(lincolnPetersen(10, 8, 2)).toBe(40);
    expect(chapman(10, 8, 2)).toBeCloseTo(32, 12);
  });
  it("R = 0 : Lincoln-Petersen infini, Chapman fini = (M+1)(C+1) − 1", () => {
    expect(lincolnPetersen(50, 40, 0)).toBe(Infinity);
    expect(chapman(50, 40, 0)).toBe(51 * 41 - 1);
  });
});

describe("variance de Chapman (Seber 1970) et intervalles", () => {
  it("M = 10, C = 8, R = 2 : 11·9·8·6 / (3²·4) = 4 752/36 = 132", () => {
    expect(chapmanVariance(10, 8, 2)).toBeCloseTo(132, 10);
  });
  it("M = C = 100, R = 20 : 101²·80² / (21²·22) = 65 286 400 / 9 702 ≈ 6 729,17", () => {
    expect(chapmanVariance(100, 100, 20)).toBeCloseTo(65286400 / 9702, 8);
    expect(chapmanVariance(100, 100, 20)).toBeCloseTo(6729.17, 1);
  });
  it("IC normal : 484,76 ± 1,96 × 82,03 ≈ [323,98 ; 645,54]", () => {
    const ci = ciChapman(100, 100, 20);
    expect(ci.low).toBeCloseTo(323.98, 1);
    expect(ci.high).toBeCloseTo(645.54, 1);
  });
  it("IC par la proportion (Wilson, p = 0,2 sur 100 : [0,1334 ; 0,2888]) → [346,2 ; 749,8]", () => {
    const ci = ciWilson(100, 100, 20);
    expect(ci.low).toBeCloseTo(346.2, 0);
    expect(ci.high).toBeCloseTo(749.8, 0);
    expect(ciWilson(100, 100, 0).high).toBe(Infinity);
  });
  it("IC du programme : f = 0,2 ± 1/√100 = [0,1 ; 0,3] → [333,3 ; 1 000] ; borne haute infinie si f ≤ 1/√C", () => {
    const ci = ciProgramme(100, 100, 20);
    expect(ci.low).toBeCloseTo(1000 / 3, 6);
    expect(ci.high).toBeCloseTo(1000, 6);
    expect(ciProgramme(100, 100, 10).high).toBe(Infinity);
  });
  it("une recapture entièrement marquée (R = C) donne une variance nulle", () => {
    expect(chapmanVariance(100, 30, 30)).toBe(0);
  });
});

// espérance exacte sur la loi hypergéométrique H(N, M, C)
function exactMean(N: number, M: number, C: number, f: (r: number) => number) {
  const lnC = (n: number, k: number) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s; };
  let e = 0;
  for (let r = Math.max(0, C - (N - M)); r <= Math.min(M, C); r++) e += Math.exp(lnC(M, r) + lnC(N - M, C - r) - lnC(N, C)) * f(r);
  return e;
}

describe("biais de Chapman (calcul exact)", () => {
  it("sans biais quand M + C ≥ N (Chapman 1951) : N = 50, M = 30, C = 25", () => {
    expect(exactMean(50, 30, 25, (r) => chapman(30, 25, r))).toBeCloseTo(50, 8);
  });
  it("biais faible quand R attendu vaut 20 : N = 500, M = C = 100", () => {
    expect(Math.abs(exactMean(500, 100, 100, (r) => chapman(100, 100, r)) / 500 - 1)).toBeLessThan(0.01);
  });
});

describe("tirages sans remise", () => {
  it("R suit la loi hypergéométrique : moyenne C·M/N et variance C·p(1−p)(N−C)/(N−1)", () => {
    const rng = createRng(1);
    const R = Array.from({ length: 20000 }, () => simulateOnce(base, rng).R);
    expect(mean(R)).toBeCloseTo((100 * 100) / 500, 1);
    const p = 100 / 500;
    expect(variance(R)).toBeCloseTo((100 * p * (1 - p) * 400) / 499, 0);
  });
  it("petite population N = 10, M = 4, C = 3 : P(R = k) = C(4,k)·C(6,3−k)/C(10,3)", () => {
    const rng = createRng(2), counts = [0, 0, 0, 0], n = 60000;
    for (let i = 0; i < n; i++) counts[simulateOnce({ ...base, N: 10, M: 4, C: 3 }, rng).R]++;
    [20, 60, 36, 4].forEach((c, k) => expect(Math.abs(counts[k] / n - c / 120)).toBeLessThan(0.01));
  });
  it("sampleWeighted : k individus distincts ; poids égaux ⇒ même moyenne hypergéométrique", () => {
    const rng = createRng(3), w = new Array(500).fill(1), R: number[] = [];
    for (let t = 0; t < 3000; t++) {
      const s = sampleWeighted(w, 100, rng);
      expect(new Set(s).size).toBe(100);
      R.push(s.filter((i) => i < 100).length); // individus 0..99 = marqués
    }
    expect(Math.abs(mean(R) - 20)).toBeLessThan(0.3);
  });
  it("marqués moitié moins capturables : individus nommés et simulation par effectifs concordent", () => {
    const rng = createRng(4), w = Array.from({ length: 500 }, (_, i) => (i < 100 ? 0.5 : 1));
    const named = Array.from({ length: 3000 }, () => sampleWeighted(w, 100, rng).filter((i) => i < 100).length);
    const counts = Array.from({ length: 3000 }, () => simulateOnce({ ...base, violation: "mefiants", intensity: 0.5 }, rng).R);
    expect(Math.abs(mean(named) - mean(counts))).toBeLessThan(0.4);
    expect(mean(counts)).toBeLessThan(13);
  });
  it("M ou C supérieurs à la population sont bornés", () => {
    const r = simulateOnce({ ...base, N: 50, M: 80, C: 60 }, createRng(5));
    expect(r).toEqual({ M: 50, C: 50, R: 50 });
  });
});

describe("répétitions (graine fixe, 2 000 expériences, N = 500, M = C = 100)", () => {
  const rng = createRng(2024);
  const trials = Array.from({ length: 2000 }, () => trial(base, rng));
  it("moyenne de Chapman proche de N (biais < 2 %)", () => {
    expect(Math.abs(mean(trials.map((t) => t.ch)) / 500 - 1)).toBeLessThan(0.02);
  });
  it("couverture des IC à 95 % entre 90 % et 98 %", () => {
    const cov = (k: "seber" | "wilson") => trials.filter((t) => contains(t[k], 500)).length / trials.length;
    expect(cov("seber")).toBeGreaterThan(0.9);
    expect(cov("seber")).toBeLessThan(0.98);
    expect(cov("wilson")).toBeGreaterThan(0.9);
    expect(cov("wilson")).toBeLessThan(0.99);
  });
  it("hypothèses violées : marqués méfiants, perte de marques ou arrivées ⇒ surestimation", () => {
    for (const violation of ["mefiants", "perte", "arrivees"] as const) {
      const r = createRng(7), s = { ...base, violation, intensity: 0.4 };
      const m = mean(Array.from({ length: 2000 }, () => trial(s, r).ch));
      expect(m).toBeGreaterThan(500 * 1.2);
    }
  });
});

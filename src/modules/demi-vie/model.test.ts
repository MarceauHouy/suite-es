import { describe, expect, it } from "vitest";
import { C14_HALF_LIFE_YEARS, K40_HALF_LIFE_YEARS } from "../../core/constants";
import { mean, std } from "../../core/math";
import {
  GRID_MAX, K40_AR_FRACTION, ageC14, ageKAr, arKFromAge, decayProbability, firstHalfTime, meanRuns, modelN, ratioC14, simulate,
} from "./model";
import { EXEMPLES_C14, EXEMPLES_KAR } from "./data/exemples";

describe("demi-vie : constantes de référence", () => {
  it("C14 ≈ 5 730 ans, K40 ≈ 1,25 milliard d'années", () => {
    expect(C14_HALF_LIFE_YEARS).toBe(5730);
    expect(K40_HALF_LIFE_YEARS / 1e9).toBeCloseTo(1.25, 2);
    expect(K40_AR_FRACTION).toBeCloseTo(0.107, 3);
  });
});

describe("demi-vie : modèle N₀·2^(−t/T)", () => {
  it("après n demi-vies il reste N₀/2ⁿ", () => {
    for (let n = 0; n <= 10; n++) expect(modelN(1000, n * 7, 7)).toBeCloseTo(1000 / 2 ** n, 9);
  });

  it("p = 1 − 2^(−Δt/T) : ½ pour Δt = T, et (1 − p)^(T/Δt) = ½", () => {
    expect(decayProbability(5, 5)).toBeCloseTo(0.5, 12);
    expect(decayProbability(1, 10)).toBeCloseTo(0.066967, 6);
    expect((1 - decayProbability(0.5, 10)) ** 20).toBeCloseTo(0.5, 12);
  });
});

describe("demi-vie : simulation aléatoire", () => {
  it("même graine ⇒ même tirage ; graine différente ⇒ autre tirage", () => {
    expect(simulate(10_000, 10, 1, 80, 7).n).toEqual(simulate(10_000, 10, 1, 80, 7).n);
    expect(simulate(10_000, 10, 1, 80, 7).n).not.toEqual(simulate(10_000, 10, 1, 80, 8).n);
  });

  it("le nombre de noyaux ne fait que décroître, sans devenir négatif", () => {
    for (const N0 of [10, 100, 100_000]) {
      const { n } = simulate(N0, 10, 2, 60, 3);
      expect(n[0]).toBe(N0);
      for (let k = 1; k < n.length; k++) { expect(n[k]).toBeLessThanOrEqual(n[k - 1]); expect(n[k]).toBeGreaterThanOrEqual(0); }
    }
  });

  it("petits N : la grille suit chaque noyau et concorde avec le décompte", () => {
    const r = simulate(GRID_MAX, 10, 1, 80, 11);
    expect(r.decayStep).not.toBeNull();
    for (let k = 0; k < r.n.length; k++) expect(r.n[k]).toBe(GRID_MAX - Array.from(r.decayStep!).filter((s) => s >= 0 && s <= k).length);
    expect(simulate(GRID_MAX + 1, 10, 1, 5, 1).decayStep).toBeNull();
  });

  it("la moyenne de nombreux tirages est proche du modèle (tolérance statistique)", () => {
    const N0 = 1000, T = 10, dt = 1, runs = Array.from({ length: 200 }, (_, i) => simulate(N0, T, dt, 40, 100 + i));
    const m = meanRuns(runs);
    for (const k of [10, 20, 30]) {
      const expected = modelN(N0, k * dt, T);
      const q = expected / N0;
      // écart type de la moyenne de 200 binomiales B(N₀, q) ; tolérance 4 σ
      expect(Math.abs(m[k] - expected)).toBeLessThan(4 * Math.sqrt((N0 * q * (1 - q)) / 200));
    }
  });

  it("idem pour les grands N (loi binomiale) : N₀ = 100 000", () => {
    const runs = Array.from({ length: 50 }, (_, i) => simulate(100_000, 10, 1, 30, i + 1));
    const at = runs.map((r) => r.n[10]);
    expect(Math.abs(mean(at) - 50_000)).toBeLessThan(4 * Math.sqrt(25_000 / 50));
    // écart type d'un tirage ≈ √(N₀·q·(1 − q)) ≈ 158
    expect(std(at)).toBeGreaterThan(100);
    expect(std(at)).toBeLessThan(230);
  });

  it("la fluctuation relative diminue quand N₀ augmente (≈ 1/√N₀)", () => {
    const relSpread = (N0: number) => std(Array.from({ length: 100 }, (_, i) => simulate(N0, 10, 1, 10, 500 + i).n[10] / N0));
    expect(relSpread(100)).toBeGreaterThan(5 * relSpread(10_000));
  });

  it("lecture de la demi-vie sur un tirage de 100 000 noyaux : proche de T", () => {
    expect(Math.abs(firstHalfTime(simulate(100_000, 10, 0.5, 80, 42)) - 10)).toBeLessThanOrEqual(0.5);
    expect(firstHalfTime({ t: [0, 1], n: [10, 9], decayStep: null })).toBeNaN();
  });
});

describe("demi-vie : datation au carbone 14", () => {
  it("t = T·log₂(100/r) : 50 % ⇒ 5 730 ans, 25 % ⇒ 11 460 ans", () => {
    expect(ageC14(50)).toBeCloseTo(5730, 6);
    expect(ageC14(25)).toBeCloseTo(11_460, 6);
    expect(ageC14(100)).toBe(0);
  });

  it("limite ≈ 50 000 ans : il ne reste que 0,24 % du C14", () => {
    expect(ratioC14(50_000)).toBeCloseTo(0.236, 3);
  });

  it("aller-retour âge ↔ rapport", () => {
    for (const age of [0, 1000, 5300, 36_000, 49_000]) expect(ageC14(ratioC14(age))).toBeCloseTo(age, 6);
    for (const e of EXEMPLES_C14) expect(ageC14(ratioC14(e.age))).toBeCloseTo(e.age, 6);
    expect(ratioC14(5300)).toBeCloseTo(52.7, 1); // Ötzi
  });
});

describe("demi-vie : datation potassium-argon", () => {
  it("t = (T/ln 2)·ln(1 + (Ar/K)/0,1072)", () => {
    // après une demi-vie : K₀ = 2K, Ar = 0,1072·K ⇒ Ar/K = 0,1072
    expect(arKFromAge(K40_HALF_LIFE_YEARS)).toBeCloseTo(0.1072, 12);
    expect(ageKAr(0.1072)).toBeCloseTo(K40_HALF_LIFE_YEARS, 0);
    // deux demi-vies : K₀ = 4K, Ar = 0,1072·3K
    expect(ageKAr(3 * 0.1072) / K40_HALF_LIFE_YEARS).toBeCloseTo(2, 12);
  });

  it("valeur numérique : Kauai (5,1 Ma) ⇒ Ar/K ≈ 3,04 × 10⁻⁴", () => {
    expect(arKFromAge(5.1e6)).toBeCloseTo(3.04e-4, 6);
  });

  it("aller-retour âge ↔ rapport", () => {
    for (const age of [1e5, 1e6, 1e8, 4.5e9]) expect(ageKAr(arKFromAge(age)) / age).toBeCloseTo(1, 10);
    for (const e of EXEMPLES_KAR) expect(ageKAr(arKFromAge(e.age)) / e.age).toBeCloseTo(1, 10);
  });

  it("au bout d'un temps infini, seuls 10,72 % du K40 initial sont devenus de l'Ar40", () => {
    // Ar/K₀ = f·(1 − 2^(−t/T)) → f
    const t = 40 * K40_HALF_LIFE_YEARS;
    expect(arKFromAge(t) * 2 ** (-t / K40_HALF_LIFE_YEARS)).toBeCloseTo(K40_AR_FRACTION, 6);
  });
});

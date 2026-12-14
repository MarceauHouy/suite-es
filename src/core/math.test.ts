import { describe, expect, it } from "vitest";
import { createRng, mean, std, variance, linearFit, quadraticFit, exponentialFit, ciMean95, ciProportion95, tQuantile975, histogram, quantile } from "./math";
import { parseCSV, toCSV } from "./csv";
import { typo } from "./dom";
import { fmt, fmtSci, parseNumber } from "./format";

describe("générateur à graine", () => {
  it("est reproductible", () => {
    const a = createRng(42), b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it("uniforme : moyenne 1/2, variance 1/12", () => {
    const r = createRng(1), x = Array.from({ length: 100_000 }, () => r.next());
    expect(mean(x)).toBeCloseTo(0.5, 2);
    expect(variance(x)).toBeCloseTo(1 / 12, 3);
  });
  it("normale : moyenne et écart-type", () => {
    const r = createRng(2), x = Array.from({ length: 100_000 }, () => r.normal(3, 2));
    expect(mean(x)).toBeCloseTo(3, 1);
    expect(std(x)).toBeCloseTo(2, 1);
  });
  // Tolérance : 4 erreurs-types de la moyenne et ~5 % sur la variance.
  it.each([[10, 0.3], [1000, 0.5], [100_000, 0.01], [50, 0.9]])("binomiale B(%i, %f) : moyenne np, variance np(1−p)", (n, p) => {
    const r = createRng(n), k = 20_000, x = Array.from({ length: k }, () => r.binomial(n, p));
    const v = n * p * (1 - p);
    expect(Math.abs(mean(x) - n * p)).toBeLessThan(4 * Math.sqrt(v / k));
    expect(variance(x) / v).toBeGreaterThan(0.94);
    expect(variance(x) / v).toBeLessThan(1.06);
    expect(Math.min(...x)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...x)).toBeLessThanOrEqual(n);
  });
  it.each([3, 80, 5000])("Poisson(%f) : moyenne = variance = λ", (l) => {
    const r = createRng(7), k = 20_000, x = Array.from({ length: k }, () => r.poisson(l));
    expect(Math.abs(mean(x) - l)).toBeLessThan(4 * Math.sqrt(l / k));
    expect(variance(x) / l).toBeGreaterThan(0.94);
    expect(variance(x) / l).toBeLessThan(1.06);
  });
  it("échantillon sans remise : k valeurs distinctes", () => {
    const s = createRng(3).sample(100, 30);
    expect(new Set(s).size).toBe(30);
    expect(s.every((v) => v >= 0 && v < 100)).toBe(true);
  });
});

describe("statistiques", () => {
  it("moyenne, écart-type corrigé, quantiles", () => {
    expect(mean([2, 4, 4, 4, 5, 5, 7, 9])).toBe(5);
    expect(std([2, 4, 4, 4, 5, 5, 7, 9], false)).toBe(2);
    expect(std([1, 2, 3, 4])).toBeCloseTo(1.290994, 5);
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
  });
  it("Student et IC 95 %", () => {
    expect(tQuantile975(1)).toBe(12.706);
    expect(tQuantile975(1e9)).toBeCloseTo(1.96, 2);
    const ci = ciMean95([1, 2, 3, 4]);
    expect(ci.halfWidth).toBeCloseTo(3.182 * 1.290994 / 2, 3);
  });
  it("Wilson", () => {
    const c = ciProportion95(50, 100);
    expect(c.low).toBeCloseTo(0.4038, 3);
    expect(c.high).toBeCloseTo(0.5962, 3);
  });
  it("histogramme", () => {
    const h = histogram([0, 1, 2, 3, 4], 2, 0, 4);
    expect(h.counts).toEqual([2, 3]);
  });
});

describe("régressions", () => {
  it("linéaire exacte", () => {
    const f = linearFit([0, 1, 2, 3], [1, 3, 5, 7]);
    expect(f.coef[0]).toBeCloseTo(2); expect(f.coef[1]).toBeCloseTo(1); expect(f.r2).toBeCloseTo(1);
  });
  it("quadratique exacte", () => {
    const x = [-2, -1, 0, 1, 2, 3], y = x.map((t) => 0.5 * t * t - t + 2);
    const f = quadraticFit(x, y);
    expect(f.coef[0]).toBeCloseTo(0.5); expect(f.coef[1]).toBeCloseTo(-1); expect(f.coef[2]).toBeCloseTo(2);
  });
  it("exponentielle exacte", () => {
    const x = [0, 1, 2, 3, 4], y = x.map((t) => 3 * Math.exp(-0.7 * t));
    const f = exponentialFit(x, y);
    expect(f.coef[0]).toBeCloseTo(3); expect(f.coef[1]).toBeCloseTo(-0.7); expect(f.r2).toBeCloseTo(1);
  });
});

describe("CSV et format", () => {
  it("aller-retour CSV français", () => {
    const t = toCSV(["t (s)", "N"], [[0.5, 100], [1, 50]]);
    expect(t).toContain("0,5;100");
    const p = parseCSV(t);
    expect(p.headers).toEqual(["t (s)", "N"]);
    expect(p.rows).toEqual([[0.5, 100], [1, 50]]);
  });
  it("CSV anglais à virgules, sans en-tête", () => {
    const p = parseCSV("1.5,2\n3,4.25\n");
    expect(p.headers).toEqual(["Colonne 1", "Colonne 2"]);
    expect(p.rows).toEqual([[1.5, 2], [3, 4.25]]);
  });
  it("CSV : seuls les nombres décimaux sont convertis, signe moins typographique accepté", () => {
    const p = parseCSV("code;v\n0x1A;−2,5\nInfinity;1e3\n");
    expect(p.rows).toEqual([["0x1A", -2.5], ["Infinity", 1000]]);
  });
  it("typographie : espaces insécables, URL et code intacts", () => {
    expect(typo("Dose : 95 % ? « oui »")).toBe("Dose\u00a0: 95\u00a0%\u00a0? «\u00a0oui\u00a0»");
    expect(typo("https://x.fr build:evolab")).toBe("https://x.fr build:evolab");
  });
  it("format français", () => {
    expect(fmt(1234.5, 5)).toBe("1 234,5");
    expect(fmtSci(2.898e-3, 4)).toBe("2,898 × 10⁻³");
    expect(parseNumber("3,5")).toBe(3.5);
    expect(parseNumber(fmtSci(1234567, 7))).toBe(1234567);
    expect(parseNumber("2,5 × 10⁻³")).toBe(0.0025);
  });
});

describe("saisie clavier d'un curseur", async () => {
  const { clampToStep } = await import("./controls");
  it("arrondit à l'entier si le pas est entier (« 2,5 » sources ne doit pas planter)", () => {
    expect(clampToStep(2.5, { min: 1, max: 100, step: 1 })).toBe(3);
    expect(clampToStep(73, { min: 5, max: 500, step: 5 })).toBe(73);
  });
  it("garde les décimales sinon, et borne toujours", () => {
    expect(clampToStep(13.1, { min: 0, max: 24, step: 0.25 })).toBe(13.1);
    expect(clampToStep(-5, { min: 1, max: 100, step: 1 })).toBe(1);
    expect(clampToStep(1e12, { min: 0, max: 1 })).toBe(1);
  });
});

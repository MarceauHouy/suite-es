import { describe, it, expect } from "vitest";
import { lireLigne, dbfs, frequenceDominante, statistiques, proportionnel, arrondirResultat, PLANCHER_DBFS } from "./model";

describe("lecture des lignes série", () => {
  it("formats courants", () => {
    expect(lireLigne("12.5")).toEqual([12.5]);
    expect(lireLigne("12,5")).toEqual([12, 5]); // ambigu : deux valeurs (documenté)
    expect(lireLigne("1;12,5")).toEqual([1, 12.5]);
    expect(lireLigne("1.0,2.0")).toEqual([1, 2]);
    expect(lireLigne("3,4")).toEqual([3, 4]);
    expect(lireLigne("  0.5\t-2e-3 \r")).toEqual([0.5, -0.002]);
    expect(lireLigne("1 2,5")).toEqual([1, 2.5]);
  });
  it("lignes non numériques ignorées", () => {
    expect(lireLigne("")).toBeNull();
    expect(lireLigne("Démarrage...")).toBeNull();
    expect(lireLigne("t=3")).toBeNull();
    expect(lireLigne("1;")).toBeNull();
  });
});

describe("micro", () => {
  it("sinus d'amplitude 1 → −3,01 dBFS ; amplitude 0,1 → −23,01 dBFS", () => {
    const N = 48000, sin = (A: number) => Float32Array.from({ length: N }, (_, i) => A * Math.sin((2 * Math.PI * 440 * i) / 48000));
    expect(dbfs(sin(1))).toBeCloseTo(-3.01, 2);
    expect(dbfs(sin(0.1))).toBeCloseTo(-23.01, 2);
    expect(dbfs(new Float32Array(1024))).toBe(PLANCHER_DBFS); // silence numérique
  });
  it("fréquence dominante : pic entre deux bins retrouvé par interpolation", () => {
    const fe = 48000, n = 2048, f0 = 1000;
    const kf = (f0 * n) / fe; // 42,67
    const spectre = Array.from({ length: n / 2 }, (_, k) => Math.exp(-((k - kf) ** 2) / 2));
    expect(Math.abs(frequenceDominante(spectre, fe, n) - f0)).toBeLessThan(fe / n / 4);
  });
});

describe("statistiques et modèles", () => {
  it("moyenne, écart-type, u = s/√n", () => {
    const st = statistiques([9.8, 10.2, 10.0, 9.9, 10.1])!;
    expect(st.moyenne).toBeCloseTo(10, 12);
    expect(st.s).toBeCloseTo(Math.sqrt(0.025), 12);
    expect(st.u).toBeCloseTo(Math.sqrt(0.025) / Math.sqrt(5), 12);
    expect(st.ic!.low).toBeLessThan(10);
    expect(statistiques([]) ).toBeNull();
    expect(Number.isNaN(statistiques([3])!.s)).toBe(true);
  });
  it("ajustement proportionnel exact", () => {
    const p = proportionnel([1, 2, 3], [2.5, 5, 7.5]);
    expect(p.k).toBeCloseTo(2.5, 12);
    expect(p.r2).toBeCloseTo(1, 12);
  });
});

describe("écriture du résultat", () => {
  it("u à 2 chiffres significatifs, valeur au même rang", () => {
    expect(arrondirResultat(6.0986, 1.0912)).toEqual({ valeur: "6,1", u: "1,1" });
    expect(arrondirResultat(1.428, 0.00860)).toEqual({ valeur: "1,4280", u: "0,0086" });
    expect(arrondirResultat(9812.4, 37.2)).toEqual({ valeur: "9812", u: "37" });
  });
});

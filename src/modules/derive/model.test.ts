// Valeurs de référence : formules du cours et sorties de l'implémentation Python d'EvoLab
// (evolab/engine, venv du dépôt), recalculées le 4 décembre 2026.
import { describe, expect, it } from "vitest";
import {
  WrightFisher, allocate, expectedH, hardyWeinberg, initialFreq, kimuraFixation, kimuraOhta, selectedFreq,
  sizeHistory, theoryValues, varianceP,
} from "./model";

const meanOf = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const varOf = (a: number[]) => { const m = meanOf(a); return a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1); };
/** |obs − attendu| ≤ 4 erreurs-types. */
const within = (obs: number, exp: number, se: number) => expect(Math.abs(obs - exp)).toBeLessThanOrEqual(4 * se + 1e-12);
const column = (wf: WrightFisher, t: number) => wf.p.map((row) => row[t]);

describe("Hardy-Weinberg", () => {
  it("p² + 2pq + q² = 1", () => {
    for (const p of [0, 0.1, 0.3, 0.5, 0.77, 1]) {
      const [a, b, c] = hardyWeinberg(p);
      expect(a + b + c).toBeCloseTo(1, 15);
      expect(a).toBeCloseTo(p * p, 15);
    }
    expect(hardyWeinberg(0.3)).toEqual([0.09, 0.42, 0.48999999999999994]);
  });

  it("population infinie sans sélection : p reste p₀, génotypes en p², 2pq, q²", () => {
    const wf = new WrightFisher({ N: 1000, p0: 0.3, s: 0, h: 0.5 }, 1, 200, 1, true).runAll();
    for (let t = 0; t <= 200; t++) {
      expect(Math.abs(wf.p[0][t] - 0.3)).toBeLessThan(1e-14);
      expect(wf.fAa[0][t]).toBeCloseTo(0.42, 13);
    }
  });

  it("tirage des génotypes : hétérozygotes en proportion 2pq en moyenne", () => {
    const wf = new WrightFisher({ N: 500, p0: 0.4, s: 0, h: 0.5 }, 2000, 1, 5).runAll();
    const Ho = wf.fAa.map((r) => r[1]);
    // proportion d'hétérozygotes de la génération 1 : tirée selon 2p₀q₀ (p₀ réalisé = 0,4)
    within(meanOf(Ho), 0.48, Math.sqrt(varOf(Ho) / Ho.length));
  });
});

describe("Effectifs initiaux (port de _allocate)", () => {
  it("mêmes effectifs [AA, Aa, aa] qu'EvoLab", () => {
    const ref: [number, number, [number, number, number]][] = [
      [10, 0.5, [3, 4, 3]], [7, 0.3, [1, 2, 4]], [100, 0.37, [14, 46, 40]], [3, 0.1, [0, 1, 2]],
      [1000, 0.123, [15, 216, 769]], [5, 0.25, [0, 2, 3]], [5, 0.35, [1, 2, 2]], [2, 0.5, [1, 0, 1]],
      [50, 0.01, [0, 1, 49]], [9, 0.5, [2, 5, 2]],
    ];
    for (const [N, p, exp] of ref) expect(allocate(N, p)).toEqual(exp);
  });
});

describe("Modèle déterministe avec sélection (population infinie)", () => {
  it("une génération : p′ = (p²w₁₁ + pqw₁₂)/w̄", () => {
    for (const [s, h] of [[0.1, 0.5], [0.1, 1], [0.1, 0], [-0.05, 0.3], [0.2, 1.5]]) {
      const p = 0.3, q = 0.7, w11 = 1 + s, w12 = 1 + h * s;
      const exp = (p * p * w11 + p * q * w12) / (p * p * w11 + 2 * p * q * w12 + q * q);
      const [a, b, c] = hardyWeinberg(p);
      expect(selectedFreq(a, b, c, s, h)).toBeCloseTo(exp, 14);
    }
  });

  it("trajectoires identiques à run_deterministic d'EvoLab", () => {
    const ref: [number, number, number, number, number, number, number][] = [
      // N, s, h, p0, G, p(1), p(G)
      [100, 0.1, 0.5, 0.1, 5, 0.10445544554455446, 0.12405616446905171],
      [100, 0.2, 0.0, 0.05, 30, 0.050474762618690654, 0.06937110309666526],
      [100, -0.1, 1.0, 0.6, 10, 0.5895196506550218, 0.4790303872935735],
      [100, 0.1, 1.5, 0.1, 50, 0.11138132295719844, 0.6627347926699614],
    ];
    for (const [N, s, h, p0, G, p1, pG] of ref) {
      const wf = new WrightFisher({ N, p0, s, h }, 1, G, 1, true).runAll();
      expect(wf.p[0][1]).toBeCloseTo(p1, 12);
      expect(wf.p[0][G]).toBeCloseTo(pG, 12);
    }
  });

  it("converge vers deterministic_equilibrium d'EvoLab", () => {
    // surdominance s = 0,1, h = 1,5 : EvoLab donne 0,7499999999972184 ; additif : fixation (p → 1)
    expect(new WrightFisher({ N: 100, p0: 0.1, s: 0.1, h: 1.5 }, 1, 1000, 1, true).runAll().p[0][1000]).toBeCloseTo(0.75, 9);
    expect(new WrightFisher({ N: 100, p0: 0.1, s: 0.1, h: 0.5 }, 1, 1000, 1, true).runAll().p[0][1000]).toBeCloseTo(1, 9);
  });
});

describe("Dérive neutre (Monte-Carlo contre théorie exacte)", () => {
  const N = 40, G = 30, R = 3000;
  const wf = new WrightFisher({ N, p0: 0.3, s: 0, h: 0.5 }, R, G, 3).runAll();
  const EH = expectedH({ N, p0: 0.3, s: 0, h: 0.5 }, G);
  const V = varianceP(0.3, EH);

  it("E[H_t] = H₀(1 − 1/(2N))^t et Var(p_t) = p₀q₀[1 − (1 − 1/(2N))^t]", () => {
    for (let t = 0; t <= G; t++) {
      expect(EH[t]).toBeCloseTo(0.42 * (1 - 1 / (2 * N)) ** t, 14);
      expect(V[t]).toBeCloseTo(0.21 * (1 - (1 - 1 / (2 * N)) ** t), 14);
    }
  });

  it("moyenne de p ≈ p₀, variance et hétérozygotie conformes", () => {
    for (const t of [1, 10, 30]) {
      const p = column(wf, t);
      within(meanOf(p), 0.3, Math.sqrt(varOf(p) / R));
      expect(Math.abs(varOf(p) / V[t] - 1)).toBeLessThan(0.12);
      const H = p.map((x) => 2 * x * (1 - x));
      within(meanOf(H), EH[t], Math.sqrt(varOf(H) / R));
    }
  });

  it("probabilité de fixation neutre ≈ p₀", () => {
    const R2 = 3000;
    const w = new WrightFisher({ N: 15, p0: 0.2, s: 0, h: 0.5 }, R2, 600, 4).runAll();
    const fin = column(w, 600);
    expect(fin.every((x) => x === 0 || x === 1)).toBe(true);
    within(meanOf(fin.map((x) => (x === 1 ? 1 : 0))), 0.2, Math.sqrt(0.16 / R2));
    expect(theoryValues({ N: 15, p0: 0.2, s: 0, h: 0.5 }).fixation?.value).toBe(0.2);
  });

  it("temps moyen de fixation de Kimura et Ohta (formule et simulation)", () => {
    const { tFix, tLoss } = kimuraOhta(100, 0.37);
    expect(tFix).toBeCloseTo(314.68361031981834, 9); // valeurs EvoLab
    expect(tLoss).toBeCloseTo(233.57037532522588, 9);
    const w = new WrightFisher({ N: 50, p0: 0.5, s: 0, h: 0.5 }, 2000, 3000, 9).runAll();
    const times = Array.from(w.absorbed).filter((t, r) => t >= 0 && w.p[r][t] === 1);
    // approximation de diffusion : 4 erreurs-types + 3 % de marge pour l'approximation elle-même
    expect(Math.abs(meanOf(times) - kimuraOhta(50, 0.5).tFix)).toBeLessThan(4 * Math.sqrt(varOf(times) / times.length) + 0.03 * kimuraOhta(50, 0.5).tFix);
  });
});

describe("Goulot et effet fondateur", () => {
  it("l'espérance de H suit l'historique des effectifs (test EvoLab)", () => {
    const schedule = [{ generation: 5, N: 4 }, { generation: 8, N: 100 }];
    const prm = { N: 100, p0: 0.5, s: 0, h: 0.5, schedule };
    const sizes = [100, 100, 100, 100, 4, 4, 4, 100, 100, 100, 100, 100];
    let H = 0.5;
    const exp = [H, ...sizes.map((n) => (H *= 1 - 1 / (2 * n)))];
    const EH = expectedH(prm, 12);
    exp.forEach((v, t) => expect(EH[t]).toBeCloseTo(v, 14));
    expect(sizeHistory(prm, 12)).toEqual([100, 100, 100, 100, 100, 4, 4, 4, 100, 100, 100, 100, 100]);
    expect(theoryValues(prm).times).toBeNull();
  });

  it("fondateurs : moments identiques à EvoLab et allèle absent avec probabilité q^(2n)", () => {
    const prm = { N: 40, p0: 0.3, s: 0, h: 0.5, founders: 5 };
    const EH = expectedH(prm, 4);
    const ref = [0.3780000000000001, 0.373275, 0.3686090624999999, 0.3640014492187499, 0.3594514311035155];
    ref.forEach((v, t) => expect(EH[t]).toBeCloseTo(v, 14));
    const Vref = [0.021000000000000005, 0.023362500000000008, 0.02569546875000002, 0.027999275390625022, 0.03027428444824222];
    Vref.forEach((v, t) => expect(varianceP(0.3, EH)[t]).toBeCloseTo(v, 14));
    expect(theoryValues(prm).fixation?.value).toBe(0.3); // neutre : p₀ reste exact après fondation
    expect(theoryValues(prm).times).toBeNull();
    expect(theoryValues({ ...prm, s: 0.1 }).fixation).toBeNull();
    const R = 2000;
    const w = new WrightFisher({ N: 200, p0: 0.2, s: 0, h: 0.5, founders: 3 }, R, 1, 8).runAll();
    expect(w.sizes).toEqual([3, 200]);
    const absent = meanOf(column(w, 0).map((x) => (x === 0 ? 1 : 0)));
    const q6 = 0.8 ** 6;
    within(absent, q6, Math.sqrt((q6 * (1 - q6)) / R));
  });
});

describe("Probabilité de fixation de Kimura (port de kimura_fixation)", () => {
  it("valeurs identiques à l'implémentation Python d'EvoLab", () => {
    const ref: [number, number, number, number, number][] = [
      [0.1, 200, 0.01, 0.5, 0.33583091167018625],
      [0.1, 20, 0.01, 0.5, 0.1189352290795198],
      [0.1, 2000, 0.01, 0.5, 0.9816843611112659],
      [0.1, 50, 0.05, 1.0, 0.553356607158036],
      [0.25, 8, 0.3, 0.8, 0.7789820568346623],
      [0.05, 100, 0.02, 0.0, 0.11299146012386592],
      [0.5, 100, -0.01, 1.0, 0.2847672279890939],
      [0.01, 1000, 0.05, 0.0, 0.11246291601828418],
      [0.3, 10000, 0.5, 0.5, 1.0],
      [0.002, 500, 0.01, 0.5, 0.019802225712901203],
    ];
    for (const [p, N, s, h, u] of ref) expect(kimuraFixation(p, N, s, h)).toBeCloseTo(u, 9);
  });

  it("forme fermée en codominance et limites", () => {
    for (const [p, N, s] of [[0.1, 50, 0.05], [0.01, 500, 0.01], [0.5, 20, -0.1]]) {
      const exact = -Math.expm1(-2 * N * s * p) / -Math.expm1(-2 * N * s);
      expect(Math.abs(kimuraFixation(p, N, s, 0.5) / exact - 1)).toBeLessThan(1e-8);
    }
    expect(kimuraFixation(0.3, 100, 1e-9, 0.5)).toBeCloseTo(0.3, 6); // s → 0 : u → p₀
    expect(kimuraFixation(0.01, 1000, -0.5, 0.5)).toBeLessThan(1e-100);
  });

  it("chaîne de Markov exacte avec dominance (EvoLab : 0,7175585198245494)", () => {
    const R = 4000;
    const w = new WrightFisher({ N: 8, p0: 0.25, s: 0.3, h: 0.8 }, R, 400, 21).runAll();
    const fin = column(w, 400);
    expect(fin.every((x) => x === 0 || x === 1)).toBe(true);
    const u = 0.7175585198245494;
    within(meanOf(fin.map((x) => (x === 1 ? 1 : 0))), u, Math.sqrt((u * (1 - u)) / R));
  });

  it("approximation de Kimura contre simulation (A dominant)", () => {
    const R = 2000, prm = { N: 50, p0: 0.1, s: 0.05, h: 1 };
    const w = new WrightFisher(prm, R, 1500, 31).runAll();
    const fin = column(w, 1500);
    const u = theoryValues(prm).fixation!.value;
    expect(u).toBeCloseTo(kimuraFixation(initialFreq(prm), 50, 0.05, 1), 15);
    expect(Math.abs(meanOf(fin.map((x) => (x === 1 ? 1 : 0))) - u)).toBeLessThan(4 * Math.sqrt((u * (1 - u)) / R) + 0.02);
  });
});

describe("Reproductibilité", () => {
  it("même graine ⇒ mêmes trajectoires ; la population n° 1 ne dépend pas du nombre de populations", () => {
    const a = new WrightFisher({ N: 30, p0: 0.5, s: 0, h: 0.5 }, 5, 50, 42).runAll();
    const b = new WrightFisher({ N: 30, p0: 0.5, s: 0, h: 0.5 }, 1, 50, 42).runAll();
    expect(Array.from(b.p[0])).toEqual(Array.from(a.p[0]));
  });
});

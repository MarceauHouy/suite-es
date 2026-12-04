import { describe, it, expect } from "vitest";
import { pSat, pSub, pFus, etat, TRIPLE, CRITIQUE, bandeUV, transmission } from "./model";
import { O3 } from "./uv";
import { EXTINCTIONS } from "./frise";

describe("diagramme de l'eau", () => {
  it("P_sat(100 °C) ≈ 101,3 kPa (± 1 %) ; P_sat(20 °C) ≈ 2,34 kPa (± 2 %)", () => {
    expect(Math.abs(pSat(373.15) / 101325 - 1)).toBeLessThan(0.01);
    expect(Math.abs(pSat(293.15) / 2340 - 1)).toBeLessThan(0.02);
  });
  it("les trois courbes passent par le point triple ; vaporisation jusqu'au point critique", () => {
    for (const p of [pSat(TRIPLE.T), pSub(TRIPLE.T), pFus(TRIPLE.T)]) expect(p).toBeCloseTo(TRIPLE.P, 2);
    expect(pSat(CRITIQUE.T)).toBeCloseTo(CRITIQUE.P, -1);
  });
  it("état de 10 points", () => {
    const cas: [number, number, string][] = [
      [288, 101325, "liquide"], [263, 101325, "solide"], [393, 101325, "gaz"], [373, 2e5, "liquide"], [210, 600, "solide"],
      [737, 9.2e6, "gaz"], [700, 3e7, "supercritique"], [280, 500, "gaz"], [272, 5e7, "liquide"], [250, 1e3, "solide"],
    ];
    for (const [T, P, e] of cas) expect(etat(T, P), `${T} K, ${P} Pa`).toBe(e);
  });
});

describe("UV", () => {
  it("bornes des bandes UV", () => {
    expect(bandeUV(279)).toBe("UV-C"); expect(bandeUV(280)).toBe("UV-B"); expect(bandeUV(314)).toBe("UV-B");
    expect(bandeUV(315)).toBe("UV-A"); expect(bandeUV(400)).toBe("UV-A"); expect(bandeUV(450)).toBeNull();
  });
  it("pic de Hartley vers 255 nm (≈ 1,1 × 10⁻¹⁷ cm²) ; 300 DU arrêtent les UV-C", () => {
    const i = O3.sigma.indexOf(Math.max(...O3.sigma));
    expect(Math.abs(O3.lambda[i] - 255)).toBeLessThanOrEqual(2);
    expect(O3.sigma[i]).toBeCloseTo(1.12e-17, 18);
    expect(transmission(O3.sigma[i], 300)).toBeLessThan(1e-30);
  });
});

describe("frise", () => {
  it("cinq grandes extinctions : 444, 372, 252, 201, 66 Ma", () => {
    expect(EXTINCTIONS.map((e) => Math.round(e.ma))).toEqual([444, 372, 252, 201, 66]);
  });
});

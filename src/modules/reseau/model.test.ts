import { describe, it, expect } from "vitest";
import { resistance, intensite, pertesJoule, rendementLigne, frequence, vitesse50, restituee, ecart, niveau, RENDEMENT_STOCKAGE } from "./model";
import { RESISTIVITE, JOURNEES } from "./data";

describe("transport", () => {
  it("résistivités du cuivre et de l'aluminium", () => {
    expect(RESISTIVITE.cuivre).toBe(1.68e-8);
    expect(RESISTIVITE.aluminium).toBe(2.65e-8);
  });
  it("R = ρL/S : 100 km d'aluminium de 500 mm² → 5,3 Ω", () => {
    expect(resistance(RESISTIVITE.aluminium, 100e3, 500e-6)).toBeCloseTo(5.3, 9);
  });
  it("P_J = R·P²/U² ; diviser U par 2 multiplie les pertes par 4", () => {
    const R = 5.3, P = 1e9;
    expect(pertesJoule(R, P, 400e3)).toBeCloseTo(R * (P / 400e3) ** 2, 3);
    expect(pertesJoule(R, P, 200e3) / pertesJoule(R, P, 400e3)).toBeCloseTo(4, 12);
    expect(intensite(P, 400e3)).toBe(2500);
    expect(rendementLigne(R, P, 400e3)).toBeCloseTo(1 - 0.033125, 9);
  });
});

describe("alternateur", () => {
  it("p = 1 à 3 000 tr/min → 50 Hz ; p = 2 → 1 500 tr/min ; p = 4 → 750 tr/min", () => {
    expect(frequence(1, 3000)).toBe(50);
    expect(vitesse50(2)).toBe(1500);
    expect(vitesse50(4)).toBe(750);
  });
});

describe("équilibre", () => {
  it("énergie restituée = rendement × énergie stockée", () => {
    expect(restituee(10)).toBeCloseTo(10 * RENDEMENT_STOCKAGE, 12);
    expect(restituee(10, 0.75)).toBe(7.5);
  });
  it("équilibre horaire : écart nul si la production égale la consommation", () => {
    const h = { nucleaire: 51, hydraulique: 9.6, gaz: 8.1, eolien: 4.6, solaire: 0, stockage: -3.4 };
    expect(ecart(h, 69.9)).toBeCloseTo(0, 9);
    expect(niveau(0.5)).toBe("equilibre");
    expect(niveau(-2)).toBe("tension");
    expect(niveau(5)).toBe("alerte");
  });
  it("courbes : 24 valeurs horaires, pointe d'hiver ≈ 76 GW, creux d'été ≈ 36 GW", () => {
    for (const j of Object.values(JOURNEES)) for (const k of ["consommation", "eolien", "solaire"] as const) expect(j[k].length).toBe(24);
    expect(Math.max(...JOURNEES.hiver.consommation)).toBeCloseTo(76.4, 1);
    expect(Math.min(...JOURNEES.ete.consommation)).toBeCloseTo(35.7, 1);
  });
});

import { describe, it, expect } from "vitest";
import { Serie, construireExperience, loiTroisDes, frequencesEchantillons, proportionDans, demiLargeur95, demiLargeurSeconde, decider, P_FILLE_REEL, type ReglagesExperience } from "./hasard";

const R: ReglagesExperience = { urne: [3, 2, 5], p: 0.3, naissance: "egal" };

describe("expériences", () => {
  it("les lois somment à 1", () => {
    for (const id of ["piece", "de", "de-truque", "urne", "naissance", "croix-pile", "trois-des", "perso"] as const)
      expect(construireExperience(id, R).probas.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
  it("trois dés : P(9) = 25/216, P(10) = 27/216", () => {
    const l = loiTroisDes();
    expect(l[9 - 3]).toBeCloseTo(25 / 216, 12);
    expect(l[10 - 3]).toBeCloseTo(27 / 216, 12);
  });
  it("urne 3/2/5 et naissances 105 garçons pour 100 filles", () => {
    expect(construireExperience("urne", R).probas).toEqual([0.3, 0.2, 0.5]);
    expect(P_FILLE_REEL).toBeCloseTo(0.4878, 4);
  });
  it("urne vide : une boule rouge par défaut, jamais de probabilités nulles", () => {
    expect(construireExperience("urne", { ...R, urne: [0, 0, 0] }).probas).toEqual([1, 0, 0]);
  });
});

describe("loi des grands nombres", () => {
  it("dé équilibré : fréquence du 6 sur 60 000 lancers proche de 1/6", () => {
    const s = new Serie(2026, construireExperience("de", R).probas);
    s.lancer(60_000);
    const f = s.comptes(6)[5] / 60_000;
    // écart-type ≈ √(p(1−p)/n) ≈ 0,0015 : tolérance de 4 écarts-types
    expect(Math.abs(f - 1 / 6)).toBeLessThan(0.0061);
    expect(s.comptes(6).reduce((a, b) => a + b, 0)).toBe(60_000);
  });
  it("courbe : dernier point = fréquence finale, reproductible", () => {
    const a = new Serie(5, [0.5, 0.5]), b = new Serie(5, [0.5, 0.5]);
    a.lancer(12_345); b.lancer(12_345);
    const c = a.courbe(0);
    expect(c.x[c.x.length - 1]).toBe(12_345);
    expect(c.y[c.y.length - 1]).toBeCloseTo(a.comptes(2)[0] / 12_345, 12);
    expect(b.courbe(0).y).toEqual(c.y);
  });
});

describe("fluctuation d'échantillonnage", () => {
  it("≈ 95 % des 2 000 échantillons dans p ± 1,96√(p(1−p)/n)", () => {
    for (const [p, n] of [[0.5, 100], [0.3, 400], [0.1, 1000]]) {
      const f = frequencesEchantillons(p, n, 2000, 12345);
      const d = proportionDans(f, p - demiLargeur95(p, n), p + demiLargeur95(p, n));
      expect(d).toBeGreaterThan(0.93);
      expect(d).toBeLessThan(0.97);
      // l'intervalle de seconde, plus large, en contient au moins autant
      expect(proportionDans(f, p - demiLargeurSeconde(n), p + demiLargeurSeconde(n))).toBeGreaterThanOrEqual(d);
    }
  });
  it("demi-largeurs", () => {
    expect(demiLargeurSeconde(100)).toBeCloseTo(0.1, 12);
    expect(demiLargeur95(0.5, 100)).toBeCloseTo(0.098, 12);
  });
  it("prise de décision", () => {
    expect(decider(0.5, 100, 58).ic95.compatible).toBe(true);
    expect(decider(0.5, 1000, 640).seconde.compatible).toBe(false);
    const n = decider(0.5, 10000, 5120);
    expect(n.seconde).toMatchObject({ compatible: false });
    expect(n.seconde.lo).toBeCloseTo(0.49, 12);
    expect(decider(0.95, 200, 178).ic95.compatible).toBe(false);
    expect(decider(0.5, 20, 10).conditionsOk).toBe(false);
  });
});

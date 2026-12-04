import { describe, it, expect } from "vitest";
import { lineaire, malthus, doublement, regle70, verhulst, ajusteLineaire, ajusteMalthus, tauxMoyen, valeurA } from "./model";
import { ONU } from "./data-onu";

describe("suites", () => {
  it("temps de doublement : 1 % → 69,66 ans ; 2 % → 35,0 ans ; règle de 70", () => {
    expect(doublement(0.01)).toBeCloseTo(69.66, 2);
    expect(doublement(0.02)).toBeCloseTo(35.0, 1);
    expect(regle70(0.01)).toBe(70);
  });
  it("u0(1+r)ⁿ et u0 + na", () => {
    expect(malthus(100, 0.05, 2)).toBeCloseTo(110.25, 10);
    expect(lineaire(100, 3, 4)).toBe(112);
  });
  it("ajustement exponentiel exact sur une suite géométrique", () => {
    const an = [2000, 2001, 2002, 2003, 2004], v = an.map((a) => malthus(50, 0.03, a - 2000));
    const f = ajusteMalthus(an, v);
    expect(f.u0).toBeCloseTo(50, 8);
    expect(f.r).toBeCloseTo(0.03, 10);
    const l = ajusteLineaire([0, 1, 2], [5, 7, 9]);
    expect(l.a).toBeCloseTo(2, 12); expect(l.u0).toBeCloseTo(5, 12);
  });
  it("Verhulst tend vers K", () => {
    expect(verhulst(10, 0.5, 1000, 200)).toBeCloseTo(1000, 3);
    expect(tauxMoyen(100, 121, 2)).toBeCloseTo(0.1, 12);
  });
});

describe("données", () => {
  it("monde : 1950 ≈ 2,5 Md, 2023 ≈ 8,0 Md (± 0,1)", () => {
    const m = ONU.monde.estimations;
    expect(Math.abs(valeurA(m.annees, m.valeurs, 1950)! - 2500)).toBeLessThan(100);
    expect(Math.abs(valeurA(m.annees, m.valeurs, 2023)! - 8000)).toBeLessThan(100);
    expect(valeurA(m.annees, m.valeurs, 1900)).toBeNull();
  });
});

import { FRANCE, CEREALES } from "./data-france";
describe("données France et céréales", () => {
  it("France au 1er janvier 2024 ≈ 68,4 M (± 0,5)", () => {
    expect(Math.abs(valeurA(FRANCE.annees, FRANCE.valeurs, 2024)! - 68.4)).toBeLessThan(0.5);
  });
  it("céréales : 1961 ≈ 877 Mt", () => {
    expect(CEREALES.annees[0]).toBe(1961);
    expect(CEREALES.valeurs[0]).toBeCloseTo(876.9, 1);
  });
});

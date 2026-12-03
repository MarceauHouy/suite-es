import { describe, it, expect } from "vitest";
import { ajuster, residus, pointMoyen, estExtrapolation, JEUX } from "./ajustement";

const xs = [0, 1, 2, 3, 4, 5];

describe("ajustements exacts sur données synthétiques", () => {
  it("linéaire y = 2x + 1", () => {
    const f = ajuster("linéaire", xs, xs.map((x) => 2 * x + 1))!;
    expect(f.coef[0]).toBeCloseTo(2, 10); expect(f.coef[1]).toBeCloseTo(1, 10); expect(f.r2).toBeCloseTo(1, 12);
  });
  it("quadratique y = 0,5x² − 3x + 2", () => {
    const f = ajuster("quadratique", xs, xs.map((x) => 0.5 * x * x - 3 * x + 2))!;
    expect(f.coef[0]).toBeCloseTo(0.5, 9); expect(f.coef[1]).toBeCloseTo(-3, 9); expect(f.coef[2]).toBeCloseTo(2, 9);
  });
  it("exponentiel y = 3·e^(0,4x)", () => {
    const f = ajuster("exponentiel", xs, xs.map((x) => 3 * Math.exp(0.4 * x)))!;
    expect(f.coef[0]).toBeCloseTo(3, 10); expect(f.coef[1]).toBeCloseTo(0.4, 10); expect(f.r2).toBeCloseTo(1, 12);
  });
  it("résidus nuls, point moyen, extrapolation", () => {
    const y = xs.map((x) => 2 * x + 1);
    const f = ajuster("linéaire", xs, y)!;
    residus(f, xs, y).forEach((r) => expect(Math.abs(r)).toBeLessThan(1e-10));
    expect(pointMoyen(xs, y)).toEqual({ x: 2.5, y: 6 });
    expect(f.f(2.5)).toBeCloseTo(6, 10);
    expect(estExtrapolation(6, xs)).toBe(true);
    expect(estExtrapolation(2.2, xs)).toBe(false);
  });
  it("données insuffisantes → null", () => {
    expect(ajuster("linéaire", [1, 1], [2, 3])).toBeNull();
    expect(ajuster("quadratique", [1, 2], [2, 3])).toBeNull();
    expect(ajuster("exponentiel", [1, 2], [-1, 0])).toBeNull();
  });
});

describe("jeux d'exemple", () => {
  const jeu = (id: string) => { const j = JEUX.find((k) => k.id === id)!; return { x: j.points.map((p) => p.x), y: j.points.map((p) => p.y) }; };
  it("le modèle attendu retrouve les paramètres physiques", () => {
    const r = jeu("ressort"); expect(Math.abs(ajuster("linéaire", r.x, r.y)!.coef[0] / 0.03924 - 1)).toBeLessThan(0.05); // cm par g (k = 25 N/m), à 5 % près (bruit)
    const c = jeu("chute"); expect(ajuster("quadratique", c.x, c.y)!.coef[0]).toBeCloseTo(9.81 / 2, 0);
    const b = jeu("bacteries"); expect(ajuster("exponentiel", b.x, b.y)!.coef[1]).toBeCloseTo(Math.LN2 / 20, 2);
    const k = jeu("cafe"); expect(ajuster("exponentiel", k.x, k.y)!.coef[1]).toBeCloseTo(-0.035, 2);
  });
  it("chute : le modèle quadratique est meilleur que le linéaire", () => {
    const c = jeu("chute");
    expect(ajuster("quadratique", c.x, c.y)!.r2).toBeGreaterThan(ajuster("linéaire", c.x, c.y)!.r2);
  });
});

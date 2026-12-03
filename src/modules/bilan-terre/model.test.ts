import { describe, expect, it } from "vitest";
import { EARTH_ALBEDO, SIGMA, SOLAR_CONSTANT, kelvinToCelsius } from "../../core/constants";
import { EPS_TERRE, bilan, tEquilibre, tSurface } from "./model";

describe("bilan-terre : modèle à une couche", () => {
  it("température d'équilibre sans atmosphère ≈ 255 K ≈ −18 °C", () => {
    const t = tEquilibre(SOLAR_CONSTANT, EARTH_ALBEDO);
    expect(t).toBeCloseTo(254.6, 1);
    expect(Math.abs(kelvinToCelsius(t) - -18)).toBeLessThanOrEqual(1);
    // définition : σT⁴ = S(1 − α)/4
    expect(SIGMA * t ** 4).toBeCloseTo((SOLAR_CONSTANT * 0.7) / 4, 9);
  });

  it("préréglage Terre actuelle (ε = 0,78) ≈ 288 K ≈ 15 °C", () => {
    const t = tSurface(SOLAR_CONSTANT, EARTH_ALBEDO, EPS_TERRE);
    expect(Math.abs(t - 288)).toBeLessThanOrEqual(1);
    expect(Math.abs(kelvinToCelsius(t) - 15)).toBeLessThanOrEqual(1);
  });

  it("cas limites : ε = 0 redonne T_eq, ε = 1 multiplie T_eq par 2^¼", () => {
    const teq = tEquilibre(SOLAR_CONSTANT, 0.3);
    expect(tSurface(SOLAR_CONSTANT, 0.3, 0)).toBeCloseTo(teq, 12);
    expect(tSurface(SOLAR_CONSTANT, 0.3, 1)).toBeCloseTo(teq * 2 ** 0.25, 12);
    expect(tEquilibre(SOLAR_CONSTANT, 1)).toBe(0);
  });

  it("Terre englacée (α = 0,6) plus froide que 0 °C", () => {
    const t = tSurface(SOLAR_CONSTANT, 0.6, EPS_TERRE);
    expect(t).toBeCloseTo(288.07 * (0.4 / 0.7) ** 0.25, 1);
    expect(kelvinToCelsius(t)).toBeLessThan(0);
  });

  it("flux de la Terre actuelle", () => {
    const b = bilan(SOLAR_CONSTANT, 0.3, EPS_TERRE);
    expect(b.incident).toBeCloseTo(340.25, 9);
    expect(b.reflechi).toBeCloseTo(102.075, 9);
    expect(b.absorbeSol).toBeCloseTo(238.175, 9);
    expect(b.irSol).toBeCloseTo(238.175 / (1 - EPS_TERRE / 2), 9);
    expect(b.irAbsorbe).toBeCloseTo(EPS_TERRE * b.irSol, 9);
    expect(b.atmVersSol).toBeCloseTo(b.atmVersEspace, 12);
    // couche : εσT_s⁴ = 2εσT_a⁴
    expect(2 * EPS_TERRE * SIGMA * b.ta ** 4).toBeCloseTo(b.irAbsorbe, 9);
    expect(bilan(SOLAR_CONSTANT, 0.3, 0).ta).toBeNaN();
  });

  it("conservation de l'énergie (sommet, sol, atmosphère) à 1e-9 près", () => {
    for (const a of [0, 0.1, 0.3, 0.6, 0.95, 1]) {
      for (const e of [0, 0.25, 0.5, EPS_TERRE, 1]) {
        for (const eq of bilan(SOLAR_CONSTANT, a, e).equilibres) {
          expect(Math.abs(eq.entrees - eq.sorties)).toBeLessThan(1e-9);
        }
      }
    }
  });
});

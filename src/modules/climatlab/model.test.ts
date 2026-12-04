import { describe, it, expect } from "vitest";
import { forcage, F2X, lambda, ecs, equilibre, simuler, echelonAnalytique, co2, C0 } from "./model";
import { HADCRUT, CO2_OBS } from "./data";

const TOUTES = { vapeurGradient: true, albedo: true, nuages: true };
describe("bilan radiatif", () => {
  it("F(2C₀) ≈ 3,71 W/m²", () => { expect(forcage(2 * C0)).toBeCloseTo(3.708, 3); expect(F2X).toBeCloseTo(3.71, 2); });
  it("équilibre T = F/λ", () => { expect(equilibre(3.71, 1.15)).toBeCloseTo(3.226, 3); });
  it("ECS ≈ 3 ± 0,5 °C avec toutes les rétroactions ; ≈ 1,15 °C avec Planck seul", () => {
    expect(Math.abs(ecs(lambda(TOUTES)) - 3)).toBeLessThan(0.5);
    expect(ecs(lambda({ vapeurGradient: false, albedo: false, nuages: false }))).toBeCloseTo(1.152, 3);
  });
});
describe("schéma numérique", () => {
  it("échelon : un réservoir contre la solution analytique", () => {
    const l = 1.15, C = 8, F = Array(50).fill(F2X);
    const T = simuler(F, l, { gamma: 0 });
    for (const t of [1, 5, 20, 50]) expect(T[t - 1]).toBeCloseTo(echelonAnalytique(F2X, l, C, t), 1);
  });
  it("tend vers l'équilibre F/λ avec l'océan profond", () => {
    const T = simuler(Array(3000).fill(F2X), 1.15);
    expect(T[2999]).toBeCloseTo(F2X / 1.15, 2);
  });
});
describe("données", () => {
  it("anomalie 2011-2020 ≈ 1,1 °C ± 0,1 (réf. 1850-1900)", () => {
    const v = HADCRUT.annees.map((a, i) => [a, HADCRUT.anomalie[i]] as const).filter(([a]) => a >= 2011 && a <= 2020).map(([, x]) => x);
    expect(Math.abs(v.reduce((s, x) => s + x, 0) / v.length - 1.1)).toBeLessThan(0.1);
  });
  it("CO₂ : 1850 = 285,5 ppm, continuité observations-scénarios, SSP5-8.5 en 2100 = 1135", () => {
    expect(co2(1850, "SSP2-4.5")).toBe(285.5);
    const last = CO2_OBS.annees[CO2_OBS.annees.length - 1];
    expect(co2(last + 0.001, "SSP2-4.5")).toBeCloseTo(CO2_OBS.ppm[CO2_OBS.ppm.length - 1], 1);
    expect(co2(2100, "SSP5-8.5")).toBe(1135);
  });
  it("le modèle reproduit le réchauffement observé à ± 0,3 °C en 2011-2020", () => {
    const ans = Array.from({ length: 2020 - 1850 + 1 }, (_, i) => 1850 + i);
    const T = simuler(ans.map((a) => forcage(co2(a, "SSP2-4.5"))), lambda(TOUTES));
    const m = T.slice(-10).reduce((s, x) => s + x, 0) / 10 - T.slice(0, 51).reduce((s, x) => s + x, 0) / 51;
    expect(Math.abs(m - 1.1)).toBeLessThan(0.3);
  });
});

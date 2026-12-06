import { describe, it, expect } from "vitest";
import { rendementGlobal, bilanChaine, intensiteMix, empreinte, convertir } from "./model";
import { CHAINES, SOURCES_ELEC, ACTIVITES } from "./data";

describe("chaîne énergétique", () => {
  it("η = Π ηᵢ et conservation de l'énergie à chaque étape", () => {
    expect(rendementGlobal([0.6, 0.97, 0.95, 0.15])).toBeCloseTo(0.082935, 6);
    const b = bilanChaine(100, [0.5, 0.8]);
    expect(b[0]).toEqual({ entree: 100, utile: 50, pertes: 50 });
    expect(b[1].utile + b[1].pertes).toBeCloseTo(b[1].entree, 12);
    for (const c of Object.values(CHAINES)) for (const e of c.etapes) expect(e.eta > 0 && e.eta <= 1).toBe(true);
  });
});
describe("intensité carbone", () => {
  it("mix 70 % nucléaire, 30 % gaz → 155,4 g/kWh ; valeurs GIEC", () => {
    expect(intensiteMix([{ g: 12, part: 70 }, { g: 490, part: 30 }])).toBeCloseTo(155.4, 6);
    expect(intensiteMix([])).toBe(0);
    expect(SOURCES_ELEC.find((s) => s.nom === "Charbon")?.g).toBe(820);
  });
  it("empreinte : 2 repas de bœuf par semaine ≈ 0,52 t/an", () => {
    const b = ACTIVITES.find((a) => a.id === "boeuf")!;
    expect(empreinte([{ quantite: 2, kgAn: b.kg }])).toBeCloseTo(0.51688, 5);
  });
});
describe("conversions", () => {
  it("1 tep = 41,868 GJ = 11 630 kWh ; 1 kcal = 4 184 J ; 1 TWh = 10⁹ kWh", () => {
    expect(convertir(1, "tep", "GJ")).toBeCloseTo(41.868, 9);
    expect(convertir(1, "tep", "kWh")).toBeCloseTo(11630, 6);
    expect(convertir(1, "kcal", "J")).toBe(4184);
    expect(convertir(1, "TWh", "kWh")).toBeCloseTo(1e9, 3);
  });
});

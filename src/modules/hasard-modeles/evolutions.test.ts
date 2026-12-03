import { describe, it, expect } from "vitest";
import { createRng } from "../../core/math";
import {
  tauxEvolution, coefMultiplicateur, cmGlobal, tauxGlobal, tauxReciproque, indiceBase100, tauxMoyen,
  lireReponse, verifier, genererExercice, genererSerie, TYPES_EXERCICES,
} from "./evolutions";

describe("taux d'évolution et coefficients multiplicateurs", () => {
  it("+20 % puis −20 % → CM = 0,96 (−4 %)", () => {
    expect(cmGlobal(0.2, -0.2)).toBeCloseTo(0.96, 12);
    expect(tauxGlobal(0.2, -0.2)).toBeCloseTo(-0.04, 12);
  });
  it("réciproque de +25 % = −20 %", () => expect(tauxReciproque(0.25)).toBeCloseTo(-0.2, 12));
  it("taux de 50 à 65 = +30 %", () => expect(tauxEvolution(50, 65)).toBeCloseTo(0.3, 12));
  it("CM = 1 + t", () => { expect(coefMultiplicateur(-0.12)).toBeCloseTo(0.88, 12); expect(coefMultiplicateur(0.07)).toBeCloseTo(1.07, 12); });
  it("indice base 100", () => expect(indiceBase100(80, 92)).toBeCloseTo(115, 12));
  it("taux moyen : +21 % en 2 ans → +10 % par an", () => expect(tauxMoyen(0.21, 2)).toBeCloseTo(0.1, 12));
});

describe("vérificateur de réponse", () => {
  it("accepte virgule, point, %, espaces, signes", () => {
    expect(lireReponse("−4 %")).toBe(-4);
    expect(lireReponse("+30%")).toBe(30);
    expect(lireReponse("0,96")).toBe(0.96);
    expect(lireReponse("1 250,5")).toBe(1250.5);
    expect(Number.isNaN(lireReponse("abc"))).toBe(true);
  });
  it("applique la tolérance (0 = valeur exacte)", () => {
    expect(verifier("8,4", 8, 0)).toBe("faux");
    expect(verifier("8", 8, 0)).toBe("juste");
    expect(verifier("33,3", 100 / 3, 0.05)).toBe("juste");
    expect(verifier("33,4", 100 / 3, 0.05)).toBe("faux");
    expect(verifier("33,33", 100 / 3, 0.005)).toBe("juste");
    expect(verifier("-20", -20, 0.005)).toBe("juste");
    expect(verifier("", 1, 0.1)).toBe("illisible");
  });
});

describe("générateur d'exercices", () => {
  it("même graine → même série", () => {
    const t = TYPES_EXERCICES.map((x) => x.id);
    expect(genererSerie(t, 12, 42).map((e) => e.enonce)).toEqual(genererSerie(t, 12, 42).map((e) => e.enonce));
  });
  it("chaque type produit une réponse finie, une tolérance et une correction", () => {
    const rng = createRng(7);
    for (const { id } of TYPES_EXERCICES) for (let k = 0; k < 200; k++) {
      const e = genererExercice(id, rng);
      expect(Number.isFinite(e.reponse)).toBe(true);
      expect([0, 0.5 * 10 ** -e.decimales]).toContain(e.tolerance);
      expect(e.correction.length).toBeGreaterThan(10);
      // la réponse attendue, arrondie comme demandé, est acceptée
      const arr = (Math.round(e.reponse * 10 ** e.decimales) / 10 ** e.decimales).toString().replace(".", ",");
      expect(verifier(arr, e.reponse, e.tolerance)).toBe("juste");
    }
  });
  it("les types cochés sont respectés", () => {
    expect(new Set(genererSerie(["reciproque", "indice"], 20, 3).map((e) => e.type))).toEqual(new Set(["reciproque", "indice"]));
  });
});

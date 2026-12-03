import { describe, expect, it } from "vitest";
import { SIGMA, WIEN_B } from "../../core/constants";
import { planck, wienLambdaMax, stefanPower, domain, blackbodyRGB, wavelengthRGB, colorName } from "./planck";

/** Maximum numérique de B(λ) sur une grille logarithmique fine. */
function numericPeak(T: number): number {
  let best = 0, at = 0;
  for (let i = 0; i <= 20000; i++) {
    const l = 1e-8 * 10 ** (i / 4000); // 10 nm → 1 mm
    const b = planck(l, T);
    if (b > best) { best = b; at = l; }
  }
  return at;
}

/** π·∫B dλ par la méthode des trapèzes sur une grille logarithmique (en λ/λmax). */
function radiantExitance(T: number): number {
  const lm = WIEN_B / T, n = 20000;
  let sum = 0, prevL = lm * 0.02, prevB = planck(prevL, T);
  for (let i = 1; i <= n; i++) {
    const l = lm * 0.02 * 10 ** ((i / n) * 5); // 0,02 λmax → 2 000 λmax
    const b = planck(l, T);
    sum += ((b + prevB) / 2) * (l - prevL);
    prevL = l; prevB = b;
  }
  return Math.PI * sum;
}

describe("constantes", () => {
  it("b ≈ 2,898 × 10⁻³ m·K et σ ≈ 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴", () => {
    expect(WIEN_B).toBeCloseTo(2.898e-3, 6);
    expect(SIGMA).toBeCloseTo(5.67e-8, 10);
  });
});

describe("loi de Planck", () => {
  it("Soleil (5 772 K) : B(500 nm) ≈ 2,6 × 10¹³ W·m⁻²·m⁻¹·sr⁻¹", () => {
    expect(planck(500e-9, 5772) / 1e13).toBeCloseTo(2.6, 1);
  });
  it("reste fini et positif aux extrêmes (pas de NaN)", () => {
    expect(planck(1e-8, 200)).toBe(0);
    expect(planck(1e-3, 10000)).toBeGreaterThan(0);
  });
  it.each([200, 288, 310, 2800, 5772, 5800, 10000])("le maximum numérique coïncide avec b/T à 0,5 %% près (T = %i K)", (T) => {
    expect(Math.abs(numericPeak(T) / wienLambdaMax(T) - 1)).toBeLessThan(0.005);
  });
  it.each([288, 310, 5772, 10000])("π·∫B dλ ≈ σT⁴ à 1 %% près (T = %i K)", (T) => {
    expect(Math.abs(radiantExitance(T) / stefanPower(T) - 1)).toBeLessThan(0.01);
  });
});

describe("loi de Wien", () => {
  it("λmax ≈ 500 nm pour T ≈ 5 800 K", () => expect(wienLambdaMax(5800) * 1e9).toBeCloseTo(500, -1));
  it("λmax ≈ 502 nm pour le Soleil (5 772 K)", () => expect(wienLambdaMax(5772) * 1e9).toBeCloseTo(502, 0));
  it("λmax ≈ 9,3 µm pour le corps humain (310 K), dans l'infrarouge", () => {
    expect(wienLambdaMax(310) * 1e6).toBeCloseTo(9.35, 1);
    expect(domain(wienLambdaMax(310))).toBe("infrarouge");
  });
  it("λmax ≈ 10 µm pour la Terre (288 K)", () => expect(wienLambdaMax(288) * 1e6).toBeCloseTo(10.06, 1));
});

describe("loi de Stefan-Boltzmann", () => {
  it("Soleil : P ≈ 6,3 × 10⁷ W·m⁻²", () => expect(stefanPower(5772) / 1e7).toBeCloseTo(6.29, 1));
  it("Terre (288 K) : P ≈ 390 W·m⁻²", () => expect(stefanPower(288)).toBeCloseTo(390, -1));
  it("doubler T multiplie P par 16", () => expect(stefanPower(600) / stefanPower(300)).toBeCloseTo(16, 10));
});

describe("domaines et couleurs", () => {
  it("bornes du visible du programme : 400–800 nm", () => {
    expect(domain(399e-9)).toBe("ultraviolet");
    expect(domain(400e-9)).toBe("visible");
    expect(domain(800e-9)).toBe("visible");
    expect(domain(801e-9)).toBe("infrarouge");
  });
  it("6 500 K paraît blanc, 1 500 K rouge-orangé, 10 000 K bleuté", () => {
    expect(Math.min(...blackbodyRGB(6500))).toBeGreaterThan(225);
    const [r, g, b] = blackbodyRGB(1500);
    expect(r).toBe(255); expect(g).toBeLessThan(r); expect(b).toBeLessThan(g);
    const [r2, , b2] = blackbodyRGB(10000);
    expect(b2).toBeGreaterThan(r2);
  });
  it("lumières monochromatiques : 450 nm bleu, 530 nm vert, 650 nm rouge", () => {
    const blue = wavelengthRGB(450), green = wavelengthRGB(530), red = wavelengthRGB(650);
    expect(blue[2]).toBe(Math.max(...blue));
    expect(green[1]).toBe(Math.max(...green));
    expect(red[0]).toBe(Math.max(...red));
    for (const nm of [700, 750, 800]) expect(wavelengthRGB(nm)[1]).toBeLessThan(100);
  });
  it("noms de couleur", () => {
    expect(colorName(310)).toMatch(/infrarouge/);
    expect(colorName(5772)).toBe("blanc légèrement jaune");
    expect(colorName(10000)).toBe("blanc bleuté");
  });
});

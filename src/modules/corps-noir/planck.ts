// Modèle du corps noir : loi de Planck, loi de Wien, loi de Stefan-Boltzmann, couleur perçue.
import { C, H, KB, SIGMA, WIEN_B } from "../../core/constants";

/** Luminance énergétique spectrale B(λ, T) en W·m⁻²·m⁻¹·sr⁻¹ (λ en m, T en K). */
export function planck(lambda: number, T: number): number {
  // expm1 reste précis quand hc/λkT est petit (grandes longueurs d'onde) ; exp trop grand → Infinity → B = 0
  return (2 * H * C * C) / lambda ** 5 / Math.expm1((H * C) / (lambda * KB * T));
}

/** Loi de Wien : longueur d'onde du maximum d'émission (m). */
export const wienLambdaMax = (T: number) => WIEN_B / T;

/** Loi de Stefan-Boltzmann : puissance émise par unité de surface (W·m⁻²). */
export const stefanPower = (T: number) => SIGMA * T ** 4;

/** Domaine d'une longueur d'onde (m), bornes du visible du programme : 400–800 nm. */
export function domain(lambda: number): "ultraviolet" | "visible" | "infrarouge" {
  return lambda < 400e-9 ? "ultraviolet" : lambda <= 800e-9 ? "visible" : "infrarouge";
}

// Fonctions colorimétriques CIE 1931 (2°), ajustement analytique de Wyman, Sloan & Shirley (2013).
const lobe = (l: number, mu: number, s1: number, s2: number) => Math.exp(-0.5 * ((l - mu) / (l < mu ? s1 : s2)) ** 2);
function cmf(nm: number): [number, number, number] {
  return [
    1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
    0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
    1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8),
  ];
}

/** XYZ → sRGB (D65), teinte seule : valeurs négatives (hors gamut) ramenées à 0, maximum ramené à 1, puis gamma. */
function xyzToRgb([X, Y, Z]: [number, number, number]): [number, number, number] {
  const lin = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map((v) => Math.max(0, v));
  const m = Math.max(...lin) || 1;
  return lin.map((v) => {
    const u = v / m;
    return Math.round(255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055));
  }) as [number, number, number];
}

/** Couleur approximative (sRGB 0–255) d'une lumière monochromatique, pour le dégradé du visible. */
// au-delà de 680 nm, les queues de l'ajustement analytique virent au vert : la teinte y reste rouge
export const wavelengthRGB = (nm: number) => xyzToRgb(cmf(Math.min(nm, 680)));

/** Couleur perçue approximative d'un corps noir : spectre de Planck intégré avec les fonctions colorimétriques. */
export function blackbodyRGB(T: number): [number, number, number] {
  let X = 0, Y = 0, Z = 0;
  for (let nm = 380; nm <= 780; nm += 5) {
    const b = planck(nm * 1e-9, T);
    const [x, y, z] = cmf(nm);
    X += b * x; Y += b * y; Z += b * z;
  }
  return xyzToRgb([X, Y, Z]);
}

/** Seuil (≈ point de Draper) sous lequel un corps chaud ne présente pas de lueur visible à l'œil. */
export const GLOW_THRESHOLD = 800;

/** Nom indicatif de la couleur perçue. */
export function colorName(T: number): string {
  if (T < GLOW_THRESHOLD) return "aucune lueur visible : émission surtout infrarouge";
  if (T < 1000) return "rouge sombre (lueur faible)";
  if (T < 1500) return "rouge";
  if (T < 2200) return "orange";
  if (T < 3500) return "jaune orangé";
  if (T < 5000) return "jaune pâle";
  if (T < 6200) return "blanc légèrement jaune";
  if (T < 7500) return "blanc";
  return "blanc bleuté";
}

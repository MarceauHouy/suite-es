// Ajusteur de modèles : jeux d'exemple et outils autour des régressions du socle (sans DOM).
import { createRng, linearFit, quadraticFit, exponentialFit, mean, type Fit } from "../../core/math";

/** Intensité de la pesanteur à la surface de la Terre (valeur usuelle au lycée). */
const G = 9.81;

export type TypeModele = "linéaire" | "quadratique" | "exponentiel";

export interface JeuDonnees {
  id: string;
  nom: string;
  x: { label: string; unit: string };
  y: { label: string; unit: string };
  points: { x: number; y: number }[];
  /** Modèle attendu par la physique ou la biologie de la situation. */
  attendu?: TypeModele;
  contexte: string;
}

/** Points d'un modèle avec un bruit de mesure reproductible (graine fixe), arrondis. */
function bruiter(xs: number[], f: (x: number) => number, bruit: (y: number, r: () => number) => number, decimales: number, seed: number) {
  const rng = createRng(seed);
  const k = 10 ** decimales;
  return xs.map((x) => ({ x, y: Math.round(bruit(f(x), () => rng.normal()) * k) / k }));
}
const pas = (a: number, b: number, h: number) => Array.from({ length: Math.round((b - a) / h) + 1 }, (_, i) => Math.round((a + i * h) * 1e6) / 1e6);

// Données d'exemple FICTIVES : construites à partir d'un modèle physique ou biologique plus un petit bruit de mesure.
export const JEUX: JeuDonnees[] = [
  {
    id: "ressort", nom: "Allongement d'un ressort", attendu: "linéaire",
    x: { label: "Masse suspendue", unit: "g" }, y: { label: "Allongement", unit: "cm" },
    // loi de Hooke : Δl = m·g/k avec k = 25 N/m
    points: bruiter(pas(0, 500, 50), (m) => ((m / 1000) * G / 25) * 100, (y, r) => y + 0.2 * r(), 1, 11),
    contexte: "Ressort de raideur 25 N/m (loi de Hooke : l'allongement est proportionnel à la masse suspendue).",
  },
  {
    id: "chute", nom: "Chute d'un objet", attendu: "quadratique",
    x: { label: "Temps", unit: "s" }, y: { label: "Distance parcourue", unit: "m" },
    // chute libre sans vitesse initiale : d = ½·g·t²
    points: bruiter(pas(0, 0.6, 0.05), (t) => 0.5 * G * t * t, (y, r) => Math.max(0, y + 0.01 * r()), 3, 12),
    contexte: "Objet lâché sans vitesse initiale, frottements négligés : d = ½·g·t² (g = 9,81 m·s⁻²).",
  },
  {
    id: "cafe", nom: "Refroidissement d'un café", attendu: "exponentiel",
    x: { label: "Temps", unit: "min" }, y: { label: "Écart à la température ambiante", unit: "°C" },
    // loi de Newton du refroidissement : θ − θ_amb = 65·e^(−0,035·t)
    points: bruiter(pas(0, 60, 5), (t) => 65 * Math.exp(-0.035 * t), (y, r) => y + 0.4 * r(), 1, 13),
    contexte: "Café à 85 °C dans une pièce à 20 °C. C'est l'écart θ − 20 °C qui décroît de façon exponentielle (loi de Newton, modèle approché), pas la température elle-même.",
  },
  {
    id: "bacteries", nom: "Croissance de bactéries", attendu: "exponentiel",
    x: { label: "Temps", unit: "min" }, y: { label: "Concentration", unit: "bactéries/mL" },
    // phase exponentielle, temps de génération 20 min : N = 1 000·2^(t/20)
    points: bruiter(pas(0, 180, 20), (t) => 1000 * 2 ** (t / 20), (y, r) => y * (1 + 0.05 * r()), 0, 14),
    contexte: "Culture en phase de croissance exponentielle, temps de génération de 20 min (doublement régulier). Essayer l'échelle logarithmique.",
  },
  {
    id: "libre", nom: "Saisie libre (ou import CSV)",
    x: { label: "x", unit: "" }, y: { label: "y", unit: "" },
    points: [{ x: 0, y: 1.2 }, { x: 1, y: 2.9 }, { x: 2, y: 5.1 }, { x: 3, y: 7.2 }],
    contexte: "Saisir ses propres mesures dans le tableau ou importer un fichier CSV à deux colonnes.",
  },
];

/** Ajuste un modèle si les données le permettent ; null sinon. */
export function ajuster(type: TypeModele, x: number[], y: number[]): Fit | null {
  const distincts = new Set(x).size;
  let fit: Fit | null = null;
  if (type === "linéaire" && distincts >= 2) fit = linearFit(x, y);
  if (type === "quadratique" && distincts >= 3) fit = quadraticFit(x, y);
  if (type === "exponentiel") {
    const xp = x.filter((_, i) => y[i] > 0);
    if (new Set(xp).size >= 2) fit = exponentialFit(x, y);
  }
  return fit && fit.coef.every(Number.isFinite) ? fit : null;
}

/** Résidus y − f(x). */
export const residus = (fit: Fit, x: number[], y: number[]) => x.map((v, i) => y[i] - fit.f(v));

/** Point moyen G(x̄ ; ȳ) du nuage (la droite des moindres carrés passe par G). */
export const pointMoyen = (x: number[], y: number[]) => ({ x: mean(x), y: mean(y) });

/** Vrai si x sort de l'intervalle des abscisses mesurées (extrapolation). */
export const estExtrapolation = (x: number, xs: number[]) => xs.length > 0 && (x < Math.min(...xs) || x > Math.max(...xs));

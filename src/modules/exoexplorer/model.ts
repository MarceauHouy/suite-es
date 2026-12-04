// Exoplanètes : lecture de l'extrait, flux reçu, zone d'habitabilité (Kopparapu et al. 2014, à défaut Kasting et al. 1993).
import { PLANETES } from "./data/planetes";

export interface Planete {
  nom: string; etoile: string; methode: string; annee: number | null;
  periode: number | null; a: number | null;
  rayon: number | null; rayonCalcule: boolean;
  masse: number | null; origineMasse: "m" | "s" | "r" | null;
  teq: number | null; teff: number | null; logL: number | null; rayonEtoile: number | null; distance: number | null;
  systemeSolaire?: boolean;
}

const num = (s: string) => (s === "" ? null : Number(s));

export function lirePlanetes(src = PLANETES): Planete[] {
  return src.trim().split("\n").map((l) => {
    const f = l.split("|");
    return {
      nom: f[0], etoile: f[1], methode: f[2], annee: num(f[3]), periode: num(f[4]), a: num(f[5]),
      rayon: num(f[6]), rayonCalcule: f[7] === "c", masse: num(f[8]), origineMasse: (f[9] || null) as Planete["origineMasse"],
      teq: num(f[10]), teff: num(f[11]), logL: num(f[12]), rayonEtoile: num(f[13]), distance: num(f[14]),
    };
  });
}

/** Planètes du Système solaire (NASA Planetary Fact Sheet, rapports à la Terre ; rayon équatorial). */
const SS: [string, number, number, number, number][] = [
  // nom, a (ua), période (j), rayon (R⊕), masse (M⊕)
  ["Mercure", 0.387, 88.0, 0.383, 0.0553], ["Vénus", 0.723, 224.7, 0.949, 0.815], ["Terre", 1, 365.2, 1, 1],
  ["Mars", 1.524, 687.0, 0.532, 0.107], ["Jupiter", 5.203, 4331, 11.21, 317.8], ["Saturne", 9.537, 10_747, 9.45, 95.2],
  ["Uranus", 19.19, 30_589, 4.01, 14.5], ["Neptune", 30.07, 59_800, 3.88, 17.1],
];
export const SYSTEME_SOLAIRE: Planete[] = SS.map(([nom, a, periode, rayon, masse]) => ({
  nom, etoile: "Soleil", methode: "Système solaire", annee: null, periode, a, rayon, rayonCalcule: false, masse, origineMasse: "m",
  teq: null, teff: 5772, logL: 0, rayonEtoile: 1, distance: null, systemeSolaire: true,
}));

/** Luminosité de l'étoile en L☉ : log L de l'archive, à défaut loi de Stefan-Boltzmann L = R² (T/5 772 K)⁴. */
export function luminosite(p: Pick<Planete, "logL" | "rayonEtoile" | "teff">): number | null {
  if (p.logL !== null) return 10 ** p.logL;
  if (p.rayonEtoile !== null && p.teff !== null) return p.rayonEtoile ** 2 * (p.teff / 5772) ** 4;
  return null;
}

/** Flux reçu relatif à celui de la Terre : S/S⊕ = (L/L☉) / (a/ua)². */
export const flux = (L: number, a: number) => L / (a * a);
export function fluxPlanete(p: Planete): number | null {
  const L = luminosite(p);
  return L === null || p.a === null ? null : flux(L, p.a);
}

/** Coefficients de Kopparapu et al. 2014 (ApJ 787, L29), tableau 1, planète de 1 M⊕ :
 *  S_eff = S☉ + aT + bT² + cT³ + dT⁴ avec T = T_eff − 5 780 K, valable de 2 600 à 7 200 K. */
export const KOPPARAPU = {
  venusRecente: [1.776, 2.136e-4, 2.533e-8, -1.332e-11, -3.097e-15],
  effetSerreEmballe: [1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15],
  effetSerreMaximal: [0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16],
  marsPrimitive: [0.32, 5.547e-5, 1.526e-9, -2.874e-12, -5.011e-16],
} as const;
export type Limite = keyof typeof KOPPARAPU;
export const TEFF_MIN = 2600, TEFF_MAX = 7200;

export function seff(limite: Limite, teff: number): number {
  const [s, a, b, c, d] = KOPPARAPU[limite], T = teff - 5780;
  return s + a * T + b * T ** 2 + c * T ** 3 + d * T ** 4;
}

/** Zone d'habitabilité « prudente » (effet de serre emballé – effet de serre maximal) en flux relatif.
 *  Sans T_eff : bornes de Kasting et al. (1993), 0,95 – 1,37 ua pour le Soleil. */
export function zoneFlux(teff: number | null): { interne: number; externe: number; source: "kopparapu" | "borne" | "kasting" } {
  if (teff === null) return { interne: 1 / 0.95 ** 2, externe: 1 / 1.37 ** 2, source: "kasting" };
  // shortcut: hors de 2 600 – 7 200 K, valeur à la borne (le polynôme n'est pas extrapolé), à revoir si l'on ajoute un modèle pour ces étoiles
  const t = Math.min(TEFF_MAX, Math.max(TEFF_MIN, teff));
  return { interne: seff("effetSerreEmballe", t), externe: seff("effetSerreMaximal", t), source: t === teff ? "kopparapu" : "borne" };
}
/** Bornes en distance (ua) pour une étoile de luminosité L : d = √(L / S_eff). */
export function zoneDistance(L: number, teff: number | null) {
  const z = zoneFlux(teff);
  return { interne: Math.sqrt(L / z.interne), externe: Math.sqrt(L / z.externe), source: z.source };
}
export function dansLaZone(p: Planete): boolean | null {
  const S = fluxPlanete(p);
  if (S === null) return null;
  const z = zoneFlux(p.teff);
  return S <= z.interne && S >= z.externe;
}

export const METHODES_FR: Record<string, string> = {
  "Transit": "Transits", "Radial Velocity": "Vitesses radiales", "Microlensing": "Microlentille gravitationnelle",
  "Imaging": "Imagerie directe", "Transit Timing Variations": "Variations du moment des transits",
  "Eclipse Timing Variations": "Variations du moment des éclipses", "Orbital Brightness Modulation": "Modulation de luminosité orbitale",
  "Astrometry": "Astrométrie", "Pulsar Timing": "Chronométrie de pulsar", "Pulsation Timing Variations": "Variations de pulsation",
  "Disk Kinematics": "Cinématique du disque", "Système solaire": "Système solaire",
};
/** Les quatre méthodes principales ont chacune une forme ; les autres sont regroupées. */
export const methodeGroupe = (m: string) => (["Transit", "Radial Velocity", "Microlensing", "Imaging", "Système solaire"].includes(m) ? m : "Autres");

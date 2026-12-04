// Modèle géométrique Soleil–Terre–Lune (orbites circulaires et coplanaires) et Vénus selon Ptolémée et Copernic.
import { AU } from "../../core/constants";

const TAU = 2 * Math.PI;

/** Mois sidéral (j) : révolution de la Lune par rapport aux étoiles lointaines (IMCCE). */
export const T_SID = 27.321661;
/** Année sidérale (j) : révolution de la Terre par rapport aux étoiles lointaines (IMCCE). */
export const T_AN = 365.256363;

/** Période synodique : 1/T_syn = 1/T_sid − 1/T_an (le corps intérieur doit « rattraper » la Terre). */
export const synodique = (tSid: number, tAn: number) => 1 / (1 / tSid - 1 / tAn);
/** Mois synodique (lunaison), ≈ 29,53 j. */
export const T_SYN = synodique(T_SID, T_AN);

const mod = (a: number, m: number) => ((a % m) + m) % m;

/** Élongation θ (rad, 0 à 2π) : angle Soleil–Terre–Lune compté vers l'est, 0 à la nouvelle lune. */
export const elongation = (age: number) => mod((TAU * age) / T_SYN, TAU);

/** Fraction du disque lunaire vue éclairée : k = (1 − cos θ)/2 (Soleil à l'infini). */
export const fractionEclairee = (theta: number) => (1 - Math.cos(theta)) / 2;

/** Demi-largeur (j) des fenêtres où l'on nomme une phase principale (nouvelle lune, quartiers, pleine lune). */
export const FENETRE_PRINCIPALE = 1;

const PRINCIPALES = ["nouvelle lune", "premier quartier", "pleine lune", "dernier quartier"];
const INTERMEDIAIRES = ["premier croissant", "gibbeuse croissante", "gibbeuse décroissante", "dernier croissant"];

/** Nom de la phase selon l'âge de la Lune (j depuis la nouvelle lune). */
export function nomPhase(age: number): string {
  const a = mod(age, T_SYN);
  const quart = T_SYN / 4;
  const i = Math.round(a / quart) % 4;
  if (Math.abs(a - Math.round(a / quart) * quart) <= FENETRE_PRINCIPALE) return PRINCIPALES[i];
  return INTERMEDIAIRES[Math.floor(a / quart)];
}

/**
 * Tracé SVG de la partie éclairée d'un disque de rayon r centré en (0, 0), vu depuis l'hémisphère Nord :
 * côté droit éclairé quand θ ∈ ]0, π[ (Lune croissante, à l'est du Soleil). Le terminateur est une
 * demi-ellipse de demi-axe r·cos θ : l'aire éclairée vaut bien (1 − cos θ)/2 du disque.
 */
export function partieEclairee(theta: number, r: number): string {
  const t = mod(theta, TAU);
  const croissante = t < Math.PI;
  const xt = (croissante ? 1 : -1) * r * Math.cos(t); // abscisse du terminateur à mi-hauteur
  const f = (v: number) => +v.toFixed(3);
  return `M0 ${-r} A${r} ${r} 0 0 ${croissante ? 1 : 0} 0 ${r} A${f(Math.abs(xt))} ${r} 0 0 ${xt > 0 ? 0 : 1} 0 ${-r}Z`;
}

/**
 * Heures solaires approchées (0–24 h) du lever, du passage au méridien et du coucher de la Lune :
 * la Lune culmine 24 h·âge/T_syn après le Soleil (midi) ; lever et coucher 6 h avant et après
 * (équinoxe, déclinaison et latitude négligées).
 */
export function horairesLune(age: number): { lever: number; meridien: number; coucher: number } {
  const meridien = mod(12 + (24 * age) / T_SYN, 24);
  return { lever: mod(meridien - 6, 24), meridien, coucher: mod(meridien + 6, 24) };
}

export interface Pt { x: number; y: number }

/**
 * Positions (repère orthonormé, y vers le haut, vue depuis le nord de l'écliptique) au jour t.
 * Référentiel héliocentrique : Soleil à l'origine ; géocentrique : Terre à l'origine. Axes fixes
 * par rapport aux étoiles dans les deux cas. R : rayon de l'orbite terrestre, r : rayon de l'orbite
 * lunaire (unités de dessin). À t = 0 : nouvelle lune, Terre sur l'axe des x.
 */
export function positions(t: number, ref: "helio" | "geo", R: number, r: number): { soleil: Pt; terre: Pt; lune: Pt; lambdaLune: number } {
  const lT = (TAU * t) / T_AN;
  const lL = Math.PI + (TAU * t) / T_SID; // 1/T_sid = 1/T_syn + 1/T_an : élongation + mouvement apparent du Soleil
  const terre = { x: R * Math.cos(lT), y: R * Math.sin(lT) };
  const lune = { x: terre.x + r * Math.cos(lL), y: terre.y + r * Math.sin(lL) };
  if (ref === "helio") return { soleil: { x: 0, y: 0 }, terre, lune, lambdaLune: lL };
  return { soleil: { x: -terre.x, y: -terre.y }, terre: { x: 0, y: 0 }, lune: { x: lune.x - terre.x, y: lune.y - terre.y }, lambdaLune: lL };
}

// --- Vénus -----------------------------------------------------------------------------------

/** Demi-grand axe (ua), période sidérale (j) et diamètre (km) de Vénus (NASA, Venus Fact Sheet). */
export const VENUS_A = 0.723332;
export const VENUS_T = 224.701;
export const VENUS_DIAM_KM = 12104;
/** Période synodique de Vénus, ≈ 584 j. */
export const T_SYN_VENUS = synodique(VENUS_T, T_AN);
/**
 * Ptolémée : centre de l'épicycle sur la droite Terre–Soleil, à la distance D (Soleil à 1), rayon
 * D·VENUS_A (rapport proche de celui de l'Almageste, ≈ 0,72). D(1 + VENUS_A) < 1 : Vénus toujours
 * en deçà du Soleil, comme dans l'ordre des sphères de Ptolémée.
 */
export const D_PTOLEMEE = 0.55;

export interface Venus {
  soleil: Pt; venus: Pt; terre: Pt;
  /** Élongation (rad), positive à l'est du Soleil. */
  elong: number;
  /** Fraction éclairée vue de la Terre. */
  k: number;
  /** Angle équivalent pour partieEclairee (côté éclairé tourné vers le Soleil). */
  theta: number;
}

/**
 * Vénus au jour t (t = 0 : conjonction inférieure). Copernic : repère héliocentrique en ua.
 * Ptolémée : repère géocentrique, Soleil à la distance 1 ; même direction de Vénus dans le ciel
 * que chez Copernic (les deux modèles reproduisent les positions), distances multipliées par D.
 */
export function venus(t: number, modele: "copernic" | "ptolemee"): Venus {
  const lT = (TAU * t) / T_AN, lV = (TAU * t) / VENUS_T;
  const E = { x: Math.cos(lT), y: Math.sin(lT) };
  const V = { x: VENUS_A * Math.cos(lV), y: VENUS_A * Math.sin(lV) };
  const s = { x: -E.x, y: -E.y }; // Soleil vu de la Terre
  const g0 = { x: V.x - E.x, y: V.y - E.y }; // Vénus vue de la Terre (Copernic)
  const g = modele === "copernic" ? g0 : { x: D_PTOLEMEE * g0.x, y: D_PTOLEMEE * g0.y };
  const toS = { x: s.x - g.x, y: s.y - g.y }, toE = { x: -g.x, y: -g.y };
  const cosA = (toS.x * toE.x + toS.y * toE.y) / (Math.hypot(toS.x, toS.y) * Math.hypot(toE.x, toE.y));
  const alpha = Math.acos(Math.max(-1, Math.min(1, cosA))); // angle de phase Soleil–Vénus–Terre
  const est = s.x * g.y - s.y * g.x > 0;
  const elong = Math.atan2(s.x * g.y - s.y * g.x, s.x * g.x + s.y * g.y);
  const base = modele === "copernic"
    ? { soleil: { x: 0, y: 0 }, venus: V, terre: E }
    : { soleil: s, venus: g, terre: { x: 0, y: 0 } };
  return { ...base, elong, k: (1 + Math.cos(alpha)) / 2, theta: est ? Math.PI - alpha : Math.PI + alpha };
}

/** Distance Terre–Vénus (ua) et diamètre apparent (″) dans le modèle de Copernic. */
export function venusApparent(t: number): { dist: number; diam: number } {
  const v = venus(t, "copernic");
  const dist = Math.hypot(v.venus.x - v.terre.x, v.venus.y - v.terre.y);
  return { dist, diam: ((VENUS_DIAM_KM * 1000) / (dist * AU)) * (180 / Math.PI) * 3600 };
}

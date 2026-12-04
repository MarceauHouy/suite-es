// Acquisition : lecture des lignes envoyées par une carte, niveau sonore numérique, fréquence dominante, statistiques.
import { mean, std, ciMean95 } from "../../core/math";

/**
 * Lit une ligne envoyée sur le port série. Formats acceptés :
 *  « 12.5 » ou « 12,5 » (une valeur) ; « 1;12,5 » (point-virgule : la virgule y est décimale) ;
 *  « 1.0,2.0 » ou « 1.0 2.0 » ou tabulation (plusieurs valeurs).
 * Cas ambigu « 3,4 » : lu comme DEUX valeurs (3 et 4), car les cartes envoient souvent des entiers séparés
 * par des virgules (lectures analogiques). Pour envoyer un nombre décimal, utiliser le point (3.4) ou le séparateur « ; ».
 * Renvoie null si la ligne ne contient pas que des nombres (message texte de la carte, ligne vide…).
 */
export function lireLigne(ligne: string): number[] | null {
  const s = ligne.trim();
  if (s === "") return null;
  let champs: string[];
  if (s.includes(";")) champs = s.split(";").map((c) => c.trim().replace(",", "."));
  else if (/[\t ]/.test(s)) champs = s.split(/[\t ]+/).map((c) => c.replace(",", "."));
  else if (s.includes(",")) champs = s.split(",");
  else champs = [s];
  const v = champs.map((c) => (/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(c.trim()) ? Number(c) : NaN));
  return v.every(Number.isFinite) ? v : null;
}

/** Niveau RMS en dBFS (décibels par rapport à la pleine échelle, 0 dBFS = signal d'amplitude 1 constant). */
export function dbfs(echantillons: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < echantillons.length; i++) s += echantillons[i] ** 2;
  return Math.max(PLANCHER_DBFS, 10 * Math.log10(s / echantillons.length));
}
/** Niveau minimal affiché : un silence numérique (échantillons nuls) donnerait −∞. */
export const PLANCHER_DBFS = -100;

/** Écriture d'un résultat : u arrondie à 2 chiffres significatifs, valeur arrondie au même rang décimal. */
export function arrondirResultat(valeur: number, u: number): { valeur: string; u: string } {
  if (!(u > 0) || !Number.isFinite(u)) return { valeur: String(valeur), u: "—" };
  const rang = Math.floor(Math.log10(u)) - 1; // 2 chiffres significatifs
  const d = Math.max(0, -rang), p = 10 ** rang;
  const f = (x: number) => (Math.round(x / p) * p).toFixed(d).replace(".", ",");
  return { valeur: f(valeur), u: f(u) };
}

/** Fréquence du maximum d'un spectre d'amplitude (bins 0..N/2), affinée par interpolation parabolique. */
export function frequenceDominante(spectre: ArrayLike<number>, fe: number, fftSize: number, fmin = 20): number {
  const k0 = Math.max(1, Math.ceil((fmin * fftSize) / fe));
  let k = k0;
  for (let i = k0; i < spectre.length - 1; i++) if (spectre[i] > spectre[k]) k = i;
  const a = spectre[k - 1], b = spectre[k], c = spectre[k + 1] ?? b;
  const d = a - 2 * b + c === 0 ? 0 : (0.5 * (a - c)) / (a - 2 * b + c);
  return ((k + d) * fe) / fftSize;
}

/** Statistiques d'une série de mesures répétées : moyenne, écart-type expérimental, incertitude-type u = s/√n, IC à 95 %. */
export function statistiques(v: number[]) {
  const n = v.length;
  if (n === 0) return null;
  const s = n > 1 ? std(v) : NaN;
  const ic = n > 1 ? ciMean95(v) : null;
  return { n, moyenne: mean(v), s, u: s / Math.sqrt(n), min: Math.min(...v), max: Math.max(...v), ic };
}

/** Ajustement proportionnel y = k·x (moindres carrés, droite passant par l'origine). */
export function proportionnel(x: number[], y: number[]) {
  let sxy = 0, sxx = 0;
  for (let i = 0; i < x.length; i++) { sxy += x[i] * y[i]; sxx += x[i] ** 2; }
  const k = sxy / sxx, f = (t: number) => k * t;
  const my = mean(y);
  let ssr = 0, sst = 0;
  for (let i = 0; i < y.length; i++) { ssr += (y[i] - f(x[i])) ** 2; sst += (y[i] - my) ** 2; }
  return { k, f, r2: sst === 0 ? 1 : 1 - ssr / sst };
}

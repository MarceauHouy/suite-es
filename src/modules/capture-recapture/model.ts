// Modèle capture-recapture : estimateurs, intervalles de confiance et simulation des tirages.
import { ciProportion95, type Rng } from "../../core/math";

/** Quantile 0,975 de la loi normale centrée réduite (IC à 95 %). */
export const Z95 = 1.96;

/** Estimateur de Lincoln-Petersen N̂ = M·C/R (infini si aucun marqué n'est recapturé). */
export const lincolnPetersen = (M: number, C: number, R: number) => (R > 0 ? (M * C) / R : Infinity);

/** Estimateur de Chapman (1951) N̂ = (M+1)(C+1)/(R+1) − 1 : presque sans biais, défini même si R = 0. */
export const chapman = (M: number, C: number, R: number) => ((M + 1) * (C + 1)) / (R + 1) - 1;

/** Variance de l'estimateur de Chapman (Seber 1970). */
export const chapmanVariance = (M: number, C: number, R: number) =>
  ((M + 1) * (C + 1) * (M - R) * (C - R)) / ((R + 1) ** 2 * (R + 2));

export interface Interval { low: number; high: number }

/** IC à 95 % par approximation normale : N̂ ± 1,96·√Var (Chapman, variance de Seber). */
export function ciChapman(M: number, C: number, R: number): Interval {
  const n = chapman(M, C, R), hw = Z95 * Math.sqrt(chapmanVariance(M, C, R));
  return { low: n - hw, high: n + hw };
}

/** IC à 95 % par la proportion marquée p = R/C (Wilson), transformé en [M/p_haut ; M/p_bas]. */
export function ciWilson(M: number, C: number, R: number): Interval {
  const p = ciProportion95(R, C);
  return { low: M / p.high, high: p.low > 0 ? M / p.low : Infinity };
}

/** IC du programme (Eduscol) : p ∈ [f − 1/√C ; f + 1/√C] avec f = R/C, transformé en [M/p_haut ; M/p_bas]. */
export function ciProgramme(M: number, C: number, R: number): Interval {
  const f = R / C, hw = 1 / Math.sqrt(C);
  return { low: M / Math.min(1, f + hw), high: f - hw > 0 ? M / (f - hw) : Infinity };
}

export type Violation = "aucune" | "mefiants" | "perte" | "arrivees";

export interface Scenario {
  /** Effectif réel au moment de la première capture. */
  N: number;
  M: number;
  C: number;
  violation: Violation;
  /** Intensité de la violation, entre 0 et 1 (sens selon la violation, voir index.ts). */
  intensity: number;
}

/**
 * k individus tirés sans remise, chaque tirage successif étant proportionnel aux poids
 * (Efraimidis et Spirakis 2006 : on garde les k plus grandes clés ln(u)/w). Poids égaux ⇒ tirage uniforme.
 */
export function sampleWeighted(weights: ArrayLike<number>, k: number, rng: Rng): number[] {
  const keys: [number, number][] = [];
  for (let i = 0; i < weights.length; i++) keys.push([weights[i] > 0 ? Math.log(rng.next() || 1e-300) / weights[i] : -Infinity, i]);
  return keys.sort((a, b) => b[0] - a[0]).slice(0, k).map((p) => p[1]);
}

/**
 * Une expérience complète, sans individus nommés : on ne suit que les effectifs, tirage par tirage.
 * Sans violation, R suit exactement la loi hypergéométrique H(N, M, C).
 * Renvoie M et C effectifs (bornés par la population) et R, le nombre de marques vues à la recapture.
 */
export function simulateOnce({ N, M, C, violation, intensity: x }: Scenario, rng: Rng): { M: number; C: number; R: number } {
  const m = Math.min(M, N);
  const pop = violation === "arrivees" ? N + Math.round(x * N) : N;
  const c = Math.min(C, pop);
  // marked : marques encore visibles ; un individu ayant perdu sa marque compte comme non marqué
  let marked = violation === "perte" ? rng.binomial(m, 1 - x) : m;
  let other = pop - marked;
  const w = violation === "mefiants" ? 1 - x : 1;
  let r = 0;
  for (let i = 0; i < c; i++) {
    if (rng.next() * (w * marked + other) < w * marked) { r++; marked--; } else other--;
  }
  return { M: m, C: c, R: r };
}

export interface Trial { R: number; lp: number; ch: number; seber: Interval; wilson: Interval }

export function trial(s: Scenario, rng: Rng): Trial {
  const { M, C, R } = simulateOnce(s, rng);
  return { R, lp: lincolnPetersen(M, C, R), ch: chapman(M, C, R), seber: ciChapman(M, C, R), wilson: ciWilson(M, C, R) };
}

export const contains = (i: Interval, n: number) => i.low <= n && n <= i.high;

// Modèle de la décroissance radioactive : tirages aléatoires, loi N₀·2^(−t/T), datation C14 et K-Ar.
import { C14_HALF_LIFE_YEARS, K40_HALF_LIFE_YEARS } from "../../core/constants";
import { createRng } from "../../core/math";

/** Probabilité qu'un noyau se désintègre pendant un pas Δt : p = 1 − 2^(−Δt/T). */
export const decayProbability = (dt: number, T: number) => 1 - 2 ** (-dt / T);

/** Nombre de noyaux restants prévu par le modèle : N(t) = N₀·2^(−t/T). */
export const modelN = (N0: number, t: number, T: number) => N0 * 2 ** (-t / T);

/** Jusqu'à cette taille, chaque noyau est suivi individuellement (grille affichée). */
export const GRID_MAX = 400;

export interface Run {
  /** Instants (même unité que T). */
  t: number[];
  /** Noyaux restants à chaque instant. */
  n: number[];
  /** Pas où chaque noyau s'est désintégré (−1 : jamais) ; seulement si N₀ ≤ GRID_MAX. */
  decayStep: Int32Array | null;
}

/** Un tirage complet de `steps` pas : chaque noyau a la probabilité p de se désintégrer à chaque pas. */
export function simulate(N0: number, T: number, dt: number, steps: number, seed: number): Run {
  const rng = createRng(seed);
  const p = decayProbability(dt, T);
  const t = [0], n = [N0];
  if (N0 <= GRID_MAX) {
    // tirage noyau par noyau : on sait lequel se désintègre, ce qui alimente la grille
    const decayStep = new Int32Array(N0).fill(-1);
    const alive = Array.from({ length: N0 }, (_, i) => i);
    let count = N0;
    for (let k = 1; k <= steps; k++) {
      // on ne parcourt que les noyaux intacts (retrait par échange avec le dernier)
      for (let j = count - 1; j >= 0; j--) if (rng.next() < p) { decayStep[alive[j]] = k; alive[j] = alive[--count]; }
      t.push(k * dt); n.push(count);
    }
    return { t, n, decayStep };
  }
  // grands N : le nombre de désintégrations d'un pas suit la loi binomiale B(N, p)
  let alive = N0;
  for (let k = 1; k <= steps; k++) { alive -= rng.binomial(alive, p); t.push(k * dt); n.push(alive); }
  return { t, n, decayStep: null };
}

/** Moyenne point par point de plusieurs tirages de même longueur. */
export function meanRuns(runs: Run[]): number[] {
  return runs[0].n.map((_, k) => runs.reduce((s, r) => s + r.n[k], 0) / runs.length);
}

/** Premier instant où il reste au plus N₀/2 noyaux (lecture de la demi-vie sur un tirage), NaN sinon. */
export function firstHalfTime(run: Run): number {
  const k = run.n.findIndex((v) => v <= run.n[0] / 2);
  return k < 0 ? NaN : run.t[k];
}

// ---------- Datation ----------

/** Âge (ans) d'après le rapport C14/C12 mesuré, en % de celui d'un organisme vivant : t = T·log₂(100/r). */
export const ageC14 = (ratioPct: number, T = C14_HALF_LIFE_YEARS) => T * Math.log2(100 / ratioPct);
/** Rapport C14/C12 (% de l'actuel) attendu après un temps t (ans). */
export const ratioC14 = (age: number, T = C14_HALF_LIFE_YEARS) => 100 * 2 ** (-age / T);
/** Limite pratique de la méthode du carbone 14 (ans). */
export const C14_LIMIT_YEARS = 50_000;

/** Fraction des désintégrations du potassium 40 qui donnent de l'argon 40 (capture électronique), NNDC. */
export const K40_AR_FRACTION = 0.1072;

/**
 * Âge (ans) d'après le rapport ⁴⁰Ar* / ⁴⁰K mesuré (argon radiogénique / potassium 40 restant) :
 * Ar* = f·(K₀ − K) et K₀ = K·2^(t/T), d'où t = (T/ln 2)·ln(1 + (Ar/K)/f).
 */
export const ageKAr = (arK: number, T = K40_HALF_LIFE_YEARS, f = K40_AR_FRACTION) => (T / Math.LN2) * Math.log(1 + arK / f);
/** Rapport ⁴⁰Ar* / ⁴⁰K attendu après un temps t (ans). */
export const arKFromAge = (age: number, T = K40_HALF_LIFE_YEARS, f = K40_AR_FRACTION) => f * (2 ** (age / T) - 1);

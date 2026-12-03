// Modèle de Wright-Fisher à un locus diploïde, deux allèles A et a, une seule population.
//
// Portage en TypeScript du moteur d'EvoLab : evolab/engine/evolab/models/wf_locus.py,
// modèle « wf_locus » version 1.0.0 (dépôt EvoLab, commit 12050bb), restreint au cas étudié au lycée :
// k = 2 allèles, un dème, démographie fixe, sans mutation, sans migration, panmixie (F = 0).
// Sont repris à l'identique : l'état (effectifs des génotypes AA, Aa, aa), le cycle de vie
// (sélection sur les génotypes adultes → gamètes → zygotes en proportions de Hardy-Weinberg →
// tirage multinomial des N individus de la génération suivante), l'effectif initial déterministe
// (_allocate), les fondateurs (tirage multinomial de la génération 0), le calendrier d'effectifs
// (goulot), le modèle déterministe (population infinie), les moments exacts de la dérive neutre
// (_neutral_moments), la probabilité de fixation de Kimura (kimura_fixation) et les temps moyens de
// Kimura et Ohta (_analytic_values).
import { createRng, type Rng } from "../../core/math";

export interface SizeChange {
  /** À partir de cette génération (≥ 1)… */
  generation: number;
  /** …la population compte N individus. */
  N: number;
}

export interface WFParams {
  /** Nombre d'individus diploïdes (2N copies du gène). */
  N: number;
  /** Fréquence initiale de l'allèle A. */
  p0: number;
  /** Coefficient de sélection : w(AA) = 1 + s, w(Aa) = 1 + h·s, w(aa) = 1. */
  s: number;
  /** Dominance de A : 1 dominant, 0 récessif, 0,5 codominant (additif). */
  h: number;
  /** Effet fondateur : la génération 0 est un échantillon de `founders` individus de la population source. */
  founders?: number | null;
  /** Changements d'effectif (goulot d'étranglement). */
  schedule?: SizeChange[];
}

/** Proportions de Hardy-Weinberg [AA, Aa, aa] = [p², 2pq, q²]. */
export function hardyWeinberg(p: number): [number, number, number] {
  const q = 1 - p;
  return [p * p, 2 * p * q, q * q];
}

/** Arrondi au pair le plus proche, comme round() de Python (utilisé par _allocate). */
function roundHalfEven(x: number): number {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** Effectifs entiers [AA, Aa, aa] les plus proches de p et de Hardy-Weinberg (_allocate d'EvoLab, k = 2, F = 0). */
export function allocate(n: number, p: number): [number, number, number] {
  const nA = roundHalfEven(2 * n * p);
  const target = 2 * n * p * (1 - p);
  const hmax = Math.min(nA, 2 * n - nA);
  let best = -1;
  for (let het = Math.max(0, Math.trunc(target) - 2); het <= Math.min(hmax, Math.trunc(target) + 3); het++) {
    if ((nA - het) % 2 !== 0) continue;
    if (best < 0 || Math.abs(het - target) < Math.abs(best - target)) best = het;
  }
  const nh = best >= 0 ? best : nA % 2;
  const nAA = (nA - nh) / 2;
  return [nAA, nh, n - nAA - nh];
}

/** Fréquence de A parmi les gamètes après sélection sur les génotypes (effectifs ou fréquences a, b, c). */
export function selectedFreq(a: number, b: number, c: number, s: number, h: number): number {
  const w11 = 1 + s, w12 = 1 + h * s;
  const W = a * w11 + b * w12 + c;
  return W > 0 ? (a * w11 + 0.5 * b * w12) / W : 0;
}

/** Effectif de chaque génération 0…G (fondateurs à la génération 0, puis N et le calendrier). */
export function sizeHistory(prm: WFParams, G: number): number[] {
  const sched = new Map((prm.schedule ?? []).map((c) => [c.generation, c.N]));
  const sizes = [prm.founders || prm.N];
  let cur = prm.N;
  for (let t = 1; t <= G; t++) { cur = sched.get(t) ?? cur; sizes.push(cur); }
  return sizes;
}

/** Graine propre à chaque population : la trajectoire n° r ne dépend pas du nombre de populations simulées. */
const replicateSeed = (seed: number, r: number) => (seed + Math.imul(r, 0x9e3779b1)) >>> 0;

/** Tirage multinomial exact de n individus selon les probabilités [P0, P1, P2] (binomiales conditionnelles). */
function multinomial3(rng: Rng, n: number, P: [number, number, number], out: Float64Array, o: number): void {
  const a = rng.binomial(n, P[0]);
  const rest = 1 - P[0];
  const b = rest > 0 ? rng.binomial(n - a, Math.min(1, P[1] / rest)) : 0;
  out[o] = a; out[o + 1] = b; out[o + 2] = n - a - b;
}

/**
 * R populations indépendantes suivies pendant G générations. Le calcul avance génération par
 * génération (step) pour pouvoir être étalé sur plusieurs images d'animation.
 * infinite = true : modèle déterministe d'EvoLab (population infinie, sans dérive, R = 1).
 */
export class WrightFisher {
  readonly R: number;
  readonly sizes: number[];
  /** Fréquence de A, par population et par génération. */
  readonly p: Float64Array[];
  /** Fréquences observées des génotypes AA et Aa (aa = 1 − AA − Aa). */
  readonly fAA: Float64Array[];
  readonly fAa: Float64Array[];
  /** Génération où A est fixé ou perdu (−1 tant que les deux allèles coexistent). */
  readonly absorbed: Int32Array;
  /** Dernière génération calculée. */
  t = 0;
  private counts: Float64Array;
  private rngs: Rng[];

  constructor(readonly prm: WFParams, R: number, readonly G: number, seed: number, readonly infinite = false) {
    this.R = infinite ? 1 : R;
    this.sizes = sizeHistory(prm, G);
    const mk = () => Array.from({ length: this.R }, () => new Float64Array(G + 1));
    this.p = mk(); this.fAA = mk(); this.fAa = mk();
    this.absorbed = new Int32Array(this.R).fill(-1);
    this.counts = new Float64Array(this.R * 3);
    this.rngs = Array.from({ length: this.R }, (_, r) => createRng(replicateSeed(seed, r)));
    const n0 = this.sizes[0];
    const P0 = hardyWeinberg(prm.p0);
    for (let r = 0; r < this.R; r++) {
      if (infinite) P0.forEach((x, i) => (this.counts[3 * r + i] = n0 * x));
      else if (prm.founders) multinomial3(this.rngs[r], n0, P0, this.counts, 3 * r);
      else this.counts.set(allocate(n0, prm.p0), 3 * r);
      this.record(r, 0);
    }
  }

  private record(r: number, t: number): void {
    const c = this.counts, a = c[3 * r], b = c[3 * r + 1], n = a + b + c[3 * r + 2];
    const p = (2 * a + b) / (2 * n);
    this.p[r][t] = p; this.fAA[r][t] = a / n; this.fAa[r][t] = b / n;
    if (this.absorbed[r] < 0 && (p === 0 || p === 1)) this.absorbed[r] = t;
  }

  /** Calcule la génération suivante ; renvoie false si la dernière est atteinte. */
  step(): boolean {
    if (this.t >= this.G) return false;
    const t = ++this.t, n = this.sizes[t], { s, h } = this.prm, c = this.counts;
    for (let r = 0; r < this.R; r++) {
      const o = 3 * r;
      const P = hardyWeinberg(selectedFreq(c[o], c[o + 1], c[o + 2], s, h));
      if (this.infinite) { c[o] = n * P[0]; c[o + 1] = n * P[1]; c[o + 2] = n * P[2]; }
      else multinomial3(this.rngs[r], n, P, c, o);
      this.record(r, t);
    }
    return true;
  }

  runAll(): this { while (this.step()); return this; }
}

/** Fréquence de A à la génération 0 telle qu'EvoLab l'utilise en théorie (_initial_freqs). */
export function initialFreq(prm: WFParams): number {
  if (prm.founders) return prm.p0;
  const [a, b] = allocate(prm.N, prm.p0);
  return (2 * a + b) / (2 * prm.N);
}

/**
 * Espérance exacte de 2pq (hétérozygotie attendue) sur les populations, dérive neutre :
 * E[H_t] = H₀ · Π (1 − 1/(2N_τ)), avec H₀ = 2p₀q₀(1 − 1/(2n)) pour n fondateurs.
 */
export function expectedH(prm: WFParams, G: number): Float64Array {
  const p = initialFreq(prm);
  const sizes = sizeHistory(prm, G);
  const H = new Float64Array(G + 1);
  H[0] = 2 * p * (1 - p) * (prm.founders ? 1 - 1 / (2 * prm.founders) : 1);
  for (let t = 1; t <= G; t++) H[t] = H[t - 1] * (1 - 1 / (2 * sizes[t]));
  return H;
}

/** Variance exacte de p entre populations, dérive neutre : Var(p_t) = p₀q₀ − E[H_t]/2. */
export function varianceP(p0: number, H: ArrayLike<number>): Float64Array {
  return Float64Array.from(H, (x) => Math.max(0, p0 * (1 - p0) - x / 2));
}

/** Intégrale de f sur [a, b] : 64 panneaux, Simpson adaptatif à précision relative sur chacun. */
function integrate(f: (x: number) => number, a: number, b: number): number {
  const rec = (x0: number, x1: number, f0: number, fm: number, f1: number, S: number, depth: number): number => {
    const m = (x0 + x1) / 2, fl = f((x0 + m) / 2), fr = f((m + x1) / 2);
    const L = ((m - x0) / 6) * (f0 + 4 * fl + fm), Rr = ((x1 - m) / 6) * (fm + 4 * fr + f1);
    const d = L + Rr - S;
    if (depth <= 0 || Math.abs(d) <= 15e-13 * Math.abs(L + Rr)) return L + Rr + d / 15;
    return rec(x0, m, f0, fl, fm, L, depth - 1) + rec(m, x1, fm, fr, f1, Rr, depth - 1);
  };
  let total = 0;
  const panels = 64;
  for (let i = 0; i < panels; i++) {
    const x0 = a + ((b - a) * i) / panels, x1 = a + ((b - a) * (i + 1)) / panels;
    const f0 = f(x0), fm = f((x0 + x1) / 2), f1 = f(x1);
    total += rec(x0, x1, f0, fm, f1, ((x1 - x0) / 6) * (f0 + 4 * fm + f1), 50);
  }
  return total;
}

/**
 * Probabilité de fixation de A (Kimura 1962), diffusion avec dominance — kimura_fixation d'EvoLab :
 * u(p) = ∫₀ᵖ G / ∫₀¹ G, G(x) = exp(−2Ns[2hx + (1 − 2h)x²]).
 */
export function kimuraFixation(p: number, N: number, s: number, h: number): number {
  const g = (x: number) => -2 * N * s * (2 * h * x + (1 - 2 * h) * x * x);
  let gmax = -Infinity;
  for (let i = 0; i <= 2000; i++) gmax = Math.max(gmax, g(i / 2000));
  const f = (x: number) => Math.exp(g(x) - gmax);
  const num = integrate(f, 0, p);
  return num / (num + integrate(f, p, 1));
}

/** Temps moyens de fixation et de perte d'un allèle neutre (Kimura et Ohta 1969), en générations. */
export function kimuraOhta(N: number, p: number): { tFix: number; tLoss: number } {
  return { tFix: (-4 * N * (1 - p) * Math.log(1 - p)) / p, tLoss: (-4 * N * p * Math.log(p)) / (1 - p) };
}

export interface TheoryValues {
  /** Probabilité que A finisse fixé, et la formule utilisée. */
  fixation: { value: number; formula: string; approx: boolean } | null;
  /** Temps moyens (neutre, N constant). */
  times: { tFix: number; tLoss: number } | null;
}

/**
 * Valeurs théoriques disponibles, conditions de validité d'EvoLab (_analytic_values), avec une
 * restriction de plus : pas de Kimura ni de temps moyens après un effet fondateur, car ces formules
 * non linéaires en p₀ ne s'appliquent pas à une fréquence de départ tirée au hasard (EvoLab les affiche).
 */
export function theoryValues(prm: WFParams): TheoryValues {
  const p = initialFreq(prm);
  const constantN = !(prm.schedule && prm.schedule.length) && !prm.founders;
  const inside = p > 0 && p < 1;
  if (prm.s === 0) {
    return {
      fixation: { value: p, formula: "u = p₀ (allèle neutre)", approx: false },
      times: constantN && inside ? kimuraOhta(prm.N, p) : null,
    };
  }
  return {
    fixation: constantN && inside
      ? { value: kimuraFixation(p, prm.N, prm.s, prm.h), formula: "u(p₀) = ∫₀<sup>p₀</sup> G(x) dx / ∫₀<sup>1</sup> G(x) dx, avec G(x) = e<sup>−2Ns[2hx + (1 − 2h)x²]</sup>", approx: true }
      : null,
    times: null,
  };
}

// Utilitaires mathématiques : hasard reproductible (graine), statistiques, régressions.

// ---------- Hasard à graine ----------

export interface Rng {
  /** Réel uniforme dans [0, 1[. */
  next(): number;
  /** Entier uniforme dans [0, n[. */
  int(n: number): number;
  /** Réel uniforme dans [a, b[. */
  uniform(a: number, b: number): number;
  /** Loi normale N(mu, sigma). */
  normal(mu?: number, sigma?: number): number;
  /** Loi exponentielle de paramètre rate (moyenne 1/rate). */
  exponential(rate: number): number;
  /** Loi binomiale B(n, p), exacte pour tout n. */
  binomial(n: number, p: number): number;
  /** Loi de Poisson de paramètre lambda, exacte. */
  poisson(lambda: number): number;
  /** Loi gamma (forme k, échelle 1). */
  gamma(k: number): number;
  /** Mélange en place (Fisher-Yates) et renvoie le tableau. */
  shuffle<T>(a: T[]): T[];
  /** k éléments distincts tirés sans remise parmi 0..n-1. */
  sample(n: number, k: number): number[];
}

/** Graine aléatoire (pour l'option « nouveau tirage »). */
export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Générateur pseudo-aléatoire reproductible (mulberry32) : même graine ⇒ même suite. */
export function createRng(seed: number): Rng {
  let a = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare: number | null = null;
  const stdNormal = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u, v, s;
    do { u = 2 * next() - 1; v = 2 * next() - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    const m = Math.sqrt((-2 * Math.log(s)) / s);
    spare = v * m;
    return u * m;
  };
  // Marsaglia & Tsang (2000)
  const gamma = (k: number): number => {
    if (k <= 0) return 0;
    if (k < 1) return gamma(k + 1) * Math.pow(next() || 1e-300, 1 / k);
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const x = stdNormal();
      let v = 1 + c * x;
      if (v <= 0) continue;
      v = v * v * v;
      const u = next();
      if (u < 1 - 0.0331 * x ** 4) return d * v;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  };
  // Binomiale exacte : inversion pour les petits n, sinon découpage par statistique d'ordre (Knuth, TAOCP 3.4.1).
  const binomial = (n: number, p: number): number => {
    n = Math.round(n);
    if (n <= 0 || p <= 0) return 0;
    if (p >= 1) return n;
    if (n < 40) { let k = 0; for (let i = 0; i < n; i++) if (next() < p) k++; return k; }
    const i = 1 + (n >> 1);
    const x = gamma(i); const y = gamma(n + 1 - i);
    const b = x / (x + y); // B ~ Beta(i, n+1-i) : i-ième plus petite de n uniformes
    return b >= p ? binomial(i - 1, p / b) : i + binomial(n - i, (p - b) / (1 - b));
  };
  // Poisson exacte : Knuth pour lambda < 30, sinon découpage gamma (Ahrens & Dieter).
  const poisson = (lambda: number): number => {
    if (lambda <= 0) return 0;
    if (lambda < 30) { const L = Math.exp(-lambda); let k = 0, prod = next(); while (prod > L) { k++; prod *= next(); } return k; }
    const m = Math.floor(0.875 * lambda);
    const x = gamma(m);
    return x < lambda ? m + poisson(lambda - x) : binomial(m - 1, lambda / x);
  };
  const rng: Rng = {
    next,
    int: (n) => Math.floor(next() * n),
    uniform: (lo, hi) => lo + (hi - lo) * next(),
    normal: (mu = 0, sigma = 1) => mu + sigma * stdNormal(),
    exponential: (rate) => -Math.log(1 - next()) / rate,
    binomial,
    poisson,
    gamma,
    shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; },
    sample(n, k) {
      // Floyd : k tirages distincts sans construire le tableau complet
      const s = new Set<number>();
      for (let j = n - k; j < n; j++) { const t = Math.floor(next() * (j + 1)); s.add(s.has(t) ? j : t); }
      return [...s];
    },
  };
  return rng;
}

// ---------- Statistiques descriptives ----------

export const sum = (a: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
export const mean = (a: ArrayLike<number>) => (a.length ? sum(a) / a.length : NaN);
/** Variance ; `sample = true` (défaut) divise par n − 1. */
export function variance(a: ArrayLike<number>, sample = true): number {
  const n = a.length; if (n < (sample ? 2 : 1)) return NaN;
  const m = mean(a); let s = 0; for (let i = 0; i < n; i++) s += (a[i] - m) ** 2;
  return s / (sample ? n - 1 : n);
}
/** Écart-type ; `sample = true` (défaut) : écart-type corrigé (n − 1). */
export const std = (a: ArrayLike<number>, sample = true) => Math.sqrt(variance(a, sample));
export const median = (a: ArrayLike<number>) => quantile(a, 0.5);
export function quantile(a: ArrayLike<number>, q: number): number {
  const s = Array.from(a).sort((x, y) => x - y); if (!s.length) return NaN;
  const pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
export const min = (a: ArrayLike<number>) => { let m = Infinity; for (let i = 0; i < a.length; i++) if (a[i] < m) m = a[i]; return m; };
export const max = (a: ArrayLike<number>) => { let m = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; };

// Quantiles 0,975 de Student pour ddl 1..30, puis 40, 60, 120, ∞.
const T975 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];
/** Quantile d'ordre 0,975 de la loi de Student à `df` degrés de liberté. */
export function tQuantile975(df: number): number {
  if (df < 1) return NaN;
  if (df <= 30) return T975[Math.round(df) - 1];
  // interpolation en 1/df entre 30, 40, 60, 120, ∞
  const pts: [number, number][] = [[30, 2.042], [40, 2.021], [60, 2.0], [120, 1.98], [Infinity, 1.96]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [d0, t0] = pts[i], [d1, t1] = pts[i + 1];
    if (df <= d1) { const u = (1 / d0 - 1 / df) / (1 / d0 - (d1 === Infinity ? 0 : 1 / d1)); return t0 + (t1 - t0) * u; }
  }
  return 1.96;
}

/** Intervalle de confiance à 95 % de la moyenne (loi de Student). */
export function ciMean95(a: ArrayLike<number>): { mean: number; low: number; high: number; halfWidth: number } {
  const m = mean(a), n = a.length;
  const hw = n >= 2 ? tQuantile975(n - 1) * std(a) / Math.sqrt(n) : NaN;
  return { mean: m, low: m - hw, high: m + hw, halfWidth: hw };
}

/** Intervalle de fluctuation / confiance à 95 % d'une proportion : méthode de Wilson. */
export function ciProportion95(successes: number, n: number): { p: number; low: number; high: number } {
  if (n <= 0) return { p: NaN, low: NaN, high: NaN };
  const z = 1.959964, p = successes / n, z2 = z * z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const hw = (z / (1 + z2 / n)) * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return { p, low: Math.max(0, centre - hw), high: Math.min(1, centre + hw) };
}

/** Histogramme : `bins` classes égales sur [lo, hi] (par défaut min..max). */
export function histogram(data: ArrayLike<number>, bins: number, lo = min(data), hi = max(data)) {
  const counts = new Array<number>(bins).fill(0);
  const w = (hi - lo) / bins || 1;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]; if (v < lo || v > hi || Number.isNaN(v)) continue;
    counts[Math.min(bins - 1, Math.floor((v - lo) / w))]++;
  }
  const edges = Array.from({ length: bins + 1 }, (_, i) => lo + i * w);
  const centers = counts.map((_, i) => lo + (i + 0.5) * w);
  return { counts, edges, centers, width: w };
}

// ---------- Régressions ----------

export interface Fit {
  /** Nom du modèle, ex. "linéaire". */
  kind: "linéaire" | "quadratique" | "exponentiel";
  /** Coefficients : linéaire [a, b] pour y = a·x + b ; quadratique [a, b, c] pour y = a·x² + b·x + c ; exponentiel [A, k] pour y = A·e^(k·x). */
  coef: number[];
  /** Coefficient de détermination R² (calculé sur y, pas sur ln y). */
  r2: number;
  /** Fonction ajustée. */
  f: (x: number) => number;
  /** Équation lisible, ex. "y = 2,1x + 0,5". */
  equation: string;
}

function r2Of(x: ArrayLike<number>, y: ArrayLike<number>, f: (x: number) => number) {
  const m = mean(y); let ssr = 0, sst = 0;
  for (let i = 0; i < y.length; i++) { ssr += (y[i] - f(x[i])) ** 2; sst += (y[i] - m) ** 2; }
  return sst === 0 ? (ssr === 0 ? 1 : 0) : 1 - ssr / sst;
}

const sgn = (v: number, s: string) => `${v < 0 ? "−" : "+"} ${fmtCoef(Math.abs(v))}${s}`;
const fmtCoef = (v: number) => new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 4 }).format(v);

/** Moindres carrés y = a·x + b. */
export function linearFit(x: ArrayLike<number>, y: ArrayLike<number>): Fit {
  const n = x.length, mx = mean(x), my = mean(y);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
  const a = sxy / sxx, b = my - a * mx, f = (t: number) => a * t + b;
  return { kind: "linéaire", coef: [a, b], r2: r2Of(x, y, f), f, equation: `y = ${fmtCoef(a).replace("-", "−")}x ${sgn(b, "")}` };
}

/** Résout un système linéaire 3×3 (Gauss avec pivot partiel). */
function solve3(A: number[][], b: number[]): number[] {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j < 4; j++) M[r][j] -= k * M[c][j]; }
  }
  return M.map((r, i) => r[3] / r[i]);
}

/** Moindres carrés y = a·x² + b·x + c. */
export function quadraticFit(x: ArrayLike<number>, y: ArrayLike<number>): Fit {
  const S = (p: number, q = 0) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] ** p * (q ? y[i] : 1); return s; };
  const [a, b, c] = solve3([[S(4), S(3), S(2)], [S(3), S(2), S(1)], [S(2), S(1), x.length]], [S(2, 1), S(1, 1), S(0, 1)]);
  const f = (t: number) => a * t * t + b * t + c;
  return { kind: "quadratique", coef: [a, b, c], r2: r2Of(x, y, f), f, equation: `y = ${fmtCoef(a).replace("-", "−")}x² ${sgn(b, "x")} ${sgn(c, "")}` };
}

/** Ajustement y = A·e^(k·x) par régression linéaire de ln y (points y ≤ 0 ignorés). */
export function exponentialFit(x: ArrayLike<number>, y: ArrayLike<number>): Fit {
  const xs: number[] = [], ls: number[] = [];
  for (let i = 0; i < x.length; i++) if (y[i] > 0) { xs.push(x[i]); ls.push(Math.log(y[i])); }
  const l = linearFit(xs, ls), A = Math.exp(l.coef[1]), k = l.coef[0];
  const f = (t: number) => A * Math.exp(k * t);
  return { kind: "exponentiel", coef: [A, k], r2: r2Of(x, y, f), f, equation: `y = ${fmtCoef(A)} × e^(${fmtCoef(k).replace("-", "−")}x)` };
}

// ---------- Divers ----------

export const linspace = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => (n === 1 ? a : a + ((b - a) * i) / (n - 1)));
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const degToRad = (d: number) => (d * Math.PI) / 180;
export const radToDeg = (r: number) => (r * 180) / Math.PI;

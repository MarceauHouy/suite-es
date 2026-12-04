// Calculs purs du module : notes et gammes, profils d'harmoniques, détection de la fondamentale.

export const A4 = 440;
/** Noms français des 12 demi-tons, à partir de do. */
export const NOMS = ["do", "do♯", "ré", "ré♯", "mi", "fa", "fa♯", "sol", "sol♯", "la", "la♯", "si"];

/** Numéro MIDI (69 = la3 = 440 Hz) → fréquence de la gamme tempérée. */
export const midiToFreq = (midi: number, a4 = A4) => a4 * 2 ** ((midi - 69) / 12);

/** Nom français + octave en notation française (la3 = 440 Hz, do3 = do central). */
export function noteLabel(midi: number): string {
  return `${NOMS[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 2}`;
}

/** Écart en cents entre deux fréquences (ou d'un rapport) : 1200·log₂(f/fRef). */
export const cents = (f: number, fRef = 1) => 1200 * Math.log2(f / fRef);

/** Note tempérée la plus proche d'une fréquence et écart en cents. */
export function nearestNote(f: number, a4 = A4) {
  const midi = Math.round(69 + 12 * Math.log2(f / a4));
  const fNote = midiToFreq(midi, a4);
  return { midi, label: noteLabel(midi), fNote, cents: cents(f, fNote) };
}

/** Rapport pythagoricien à q quintes (3/2)^q, ramené dans l'octave [1 ; 2[, sous forme de fraction exacte. */
export function pythagorean(q: number): { num: number; den: number; value: number } {
  const p3 = 3 ** Math.abs(q);
  if (q >= 0) { const den = 2 ** Math.floor(Math.log2(p3)); return { num: p3, den, value: p3 / den }; }
  const num = 2 ** Math.ceil(Math.log2(p3));
  return { num, den: p3, value: num / p3 };
}

/** Les 12 notes de l'octave : demi-tons k pour la gamme tempérée, q quintes (fa = une quinte descendante) pour la pythagoricienne. */
export const GAMME = [
  { k: 0, q: 0 }, { k: 1, q: 7 }, { k: 2, q: 2 }, { k: 3, q: 9 }, { k: 4, q: 4 }, { k: 5, q: -1 },
  { k: 6, q: 6 }, { k: 7, q: 1 }, { k: 8, q: 8 }, { k: 9, q: 3 }, { k: 10, q: 10 }, { k: 11, q: 5 },
].map(({ k, q }) => ({ nom: NOMS[k], k, q, tempere: 2 ** (k / 12), pytha: pythagorean(q) }));

/** Comma pythagoricien : 12 quintes contre 7 octaves. */
export const COMMA = 1.5 ** 12 / 2 ** 7;

export type Preset = "sinus" | "flute" | "clarinette" | "carre" | "scie";
/** Amplitudes des harmoniques 1 à 8. Carré et dent de scie : valeurs théoriques (série de Fourier) ;
 *  flûte et clarinette : profils simplifiés, indicatifs. */
export const PRESETS: Record<Preset, number[]> = {
  sinus: [1, 0, 0, 0, 0, 0, 0, 0],
  flute: [1, 0.4, 0.15, 0.08, 0.04, 0.02, 0.01, 0],
  clarinette: [1, 0, 0.6, 0, 0.4, 0, 0.25, 0],
  carre: Array.from({ length: 8 }, (_, i) => ((i + 1) % 2 ? 1 / (i + 1) : 0)),
  scie: Array.from({ length: 8 }, (_, i) => 1 / (i + 1)),
};

/** Signal Σ aₙ·sin(2π·n·f₀·t) échantillonné (pour les tests et les aperçus). */
export function synth(amps: number[], f0: number, sr: number, n: number): Float32Array {
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let h = 0; h < amps.length; h++) if (amps[h]) s += amps[h] * Math.sin((2 * Math.PI * (h + 1) * f0 * i) / sr);
    x[i] = s;
  }
  return x;
}

/** FFT complexe en place (radix 2, taille puissance de 2). */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const k = i + j + len / 2;
        const tr = re[k] * cr - im[k] * ci, ti = re[k] * ci + im[k] * cr;
        re[k] = re[i + j] - tr; im[k] = im[i + j] - ti;
        re[i + j] += tr; im[i + j] += ti;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
}

/**
 * Fondamentale par autocorrélation normalisée (méthode de McLeod) : la période est le premier
 * retard où le signal se ressemble presque autant qu'à lui-même. Marche aussi quand la
 * fondamentale est absente du spectre (la période du signal reste 1/f₀).
 * Renvoie null si le signal est trop faible ou pas assez périodique.
 */
export function detectPitch(input: ArrayLike<number>, sr: number, fMin = 20, fMax = 6000): { f: number; clarity: number } | null {
  const W = Math.min(input.length, 8192);
  const off = input.length - W;
  let mean = 0;
  for (let i = 0; i < W; i++) mean += input[off + i];
  mean /= W;
  const x = new Float64Array(W);
  let energy = 0;
  for (let i = 0; i < W; i++) { x[i] = input[off + i] - mean; energy += x[i] * x[i]; }
  if (Math.sqrt(energy / W) < 2e-3) return null;
  const maxLag = Math.min(Math.ceil(sr / fMin), W >> 1);
  const minLag = Math.max(2, Math.floor(sr / fMax));
  // autocorrélation r(τ) par FFT : |X|² puis transformée inverse
  let N = 1;
  while (N < 2 * W) N <<= 1;
  const re = new Float64Array(N), im = new Float64Array(N);
  re.set(x);
  fft(re, im);
  for (let i = 0; i < N; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; }
  fft(re, im); // |X|² est réel et pair : la FFT directe donne N·r(τ)
  const nsdf = new Float64Array(maxLag + 1);
  let m = 2 * energy;
  for (let t = 0; t <= maxLag; t++) {
    if (t > 0) m -= x[t - 1] * x[t - 1] + x[W - t] * x[W - t];
    nsdf[t] = m > 0 ? (2 * re[t]) / N / m : 0;
  }
  // maxima clés : un par lobe positif, après le premier passage par zéro
  const keys: number[] = [];
  let t = 1;
  while (t <= maxLag && nsdf[t] > 0) t++;
  while (t <= maxLag) {
    while (t <= maxLag && nsdf[t] <= 0) t++;
    let best = -1;
    while (t <= maxLag && nsdf[t] > 0) { if (best < 0 || nsdf[t] > nsdf[best]) best = t; t++; }
    if (best > 0 && best < maxLag && best >= minLag) keys.push(best);
  }
  if (!keys.length) return null;
  const top = Math.max(...keys.map((k) => nsdf[k]));
  const k = keys.find((i) => nsdf[i] >= 0.9 * top)!;
  const a = nsdf[k - 1], b = nsdf[k], c = nsdf[k + 1];
  const d = a - 2 * b + c;
  const p = d ? (0.5 * (a - c)) / d : 0;
  const clarity = b - 0.25 * (a - c) * p;
  return clarity < 0.6 ? null : { f: sr / (k + p), clarity };
}

/** Pic d'un spectre en dB autour de la fréquence f (± tol Hz), affiné par interpolation parabolique. */
export function peakNear(db: ArrayLike<number>, binHz: number, f: number, tol: number): { f: number; db: number } | null {
  const lo = Math.max(1, Math.floor((f - tol) / binHz)), hi = Math.min(db.length - 2, Math.ceil((f + tol) / binHz));
  if (hi < lo) return null;
  let k = lo;
  for (let i = lo; i <= hi; i++) if (db[i] > db[k]) k = i;
  const a = db[k - 1], b = db[k], c = db[k + 1];
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return Number.isFinite(b) ? { f: k * binHz, db: b } : null;
  const d = a - 2 * b + c;
  const p = d ? (0.5 * (a - c)) / d : 0;
  return { f: (k + p) * binHz, db: b - 0.25 * (a - c) * p };
}

/** Indice de déclenchement : passage montant par `level` le plus raide dans [from, from + span[ (image stable d'une période à l'autre).
 *  Renvoie une position fractionnaire (interpolation linéaire), ou `from` à défaut. */
export function triggerIndex(x: ArrayLike<number>, from: number, span: number, level = 0): number {
  let best = -1, bestSlope = 0;
  const end = Math.min(x.length - 1, from + span);
  for (let i = Math.max(1, from); i < end; i++) {
    if (x[i - 1] < level && x[i] >= level) {
      const slope = x[i] - x[i - 1];
      if (slope > bestSlope * 1.05) { bestSlope = slope; best = i; }
    }
  }
  if (best < 0) return from;
  return best - 1 + (level - x[best - 1]) / (x[best] - x[best - 1]);
}

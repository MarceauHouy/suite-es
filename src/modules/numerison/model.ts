// Modèle de la numérisation d'un son : échantillonnage, quantification, repliement, tailles et débits.
// Fonctions pures (testées dans model.test.ts).

/** Amplitude crête du signal synthétique, en fraction de la pleine échelle du convertisseur (±1). */
export const AMPLITUDE = 0.9;
/** Limite haute de l'audition humaine : les harmoniques au-delà sont omises du son « analogique ». */
export const AUDIBLE_MAX = 20_000;

export interface Composante { f: number; a: number }

/** Composantes sinusoïdales du signal : sinus pur, ou fondamental + harmoniques 2 et 3. */
export function partials(kind: "sinus" | "compose", f: number): Composante[] {
  if (kind === "sinus") return [{ f, a: AMPLITUDE }];
  const rel = [1, 0.5, 0.3];
  const sum = rel.reduce((s, r) => s + r, 0);
  return rel.map((r, i) => ({ f: f * (i + 1), a: (AMPLITUDE * r) / sum })).filter((p) => p.f <= AUDIBLE_MAX);
}

/** Valeur du signal à l'instant t (s). Phase choisie pour que le signal démarre à 0. */
export const evalPartials = (ps: Composante[], t: number) => ps.reduce((s, p) => s + p.a * Math.sin(2 * Math.PI * p.f * t), 0);

/** Nombre de niveaux d'un convertisseur à n bits : 2ⁿ. */
export const levels = (bits: number) => 2 ** bits;

/** Pas de quantification pour une pleine échelle [−1 ; 1] : 2 / 2ⁿ. */
export const quantStep = (bits: number) => 2 / levels(bits);

/**
 * Quantification sur 2ⁿ niveaux répartis dans [−1 ; 1] : chaque valeur est remplacée par le centre de
 * l'intervalle de largeur q qui la contient (erreur ≤ q/2 dans la pleine échelle, écrêtage au-delà).
 */
export function quantize(x: number, bits: number): number {
  const q = quantStep(bits);
  const k = Math.min(levels(bits) - 1, Math.max(0, Math.floor((x + 1) / q)));
  return -1 + (k + 0.5) * q;
}

/** Valeurs de tous les niveaux de quantification (du plus bas au plus haut). */
export const levelValues = (bits: number) => Array.from({ length: levels(bits) }, (_, k) => -1 + (k + 0.5) * quantStep(bits));

/** Fréquence de Nyquist : moitié de la fréquence d'échantillonnage. */
export const nyquist = (fe: number) => fe / 2;

/** Critère de Shannon-Nyquist : fe doit être supérieure au double de la fréquence maximale. */
export const isWellSampled = (fMax: number, fe: number) => fe > 2 * fMax;

/** Fréquence apparente après échantillonnage : |f − k·fe| avec k l'entier le plus proche de f/fe (résultat entre 0 et fe/2). */
export const apparentFrequency = (f: number, fe: number) => Math.abs(f - Math.round(f / fe) * fe);

/** Fréquence repliée signée f − k·fe : la sinusoïde sin(2π·fa·t) passe exactement par les mêmes échantillons. */
export const foldedSigned = (f: number, fe: number) => f - Math.round(f / fe) * fe;

/**
 * Son numérisé rendu à la fréquence de sortie `outRate` par maintien d'ordre zéro : chaque échantillon
 * (pris à fe, quantifié sur n bits) est tenu jusqu'au suivant, comme à la sortie d'un convertisseur.
 */
export function sampleAndHold(src: (t: number) => number, fe: number, bits: number, outRate: number, length: number): Float32Array {
  const out = new Float32Array(length);
  let last = -1, held = 0;
  for (let i = 0; i < length; i++) {
    const k = Math.floor((i * fe) / outRate + 1e-9);
    if (k !== last) { held = quantize(src(k / fe), bits); last = k; }
    out[i] = held;
  }
  return out;
}

/** Débit binaire d'un son non compressé (bit/s) : fe × n × nombre de voies. */
export const rawBitrate = (fe: number, bits: number, channels: number) => fe * bits * channels;

/** Taille d'un fichier non compressé (bits) : fe × n × voies × durée. */
export const rawSizeBits = (fe: number, bits: number, channels: number, seconds: number) => rawBitrate(fe, bits, channels) * seconds;

/** Conversions d'une taille en bits : unités décimales (SI, 1 ko = 1 000 o) et binaires (1 Kio = 1 024 o). */
export function sizeUnits(bits: number) {
  const o = bits / 8;
  return { bits, o, ko: o / 1e3, Mo: o / 1e6, Go: o / 1e9, Kio: o / 1024, Mio: o / 1024 ** 2 };
}

/** Taux de compression = taille compressée / taille d'origine (même chose avec les débits). */
export const compressionRatio = (compressed: number, original: number) => compressed / original;

/** Nombre de morceaux entiers de `seconds` secondes à `bitrate` bit/s dans `capacityBytes` octets. */
export const songsFitting = (capacityBytes: number, bitrate: number, seconds: number) => Math.floor((capacityBytes * 8) / (bitrate * seconds) + 1e-9);

/** Débit du CD audio : 44 100 Hz × 16 bits × 2 voies. */
export const CD_BITRATE = rawBitrate(44_100, 16, 2);

export interface Format { nom: string; perte: boolean; debit: number; detail: string }

/** Formats comparés (débits en bit/s). FLAC : ordre de grandeur, 55 % du débit CD (50 à 70 % selon le morceau). */
export const FORMATS: Format[] = [
  { nom: "CD audio (PCM, WAV)", perte: false, debit: CD_BITRATE, detail: "non compressé" },
  { nom: "FLAC", perte: false, debit: 0.55 * CD_BITRATE, detail: "≈ 50 à 70 % du CD selon le morceau" },
  { nom: "MP3 320 kbit/s", perte: true, debit: 320_000, detail: "modèle psychoacoustique" },
  { nom: "MP3 128 kbit/s", perte: true, debit: 128_000, detail: "modèle psychoacoustique" },
];

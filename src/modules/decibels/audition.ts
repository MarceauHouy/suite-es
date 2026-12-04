// Seuil d'audition (ISO 226:2003) et son évolution médiane avec l'âge (ISO 7029), interpolés en log f.
import { ISO226_F, ISO226_TF, ISO7029_F, ISO7029_ALPHA } from "./data";

/** Interpolation linéaire en log₁₀ f ; NaN hors du tableau (ou valeur au bord si `bord`). */
export function interpLog(fs: number[], ys: number[], f: number, bord = false): number {
  if (f < fs[0]) return bord ? ys[0] : NaN;
  if (f > fs[fs.length - 1]) return bord ? ys[ys.length - 1] : NaN;
  let i = 0;
  while (i < fs.length - 2 && f > fs[i + 1]) i++;
  const t = (Math.log10(f) - Math.log10(fs[i])) / (Math.log10(fs[i + 1]) - Math.log10(fs[i]));
  return ys[i] + t * (ys[i + 1] - ys[i]);
}

export const seuilISO226 = (f: number) => interpLog(ISO226_F, ISO226_TF, f);

/** Décalage médian du seuil à l'âge Y (ans) : ΔH = α (Y − 18)², nul avant 18 ans. */
export const decalageAge = (f: number, age: number, sexe: keyof typeof ISO7029_ALPHA) =>
  age <= 18 ? 0 : interpLog(ISO7029_F, ISO7029_ALPHA[sexe], f, true) * (age - 18) ** 2;

// shortcut: le décalage ISO 7029 (en dB HL) est ajouté au seuil ISO 226 (en dB SPL) — approximation illustrative, à remplacer par un modèle en dB SPL si besoin
export const seuilAvecAge = (f: number, age: number, sexe: keyof typeof ISO7029_ALPHA) => seuilISO226(f) + decalageAge(f, age, sexe);

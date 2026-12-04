// Modèle climatique à deux réservoirs (surface + océan profond), forcé par le seul CO₂.
import { RETRO, SSP, SSP_ANNEES, CO2_OBS, type Scenario } from "./data";

/** Concentration préindustrielle de référence (ppm), GIEC AR6 (1750). */
export const C0 = 278.3;
/** Forçage radiatif du CO₂ (Myhre et al. 1998) : F = 5,35·ln(C/C₀) en W·m⁻². */
export const forcage = (C: number, c0 = C0) => 5.35 * Math.log(C / c0);
export const F2X = 5.35 * Math.log(2);

export interface Retroactions { vapeurGradient: boolean; albedo: boolean; nuages: boolean }
/** Paramètre de rétroaction climatique λ > 0 (W·m⁻²·K⁻¹) : Planck moins les rétroactions positives activées. */
export const lambda = (r: Retroactions) => -RETRO.planck - (r.vapeurGradient ? RETRO.vapeurGradient : 0) - (r.albedo ? RETRO.albedo : 0) - (r.nuages ? RETRO.nuages : 0);
/** Sensibilité climatique à l'équilibre : réchauffement pour un doublement du CO₂. */
export const ecs = (l: number) => F2X / l;
/** Température d'équilibre T = F/λ. */
export const equilibre = (F: number, l: number) => F / l;

/** Capacités thermiques (W·an·m⁻²·K⁻¹) et échange avec l'océan profond γ (W·m⁻²·K⁻¹), d'après Held et al. 2010 (J. Climate 23, 2418). */
export const CAPA = { surface: 8, profond: 100, gamma: 0.7 };

/** Intègre C·dT/dt = F − λT − γ(T − T_p), C_p·dT_p/dt = γ(T − T_p), pas d'un an (Euler explicite, sous-pas mensuels). */
export function simuler(F: number[], l: number, o: { surface?: number; profond?: number; gamma?: number } = {}): number[] {
  const c = o.surface ?? CAPA.surface, cp = o.profond ?? CAPA.profond, g = o.gamma ?? CAPA.gamma;
  let T = 0, Tp = 0;
  const out: number[] = [];
  const n = 12, dt = 1 / n;
  for (const f of F) {
    for (let k = 0; k < n; k++) {
      const dT = (f - l * T - g * (T - Tp)) / c, dTp = (g * (T - Tp)) / cp;
      T += dT * dt; Tp += dTp * dt;
    }
    out.push(T);
  }
  return out;
}
/** Solution exacte d'un échelon de forçage pour un seul réservoir : T(t) = (F/λ)(1 − e^(−λt/C)). */
export const echelonAnalytique = (F: number, l: number, C: number, t: number) => (F / l) * (1 - Math.exp((-l * t) / C));

/** CO₂ (ppm) une année donnée : observations jusqu'à la dernière année mesurée, puis scénario interpolé linéairement. */
export function co2(an: number, s: Scenario): number {
  const A = CO2_OBS.annees, last = A[A.length - 1];
  if (an <= last) return CO2_OBS.ppm[Math.max(0, A.indexOf(Math.max(A[0], Math.round(an))))];
  const xs = [last, ...SSP_ANNEES.filter((a) => a > last)], ys = [CO2_OBS.ppm[A.length - 1], ...SSP[s].filter((_, i) => SSP_ANNEES[i] > last)];
  let i = 0;
  while (i < xs.length - 2 && an > xs[i + 1]) i++;
  return ys[i] + ((an - xs[i]) / (xs[i + 1] - xs[i])) * (ys[i + 1] - ys[i]);
}

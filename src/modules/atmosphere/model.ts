// Diagramme de phases de l'eau (formulations IAPWS) et absorption UV par l'ozone.

export const TRIPLE = { T: 273.16, P: 611.657 } as const;
export const CRITIQUE = { T: 647.096, P: 22.064e6 } as const;

/** Pression de vapeur saturante (Pa), 273,16 K ≤ T ≤ 647,096 K : Wagner et Pruss, IAPWS (révision 2011). */
export function pSat(T: number): number {
  const a = [-7.85951783, 1.84408259, -11.7866497, 22.6807411, -15.9618719, 1.80122502], e = [1, 1.5, 3, 3.5, 4, 7.5];
  const t = 1 - T / CRITIQUE.T;
  return CRITIQUE.P * Math.exp((CRITIQUE.T / T) * a.reduce((s, ai, i) => s + ai * t ** e[i], 0));
}
/** Pression de sublimation de la glace Ih (Pa), 50 K ≤ T ≤ 273,16 K : IAPWS (2011). */
export function pSub(T: number): number {
  const a = [-21.2144006, 27.3203819, -6.1059813], b = [0.00333333333, 1.20666667, 1.70333333], th = T / TRIPLE.T;
  return TRIPLE.P * Math.exp(a.reduce((s, ai, i) => s + ai * th ** b[i], 0) / th);
}
/** Pression de fusion de la glace Ih (Pa), 251,165 K ≤ T ≤ 273,16 K : IAPWS (2011). */
export function pFus(T: number): number {
  const a = [1195393.37, 80818.3159, 3338.2686], b = [3, 25.75, 103.75], th = T / TRIPLE.T;
  return TRIPLE.P * (1 + a.reduce((s, ai, i) => s + ai * (1 - th ** b[i]), 0));
}
export const T_FUS_MIN = 251.165;

export type Etat = "solide" | "liquide" | "gaz" | "supercritique";
/** État stable de l'eau à (T, P), pour P ≤ 100 MPa (au-delà apparaissent d'autres variétés de glace). */
export function etat(T: number, P: number): Etat {
  if (T >= CRITIQUE.T) return P >= CRITIQUE.P ? "supercritique" : "gaz";
  if (T >= TRIPLE.T) return P >= pSat(T) ? "liquide" : "gaz";
  if (P < pSub(T)) return "gaz";
  return T >= T_FUS_MIN && P > pFus(T) ? "liquide" : "solide";
}

/** Bandes UV (OMS ; ISO 21348), en nm. */
export const BANDES_UV = [{ nom: "UV-C", min: 100, max: 280 }, { nom: "UV-B", min: 280, max: 315 }, { nom: "UV-A", min: 315, max: 400 }] as const;
export const bandeUV = (l: number) => BANDES_UV.find((b) => l >= b.min && l < b.max)?.nom ?? (l === 400 ? "UV-A" : null);

/** 1 unité Dobson = 2,687 × 10¹⁶ molécules d'ozone par cm². */
export const DOBSON = 2.687e16;
/** Transmission de la colonne d'ozone (loi de Beer-Lambert) : T = exp(−σ·N / cos θ). */
export const transmission = (sigma: number, du: number, zenithDeg = 0) => Math.exp((-sigma * du * DOBSON) / Math.cos((zenithDeg * Math.PI) / 180));

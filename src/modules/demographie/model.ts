// Modèles de suites pour la démographie : arithmétique, géométrique (Malthus), logistique discrète (Verhulst).
import { linearFit, exponentialFit } from "../../core/math";

/** Suite arithmétique : u(n) = u0 + n·a. */
export const lineaire = (u0: number, a: number, n: number) => u0 + n * a;
/** Suite géométrique (modèle de Malthus) : u(n) = u0·(1 + r)ⁿ. */
export const malthus = (u0: number, r: number, n: number) => u0 * (1 + r) ** n;
/** Temps de doublement exact T₂ = ln 2 / ln(1 + r). */
export const doublement = (r: number) => Math.log(2) / Math.log(1 + r);
/** Règle de 70 : T₂ ≈ 70 / (100·r). */
export const regle70 = (r: number) => 70 / (100 * r);
/** Modèle logistique discret : u(n+1) = u(n) + r·u(n)·(1 − u(n)/K). */
export function verhulst(u0: number, r: number, K: number, n: number): number {
  let u = u0;
  for (let i = 0; i < n; i++) u += r * u * (1 - u / K);
  return u;
}

/** Ajustements sur (années, valeurs), l'origine des temps étant la première année : renvoie u0 et a, ou u0 et r. */
export function ajusteLineaire(annees: number[], valeurs: number[]) {
  const f = linearFit(annees.map((a) => a - annees[0]), valeurs);
  return { u0: f.coef[1], a: f.coef[0], r2: f.r2 };
}
export function ajusteMalthus(annees: number[], valeurs: number[]) {
  const f = exponentialFit(annees.map((a) => a - annees[0]), valeurs);
  return { u0: f.coef[0], r: Math.expm1(f.coef[1]), r2: f.r2 };
}

/** Taux de croissance annuel moyen entre deux valeurs séparées de n années. */
export const tauxMoyen = (v0: number, v1: number, n: number) => (v1 / v0) ** (1 / n) - 1;

/** Valeur d'une série à une année (interpolation linéaire, null hors de la plage). */
export function valeurA(annees: number[], valeurs: number[], an: number): number | null {
  if (an < annees[0] || an > annees[annees.length - 1]) return null;
  let i = 0;
  while (annees[i + 1] !== undefined && annees[i + 1] < an) i++;
  if (annees[i] === an || annees[i + 1] === undefined) return valeurs[i];
  const t = (an - annees[i]) / (annees[i + 1] - annees[i]);
  return valeurs[i] + t * (valeurs[i + 1] - valeurs[i]);
}

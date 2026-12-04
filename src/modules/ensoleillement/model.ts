// Ensoleillement au sommet de l'atmosphère (rayonnement solaire « hors atmosphère »).
// Angles en degrés à l'interface, en radians dans les calculs.
import { degToRad, radToDeg } from "../../core/math";

/** Obliquité de l'axe terrestre (IAU, époque J2000 : 23° 26′ 21″). */
export const OBLIQUITE = 23.44;
/** Excentricité de l'orbite terrestre. */
export const EXCENTRICITE = 0.0167;
/** Latitude des cercles polaires (90° − obliquité). */
export const CERCLE_POLAIRE = 90 - OBLIQUITE;

/** Angle « jour de l'année » de Spencer (1971), en radians ; j = 1 le 1er janvier. */
const gamma = (j: number) => (2 * Math.PI * (j - 1)) / 365;

/** Déclinaison du Soleil (°), série de Fourier de Spencer (1971), erreur maximale ≈ 0,0006 rad ≈ 0,035° (Iqbal, 1983). */
export function declinaison(j: number): number {
  const g = gamma(j);
  return radToDeg(0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g));
}

/** Facteur de distance (d̄/d)² (Spencer, 1971) : ≈ 1,034 début janvier (périhélie), ≈ 0,967 début juillet. */
export function facteurDistance(j: number): number {
  const g = gamma(j);
  return 1.00011 + 0.034221 * Math.cos(g) + 0.00128 * Math.sin(g) + 0.000719 * Math.cos(2 * g) + 0.000077 * Math.sin(2 * g);
}

/** Angle horaire (°) : 0 à midi solaire, +15° par heure. */
export const angleHoraire = (heure: number) => 15 * (heure - 12);

/** Hauteur du Soleil au-dessus de l'horizon (°) ; négative la nuit. */
export function hauteur(latitude: number, decl: number, heure: number): number {
  const p = degToRad(latitude), d = degToRad(decl), w = degToRad(angleHoraire(heure));
  const s = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(w);
  return radToDeg(Math.asin(Math.max(-1, Math.min(1, s))));
}

/** Puissance reçue par m² de surface horizontale : P = S·f·max(0, sin h) (f = (d̄/d)², 1 si ignoré). */
export const puissance = (S: number, h: number, f = 1) => S * f * Math.max(0, Math.sin(degToRad(h)));

/** Demi-durée du jour h₀ (rad) : cos h₀ = −tan φ tan δ, bornée (0 = nuit polaire, π = jour polaire). */
export function demiJour(latitude: number, decl: number): number {
  const c = -Math.tan(degToRad(latitude)) * Math.tan(degToRad(decl));
  return c >= 1 ? 0 : c <= -1 ? Math.PI : Math.acos(c);
}

/** Durée du jour (h), Soleil considéré comme un point, sans réfraction. */
export const dureeJour = (latitude: number, decl: number) => (24 * demiJour(latitude, decl)) / Math.PI;

/** Moyenne sur 24 h : Q = (S·f/π)[h₀ sin φ sin δ + cos φ cos δ sin h₀]. */
export function moyenneJour(S: number, latitude: number, decl: number, f = 1): number {
  const p = degToRad(latitude), d = degToRad(decl), h0 = demiJour(latitude, decl);
  return Math.max(0, ((S * f) / Math.PI) * (h0 * Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.sin(h0)));
}

/** Moyenne journalière Q pour la latitude et le jour j (avec ou sans facteur de distance). */
export const qJour = (S: number, latitude: number, j: number, distance: boolean) =>
  moyenneJour(S, latitude, declinaison(j), distance ? facteurDistance(j) : 1);

/** Moyenne de Q sur les jours [debut, fin] inclus (passage du 31 décembre au 1er janvier permis). */
export function moyennePeriode(S: number, latitude: number, debut: number, fin: number, distance: boolean): number {
  let somme = 0, n = 0;
  for (let k = 0; k < 365; k++) {
    const j = ((debut - 1 + k) % 365) + 1;
    somme += qJour(S, latitude, j, distance); n++;
    if (j === fin) break;
  }
  return somme / n;
}

/** Moyenne annuelle sur toute la Terre, chaque latitude pondérée par cos φ (aire de la bande). */
export function moyenneGlobale(S: number, distance: boolean, pas = 0.5): number {
  let somme = 0, poids = 0;
  for (let lat = -90 + pas / 2; lat < 90; lat += pas) {
    const w = Math.cos(degToRad(lat));
    let q = 0;
    for (let j = 1; j <= 365; j++) q += qJour(S, lat, j, distance);
    somme += (w * q) / 365; poids += w;
  }
  return somme / poids;
}

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const JOURS_MOIS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Jour de l'année (année non bissextile) → « 21 juin ». */
export function dateDuJour(j: number): string {
  let m = 0;
  while (j > JOURS_MOIS[m]) j -= JOURS_MOIS[m++];
  return `${j === 1 ? "1er" : j} ${MOIS[m]}`;
}

/** Jour de l'année des dates repères (année non bissextile). */
export const JOURS = { equinoxeMars: 79, solsticeJuin: 172, equinoxeSept: 265, solsticeDec: 355 } as const;

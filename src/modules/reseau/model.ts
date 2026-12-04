// Transport de l'électricité, équilibre offre-demande, alternateur.

/** Résistance d'un conducteur R = ρ·L/S (SI). */
export const resistance = (rho: number, L: number, S: number) => (rho * L) / S;
/** Intensité dans une ligne (monophasé simplifié, cos φ = 1) : I = P/U. */
export const intensite = (P: number, U: number) => P / U;
/** Pertes par effet Joule : P_J = R·I² = R·P²/U². */
export const pertesJoule = (R: number, P: number, U: number) => (R * P * P) / (U * U);
/** Rendement du transport : (P − P_J)/P. */
export const rendementLigne = (R: number, P: number, U: number) => 1 - pertesJoule(R, P, U) / P;

/** Fréquence de la tension produite par un alternateur à p paires de pôles tournant à n tr/min : f = p·n/60. */
export const frequence = (p: number, n: number) => (p * n) / 60;
/** Vitesse de rotation nécessaire pour 50 Hz. */
export const vitesse50 = (p: number) => (50 * 60) / p;

/** Rendement aller-retour du stockage (STEP, batteries) : environ 75 à 80 % ; valeur retenue. */
export const RENDEMENT_STOCKAGE = 0.78;
/** Énergie restituée à partir d'une énergie stockée. */
export const restituee = (stockee: number, eta = RENDEMENT_STOCKAGE) => eta * stockee;

export interface Heure { nucleaire: number; hydraulique: number; gaz: number; eolien: number; solaire: number; stockage: number }
/** Écart production − consommation (GW). stockage > 0 : déstockage (production), < 0 : pompage (consommation). */
export const ecart = (h: Heure, conso: number) => h.nucleaire + h.hydraulique + h.gaz + h.eolien + h.solaire + h.stockage - conso;

export type Niveau = "equilibre" | "tension" | "alerte";
/** Niveau d'alerte selon l'écart (seuils de jeu : 1 et 3 GW). */
export const niveau = (e: number): Niveau => (Math.abs(e) <= 1 ? "equilibre" : Math.abs(e) <= 3 ? "tension" : "alerte");

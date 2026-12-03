// Modèle radiatif à une couche : atmosphère transparente au visible, absorbant une fraction ε de
// l'infrarouge émis par le sol (et, par la loi de Kirchhoff, émettant avec la même émissivité ε).
// Toutes les puissances sont des moyennes globales par unité de surface terrestre (W·m⁻²).
import { SIGMA } from "../../core/constants";

/** Effet de serre retenu pour le préréglage « Terre actuelle » : redonne T_s ≈ 288 K avec α = 0,30. */
export const EPS_TERRE = 0.78;

/** Température d'équilibre sans atmosphère (K) : σT⁴ = S(1 − α)/4. */
export const tEquilibre = (S: number, albedo: number) => ((S * (1 - albedo)) / (4 * SIGMA)) ** 0.25;

/** Température de surface avec une couche absorbant ε de l'IR du sol (K) : T_s = T_eq·(2/(2 − ε))^¼. */
export const tSurface = (S: number, albedo: number, eps: number) => tEquilibre(S, albedo) * (2 / (2 - eps)) ** 0.25;

export interface Bilan {
  /** Puissance solaire moyenne au sommet de l'atmosphère, S/4. */
  incident: number;
  reflechi: number;
  absorbeSol: number;
  /** IR émis par le sol, σT_s⁴. */
  irSol: number;
  irAbsorbe: number;
  /** IR du sol qui traverse l'atmosphère, (1 − ε)σT_s⁴. */
  irTransmis: number;
  atmVersSol: number;
  atmVersEspace: number;
  teq: number;
  ts: number;
  /** Température de la couche atmosphérique (K) ; NaN sans absorption (ε = 0). */
  ta: number;
  /** Entrées et sorties de chaque système, pour vérifier la conservation de l'énergie. */
  equilibres: { nom: string; entrees: number; sorties: number }[];
}

export function bilan(S: number, albedo: number, eps: number): Bilan {
  const incident = S / 4;
  const reflechi = albedo * incident;
  const absorbeSol = incident - reflechi;
  const ts = tSurface(S, albedo, eps);
  const irSol = SIGMA * ts ** 4;
  const irAbsorbe = eps * irSol;
  const irTransmis = irSol - irAbsorbe;
  // l'atmosphère réémet ce qu'elle absorbe, à parts égales vers le haut et vers le bas
  const atmVersSol = irAbsorbe / 2;
  const atmVersEspace = irAbsorbe / 2;
  const ta = eps > 0 ? ts / 2 ** 0.25 : NaN;
  return {
    incident, reflechi, absorbeSol, irSol, irAbsorbe, irTransmis, atmVersSol, atmVersEspace,
    teq: tEquilibre(S, albedo), ts, ta,
    equilibres: [
      { nom: "Terre entière (sommet de l'atmosphère)", entrees: incident, sorties: reflechi + irTransmis + atmVersEspace },
      { nom: "Sol", entrees: absorbeSol + atmVersSol, sorties: irSol },
      { nom: "Atmosphère", entrees: irAbsorbe, sorties: atmVersSol + atmVersEspace },
    ],
  };
}

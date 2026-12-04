// Valeurs de référence (normes, réglementation), recoupées le 4 décembre 2026 (sources dans la fiche prof).

/** ISO 226:2003, seuil d'audition en champ libre T_f (dB) aux 29 fréquences normalisées (repris des implémentations iso226). */
export const ISO226_F = [20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500];
export const ISO226_TF = [78.5, 68.7, 59.5, 51.1, 44.0, 37.5, 31.5, 26.5, 22.1, 17.9, 14.4, 11.4, 8.6, 6.2, 4.4, 3.0, 2.2, 2.4, 3.5, 1.7, -1.3, -4.2, -6.0, -5.4, -1.5, 6.0, 12.6, 13.9, 12.3];

/** ISO 7029:2000 : décalage médian du seuil avec l'âge, ΔH = α (âge − 18)² (α en dB/an²), valable de 18 à 70 ans.
 *  (L'édition 2017 utilise un exposant variable ; on garde la forme 2000, plus simple à expliquer.) */
export const ISO7029_F = [125, 250, 500, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
export const ISO7029_ALPHA = {
  hommes: [0.003, 0.003, 0.0035, 0.004, 0.0055, 0.007, 0.0115, 0.016, 0.018, 0.022],
  femmes: [0.003, 0.003, 0.0035, 0.004, 0.005, 0.006, 0.0075, 0.009, 0.012, 0.015],
};

/** Code du travail, art. R4431-2 : valeurs d'exposition (L_EX,8h en dB(A), crête en dB(C)). */
export const CODE_TRAVAIL = {
  inferieure: { lex: 80, crete: 135 },
  superieure: { lex: 85, crete: 137 },
  limite: { lex: 87, crete: 140 },
};

/** Code de la santé publique, art. R1336-1 (décret n° 2017-1244) : lieux diffusant des sons amplifiés, sur 15 min. */
export const LIEUX_MUSICAUX = { dBA: 102, dBC: 118, enfantsDBA: 94, enfantsDBC: 104 };

/** Affaiblissement typique (SNR, dB) des protections individuelles : INRS, ED 6510 (2023). */
export const PROTECTIONS = [
  { nom: "Bouchons en mousse (à façonner)", min: 20, max: 35 },
  { nom: "Bouchons prémoulés (réutilisables)", min: 15, max: 25 },
  { nom: "Casque (serre-tête) antibruit", min: 20, max: 35 },
];

/** Ordres de grandeur de niveaux sonores (dB(A)), valeurs indicatives. */
export const EXEMPLES: [number, string][] = [
  [0, "Seuil d'audibilité (1 kHz)"], [20, "Désert, studio d'enregistrement"], [30, "Chuchotement, chambre calme la nuit"],
  [45, "Bureau calme"], [60, "Conversation normale"], [70, "Rue animée, aspirateur"], [80, "Circulation dense, cantine bruyante"],
  [90, "Tondeuse à gazon, moto"], [100, "Marteau-piqueur à 1 m"], [105, "Concert, discothèque"], [120, "Seuil de douleur"],
  [130, "Avion à réaction au décollage, à quelques dizaines de mètres"],
];

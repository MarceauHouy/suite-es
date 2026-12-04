// Courbes horaires réelles (moyennes des deux demi-heures, en GW) : RTE, éCO2mix, données définitives,
// jeu « eco2mix-national-cons-def » du portail ODRÉ (odre.opendatasoft.com), téléchargé le 4 décembre 2026.
// Heure locale, de 0 h à 23 h. Mercredi 17 janvier 2024 (hiver) et mercredi 17 juillet 2024 (été).
export interface Journee { nom: string; date: string; consommation: number[]; eolien: number[]; solaire: number[]; nucleaireReel: number; hydrauliqueGWh: number; gazGWh: number }

export const JOURNEES: Record<"hiver" | "ete", Journee> = {
  hiver: {
    nom: "Hiver", date: "mercredi 17 janvier 2024",
    consommation: [69.9, 66.7, 66.4, 64.2, 62.1, 62.3, 65.4, 70.3, 73.7, 74.9, 75.5, 75.8, 76.4, 74.4, 73.0, 72.2, 70.5, 69.8, 72.3, 74.7, 71.9, 67.8, 65.4, 66.1],
    eolien: [4.6, 4.9, 5.1, 5.2, 5.4, 5.6, 5.8, 6.3, 7.0, 7.5, 7.9, 8.3, 9.3, 9.9, 10.1, 10.1, 10.3, 10.2, 9.7, 8.8, 7.6, 6.9, 6.5, 6.4],
    solaire: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.6, 1.3, 1.7, 1.7, 1.6, 1.4, 1.0, 0.4, 0, 0, 0, 0, 0, 0],
    nucleaireReel: 51, hydrauliqueGWh: 281, gazGWh: 174,
  },
  ete: {
    nom: "Été", date: "mercredi 17 juillet 2024",
    consommation: [44.1, 40.3, 39.0, 37.0, 35.7, 36.0, 37.7, 40.8, 44.3, 47.2, 48.9, 50.1, 51.5, 52.2, 51.4, 50.5, 49.4, 48.4, 48.4, 49.4, 48.2, 45.8, 45.9, 47.1],
    eolien: [3.1, 2.8, 2.5, 2.2, 1.9, 1.7, 1.4, 1.1, 0.7, 0.4, 0.4, 0.4, 0.3, 0.3, 0.3, 0.3, 0.3, 0.2, 0.3, 0.3, 0.4, 0.7, 1.2, 1.8],
    solaire: [0, 0, 0, 0, 0, 0, 0, 0.6, 2.5, 5.7, 9.2, 12.0, 13.8, 14.7, 15.0, 14.7, 13.7, 11.8, 9.0, 5.5, 2.2, 0.5, 0, 0],
    nucleaireReel: 39, hydrauliqueGWh: 206, gazGWh: 25,
  },
};

/** Résistivités à 20 °C (Ω·m) : cuivre 1,68 × 10⁻⁸, aluminium 2,65 × 10⁻⁸ (CRC Handbook of Chemistry and Physics). */
export const RESISTIVITE = { cuivre: 1.68e-8, aluminium: 2.65e-8 } as const;

/** Émissions en cycle de vie (gCO₂éq/kWh, médianes) : GIEC AR5 WG3, annexe III (2014). */
export const CO2 = { gaz: 490, nucleaire: 12, hydraulique: 24, eolien: 11, solaire: 48 } as const;

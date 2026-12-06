// Données sourcées et datées (consultées le 4 décembre 2026).

export interface Convertisseur { nom: string; entree: string; sortie: string; eta: number; source: string }
const C = (nom: string, entree: string, sortie: string, eta: number, source: string): Convertisseur => ({ nom, entree, sortie, eta, source });
/** Préréglages de chaînes énergétiques. Les rendements sont modifiables ; « ordre de grandeur » signale une valeur non tirée d'une source précise. */
export const CHAINES: Record<string, { nom: string; etapes: Convertisseur[] }> = {
  gazLed: { nom: "Gaz naturel → lampe LED", etapes: [
    C("Centrale à gaz à cycle combiné", "chimique", "électrique", 0.6, "Ministère de la Transition écologique : 30 à 63 % selon les centrales"),
    C("Réseau de transport", "électrique", "électrique", 0.97, "RTE : pertes de 2 à 3,5 % sur le réseau de transport"),
    C("Réseau de distribution", "électrique", "électrique", 0.95, "ordre de grandeur"),
    C("Lampe LED", "électrique", "lumineuse", 0.15, "100 lm/W, comparés aux 683 lm/W d'une source idéale à 555 nm"),
  ] },
  soleilVE: { nom: "Soleil → voiture électrique", etapes: [
    C("Panneau photovoltaïque", "rayonnante", "électrique", 0.2, "Wikipédia (d'après l'ADEME) : 16 à 24 % pour le silicium monocristallin"),
    C("Réseau électrique", "électrique", "électrique", 0.93, "ordre de grandeur (transport et distribution)"),
    C("Charge et décharge de la batterie", "électrique", "électrique", 0.9, "ordre de grandeur"),
    C("Moteur électrique et transmission", "électrique", "mécanique", 0.85, "ordre de grandeur : plus de 85 % de la batterie à la roue"),
  ] },
  petroleVT: { nom: "Pétrole → voiture thermique", etapes: [
    C("Extraction, transport et raffinage", "chimique", "chimique", 0.85, "ordre de grandeur"),
    C("Distribution du carburant", "chimique", "chimique", 0.98, "ordre de grandeur"),
    C("Moteur à essence", "chimique", "mécanique", 0.3, "Wikipédia : 40 % au maximum pour un moteur moderne, moins en conduite réelle"),
    C("Transmission", "mécanique", "mécanique", 0.9, "ordre de grandeur"),
  ] },
  nucleaireBouilloire: { nom: "Uranium → bouilloire", etapes: [
    C("Centrale nucléaire (REP 900 MW)", "nucléaire", "électrique", 0.33, "Wikipédia « Réacteur à eau pressurisée » : 31,6 à 33,1 %"),
    C("Réseau électrique", "électrique", "électrique", 0.93, "ordre de grandeur (transport et distribution)"),
    C("Bouilloire", "électrique", "thermique", 0.9, "ordre de grandeur"),
  ] },
};

/** Émissions en cycle de vie (gCO₂éq/kWh, médianes) : GIEC AR5 WG3 (2014), annexe III, tableau A.III.2. */
export const SOURCES_ELEC = [
  { nom: "Charbon", g: 820 }, { nom: "Gaz (cycle combiné)", g: 490 }, { nom: "Biomasse (dédiée)", g: 230 },
  { nom: "Solaire PV (toiture)", g: 41 }, { nom: "Solaire PV (centrale)", g: 48 }, { nom: "Géothermie", g: 38 },
  { nom: "Solaire à concentration", g: 27 }, { nom: "Hydraulique", g: 24 }, { nom: "Nucléaire", g: 12 },
  { nom: "Éolien (terrestre)", g: 11 }, { nom: "Éolien (en mer)", g: 12 },
] as const;

/** Combustibles (kgCO₂éq/kWh PCI, combustion et amont) : ADEME, Base Carbone (data.ademe.fr, jeu « base-carboner »), date de modification. */
export const COMBUSTIBLES = [
  { nom: "Gaz naturel (mix moyen 2022)", kg: 0.239, date: "2023-03-15" },
  { nom: "Fioul domestique", kg: 0.324, date: "2014-10-20" },
  { nom: "Gazole routier (B7)", kg: 0.319, date: "2021-06-18" },
  { nom: "Propane", kg: 0.268, date: "2019-10-25" },
  { nom: "Charbon (houille)", kg: 0.377, date: "2014-10-17" },
] as const;

/** Facteurs d'émission d'activités courantes (kgCO₂éq par unité), ADEME, impactco2.fr (cycle de vie ; avion avec traînées). */
export interface Activite { id: string; nom: string; unite: string; kg: number; poste: string; parAn: number; max: number; pas: number }
export const ACTIVITES: Activite[] = [
  { id: "voiture", nom: "Voiture thermique (seul à bord)", unite: "km par semaine", kg: 0.1423 * 52, poste: "Transports", parAn: 52, max: 1000, pas: 10 },
  { id: "ve", nom: "Voiture électrique (seul à bord)", unite: "km par semaine", kg: 0.0674 * 52, poste: "Transports", parAn: 52, max: 1000, pas: 10 },
  { id: "bus", nom: "Bus thermique", unite: "km par semaine", kg: 0.1224 * 52, poste: "Transports", parAn: 52, max: 300, pas: 5 },
  { id: "tgv", nom: "TGV", unite: "km par an", kg: 0.0029, poste: "Transports", parAn: 1, max: 20000, pas: 100 },
  { id: "avionCourt", nom: "Avion, trajet court (< 1 000 km)", unite: "km par an", kg: 0.2246, poste: "Transports", parAn: 1, max: 20000, pas: 100 },
  { id: "avionLong", nom: "Avion, trajet long (> 3 500 km)", unite: "km par an", kg: 0.1779, poste: "Transports", parAn: 1, max: 40000, pas: 500 },
  { id: "boeuf", nom: "Repas avec du bœuf", unite: "repas par semaine", kg: 4.97 * 52, poste: "Alimentation", parAn: 52, max: 14, pas: 1 },
  { id: "poulet", nom: "Repas avec du poulet", unite: "repas par semaine", kg: 1.46 * 52, poste: "Alimentation", parAn: 52, max: 14, pas: 1 },
  { id: "vege", nom: "Repas végétarien", unite: "repas par semaine", kg: 0.85 * 52, poste: "Alimentation", parAn: 52, max: 21, pas: 1 },
  { id: "streaming", nom: "Streaming vidéo", unite: "heures par semaine", kg: 0.064 * 52, poste: "Numérique", parAn: 52, max: 50, pas: 1 },
  { id: "smartphone", nom: "Smartphone neuf (cycle de vie)", unite: "par an", kg: 80.2, poste: "Numérique", parAn: 1, max: 3, pas: 1 },
  { id: "ordinateur", nom: "Ordinateur portable neuf (cycle de vie)", unite: "par an", kg: 193, poste: "Numérique", parAn: 1, max: 2, pas: 1 },
];
/** Empreinte carbone moyenne d'un Français : 8,2 tCO₂éq en 2024 (SDES, publié le 16 octobre 2025). Objectif 2050 : environ 2 t (ADEME, Nos Gestes Climat). */
export const EMPREINTE_FRANCE = 8.2, OBJECTIF_2050 = 2;

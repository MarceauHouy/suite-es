import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Une chaîne énergétique est une succession de convertisseurs ; son rendement global est le produit des rendements.",
    "Les émissions de gaz à effet de serre dépendent de la source d'énergie, évaluées en cycle de vie (gCO₂éq/kWh).",
    "L'empreinte carbone d'une activité se calcule avec des facteurs d'émission ; ordres de grandeur des principaux postes (transports, alimentation, numérique).",
    "Unités d'énergie : joule, wattheure, tonne d'équivalent pétrole, calorie ; conversions.",
  ],
  prerequis: ["Puissance et énergie (E = P·t), rendement d'un convertisseur, pourcentages."],
  deroule: [
    { duree: "8 min", etape: "Chaîne « gaz → LED » : calculer le rendement global, identifier l'étape la plus pénalisante ; comparer avec « soleil → voiture électrique » et « pétrole → voiture thermique »." },
    { duree: "7 min", etape: "Électricité : construire un mix à 100 % gaz, puis le mix français ; calculer les émissions d'un an de chauffe-eau. Comparer avec une chaudière au gaz ou au fioul." },
    { duree: "10 min", etape: "Mon empreinte : chacun estime ses trajets, ses repas et son numérique ; repérer le poste dominant et une action efficace. Situer le total par rapport à 8,2 t et à l'objectif de 2 t." },
    { duree: "5 min", etape: "Conversions : exprimer la consommation électrique française (environ 450 TWh) en tep et en joules." },
  ],
  questions: [
    { q: "Une centrale (η = 0,6), le réseau (0,92) et une LED (0,15) : quel est le rendement global ? Que deviennent les pertes ?", r: "η = 0,6 × 0,92 × 0,15 ≈ 0,083, soit 8,3 %. Les pertes sont essentiellement dissipées sous forme de chaleur." },
    { q: "Quelles émissions pour 1 000 km en voiture thermique seul, en TGV, en avion (trajet court) ?", r: "Voiture : 1 000 × 0,142 ≈ 142 kg ; TGV : 1 000 × 0,0029 ≈ 3 kg ; avion : 1 000 × 0,225 ≈ 225 kg de CO₂éq." },
    { q: "Remplacer 3 repas avec du bœuf par semaine par des repas végétariens : quel gain par an ?", r: "3 × 52 × (4,97 − 0,85) ≈ 643 kg CO₂éq par an, soit environ un tiers de l'objectif de 2 t." },
    { q: "Convertir 1 tep en kWh, puis 450 TWh en Mtep.", r: "1 tep = 41,868 × 10⁹ / 3,6 × 10⁶ = 11 630 kWh ; 450 TWh = 4,5 × 10¹¹ kWh / 11 630 ≈ 38,7 Mtep." },
  ],
  vigilance: [
    "Plusieurs rendements des chaînes sont des ordres de grandeur (signalés) : les modifier selon le matériel.",
    "Le rendement d'une LED est estimé par son efficacité lumineuse (100 lm/W) rapportée au maximum théorique (683 lm/W) : c'est une approximation.",
    "Le calculateur ne couvre que quelques activités ; le mode « lycée » (bilan d'un établissement) n'est pas proposé.",
    "Facteurs d'émission d'impactco2.fr : cycle de vie complet, voiture avec un seul occupant, avion avec traînées ; ils évoluent avec les mises à jour de la Base Empreinte.",
  ],
  sources: [
    "ADEME, impactco2.fr (transports, alimentation d'après Agribalyse 3.2, numérique d'après l'étude ADEME-Arcep 2025), consulté le 4 décembre 2026.",
    "ADEME, Base Carbone (data.ademe.fr, jeu « base-carboner ») : facteurs des combustibles, dates de mise à jour indiquées.",
    "GIEC, AR5 WG3 (2014), annexe III, tableau A.III.2 : émissions en cycle de vie (médianes).",
    "SDES, L'empreinte carbone de la France de 1990 à 2024 (16 octobre 2025) ; ADEME et Nos Gestes Climat, objectif de 2 t en 2050 ; Ministère de la Transition écologique, SNBC 3 (15 juillet 2026).",
    "AIE (tep = 41,868 GJ) ; ISO 31-4 (calorie thermochimique = 4,184 J) ; rendements : Ministère de la Transition écologique, RTE, Wikipédia (sources citées dans le module).",
  ],
} satisfies Fiche;

import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre l'échelle des décibels, additionner des niveaux sonores et évaluer les risques pour l'audition.",
  etapes: [
    "Onglet <strong>Échelle des décibels</strong> : augmentez le niveau de 10 dB en 10 dB. Par combien l'intensité est-elle multipliée à chaque fois ?",
    "Prévoyez le niveau de deux sources de 80 dB, puis vérifiez avec le <strong>nombre de sources identiques</strong>. Éloignez-vous de la source : combien de décibels perd-on quand la distance double ?",
    "Onglet <strong>Durée d'exposition</strong> : décrivez votre journée sonore (écouteurs, cantine, concert). Dépassez-vous la dose admissible ?",
    "Onglet <strong>Protections</strong> : que gagne-t-on avec des bouchons d'oreille à un concert ?",
    "Onglet <strong>Audiogramme</strong> : faites varier l'âge. Avec <strong>▶ Jouer le son</strong> à volume faible, entendez-vous un son très aigu ?",
  ],
  lexique: [
    { mot: "Décibel (dB)", def: "unité du niveau sonore : +10 dB correspond à une intensité multipliée par 10." },
    { mot: "Intensité sonore", def: "puissance du son reçue par mètre carré (W/m²)." },
    { mot: "dB(A)", def: "niveau sonore corrigé pour tenir compte de la sensibilité de l'oreille selon la fréquence." },
    { mot: "Seuil d'audition", def: "niveau le plus faible qu'on entend ; il dépend de la fréquence et de l'âge." },
  ],
} satisfies Guide;

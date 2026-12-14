import type { Guide } from "../../core/guide";

export default {
  objectif: "mesurer la période et la fréquence d'un son, relier la hauteur à la fréquence et le timbre au spectre, et comprendre la construction des gammes.",
  etapes: [
    "Cliquez sur <strong>Démarrer le générateur</strong> (volume bas !) avec un son pur à 440 Hz. Mesurez la période T sur l'oscillogramme et calculez f = 1/T.",
    "Changez le <strong>Timbre</strong> (carré, dent de scie, clarinette) sans toucher à la fondamentale f<sub>0</sub> : la hauteur change-t-elle ? Et le spectre ?",
    "Avec <strong>Activer le micro</strong> (ou <strong>Importer un fichier audio…</strong>), analysez votre voix ou un instrument. Cliquez sur <strong>Figer l'affichage</strong>, puis repérez la fondamentale et les harmoniques.",
    "Onglet <strong>Gammes</strong> : écoutez les gammes tempérée et pythagoricienne, puis la quinte et la tierce. Entendez-vous la différence ?",
  ],
  lexique: [
    { mot: "Période T", def: "durée du motif qui se répète (en secondes)." },
    { mot: "Fréquence f = 1/T", def: "nombre de répétitions par seconde (en hertz, Hz) : elle fixe la hauteur du son." },
    { mot: "Spectre", def: "graphique des fréquences présentes dans le son et de leur amplitude." },
    { mot: "Fondamentale, harmoniques", def: "un son musical contient une fréquence f<sub>0</sub> et ses multiples 2f<sub>0</sub>, 3f<sub>0</sub>… ; leurs amplitudes font le timbre." },
  ],
} satisfies Guide;

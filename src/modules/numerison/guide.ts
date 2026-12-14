import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre l'échantillonnage et la quantification d'un son, entendre leurs effets, et calculer la taille d'un fichier audio.",
  etapes: [
    "Son pur à 1 000 Hz, fréquence d'échantillonnage 8 kHz, 3 bits : repérez les trois courbes (signal, échantillons, escalier quantifié). Cliquez sur <strong>▶ Écouter</strong> (volume bas).",
    "Augmentez le nombre de bits de 1 à 8 : que devient l'escalier ? Et le souffle à l'écoute ?",
    "Baissez la fréquence d'échantillonnage. Puis réglez un son à 5 000 Hz avec 8 kHz d'échantillonnage : quelle fréquence entend-on vraiment ?",
    "Onglet <strong>Taille et compression</strong> : retrouvez le débit d'un CD et la taille d'une minute de musique ; comparez avec le MP3 et le FLAC.",
  ],
  lexique: [
    { mot: "Échantillonnage", def: "mesurer le signal à intervalles réguliers ; f<sub>e</sub> = nombre de mesures par seconde." },
    { mot: "Quantification", def: "arrondir chaque mesure à l'un des 2<sup>n</sup> niveaux possibles avec n bits." },
    { mot: "Bit", def: "chiffre binaire : 0 ou 1." },
    { mot: "Repliement", def: "si f<sub>e</sub> est trop faible (moins de deux fois la fréquence du son), on entend une fausse fréquence." },
    { mot: "Débit (kbit/s)", def: "nombre de bits utilisés pour chaque seconde de son." },
  ],
} satisfies Guide;

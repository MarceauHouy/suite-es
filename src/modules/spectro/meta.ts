import type { ModuleMeta } from "../../core/registry";

export default {
  id: "spectro",
  numero: 9,
  nom: "Spectro",
  resume: "Oscilloscope et spectre en direct (micro, générateur, fichier) : fréquence, harmoniques, timbre et gammes.",
  question: "Qu'est-ce qui distingue deux sons de même hauteur ?",
  niveau: "premiere",
  theme: "Thème 4 · Son et musique, porteurs d'information",
  ordreTheme: 4,
  disciplines: ["PC"],
  bo: ["4.1", "4.2"],
  motsCles: ["son", "fréquence", "période", "spectre", "harmoniques", "fondamentale", "timbre", "hauteur", "octave", "gamme", "tempérée", "pythagoricienne", "Pythagore", "musique", "note", "quinte", "oscilloscope", "micro"],
  icone: "M2 12 C4 4 6 4 8 12 S12 20 14 12 S18 4 20 12 M2 21 H22 M5 21 V18 M9 21 V15 M13 21 V17 M17 21 V19",
} satisfies ModuleMeta;

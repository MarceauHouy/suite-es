import type { ModuleMeta } from "../../core/registry";

export default {
  id: "derive",
  numero: 18,
  nom: "Dérive & Hardy-Weinberg",
  resume: "Dérive génétique, sélection et équilibre de Hardy-Weinberg dans des populations simulées (moteur EvoLab).",
  question: "Le hasard peut-il faire disparaître un gène d'une population ?",
  niveau: "terminale",
  theme: "Thème 3 · Une histoire du vivant",
  ordreTheme: 3,
  disciplines: ["SVT", "Maths"],
  bo: ["3.1"],
  motsCles: [
    "dérive génétique", "Hardy-Weinberg", "fréquence allélique", "taille de population", "fixation", "perte",
    "sélection naturelle", "hétérozygotie", "effet fondateur", "goulot d'étranglement", "Wright-Fisher",
    "Kimura", "génotype", "allèle", "EvoLab",
  ],
  icone: "M3 12 C6 7 8 16 11 10 S17 4 21 4 M3 12 C6 15 9 13 12 16 S18 20 21 20 M3 4 L3 20 L21 20",
} satisfies ModuleMeta;

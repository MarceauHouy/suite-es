import type { ModuleMeta } from "../../core/registry";
export default {
  id: "decibels",
  numero: 11,
  nom: "Décibels",
  resume: "Niveau sonore et échelle logarithmique, addition des niveaux, durée d'exposition admissible, protections auditives et audiogramme.",
  question: "Deux sons de 80 dB font-ils 160 dB ?",
  niveau: "premiere",
  theme: "Thème 4 · Son et musique, porteurs d'information",
  ordreTheme: 4,
  disciplines: ["PC", "SVT", "Maths"],
  bo: ["4.1", "4.4"],
  motsCles: ["décibel", "niveau d'intensité sonore", "intensité sonore", "logarithme", "seuil d'audibilité", "seuil de douleur", "risque auditif", "dose de bruit", "protections auditives", "audiogramme", "presbyacousie", "dB(A)", "oreille", "audition", "surdité"],
  icone: "M4 9 h4 l5 -4 v14 l-5 -4 h-4 z M16 8 q3 4 0 8 M19 5 q5 7 0 14",
} satisfies ModuleMeta;

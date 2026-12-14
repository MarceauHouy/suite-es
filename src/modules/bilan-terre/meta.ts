import type { ModuleMeta } from "../../core/registry";
export default {
  id: "bilan-terre",
  numero: 4,
  nom: "Bilan Terre",
  resume: "Bilan radiatif de la Terre : albédo, effet de serre et température de surface dans un modèle à une couche.",
  question: "Pourquoi fait-il 15 °C en moyenne sur Terre, et pas −18 °C ?",
  niveau: "premiere",
  theme: "Thème 2 · Le Soleil, notre source d'énergie",
  ordreTheme: 2,
  disciplines: ["PC", "SVT"],
  bo: ["2.2"],
  motsCles: ["bilan radiatif", "albédo", "effet de serre", "température d'équilibre", "modèle", "rayonnement infrarouge", "puissance solaire", "Stefan-Boltzmann", "atmosphère", "climat", "glace"],
  icone: "M12 7 a5 5 0 1 0 0.01 0 M12 2 L12 4 M5 5 L6.5 6.5 M19 5 L17.5 6.5 M3 21 Q12 15 21 21",
} satisfies ModuleMeta;

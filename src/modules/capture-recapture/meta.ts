import type { ModuleMeta } from "../../core/registry";

export default {
  id: "capture-recapture",
  numero: 17,
  nom: "Capture-Recapture",
  resume: "Estimer l'effectif d'une population inconnue par marquage et recapture : Lincoln-Petersen, Chapman, intervalle de confiance et fluctuation d'échantillonnage.",
  question: "Comment compter les poissons d'un étang sans les pêcher tous ?",
  niveau: "terminale",
  theme: "Thème 3 · Une histoire du vivant",
  ordreTheme: 3,
  disciplines: ["SVT", "Maths"],
  bo: ["3.1"],
  motsCles: [
    "biodiversité",
    "estimation d'effectif",
    "échantillonnage",
    "capture-recapture",
    "marquage",
    "Lincoln-Petersen",
    "Chapman",
    "intervalle de confiance",
    "fluctuation d'échantillonnage",
    "proportion",
    "loi hypergéométrique",
    "population",
  ],
  icone: "M3 12 C7 6 14 6 18 12 C14 18 7 18 3 12 Z M18 12 L22 8 L22 16 Z M10 12 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0",
} satisfies ModuleMeta;

import type { ModuleMeta } from "../../core/registry";

export default {
  id: "hasard-modeles",
  numero: 22,
  nom: "Hasard & Modèles",
  resume: "Simulations aléatoires, fluctuation d'échantillonnage, ajustement de modèles et automatismes sur les pourcentages.",
  question: "Le hasard obéit-il à des règles ?",
  niveau: "premiere",
  theme: "Mathématiques intégrées (programme 2026)",
  ordreTheme: 6,
  disciplines: ["Maths"],
  bo: ["Maths 2026"],
  motsCles: [
    "probabilités", "simulation", "fréquence", "loi des grands nombres", "fluctuation d'échantillonnage",
    "intervalle de fluctuation", "prise de décision", "ajustement", "modèle linéaire", "modèle exponentiel",
    "modèle quadratique", "interpolation", "extrapolation", "pourcentage", "proportion", "taux d'évolution",
    "coefficient multiplicateur", "évolution réciproque", "indice base 100", "automatismes",
  ],
  icone: "M4 4h10v10H4z M7 7h.01 M11 11h.01 M14 20c2-6 4-9 7-10 M17 17h.01",
} satisfies ModuleMeta;

import type { Guide } from "../../core/guide";

export default {
  objectif: "voir la fréquence se rapprocher de la probabilité, mesurer la fluctuation d'un échantillon à l'autre, ajuster un modèle à des mesures et s'entraîner aux pourcentages.",
  etapes: [
    "Onglet <strong>Simulations aléatoires</strong> : lancez une pièce 1 fois, 10 fois, 100 fois puis 10 000 fois. Les trois séries se rapprochent-elles de la probabilité 0,5 ?",
    "Onglet <strong>Fluctuation d'échantillonnage</strong> : simulez 1 000 échantillons de taille 100. Quelle part tombe dans l'intervalle ? Que se passe-t-il si la taille est multipliée par 4 ?",
    "Onglet <strong>Ajusteur de modèles</strong> : jeu « Ressort » (modèle linéaire), puis « Chute » : un bon R² suffit-il ? Regardez les résidus.",
    "Onglet <strong>Automatismes</strong> : entraînez-vous aux taux d'évolution et aux coefficients multiplicateurs.",
  ],
  lexique: [
    { mot: "Probabilité", def: "valeur théorique choisie dans le modèle (par exemple 1/2 pour pile)." },
    { mot: "Fréquence observée", def: "proportion obtenue dans une simulation ; elle varie d'une série à l'autre." },
    { mot: "Loi des grands nombres", def: "plus on répète, plus la fréquence se rapproche de la probabilité." },
    { mot: "Échantillon", def: "groupe tiré au hasard dans une population." },
    { mot: "Coefficient multiplicateur", def: "nombre par lequel on multiplie pour appliquer une évolution : +20 % → × 1,2." },
  ],
} satisfies Guide;

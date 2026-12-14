import type { Guide } from "../../core/guide";

export default {
  objectif: "calculer le rendement d'une chaîne énergétique, comparer les émissions de CO₂ des sources d'électricité et estimer son empreinte carbone.",
  etapes: [
    "Onglet <strong>Chaîne énergétique</strong> : choisissez « Gaz naturel → lampe LED ». Quel est le rendement global ? Quelle étape perd le plus d'énergie ?",
    "Comparez avec « Soleil → voiture électrique » et « Pétrole → voiture thermique ».",
    "Onglet <strong>Électricité et CO₂</strong> : composez un mix 100 % gaz, puis le mix français. Combien de CO₂ émet chaque kWh ?",
    "Onglet <strong>Mon empreinte</strong> : estimez vos trajets, vos repas et votre usage du numérique. Quel poste pèse le plus ? Comparez à la moyenne française et à l'objectif de 2 t par an.",
    "Onglet <strong>Conversions</strong> : passez d'une unité d'énergie à une autre (kWh, joule, tep).",
  ],
  lexique: [
    { mot: "Chaîne énergétique", def: "suite de conversions de l'énergie, de la source jusqu'à l'usage." },
    { mot: "Rendement", def: "énergie utile ÷ énergie reçue ; toujours inférieur à 100 %." },
    { mot: "Mix électrique", def: "part de chaque source (nucléaire, gaz, éolien…) dans la production d'électricité." },
    { mot: "gCO₂éq/kWh", def: "masse de gaz à effet de serre émise (comptée en équivalent CO₂) pour produire 1 kWh." },
    { mot: "tep", def: "tonne équivalent pétrole : énergie libérée en brûlant une tonne de pétrole." },
  ],
} satisfies Guide;

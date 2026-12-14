import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre comment le CO₂ réchauffe la Terre, le rôle des rétroactions et de l'océan, et comparer les scénarios d'émissions du GIEC.",
  etapes: [
    "Onglet <strong>Projection 1850-2100</strong> : comparez la courbe noire (températures observées) et celle du modèle. Le modèle reproduit-il le réchauffement passé ?",
    "Choisissez tour à tour chaque scénario (de 1-1.9 à 5-8.5) : quel réchauffement en 2100 ? Lesquels restent sous +1,5 °C ou +2 °C ?",
    "Décochez les rétroactions une à une : laquelle amplifie le plus le réchauffement ?",
    "Onglet <strong>Bilan radiatif et sensibilité</strong> : de combien la température monte-t-elle si le CO₂ double ? Pourquoi l'océan retarde-t-il le réchauffement ?",
  ],
  lexique: [
    { mot: "Scénario SSP", def: "hypothèse du GIEC sur nos émissions futures : SSP1-1.9 = très sobre, SSP5-8.5 = très émetteur." },
    { mot: "Forçage radiatif (W/m²)", def: "déséquilibre d'énergie causé par un changement, ici l'augmentation du CO₂." },
    { mot: "Rétroaction", def: "conséquence du réchauffement qui le renforce ou l'atténue, comme la fonte des glaces." },
    { mot: "Sensibilité climatique", def: "réchauffement final quand la quantité de CO₂ double." },
    { mot: "ppm", def: "parties par million : nombre de molécules de CO₂ pour un million de molécules d'air." },
  ],
} satisfies Guide;

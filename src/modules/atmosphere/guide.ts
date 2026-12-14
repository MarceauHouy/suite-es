import type { Guide } from "../../core/guide";

export default {
  objectif: "situer sur une frise les grandes étapes de l'histoire de l'atmosphère, comprendre pourquoi l'eau est liquide sur Terre et le rôle protecteur de l'ozone.",
  etapes: [
    "Onglet <strong>Histoire de l'atmosphère</strong> : situez la formation de la Terre, les stromatolithes, les fers rubanés et la Grande Oxydation. Comment évolue le dioxygène ?",
    "Affichez le Phanérozoïque (les 540 derniers millions d'années) et situez les cinq grandes extinctions.",
    "Onglet <strong>Diagramme d'état de l'eau</strong> : placez la Terre, Mars et Vénus. Dans quel état est l'eau sur chacune ? À quelle température l'eau bout-elle au sommet de l'Everest ?",
    "Onglet <strong>Ozone et UV</strong> : réduisez l'épaisseur de la couche d'ozone. Quels rayons UV atteignent alors le sol ?",
  ],
  lexique: [
    { mot: "Ga, Ma", def: "milliard d'années, million d'années." },
    { mot: "Stromatolithes", def: "roches construites par des bactéries qui faisaient la photosynthèse et libéraient du dioxygène." },
    { mot: "Grande Oxydation", def: "période, vers 2,4 Ga, où le dioxygène commence à s'accumuler dans l'atmosphère." },
    { mot: "Diagramme d'état", def: "carte qui indique l'état de l'eau (solide, liquide, gaz) selon la pression et la température." },
    { mot: "Ozone (O₃)", def: "gaz de la haute atmosphère qui absorbe les UV les plus dangereux." },
  ],
} satisfies Guide;

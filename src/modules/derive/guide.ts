import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre l'équilibre de Hardy-Weinberg, la dérive génétique (le hasard) et la comparer à la sélection naturelle selon la taille de la population.",
  etapes: [
    "Cochez « Population infinie (aucune dérive) », s = 0, p<sub>0</sub> = 0,3 : la fréquence de A ne bouge plus. Calculez p², 2pq et q², puis vérifiez sur le graphique des génotypes.",
    "Décochez « Population infinie » et cliquez sur <strong>▶ Lecture</strong> : chaque courbe bleue est une population. Comparez N = 10, N = 100 et N = 1 000 : où le hasard pèse-t-il le plus ?",
    "Lisez le graphique « Fixation et perte de A » : quelle part des populations finit avec A fixé ? Comparez à p<sub>0</sub> dans le tableau « Simulation et théorie ».",
    "Ajoutez de la sélection (s = 0,01) avec p<sub>0</sub> = 0,1 : comparez N = 20 et N = 2 000. Quand la sélection l'emporte-t-elle sur le hasard ?",
    "Essayez un <strong>Goulot</strong> ou un <strong>Effet fondateur</strong> : que devient la diversité génétique (hétérozygotie) ?",
  ],
  lexique: [
    { mot: "Allèle", def: "version d'un gène (ici A ou a)." },
    { mot: "Fréquence p", def: "proportion des allèles A dans la population ; celle de a vaut q = 1 − p." },
    { mot: "Dérive génétique", def: "variation au hasard des fréquences d'une génération à l'autre, forte dans les petites populations." },
    { mot: "Fixé, perdu", def: "A est devenu le seul allèle (p = 1) ou a disparu (p = 0)." },
    { mot: "Hétérozygotie", def: "proportion d'individus Aa : elle mesure la diversité génétique." },
    { mot: "Coefficient de sélection s", def: "avantage de reproduction apporté par l'allèle A (s = 0 : aucun avantage)." },
  ],
} satisfies Guide;

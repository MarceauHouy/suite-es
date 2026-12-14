import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre que la désintégration d'un noyau est due au hasard, mais qu'un grand nombre de noyaux suit une loi prévisible ; savoir lire une demi-vie et dater un objet.",
  etapes: [
    "Mode <strong>Simulation</strong>, N<sub>0</sub> = 100 : cliquez sur <strong>▶ Lecture</strong> et regardez la grille « Les noyaux un par un ». Pouvez-vous deviner quel noyau disparaîtra au pas suivant ?",
    "Avec le curseur <strong>Lecture au curseur</strong> sous le graphique, trouvez la date où il reste la moitié des noyaux (N<sub>0</sub>/2), puis le quart (N<sub>0</sub>/4). Comparez à la demi-vie T que vous avez réglée.",
    "Réglez N<sub>0</sub> = 10 et cliquez sur <strong>Ajouter 10 tirages</strong> : les courbes sont très différentes. Recommencez avec N<sub>0</sub> = 10 000 : elles se superposent presque. Pourquoi ?",
    "Passez en mode <strong>Datation</strong> : choisissez Ötzi et lisez son âge avec le carbone 14. Essayez ensuite le potassium-argon, qui date les roches volcaniques.",
  ],
  lexique: [
    { mot: "Noyau radioactif", def: "noyau instable qui finit par se transformer (se désintégrer) en émettant un rayonnement." },
    { mot: "Demi-vie T", def: "durée au bout de laquelle la moitié des noyaux présents s'est désintégrée." },
    { mot: "Tirage", def: "une simulation au hasard : deux tirages donnent des résultats différents." },
    { mot: "Modèle", def: "la courbe N<sub>0</sub>·2<sup>−t/T</sup> en tirets, qui décrit la moyenne d'un très grand nombre de noyaux." },
    { mot: "Graine du hasard", def: "nombre qui fixe le tirage au hasard : même graine et mêmes réglages = même résultat. Pratique pour que toute la classe retrouve la même expérience." },
  ],
} satisfies Guide;

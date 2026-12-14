import type { Guide } from "../../core/guide";

export default {
  objectif: "relier la température d'un corps à la lumière qu'il émet : position du maximum (loi de Wien) et puissance émise (loi de Stefan-Boltzmann).",
  etapes: [
    "Choisissez le préréglage <strong>Lampe à incandescence</strong> et décrivez la courbe. L'essentiel de l'énergie est-il émis dans le visible ou dans l'infrarouge ?",
    "Faites varier la température T et relevez λ<sub>max</sub> pour 3 ou 4 températures. Que devient λ<sub>max</sub> quand T augmente ? Calculez λ<sub>max</sub> × T à chaque fois : que remarquez-vous ?",
    "Préréglage <strong>Soleil</strong> : où se trouve le maximum ? Cliquez sur <strong>Mémoriser ce spectre</strong>, puis passez au <strong>Corps humain</strong> et à la <strong>Terre</strong> (axe logarithmique, option « Normaliser »).",
    "Comparez la puissance émise par mètre carré par le Soleil et par la Terre : combien de fois plus grande ?",
  ],
  lexique: [
    { mot: "Corps noir", def: "objet idéal qui absorbe toute la lumière reçue ; la lumière qu'il émet ne dépend que de sa température." },
    { mot: "Spectre", def: "répartition de la lumière émise selon la longueur d'onde." },
    { mot: "λ<sub>max</sub>", def: "longueur d'onde où l'émission est la plus forte." },
    { mot: "Infrarouge, ultraviolet", def: "rayonnements invisibles, de longueur d'onde plus grande (IR) ou plus petite (UV) que le visible (400 à 800 nm)." },
    { mot: "Kelvin (K)", def: "unité de température : T(K) = θ(°C) + 273." },
  ],
} satisfies Guide;

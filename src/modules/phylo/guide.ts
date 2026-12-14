import type { Guide } from "../../core/guide";

export default {
  objectif: "construire un arbre de parenté à partir de caractères partagés, trouver le plus proche ancêtre commun de deux espèces et placer un fossile.",
  etapes: [
    "Onglet <strong>Matrice</strong>, jeu Vertébrés : lisez le tableau. 1 = l'espèce possède l'innovation, 0 = état ancestral, comme chez le groupe externe (la lamproie).",
    "Onglet <strong>Arbre le plus parcimonieux</strong> : repérez sur les branches où apparaît chaque innovation. Retrouvez les tétrapodes et les amniotes.",
    "Modifiez une case de la matrice : l'arbre et son score changent-ils ?",
    "Dans « Plus proche ancêtre commun », choisissez deux taxons. Avec le jeu Hominoïdes actuels : qui est le plus proche parent de l'Homme ?",
    "Jeu Lignée humaine, onglet <strong>Placer un fossile</strong> : où placer Sahelanthropus ? Retenez qu'un fossile n'est pas un ancêtre direct certain.",
  ],
  lexique: [
    { mot: "Taxon", def: "groupe d'êtres vivants (une espèce, un genre…)." },
    { mot: "Caractère", def: "trait que l'on compare entre espèces (mâchoires, poils…)." },
    { mot: "Innovation (état dérivé)", def: "nouvel état d'un caractère, transmis aux descendants." },
    { mot: "Groupe externe", def: "espèce plus éloignée qui sert de référence pour l'état ancestral." },
    { mot: "Parcimonie", def: "on retient l'arbre qui demande le moins de changements." },
    { mot: "Ancêtre commun", def: "ancêtre partagé par plusieurs espèces ; on ne le connaît pas, on le déduit." },
  ],
} satisfies Guide;

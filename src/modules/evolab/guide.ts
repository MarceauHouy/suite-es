import type { Guide } from "../../core/guide";

export default {
  objectif: "mener une expérience d'évolution complète (groupe témoin, réplicats, analyse statistique) dans le laboratoire EvoLab.",
  etapes: [
    "Cliquez sur <strong>Démarrer EvoLab</strong> : la première fois, il faut une connexion et le chargement est long.",
    "Dans le menu « Library », ouvrez une expérience guidée de la liste de gauche, par exemple « 16 — Drift versus selection ».",
    "Lisez l'objectif de l'expérience (en anglais) et repérez les groupes comparés et le nombre de réplicats.",
    "Lancez la simulation, puis comparez les groupes dans l'onglet d'analyse : la différence peut-elle être due au hasard ?",
    "Pour une séance courte, le module <a href=\"#/derive\">Dérive & Hardy-Weinberg</a> suffit souvent.",
  ],
  lexique: [
    { mot: "Réplicat", def: "répétition de la même expérience dans les mêmes conditions." },
    { mot: "Groupe témoin", def: "groupe sans le facteur étudié, qui sert de point de comparaison." },
    { mot: "Drift, selection, migration", def: "en français : dérive, sélection, migration, trois mécanismes qui modifient les fréquences des allèles." },
  ],
  aideReglages: false,
} satisfies Guide;

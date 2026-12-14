import type { Guide } from "../../core/guide";

export default {
  objectif: "explorer de vraies exoplanètes, comprendre comment on les détecte (et ce que ces méthodes ne voient pas) et ce qu'est la zone d'habitabilité.",
  etapes: [
    "Onglet <strong>Nuage de points</strong> : repérez la Terre et Jupiter (points noirs). Cliquez sur quelques planètes pour lire leur fiche à droite.",
    "Dans les filtres, changez la <strong>méthode de détection</strong> : chaque méthode trouve-t-elle le même genre de planètes ?",
    "Onglet <strong>Biais de détection</strong> : pourquoi trouve-t-on surtout des planètes grosses et proches de leur étoile ? Les « autres Terres » sont-elles vraiment rares ?",
    "Onglet <strong>Zone d'habitabilité</strong> : cherchez TRAPPIST-1 e. Pourquoi la zone est-elle si proche d'une étoile froide ? Être dans la zone suffit-il pour être habitable ?",
  ],
  lexique: [
    { mot: "Exoplanète", def: "planète qui tourne autour d'une autre étoile que le Soleil." },
    { mot: "Transit", def: "la planète passe devant son étoile, dont la lumière baisse un peu." },
    { mot: "Vitesses radiales", def: "la planète fait légèrement « tanguer » son étoile, ce qu'on mesure dans sa lumière." },
    { mot: "Zone d'habitabilité", def: "distances à l'étoile où l'eau pourrait être liquide à la surface d'une planète." },
    { mot: "Échelle logarithmique", def: "chaque graduation multiplie la valeur par 10 : utile quand les valeurs vont de très petit à très grand." },
  ],
} satisfies Guide;

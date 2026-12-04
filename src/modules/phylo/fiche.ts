import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Les liens de parenté entre espèces se représentent par un arbre phylogénétique, construit à partir des états (ancestral ou dérivé) de caractères homologues.",
    "Un groupe monophylétique réunit un ancêtre commun et tous ses descendants ; il est défini par des innovations (états dérivés) partagées.",
    "Le principe de parcimonie retient l'arbre qui nécessite le moins de changements d'état.",
    "Place de l'espèce humaine parmi les primates ; lignée humaine : les fossiles se placent en bout de branche et ne sont pas des ancêtres directs ; les relations sont débattues.",
    "Capacités : construire et lire une matrice de caractères ; construire un arbre ; identifier le plus proche ancêtre commun ; positionner un fossile.",
  ],
  prerequis: ["Notion de caractère homologue ; classification du vivant (classe de seconde)."],
  deroule: [
    { duree: "5 min", etape: "Jeu « Vertébrés », onglet Matrice : relire le codage 0/1 et le rôle du groupe externe (lamproie)." },
    { duree: "8 min", etape: "Onglet Arbre : lire les innovations sur les branches ; nommer quelques groupes (tétrapodes, amniotes). Changer une case de la matrice et observer le score et l'arbre." },
    { duree: "7 min", etape: "Jeu « Hominoïdes » : place de l'Homme ; plus proche ancêtre commun de l'Homme et du chimpanzé, puis de l'Homme et de l'orang-outan." },
    { duree: "10 min", etape: "Jeu « Lignée humaine » : constater plusieurs arbres ex aequo. Onglet Placer un fossile : Sahelanthropus, comparer les scores des placements ; insister sur « un fossile n'est pas un ancêtre direct »." },
  ],
  questions: [
    { q: "Pourquoi coder « 0 » l'état du caractère chez le groupe externe ?", r: "Le groupe externe est choisi en dehors du groupe étudié : on suppose qu'il possède l'état ancestral. Cela permet d'orienter les caractères et d'enraciner l'arbre." },
    { q: "Dans l'arbre des vertébrés, quel caractère définit le groupe des amniotes ? Quels taxons en font partie ?", r: "L'œuf amniotique (amnios) : lézard, crocodile, poulet, souris." },
    { q: "Le crocodile est-il plus proche du lézard ou du poulet ? Justifier.", r: "Du poulet : ils partagent une innovation (fenêtre antéorbitaire) absente chez le lézard ; leur ancêtre commun est plus récent." },
    { q: "Combien d'arbres possibles pour 8 taxons ? Pourquoi un logiciel est-il nécessaire au-delà ?", r: "(2 × 8 − 5)!! = 11 × 9 × 7 × 5 × 3 = 10 395 arbres ; ce nombre explose (plus de 2 millions pour 10 taxons), d'où des méthodes heuristiques." },
    { q: "Peut-on dire que l'Homme descend du chimpanzé ?", r: "Non : l'Homme et le chimpanzé partagent un ancêtre commun qui n'était ni l'un ni l'autre ; ce sont deux espèces actuelles, cousines." },
  ],
  vigilance: [
    "Les caractères de la lignée humaine sont simplifiés et certains états sont discutés (bipédie de Sahelanthropus, gros orteil d'Ardipithecus…) : plusieurs arbres sont aussi parcimonieux.",
    "Le module place les innovations par une reconstruction parmi d'autres possibles (préférence pour l'état ancestral à la racine) quand il y a homoplasie.",
    "Recherche exhaustive jusqu'à 9 taxons ; au-delà, heuristique (addition pas à pas puis réarrangements) : l'arbre optimal n'est pas garanti.",
    "Les caractères « hominoïdes » regroupant chimpanzé et Homme sont surtout moléculaires.",
  ],
  sources: [
    "G. Lecointre, H. Le Guyader, <em>Classification phylogénétique du vivant</em>, Belin, 4<sup>e</sup> éd., 2016.",
    "W. M. Fitch, « Toward defining the course of evolution: minimum change for a specific tree topology », <em>Systematic Zoology</em> 20, 406 (1971).",
    "A.-H. Salem et al., « Alu elements and hominid phylogenetics », <em>PNAS</em> 100, 12787 (2003).",
  ],
} satisfies Fiche;

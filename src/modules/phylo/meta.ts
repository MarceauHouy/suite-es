import type { ModuleMeta } from "../../core/registry";
export default {
  id: "phylo",
  numero: 19,
  nom: "Phylo",
  resume: "Construire un arbre phylogénétique par parcimonie à partir d'une matrice de caractères, situer des fossiles et trouver le plus proche ancêtre commun.",
  question: "Qui est le plus proche parent de qui ?",
  niveau: "terminale",
  theme: "Thème 3 · Une histoire du vivant",
  ordreTheme: 3,
  disciplines: ["SVT"],
  bo: ["3.2", "3.3"],
  motsCles: ["phylogénie", "arbre phylogénétique", "parcimonie", "matrice de caractères", "état dérivé", "innovation évolutive", "groupe monophylétique", "groupe externe", "fossile", "ancêtre commun", "lignée humaine", "hominoïdes", "vertébrés"],
  icone: "M12 21 V14 M12 14 L6 8 M12 14 L18 8 M6 8 L3 3 M6 8 L9 3 M18 8 L15 3 M18 8 L21 3",
} satisfies ModuleMeta;

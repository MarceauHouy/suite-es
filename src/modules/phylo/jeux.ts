// Jeux de données (états 0 ancestral / 1 dérivé / null inconnu). Caractères classiques de l'enseignement,
// d'après G. Lecointre et H. Le Guyader, Classification phylogénétique du vivant (Belin, 4e éd. 2016) ;
// pour la lignée humaine, états simplifiés et discutables (phylogénies débattues) : à présenter comme tels.
import type { Matrice, Etat } from "./model";

const L = (s: string): Etat[] => [...s].map((c) => (c === "?" ? null : (Number(c) as 0 | 1)));

export interface Jeu { id: string; nom: string; matrice: Matrice; note?: string }

export const JEUX: Jeu[] = [
  {
    id: "vertebres", nom: "Vertébrés",
    matrice: {
      taxons: ["Lamproie", "Requin", "Perche", "Grenouille", "Lézard", "Crocodile", "Poulet", "Souris"],
      caracteres: ["Mâchoires", "Squelette osseux (os endochondral)", "Rayons osseux dans les nageoires", "Membres chiridiens (4 membres)", "Œuf amniotique (amnios)", "Deux fosses temporales", "Fenêtre antéorbitaire", "Plumes", "Poils et mamelles"],
      etats: [
        L("000000000"), // Lamproie
        L("100000000"), // Requin
        L("111000000"), // Perche
        L("110100000"), // Grenouille
        L("110111000"), // Lézard
        L("110111100"), // Crocodile
        L("110111110"), // Poulet
        L("110110001"), // Souris : synapside (une seule fosse temporale)
      ],
      externe: 0,
    },
  },
  {
    id: "hominoides", nom: "Hominoïdes actuels",
    note: "Le regroupement chimpanzé + Homme repose surtout sur des données moléculaires (ex. insertions d'éléments Alu partagées, Salem et al. 2003).",
    matrice: {
      taxons: ["Macaque", "Gibbon", "Orang-outan", "Gorille", "Chimpanzé", "Homme"],
      caracteres: ["Absence de queue", "Grande taille corporelle", "Sinus frontal", "Os central du carpe soudé au scaphoïde", "Insertions Alu partagées (chimpanzé, Homme)", "Bipédie permanente"],
      etats: [L("000000"), L("100000"), L("110000"), L("111100"), L("111110"), L("111111")],
      externe: 0,
    },
  },
  {
    id: "lignee", nom: "Lignée humaine (avec fossiles)",
    note: "États simplifiés, parfois débattus (? = inconnu ou discuté). Plusieurs arbres peuvent être aussi parcimonieux : c'est normal.",
    matrice: {
      taxons: ["Chimpanzé", "Sahelanthropus", "Ardipithecus", "Australopithecus afarensis", "Paranthropus", "Homo habilis", "Homo erectus", "Homo neanderthalensis", "Homo sapiens"],
      caracteres: ["Canines réduites", "Trou occipital avancé sous le crâne", "Bassin court et large (bipédie habituelle)", "Gros orteil aligné (non opposable)", "Émail dentaire épais", "Crête sagittale, molaires très grandes", "Volume crânien > 600 cm³", "Face peu prognathe", "Jambes longues, proportions modernes", "Volume crânien > 1 200 cm³", "Menton"],
      etats: [
        L("00000000000"), // Chimpanzé
        L("11??0000000"), // Sahelanthropus
        L("1110?000000"), // Ardipithecus (gros orteil opposable : 0)
        L("11111000000"), // A. afarensis
        L("111?1100000"), // Paranthropus
        L("11111010000"), // H. habilis
        L("11111011100"), // H. erectus
        L("11111011110"), // H. neanderthalensis
        L("11111011111"), // H. sapiens
      ],
      externe: 0,
    },
  },
];

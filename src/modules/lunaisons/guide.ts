import type { Guide } from "../../core/guide";

export default {
  objectif: "expliquer les phases de la Lune par les positions du Soleil, de la Terre et de la Lune, et distinguer mois synodique et mois sidéral.",
  etapes: [
    "Avant de commencer : d'après vous, les phases viennent-elles de l'ombre de la Terre ? Notez votre réponse.",
    "Onglet <strong>Phases</strong> : cliquez sur <strong>▶ Animer</strong>. Observez la moitié éclairée de la Lune vue de dessus, puis l'aspect de la Lune vu depuis la Terre.",
    "Avec <strong>Aller à</strong> (nouvelle lune, premier quartier, pleine lune, dernier quartier), dessinez l'aspect de la Lune avant de le vérifier.",
    "Onglet <strong>Référentiels</strong> : comparez le mouvement de la Lune vu avec le Soleil fixe et avec la Terre fixe. Pourquoi une lunaison (29,5 j) dure-t-elle plus qu'un tour (27,3 j) ?",
    "Onglet <strong>Vénus : Ptolémée ou Copernic ?</strong> : quel modèle explique les phases de Vénus observées par Galilée ?",
  ],
  lexique: [
    { mot: "Phase", def: "aspect de la partie éclairée de la Lune vue depuis la Terre." },
    { mot: "Mois synodique (lunaison)", def: "durée entre deux pleines lunes : 29,5 jours." },
    { mot: "Mois sidéral", def: "durée d'un tour de la Lune par rapport aux étoiles : 27,3 jours." },
    { mot: "Référentiel", def: "objet par rapport auquel on décrit un mouvement (la Terre ou le Soleil, supposés fixes)." },
  ],
} satisfies Guide;

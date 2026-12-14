import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre que la puissance solaire reçue dépend de la hauteur du Soleil, donc du lieu, de l'heure et de la saison, et que les saisons ne viennent pas de la distance Terre-Soleil.",
  etapes: [
    "Onglet <strong>Globe et faisceau</strong>, Paris, 21 juin, midi : relevez la hauteur du Soleil h et la puissance P. Passez au 21 décembre : pourquoi le même faisceau chauffe-t-il moins ?",
    "Changez de lieu (équateur, Tromsø, pôle Nord) en juin puis en décembre : repérez sur le globe le jour polaire et la nuit polaire.",
    "Onglet <strong>Au fil de la journée</strong> : comparez le 21 juin et le 21 décembre à Paris (hauteur maximale du Soleil, durée du jour).",
    "Onglet <strong>Au fil de l'année</strong> : comparez l'équateur, Paris et le pôle. Cochez « Tenir compte de la distance Terre-Soleil » : la Terre est au plus près du Soleil en janvier… en plein hiver chez nous !",
  ],
  lexique: [
    { mot: "Hauteur du Soleil h", def: "angle entre la direction du Soleil et l'horizon (90° : Soleil juste au-dessus de la tête)." },
    { mot: "Latitude", def: "position au nord ou au sud de l'équateur, de 0° (équateur) à 90° (pôle)." },
    { mot: "Puissance reçue (W/m²)", def: "énergie solaire reçue chaque seconde par mètre carré de sol." },
    { mot: "Jour polaire, nuit polaire", def: "périodes où le Soleil ne se couche pas, ou ne se lève pas, près des pôles." },
  ],
} satisfies Guide;

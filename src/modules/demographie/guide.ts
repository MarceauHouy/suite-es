import type { Guide } from "../../core/guide";

export default {
  objectif: "modéliser l'évolution d'une population par une suite arithmétique ou géométrique, calculer un temps de doublement et confronter les modèles aux données réelles.",
  etapes: [
    "Onglet <strong>Modéliser</strong>, Monde, période 1950-1980, modèle de Malthus : lisez le taux annuel r et le temps de doublement.",
    "Prolongez la prévision jusqu'en 2023 : le modèle prévoit-il la bonne population ? De combien se trompe-t-il ?",
    "Ajustez sur 1990-2023 et comparez à la projection de l'ONU pour 2100.",
    "Comparez la France, le Nigeria et le Japon : quel modèle convient à chacun ?",
    "Onglet <strong>Malthus : population et ressources</strong> : la production de céréales a-t-elle suivi la population ?",
  ],
  lexique: [
    { mot: "Modèle linéaire (suite arithmétique)", def: "la population augmente de la même quantité chaque année." },
    { mot: "Modèle de Malthus (suite géométrique)", def: "la population est multipliée par le même nombre chaque année." },
    { mot: "Taux annuel r", def: "pourcentage d'augmentation par an." },
    { mot: "Temps de doublement", def: "durée pour que la population double." },
    { mot: "Projection", def: "prévision calculée sous certaines hypothèses (ici celles de l'ONU)." },
  ],
} satisfies Guide;

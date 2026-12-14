import type { Guide } from "../../core/guide";

export default {
  objectif: "retrouver la circonférence de la Terre avec la méthode d'Ératosthène, puis calculer des distances sur la sphère terrestre.",
  etapes: [
    "Onglet <strong>Ératosthène</strong> : lisez les observations (puits de Syène, ombre d'un bâton à Alexandrie). Pourquoi les deux angles du schéma sont-ils égaux ? Calculez C = d × 360/α et comparez au résultat affiché.",
    "Onglet <strong>Horizon</strong> : jusqu'où voit-on quand les yeux sont à 1,7 m du sol ? Et du sommet de la tour Eiffel ?",
    "Onglet <strong>Plus court chemin</strong> : tracez le trajet Paris – Tokyo. Pourquoi les avions passent-ils près du pôle ?",
    "Onglet <strong>Triangulation</strong> : voyez comment on a mesuré un méridien avec une chaîne de triangles, ce qui a servi à définir le mètre.",
  ],
  lexique: [
    { mot: "Circonférence", def: "longueur du tour complet de la Terre (environ 40 000 km)." },
    { mot: "Gnomon", def: "bâton vertical dont on mesure l'ombre." },
    { mot: "Stade", def: "unité de longueur de l'Antiquité, dont la valeur exacte est discutée (de 157 à 185 m environ)." },
    { mot: "Méridien", def: "demi-cercle tracé sur la Terre d'un pôle à l'autre." },
  ],
} satisfies Guide;

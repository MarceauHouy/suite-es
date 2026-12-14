import type { Guide } from "../../core/guide";

export default {
  objectif: "distinguer un solide cristallin d'un solide amorphe, compter les atomes d'une maille, puis calculer une masse volumique et une compacité.",
  etapes: [
    "Onglet <strong>Cristal ou amorphe ?</strong> : comparez le quartz et le verre. Lequel est ordonné partout, lequel seulement de proche en proche ?",
    "Onglet <strong>Maille 3D</strong>, structure cubique simple : faites tourner la maille avec la souris (ou le doigt). Cochez « Couper les atomes aux faces » : quelle part d'un atome de sommet appartient à la maille ?",
    "Structure CFC (cuivre) : suivez le <strong>Comptage guidé</strong> avec le bouton <strong>Suivant ▶</strong>. Combien d'atomes la maille contient-elle en tout ? Calculez la masse volumique avant de dévoiler le calcul.",
    "Comparez la compacité du cubique simple et du CFC, puis comptez les ions Na<sup>+</sup> et Cl<sup>−</sup> du sel (NaCl).",
  ],
  lexique: [
    { mot: "Cristal", def: "solide dont les atomes sont rangés de façon régulière, en répétant le même motif." },
    { mot: "Amorphe", def: "solide sans ordre à grande distance, comme le verre." },
    { mot: "Maille", def: "le plus petit bloc qui, répété dans les trois directions, reconstruit tout le cristal." },
    { mot: "CFC", def: "cubique à faces centrées : un atome à chaque sommet du cube et au centre de chaque face." },
    { mot: "Compacité", def: "part du volume de la maille réellement occupée par les atomes (vus comme des sphères)." },
  ],
} satisfies Guide;

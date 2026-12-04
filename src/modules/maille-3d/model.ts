// Modèle des mailles cubiques : positions des entités, comptage, masse volumique, compacité.
import { NA } from "../../core/constants";

export type Vec3 = [number, number, number];
export type Site = "sommet" | "arete" | "face" | "centre";

/** Part d'une entité appartenant à la maille selon sa position (coordonnées réduites, maille [0 ; 1]³). */
export const SITES: Record<Site, { nom: string; part: number; partTxt: string }> = {
  sommet: { nom: "sommets", part: 1 / 8, partTxt: "1/8" },
  arete: { nom: "milieux d'arêtes", part: 1 / 4, partTxt: "1/4" },
  face: { nom: "centres de faces", part: 1 / 2, partTxt: "1/2" },
  centre: { nom: "centre de la maille", part: 1, partTxt: "1" },
};

const B = [0, 1];
/** Positions réduites de chaque type de site : 8 sommets, 12 arêtes, 6 faces, 1 centre. */
export function sitePositions(s: Site): Vec3[] {
  const p: Vec3[] = [];
  if (s === "sommet") for (const x of B) for (const y of B) for (const z of B) p.push([x, y, z]);
  if (s === "arete") for (const u of B) for (const v of B) p.push([0.5, u, v], [u, 0.5, v], [u, v, 0.5]);
  if (s === "face") for (const u of B) p.push([u, 0.5, 0.5], [0.5, u, 0.5], [0.5, 0.5, u]);
  if (s === "centre") p.push([0.5, 0.5, 0.5]);
  return p;
}

export interface Espece {
  symbole: string;
  nom: string;
  /** Masse molaire (g/mol). */
  M: number;
  sites: Site[];
  /** Rayon (pm) des sphères tangentes, en fonction du paramètre de maille a (pm). */
  rayon: (a: number) => number;
  couleur: string;
}

export interface Cristal {
  id: "cs" | "cfc" | "nacl";
  nom: string;
  exemple: string;
  /** Paramètre de maille (pm). */
  a: number;
  especes: Espece[];
  /** Où les sphères se touchent (HTML). */
  tangence: string;
  entite: string;
}

// Rayon ionique de Cl⁻ (coordinence 6, Shannon 1976) ; celui de Na⁺ est déduit de a = 2(r₊ + r₋).
export const R_CL = 181;

export const CRISTAUX: Cristal[] = [
  {
    id: "cs", nom: "Cubique simple", exemple: "polonium α", a: 335, entite: "atomes de Po",
    tangence: "Les atomes se touchent le long d'une arête : a = 2r.",
    especes: [{ symbole: "Po", nom: "polonium", M: 209, sites: ["sommet"], rayon: (a) => a / 2, couleur: "#7d8fa8" }],
  },
  {
    id: "cfc", nom: "Cubique faces centrées", exemple: "cuivre", a: 361.5, entite: "atomes de Cu",
    tangence: "Les atomes se touchent le long d'une diagonale de face : a√2 = 4r.",
    especes: [{ symbole: "Cu", nom: "cuivre", M: 63.55, sites: ["sommet", "face"], rayon: (a) => (a * Math.SQRT2) / 4, couleur: "#c4703a" }],
  },
  {
    id: "nacl", nom: "Chlorure de sodium", exemple: "sel gemme, NaCl", a: 564, entite: "paires Na⁺/Cl⁻",
    tangence: "Les ions Na⁺ et Cl⁻ se touchent le long d'une arête : a = 2(r(Na⁺) + r(Cl⁻)).",
    especes: [
      { symbole: "Cl⁻", nom: "ion chlorure", M: 35.45, sites: ["sommet", "face"], rayon: () => R_CL, couleur: "#3f9b4a" },
      { symbole: "Na⁺", nom: "ion sodium", M: 22.99, sites: ["arete", "centre"], rayon: (a) => a / 2 - R_CL, couleur: "#8b5cc4" },
    ],
  },
];

export const cristal = (id: Cristal["id"]) => CRISTAUX.find((c) => c.id === id)!;

/** Une ligne du comptage guidé. */
export interface Etape { espece: Espece; site: Site; n: number; part: number; contribution: number }

export const etapesComptage = (c: Cristal): Etape[] =>
  c.especes.flatMap((e) => e.sites.map((s) => {
    const n = sitePositions(s).length, part = SITES[s].part;
    return { espece: e, site: s, n, part, contribution: n * part };
  }));

/** Nombre d'entités d'une espèce appartenant en propre à la maille. */
export const entitesParMaille = (e: Espece) => e.sites.reduce((z, s) => z + sitePositions(s).length * SITES[s].part, 0);

/** Masse d'une maille (g) : Σ Z·M / N_A. */
export const masseMaille = (c: Cristal) => c.especes.reduce((m, e) => m + entitesParMaille(e) * e.M, 0) / NA;

/** Volume de la maille (cm³), a en pm. */
export const volumeMaille = (c: Cristal) => (c.a * 1e-10) ** 3;

/** Masse volumique ρ = Z·M / (N_A·a³), en g/cm³. */
export const masseVolumique = (c: Cristal) => masseMaille(c) / volumeMaille(c);

/** Compacité : volume des sphères tangentes appartenant à la maille / volume de la maille. */
export const compacite = (c: Cristal) =>
  c.especes.reduce((v, e) => v + entitesParMaille(e) * (4 / 3) * Math.PI * e.rayon(c.a) ** 3, 0) / c.a ** 3;

/** Toutes les positions (réduites) d'un type de site dans un bloc n×n×n de mailles, sans doublon. */
export function positionsBloc(s: Site, n: number): Vec3[] {
  const vus = new Map<string, Vec3>();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++)
    for (const [x, y, z] of sitePositions(s)) {
      const p: Vec3 = [x + i, y + j, z + k];
      vus.set(p.join(","), p);
    }
  return [...vus.values()];
}

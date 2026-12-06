// Frise des temps géologiques : charte chronostratigraphique internationale (ICS, v2024/12), âges en millions d'années (Ma).
export interface Intervalle { nom: string; debut: number; fin: number; couleur: string }
export const EONS: Intervalle[] = [
  { nom: "Hadéen", debut: 4567, fin: 4031, couleur: "#ae027e" },
  { nom: "Archéen", debut: 4031, fin: 2500, couleur: "#f0047f" },
  { nom: "Protérozoïque", debut: 2500, fin: 538.8, couleur: "#f73563" },
  { nom: "Phanérozoïque", debut: 538.8, fin: 0, couleur: "#9ad9dd" },
];
export const ERES: Intervalle[] = [
  { nom: "Éoarchéen", debut: 4031, fin: 3600, couleur: "#da037f" }, { nom: "Paléoarchéen", debut: 3600, fin: 3200, couleur: "#f444a9" },
  { nom: "Mésoarchéen", debut: 3200, fin: 2800, couleur: "#f768a9" }, { nom: "Néoarchéen", debut: 2800, fin: 2500, couleur: "#f99bc1" },
  { nom: "Paléoprotérozoïque", debut: 2500, fin: 1600, couleur: "#f74370" }, { nom: "Mésoprotérozoïque", debut: 1600, fin: 1000, couleur: "#fdb462" },
  { nom: "Néoprotérozoïque", debut: 1000, fin: 538.8, couleur: "#feb342" },
  { nom: "Paléozoïque", debut: 538.8, fin: 251.902, couleur: "#99c08d" }, { nom: "Mésozoïque", debut: 251.902, fin: 66, couleur: "#67c5ca" },
  { nom: "Cénozoïque", debut: 66, fin: 0, couleur: "#f2f91d" },
];

export interface Evenement { nom: string; ma: number; jusqua?: number; texte: string }
/** Cinq grandes extinctions ; part des espèces disparues d'après la synthèse de Wikipédia (« Extinction event », consultée le 4 décembre 2026). */
export const EXTINCTIONS: Evenement[] = [
  { nom: "Extinction de la fin de l'Ordovicien", ma: 443.8, texte: "Environ 71 % des espèces marines disparaissent (Stanley 2016 ; les estimations plus anciennes donnent environ 85 %), lors de deux épisodes liés à une glaciation." },
  { nom: "Extinction du Dévonien supérieur", ma: 372.2, texte: "Au moins 70 % des espèces ; les récifs sont particulièrement touchés (événement de Kellwasser)." },
  { nom: "Extinction Permien-Trias", ma: 251.9, texte: "La plus grave : environ 81 % des espèces marines disparaissent ; volcanisme massif des trapps de Sibérie." },
  { nom: "Extinction Trias-Jurassique", ma: 201.4, texte: "70 à 75 % des espèces ; volcanisme de la province magmatique centre-atlantique." },
  { nom: "Extinction Crétacé-Paléogène", ma: 66.0, texte: "Environ 75 % des espèces, dont les dinosaures non aviens ; impact de Chicxulub et trapps du Deccan." },
];
export const EVENEMENTS: Evenement[] = [
  { nom: "Formation de la Terre", ma: 4567, texte: "Âge des premiers solides du système solaire (inclusions réfractaires des météorites), environ 4,57 milliards d'années." },
  { nom: "Fers rubanés", ma: 3800, jusqua: 1800, texte: "Dépôts alternés d'oxydes de fer et de silice dans les océans : le fer dissous précipite au contact du dioxygène produit par la photosynthèse." },
  { nom: "Stromatolithes les plus anciens", ma: 3480, texte: "Constructions calcaires édifiées par des voiles de micro-organismes ; les cyanobactéries y produiront du dioxygène par photosynthèse." },
  { nom: "Grande Oxydation", ma: 2400, jusqua: 2100, texte: "Le dioxygène s'accumule durablement dans l'atmosphère ; disparition des anomalies isotopiques du soufre, apparition des paléosols rouges oxydés." },
  { nom: "Oxygénation néoprotérozoïque", ma: 800, jusqua: 540, texte: "Nouvelle hausse du dioxygène, contemporaine de l'apparition des animaux (faune de l'Édiacarien)." },
  { nom: "Couche d'ozone et sortie des eaux", ma: 470, texte: "Avec un taux de dioxygène proche de l'actuel, la couche d'ozone filtre les UV : les premières plantes terrestres apparaissent à l'Ordovicien." },
  { nom: "Maximum de dioxygène du Carbonifère", ma: 300, texte: "Le dioxygène atteint peut-être 30 à 35 % de l'atmosphère (Berner, modèles GEOCARBSULF) : forêts houillères, insectes géants." },
];

/** Dioxygène atmosphérique, fourchettes indicatives en fraction du niveau actuel (PAL = 21 % de l'atmosphère).
 * Synthèses : Lyons et al. 2014 (Nature 506, 307) ; Wikipédia « Great Oxidation Event » et « Geological history of oxygen » ;
 * Beerling et Berner 2000 (PNAS) pour le Carbonifère. Très incertain, surtout avant 540 Ma. */
export const O2_PAL: { de: number; a: number; bas: number; haut: number }[] = [
  { de: 4000, a: 2450, bas: 1e-7, haut: 1e-5 },
  { de: 2450, a: 2100, bas: 1e-2, haut: 1 },
  { de: 2100, a: 800, bas: 1e-3, haut: 0.1 },
  { de: 800, a: 540, bas: 0.01, haut: 0.5 },
  { de: 540, a: 0, bas: 0.5, haut: 1.7 },
];

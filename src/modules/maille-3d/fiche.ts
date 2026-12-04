import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Un cristal est un assemblage régulier d'atomes, d'ions ou de molécules ; une maille est le plus petit motif qui, répété, décrit tout le cristal.",
    "Structures cubique simple et cubique à faces centrées : décrire la maille, dénombrer les atomes par maille (sommet 1/8, arête 1/4, face 1/2, centre 1).",
    "Calculer la masse volumique ρ = Z·M/(N<sub>A</sub>·a³) et la compacité d'une structure cristalline.",
    "Le chlorure de sodium : un cristal ionique (4 ions Na<sup>+</sup> et 4 ions Cl<sup>−</sup> par maille).",
    "Distinguer un solide cristallin d'un solide amorphe (ex. quartz et verre de silice).",
  ],
  prerequis: ["Quantité de matière, masse molaire, constante d'Avogadro.", "Volume d'un cube et d'une sphère ; puissances de 10."],
  deroule: [
    { duree: "5 min", etape: "Onglet « Cristal ou amorphe ? » : comparer quartz et verre de silice. Faire formuler « ordre à grande distance » et « ordre local »." },
    { duree: "5 min", etape: "Cubique simple (Po), vue 2 × 2 × 2 puis 1 maille : un atome de sommet est partagé entre 8 mailles. Activer « Couper les atomes aux faces »." },
    { duree: "7 min", etape: "CFC (Cu) : comptage guidé (Suivant ▶) sommets puis faces, Z = 4. Les élèves calculent ρ avant de dévoiler le calcul pas à pas." },
    { duree: "5 min", etape: "Compacité : sphères tangentes, relation a√2 = 4r, C ≈ 0,74 contre 0,52 en cubique simple." },
    { duree: "5 min", etape: "NaCl : comptage des Na<sup>+</sup> (arêtes et centre) et des Cl<sup>−</sup>, ρ ≈ 2,16 g/cm³ ; comparer à la valeur tabulée (2,17 g/cm³)." },
  ],
  questions: [
    { q: "Combien d'atomes de cuivre appartiennent en propre à une maille CFC ?", r: "8 sommets × 1/8 + 6 faces × 1/2 = 1 + 3 = 4 atomes." },
    { q: "Calculer la masse volumique du cuivre (a = 361,5 pm ; M = 63,55 g/mol).", r: "ρ = 4 × 63,55 / (6,022 × 10<sup>23</sup> × (3,615 × 10<sup>−8</sup> cm)³) ≈ 8,94 g/cm³, proche de la valeur tabulée 8,96 g/cm³." },
    { q: "Montrer que la compacité de la structure CFC vaut π/(3√2).", r: "Les atomes se touchent sur une diagonale de face : 4r = a√2, donc r = a√2/4. C = 4 × (4/3)πr³ / a³ = (16/3)π (√2/4)³ = π√2/6 = π/(3√2) ≈ 0,74." },
    { q: "Dans la maille de NaCl, où sont les ions Na<sup>+</sup> et combien y en a-t-il ?", r: "Aux milieux des 12 arêtes et au centre : 12 × 1/4 + 1 = 4 ions Na<sup>+</sup>, autant que d'ions Cl<sup>−</sup> (électroneutralité)." },
    { q: "Pourquoi ne peut-on pas définir de maille pour le verre ?", r: "Le verre est amorphe : l'environnement local de chaque Si est le même (3 O dans le schéma plan, 4 O en réalité), mais l'arrangement ne se répète pas périodiquement." },
  ],
  vigilance: [
    "Ne pas confondre le nombre d'atomes visibles sur le dessin (14 en CFC) et le nombre d'atomes appartenant à la maille (4).",
    "Unités : a en pm, à convertir en cm (1 pm = 10<sup>−10</sup> cm) pour obtenir ρ en g/cm³.",
    "Le modèle des sphères dures tangentes est une approximation ; la compacité ne dépend pas de a (seulement de la structure).",
    "Pour NaCl, le rayon de Cl<sup>−</sup> (181 pm) est une valeur tabulée ; celui de Na<sup>+</sup> est déduit de a = 2(r<sub>+</sub> + r<sub>−</sub>), ce qui donne 101 pm (102 pm dans les tables). La compacité de NaCl est hors programme.",
    "Le polonium est la seule structure cubique simple d'un élément dans les conditions usuelles : elle est rare car peu compacte.",
    "Le schéma du verre est plan (Zachariasen, 1932) : en réalité le réseau de tétraèdres SiO<sub>4</sub> est en 3D. Le réseau désordonné est généré par des défauts de Stone-Wales sur le réseau cristallin, puis relaxé : c'est une illustration, pas une structure mesurée.",
  ],
  sources: [
    "Paramètres de maille et masses molaires : valeurs fournies par le cahier des charges de la suite (Po α : a = 335 pm ; Cu : a = 361,5 pm ; NaCl : a = 564 pm), conformes aux manuels de Première et aux tables usuelles (CRC Handbook of Chemistry and Physics).",
    "Masses volumiques tabulées citées : Cu 8,96 g/cm³, NaCl 2,17 g/cm³ (CRC Handbook).",
    "Rayons ioniques : R. D. Shannon, <em>Acta Crystallographica</em> A32 (1976) 751 — Cl<sup>−</sup> 181 pm, Na<sup>+</sup> 102 pm (coordinence 6).",
    "W. H. Zachariasen, « The atomic arrangement in glass », <em>J. Am. Chem. Soc.</em> 54 (1932) 3841.",
    "Constante d'Avogadro : N<sub>A</sub> = 6,022 140 76 × 10<sup>23</sup> mol<sup>−1</sup> (valeur exacte, SI 2019).",
  ],
} satisfies Fiche;

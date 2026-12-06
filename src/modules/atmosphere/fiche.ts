import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "La composition de l'atmosphère a changé au cours des temps géologiques : le dioxygène, produit par la photosynthèse des cyanobactéries, s'accumule à partir de la Grande Oxydation (2,4 à 2,1 Ga).",
    "Des indices géologiques (fers rubanés, paléosols oxydés, stromatolithes) permettent de reconstituer cette histoire.",
    "L'état de l'eau dépend de la température et de la pression : sur Terre, l'eau liquide est stable en surface, contrairement à Mars et Vénus.",
    "L'ozone stratosphérique absorbe les UV de courte longueur d'onde, nocifs pour l'ADN ; sa formation a permis la colonisation des continents.",
  ],
  prerequis: ["Photosynthèse (équation bilan), états de la matière, spectre électromagnétique."],
  deroule: [
    { duree: "10 min", etape: "Frise : situer la formation de la Terre, les stromatolithes, les fers rubanés et la Grande Oxydation ; lire l'évolution du dioxygène (échelle logarithmique). Zoomer sur le Phanérozoïque et situer les cinq extinctions." },
    { duree: "10 min", etape: "Diagramme de l'eau : placer Terre, Mars et Vénus ; déterminer l'état de l'eau. Trouver la température d'ébullition au sommet de l'Everest (environ 33 kPa)." },
    { duree: "10 min", etape: "Ozone et UV : faire varier l'épaisseur de la couche d'ozone de 300 à 100 DU (trou de la couche d'ozone) ; quelles longueurs d'onde atteignent alors le sol ?" },
  ],
  questions: [
    { q: "Pourquoi les fers rubanés disparaissent-ils après 1,8 Ga environ ?", r: "Le fer dissous des océans a été en grande partie oxydé et précipité ; avec l'accumulation du dioxygène, l'océan ne contient plus assez de fer dissous pour former ces dépôts." },
    { q: "À quelle pression l'eau bout-elle à 70 °C ?", r: "P_sat(343 K) ≈ 31 kPa : c'est l'ordre de grandeur de la pression au sommet de l'Everest." },
    { q: "Pourquoi l'eau liquide ne peut-elle pas exister durablement à la surface de Mars ?", r: "La pression (environ 600 Pa) est voisine de celle du point triple (611,657 Pa) : sous cette pression, la glace se sublime ; l'eau n'est stable qu'à l'état solide ou gazeux." },
    { q: "Pourquoi les UV-C sont-ils dangereux pour les êtres vivants, et pourquoi n'atteignent-ils pas le sol ?", r: "L'ADN absorbe fortement vers 260 nm, ce qui provoque des lésions et des mutations. L'ozone stratosphérique les absorbe presque totalement (bande de Hartley, maximum vers 255 nm)." },
  ],
  vigilance: [
    "Les teneurs anciennes en dioxygène sont très incertaines : les bandes sont des fourchettes indicatives tirées de synthèses, pas des mesures.",
    "La courbe de diversité biologique (Sepkoski) n'est pas tracée faute de données chiffrées fiables vérifiées ; seules les cinq grandes extinctions sont placées.",
    "Le spectre d'absorption de l'ADN n'est pas tracé (données tabulées non vérifiées) ; seul son maximum vers 260 nm est indiqué.",
    "Le calcul UV ne tient compte que de l'ozone (pas de la diffusion de Rayleigh) ; les pourcentages transmis sont calculés sur une grille de 2 nm, à éclairement uniforme dans chaque bande.",
  ],
  sources: [
    "Commission internationale de stratigraphie, charte chronostratigraphique internationale (v2024/12).",
    "IAPWS, Revised Supplementary Release on Saturation Properties of Ordinary Water Substance (2011) et Revised Release on the Pressure along the Melting and Sublimation Curves (2011).",
    "Brion et al. 1998, section efficace de l'ozone à 295 K, via l'atlas spectral MPI-Mainz (Keller-Rudek et al. 2013, <em>Earth Syst. Sci. Data</em> 5, 365).",
    "ASTM G173-03, spectres solaires de référence (copie pvlib-python).",
    "Ampleur des extinctions (espèces marines) : Stanley 2016, <em>PNAS</em> 113, E6325 (doi:10.1073/pnas.1613094113).",
    "OMS, bandes UV (UV-A 315-400 nm, UV-B 280-315 nm, UV-C 100-280 nm).",
    "Lyons et al. 2014, <em>Nature</em> 506, 307 ; Beerling et Berner 2000, <em>PNAS</em> 97, 12428 ; synthèses Wikipédia « Great Oxidation Event », « Geological history of oxygen » et « Extinction event » (consultées le 4 décembre 2026).",
  ],
} satisfies Fiche;

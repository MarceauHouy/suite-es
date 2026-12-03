import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Le spectre du rayonnement émis par la surface d'une étoile, modélisé par un spectre de corps noir, ne dépend que de sa température de surface.",
    "Loi de Wien : la longueur d'onde d'émission maximale est inversement proportionnelle à la température absolue, λ<sub>max</sub> = b / T avec b = 2,898 × 10<sup>−3</sup> m·K.",
    "Utiliser la loi de Wien pour estimer la température de surface d'une étoile (ou d'un corps) à partir de son spectre, et inversement.",
    "Un corps à température ambiante (Terre, corps humain) émet dans l'infrarouge, vers 10 µm ; la puissance émise par unité de surface augmente avec la température (loi de Stefan-Boltzmann P = σT<sup>4</sup>, en prolongement).",
  ],
  prerequis: ["Ondes électromagnétiques, longueur d'onde, domaines UV / visible / IR (400–800 nm pour le visible).", "Température absolue en kelvin : T(K) = θ(°C) + 273,15."],
  deroule: [
    { duree: "5 min", etape: "Préréglage « Lampe à incandescence » : faire décrire la courbe (un maximum, une montée raide côté UV, une longue traîne côté IR). Où se trouve l'essentiel de l'énergie ? (dans l'infrarouge)." },
    { duree: "7 min", etape: "Faire varier T au curseur : relever λ<sub>max</sub> pour 3 ou 4 températures, constater que λ<sub>max</sub> diminue quand T augmente et que λ<sub>max</sub> × T reste constant (loi de Wien). Observer la pastille de couleur." },
    { duree: "6 min", etape: "Préréglage « Soleil » : λ<sub>max</sub> ≈ 500 nm, dans le visible. Mémoriser le spectre, puis passer au « Corps humain » et à la « Terre » : axe logarithmique et option « Normaliser » pour comparer les formes. Les corps à température ambiante émettent vers 10 µm." },
    { duree: "5 min", etape: "Lecture de P = σT<sup>4</sup> : comparer la puissance surfacique du Soleil et de la Terre (rapport ≈ 1,6 × 10<sup>5</sup>). Lien avec le bilan radiatif terrestre (2.2)." },
    { duree: "5 min", etape: "Encart « couleur des étoiles » : estimer la température de Bételgeuse et de Sirius ; questions de synthèse." },
  ],
  questions: [
    { q: "Le spectre du Soleil présente un maximum vers λ<sub>max</sub> ≈ 500 nm. En déduire la température de sa surface.", r: "T = b / λ<sub>max</sub> = 2,898 × 10<sup>−3</sup> / 500 × 10<sup>−9</sup> ≈ 5 800 K (valeur de référence : 5 772 K)." },
    { q: "Calculer λ<sub>max</sub> pour le corps humain (T ≈ 310 K). Dans quel domaine se situe-t-elle ? Quelle application en découle ?", r: "λ<sub>max</sub> = 2,898 × 10<sup>−3</sup> / 310 ≈ 9,3 × 10<sup>−6</sup> m = 9,3 µm : infrarouge. Les caméras thermiques détectent ce rayonnement pour « voir » les corps chauds dans le noir." },
    { q: "Une étoile paraît bleutée, une autre rougeâtre. Laquelle est la plus chaude ? Justifier.", r: "L'étoile bleutée : son maximum d'émission est à plus courte longueur d'onde, or λ<sub>max</sub> est inversement proportionnelle à T (loi de Wien)." },
    { q: "Pourquoi une lampe à incandescence (≈ 2 800 K) est-elle peu efficace pour éclairer ?", r: "λ<sub>max</sub> ≈ 1,0 µm est dans l'infrarouge : la plus grande partie de la puissance rayonnée n'est pas visible et chauffe l'environnement." },
    { q: "Si la température d'un corps double, par combien est multipliée la puissance qu'il émet par unité de surface ?", r: "P = σT<sup>4</sup> : elle est multipliée par 2<sup>4</sup> = 16. Et λ<sub>max</sub> est divisée par 2." },
  ],
  vigilance: [
    "Le corps noir est un <em>modèle</em> : les courbes affichées sont calculées (loi de Planck), pas mesurées. Le spectre réel du Soleil présente des raies d'absorption et, au sol, des bandes d'absorption atmosphériques ; un filament de tungstène ou la peau ne sont pas des corps noirs parfaits.",
    "La forme de la courbe dépend de la variable choisie : le maximum en longueur d'onde (≈ 500 nm pour le Soleil) n'est pas le maximum en fréquence. Toujours raisonner en longueur d'onde, comme le programme.",
    "La température s'exprime en kelvin dans les lois de Wien et de Stefan-Boltzmann. Erreur fréquente : utiliser des °C.",
    "La couleur de la pastille est une approximation (fonctions colorimétriques CIE 1931 et écran sRGB), sans la luminosité ; les noms de couleur sont indicatifs. Le Soleil est blanc vu de l'espace : il ne paraît jaune qu'à travers l'atmosphère.",
    "La loi de Stefan-Boltzmann est proposée en prolongement : le programme de Première se limite à dire que la puissance émise augmente avec la température. Le programme fixe le visible à 400–800 nm (d'autres sources donnent 380–780 nm).",
  ],
  sources: [
    "Constantes : CODATA 2018 (h, c, k<sub>B</sub> exactes ; σ = 5,670 374 419 × 10<sup>−8</sup> W·m<sup>−2</sup>·K<sup>−4</sup> ; b = 2,897 771 955 × 10<sup>−3</sup> m·K), via <code>core/constants.ts</code>.",
    "Température effective du Soleil : 5 772 K (résolution UAI 2015 B3).",
    "Bételgeuse ≈ 3 600 K (Joyce et al., 2020, ApJ ; les estimations vont de 3 500 à 3 800 K) ; Sirius A ≈ 9 900 K (Adelman 2004 : 9 940 K ; Davis et al. 2011 : 9 845 K).",
    "Fonctions colorimétriques : ajustement analytique de Wyman, Sloan & Shirley (2013), « Simple Analytic Approximations to the CIE XYZ Color Matching Functions », JCGT 2(2) ; matrice XYZ → sRGB (IEC 61966-2-1).",
    "Programme d'enseignement scientifique de Première générale, thème 2 « Le Soleil, notre source d'énergie », 2.1 « Le rayonnement solaire » (BO spécial n° 1 du 22 janvier 2019).",
  ],
} satisfies Fiche;

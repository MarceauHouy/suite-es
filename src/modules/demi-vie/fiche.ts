import type { Fiche } from "../../core/fiche";

export default {
  notions: [
    "1.1 — La radioactivité naturelle : certains noyaux sont instables et se désintègrent spontanément.",
    "1.1 — La désintégration d'un noyau radioactif est un phénomène <em>aléatoire</em> : l'instant de désintégration d'un noyau donné est imprévisible.",
    "1.1 — La demi-vie T est la durée au bout de laquelle la moitié des noyaux initialement présents s'est désintégrée ; l'évolution d'un grand nombre de noyaux est prévisible : il reste N<sub>0</sub>/2<sup>n</sup> noyaux après n demi-vies.",
    "1.1 — Capacités : utiliser une représentation graphique pour déterminer une demi-vie ; utiliser une simulation (programme, tableur) pour illustrer le caractère aléatoire de la désintégration.",
    "3.2 — L'histoire de l'âge de la Terre : la décroissance radioactive fournit des chronomètres (radiochronologie). Prolongement : choisir le radionucléide selon l'ordre de grandeur de l'âge (carbone 14 jusqu'à ~50 000 ans pour les restes d'organismes, potassium-argon pour les roches volcaniques).",
  ],
  prerequis: ["Structure de l'atome : noyau, protons, neutrons, isotopes.", "Lecture d'un graphique ; puissances de 2."],
  deroule: [
    { duree: "5 min", etape: "Mode Simulation, N<sub>0</sub> = 100, sans modèle : lancer l'animation, regarder la grille. Question : « peut-on prévoir quel noyau va se désintégrer au pas suivant ? »" },
    { duree: "5 min", etape: "Lire sur la courbe la date où il reste N<sub>0</sub>/2, puis N<sub>0</sub>/4 (curseur de lecture, repères). Comparer à T. Afficher le modèle N<sub>0</sub>·2<sup>−t/T</sup>." },
    { duree: "7 min", etape: "« Ajouter 10 tirages » avec N<sub>0</sub> = 10, puis 100, puis 10 000 : observer la dispersion (lecture « min – max ») et la moyenne qui rejoint le modèle. Conclure : hasard individuel, régularité collective." },
    { duree: "8 min", etape: "Mode Datation, carbone 14 : choisir Ötzi, lire l'âge ; montrer la limite des 50 000 ans. Puis potassium-argon : les îles d'Hawaï vieillissent vers le nord-ouest ; expliquer pourquoi seule une fraction (~10,7 %) du ⁴⁰K donne de l'⁴⁰Ar." },
    { duree: "3 min", etape: "Synthèse : définition de la demi-vie, N<sub>0</sub>/2<sup>n</sup>, choix de la méthode de datation selon l'ordre de grandeur de l'âge." },
  ],
  questions: [
    {
      q: "Un échantillon contient 80 000 noyaux de demi-vie 10 s. Combien en reste-t-il au bout de 30 s ? Peut-on dire lesquels ?",
      r: "30 s = 3 demi-vies : il en reste en moyenne 80 000/2<sup>3</sup> = 10 000. On ne peut pas savoir lesquels : la désintégration de chaque noyau est aléatoire ; seul le nombre (pour un grand nombre de noyaux) est prévisible.",
    },
    {
      q: "Pourquoi deux tirages avec N<sub>0</sub> = 10 donnent-ils des courbes très différentes, alors qu'avec N<sub>0</sub> = 10 000 elles se superposent presque ?",
      r: "Chaque noyau se désintègre au hasard. Sur un petit nombre, les fluctuations sont relativement grandes (de l'ordre de 1/√N : environ 30 % pour 10 noyaux, 1 % pour 10 000). La loi N<sub>0</sub>·2<sup>−t/T</sup> décrit le comportement d'un grand nombre de noyaux.",
    },
    {
      q: "Un os contient 25 % du rapport ¹⁴C/¹²C d'un organisme vivant. Quel est son âge (T = 5 730 ans) ?",
      r: "25 % = 1/4 = 1/2<sup>2</sup> : deux demi-vies, soit 2 × 5 730 = 11 460 ans (t = T·log<sub>2</sub>(100/25)).",
    },
    {
      q: "Peut-on dater un fossile de dinosaure (−70 millions d'années) au carbone 14 ? Quelle méthode utiliser ?",
      r: "Non : 70 millions d'années ≈ 12 000 demi-vies du ¹⁴C ; il n'en reste rien de mesurable (au-delà de ~50 000 ans, moins de 0,24 %). On date plutôt les roches volcaniques encadrant les couches à fossiles par une méthode à longue demi-vie, comme le potassium-argon (T ≈ 1,25 milliard d'années).",
    },
    {
      q: "Une lave d'Hawaï contient 3,04 × 10<sup>−4</sup> atome d'⁴⁰Ar pour un atome de ⁴⁰K. Sachant que 10,72 % des désintégrations du ⁴⁰K donnent de l'⁴⁰Ar, calculer son âge.",
      r: "t = (T/ln 2)·ln(1 + (Ar/K)/0,1072) = (1,248 × 10<sup>9</sup>/0,693)·ln(1 + 0,002 84) ≈ 5,1 × 10<sup>6</sup> ans : c'est l'âge de l'île de Kauai. Sans le facteur 0,1072, on trouverait un âge environ 9 fois trop petit.",
    },
  ],
  vigilance: [
    "La simulation tire au hasard noyau par noyau (N<sub>0</sub> ≤ 400, grille affichée) ou, au-delà, le nombre de désintégrations de chaque pas selon la loi binomiale B(N, p) : les deux procédés sont équivalents.",
    "Un pas Δt grand devant T rend la courbe simulée grossière, mais la probabilité p = 1 − 2<sup>−Δt/T</sup> reste exacte : la moyenne suit toujours le modèle aux instants de pas.",
    "La « demi-vie lue » sur un seul tirage fluctue autour de T ; elle n'est fiable que pour un grand nombre de noyaux. Ne pas en déduire que T varie.",
    "Carbone 14 : le modèle suppose un rapport ¹⁴C/¹²C atmosphérique constant. En réalité, les laboratoires <em>calibrent</em> les âges (courbe IntCal20) : les âges des exemples sont des âges publiés, et le rapport affiché est celui que donnerait le modèle simplifié, pas une mesure.",
    "Potassium-argon : on suppose qu'il n'y avait pas d'argon dans la roche à sa solidification et qu'aucun argon ne s'est échappé depuis. Le module utilise f = 10,72 % et T = 1,248 × 10<sup>9</sup> ans (données NNDC) ; les géochronologues utilisent traditionnellement les constantes de Steiger et Jäger (1977), avec f ≈ 10,48 % : les âges diffèrent alors d'environ 2 %.",
    "Ne pas confondre demi-vie et « durée de vie » : après 2T, il ne reste pas zéro noyau mais un quart.",
  ],
  sources: [
    "Demi-vies : ¹⁴C 5 730 ans (valeur de Cambridge) ; ⁴⁰K 1,248 × 10<sup>9</sup> ans et rapport d'embranchement capture électronique 10,72 % / β<sup>−</sup> 89,28 % — NNDC, Brookhaven National Laboratory (base NuDat).",
    "Steiger R. H. &amp; Jäger E. (1977), <em>Earth and Planetary Science Letters</em> 36, 359–362 (constantes de désintégration en géochronologie).",
    "Ötzi : Bonani G. et al. (1994), <em>Radiocarbon</em> 36, 247–250. Manuscrits de la mer Morte : Bonani G. et al. (1992), <em>Radiocarbon</em> 34, 843–849 ; Jull A. J. T. et al. (1995), <em>Radiocarbon</em> 37, 11–19. Grotte Chauvet : Quiles A. et al. (2016), <em>PNAS</em> 113, 4670–4675.",
    "Îles d'Hawaï : Clague D. A. &amp; Dalrymple G. B. (1987), USGS Professional Paper 1350, ch. 1 ; tableau des âges K-Ar repris par SOEST, université d'Hawaï.",
    "Olduvai : Leakey L. S. B., Evernden J. F. &amp; Curtis G. H. (1961), <em>Nature</em> 191, 478–479 ; Walter R. C. et al. (1991), <em>Nature</em> 354, 145–149.",
    "Programme d'enseignement scientifique de Première, BO spécial n° 1 du 22 janvier 2019 (thème 1 « Une longue histoire de la matière »).",
  ],
} satisfies Fiche;

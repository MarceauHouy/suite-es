import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Des planètes en orbite autour d'autres étoiles que le Soleil (exoplanètes) sont détectées depuis 1995 ; plus de 6 000 sont confirmées.",
    "Principales méthodes de détection (transits, vitesses radiales, imagerie directe, microlentille) et biais qu'elles introduisent dans le catalogue.",
    "La présence d'eau liquide en surface dépend notamment du flux reçu de l'étoile : S/S<sub>Terre</sub> = (L/L☉)/(a/ua)². Zone d'habitabilité d'une étoile.",
    "Être dans la zone d'habitabilité est une condition nécessaire mais non suffisante pour l'habitabilité (masse, atmosphère, surface…).",
    "Capacités : exploiter une base de données réelle ; choisir une représentation graphique adaptée (échelle logarithmique) ; calculer un flux reçu ; discuter un biais d'observation.",
  ],
  prerequis: ["États de l'eau en fonction de la température et de la pression.", "Puissance rayonnée par le Soleil, décroissance du flux en 1/d² (module Bilan Terre)."],
  deroule: [
    { duree: "5 min", etape: "Onglet Nuage de points, rayon en fonction de la période : situer la Terre et Jupiter. Pourquoi l'échelle logarithmique ? Cliquer sur quelques planètes (fiche)." },
    { duree: "8 min", etape: "Onglet Biais de détection : chaque méthode occupe sa région du graphique masse – période. Expliquer le principe des transits et des vitesses radiales et en déduire leurs biais. La rareté apparente des « Terres » est-elle réelle ?" },
    { duree: "10 min", etape: "Onglet Zone d'habitabilité : calculer à la main le flux reçu par TRAPPIST-1 e, comparer au module. Pourquoi la zone est-elle bien plus proche pour une étoile froide ? Lire la liste des planètes dans la zone." },
    { duree: "5 min", etape: "Débat : « dans la zone ≠ habitable ». Repérer dans la liste des planètes probablement gazeuses (rayon &gt; 2 rayons terrestres) et les rayons calculés (*)." },
  ],
  questions: [
    { q: "L'étoile TRAPPIST-1 a une luminosité de 5,5 × 10<sup>−4</sup> L☉. La planète e orbite à 0,0293 ua. Calculer le flux qu'elle reçoit par rapport à la Terre.", r: "S/S<sub>Terre</sub> = 5,5 × 10<sup>−4</sup> / 0,0293² ≈ 0,64 : elle reçoit environ les deux tiers du flux terrestre, ce qui la place dans la zone d'habitabilité." },
    { q: "Une planète orbite à 2 ua d'une étoile identique au Soleil. Quel flux reçoit-elle ? Est-elle dans la zone d'habitabilité ?", r: "S = 1/2² = 0,25 fois le flux terrestre. Le bord externe (effet de serre maximal) est à 0,356 pour une étoile comme le Soleil : 0,25 &lt; 0,356, la planète est trop loin." },
    { q: "Pourquoi la méthode des transits détecte-t-elle surtout des planètes proches de leur étoile ?", r: "Le transit n'est visible que si l'orbite est vue presque par la tranche, ce qui est d'autant plus probable que la planète est proche de l'étoile ; et une période courte donne de nombreux transits pendant la durée d'observation." },
    { q: "Proxima b a une masse minimale de 1,05 masse terrestre et reçoit 0,64 fois le flux terrestre. Peut-on affirmer qu'elle est habitable ?", r: "Non : elle est dans la zone d'habitabilité, mais on ne connaît ni sa masse exacte (seulement M sin i), ni son rayon (pas de transit), ni son atmosphère. Son étoile, une naine rouge, émet de violentes éruptions." },
  ],
  vigilance: [
    "Extrait d'environ 21 % du catalogue (tirage reproductible) : les comptages du module ne sont pas ceux de l'archive complète (tableau de l'onglet Biais).",
    "Une partie des valeurs de PSCompPars est calculée par l'archive : rayons déduits de la masse (signalés), masses minimales M sin i pour les vitesses radiales, températures d'équilibre calculées avec une hypothèse d'albédo.",
    "Les bornes de Kopparapu et al. (2014) supposent une planète de type terrestre (1 masse terrestre, atmosphère d'eau, de CO₂ et de diazote). Elles changent avec la masse de la planète et ne sont valables que pour 2 600 K ≤ T<sub>eff</sub> ≤ 7 200 K.",
    "Planètes du Système solaire : T<sub>eff</sub> du Soleil 5 772 K ; leur flux est calculé avec L = 1 L☉ et leur demi-grand axe.",
  ],
  sources: [
    "NASA Exoplanet Archive, Planetary Systems Composite Parameters (PSCompPars), extrait du 4 décembre 2026, doi:10.26133/NEA13.",
    "R. K. Kopparapu et al., « Habitable Zones around Main-sequence Stars: Dependence on Planetary Mass », <em>ApJ Letters</em> 787, L29 (2014), tableau 1 (arXiv:1404.5292).",
    "J. F. Kasting, D. P. Whitmire, R. T. Reynolds, « Habitable Zones around Main Sequence Stars », <em>Icarus</em> 101, 108 (1993).",
    "Planètes du Système solaire : NASA, <em>Planetary Fact Sheet – Ratio to Earth Values</em> (nssdc.gsfc.nasa.gov).",
  ],
} satisfies Fiche;

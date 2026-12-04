import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "La croissance d'une population peut être modélisée par une suite arithmétique (accroissement constant) ou géométrique (taux constant, modèle de Malthus).",
    "Temps de doublement d'une suite géométrique : T₂ = ln 2 / ln(1 + r) ≈ 70 / (r en %).",
    "Un modèle est ajusté sur une période, puis confronté aux données postérieures : sa validité est limitée dans le temps.",
    "Thèse de Malthus : population géométrique, ressources arithmétiques ; confrontation avec l'évolution réelle de la production alimentaire.",
    "Les projections démographiques (ONU) reposent sur des hypothèses de fécondité, de mortalité et de migration.",
  ],
  prerequis: ["Suites arithmétiques et géométriques, pourcentages d'évolution, lecture d'un graphique (échelle logarithmique)."],
  deroule: [
    { duree: "8 min", etape: "Monde 1950-1980, modèle de Malthus en régression automatique : lire r et T₂ ; prolonger jusqu'en 2023 et mesurer l'écart avec la population observée (environ 10,4 Md prévus contre 8,1 observés)." },
    { duree: "7 min", etape: "Ajuster sur 1990-2023 : r diminue. Comparer avec la projection de l'ONU en 2100. Essayer le modèle de Verhulst aux curseurs." },
    { duree: "5 min", etape: "Comparer France (INSEE, croissance lente, quasi linéaire), Nigeria (croissance rapide) et Japon (décroissance depuis 2010)." },
    { duree: "10 min", etape: "Onglet Malthus : population contre céréales, puis céréales par habitant. Discuter la validité de la thèse de Malthus et ses limites (répartition, usages)." },
  ],
  questions: [
    { q: "Une population croît de 2 % par an. En combien de temps double-t-elle ? Comparer avec la règle de 70.", r: "T₂ = ln 2 / ln 1,02 ≈ 35,0 ans ; règle de 70 : 35 ans." },
    { q: "La population mondiale était de 2,5 milliards en 1950 et de 8,1 milliards en 2023. Calculer le taux de croissance annuel moyen.", r: "r = (8,1/2,5)^(1/73) − 1 ≈ 1,6 % par an." },
    { q: "Pourquoi le modèle de Malthus ajusté sur 1950-1980 surestime-t-il la population de 2023 ?", r: "Le taux de croissance mondial a atteint un maximum (environ 2 % par an) dans les années 1960, puis a diminué avec la baisse de la fécondité (transition démographique) : le taux n'est pas constant." },
    { q: "Les céréales ont-elles crû de façon arithmétique depuis 1961 ? Que devient la production par habitant ?", r: "La production a crû plus vite que la population (révolution verte) ; la production par habitant est passée d'environ 285 kg à environ 385 kg par an. La thèse de Malthus n'est pas vérifiée à l'échelle mondiale sur cette période." },
  ],
  vigilance: [
    "Les données ONU (1er juillet) et INSEE (1er janvier) n'ont pas la même date de référence ni le même champ géographique (la série INSEE « France » inclut Mayotte depuis 2014).",
    "Les dernières années INSEE sont provisoires ; les estimations anciennes de la population mondiale (HYDE) sont très incertaines.",
    "Le modèle de Verhulst n'est pas ajusté automatiquement : r et K se règlent aux curseurs.",
    "La régression géométrique est faite sur ln u (moindres carrés), ce qui donne plus de poids relatif aux petites valeurs.",
  ],
  sources: [
    "Nations unies, World Population Prospects 2024 (estimations et variante moyenne), via Our World in Data, téléchargé le 4 décembre 2026.",
    "HYDE 3.3 et Gapminder, compilation Our World in Data « Population » (monde avant 1950).",
    "INSEE, Bilan démographique 2024 (14 janvier 2025), population au 1er janvier, France et France métropolitaine.",
    "FAOSTAT, production de céréales (item 1717), monde, via Our World in Data, téléchargé le 4 décembre 2026.",
    "T. R. Malthus, <em>An Essay on the Principle of Population</em>, 1798.",
  ],
} satisfies Fiche;

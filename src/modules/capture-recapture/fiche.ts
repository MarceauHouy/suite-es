import type { Fiche } from "../../core/fiche";

export default {
  notions: [
    "Estimer l'effectif d'une population à partir d'échantillons : méthode de capture-marquage-recapture, fondée sur le calcul d'une quatrième proportionnelle (R/C ≈ M/N, d'où N̂ = M·C/R).",
    "Fluctuation d'échantillonnage : deux expériences identiques donnent des estimations différentes.",
    "Intervalle de confiance au niveau de confiance de 95 % d'une proportion, avec la formule du programme [f − 1/√n ; f + 1/√n], et son interprétation : environ 95 % des intervalles construits ainsi contiennent la vraie valeur.",
    "Influence de la taille des échantillons (M et C) sur la précision de l'estimation.",
    "Validité d'un modèle : hypothèses de la méthode et biais lorsqu'elles ne sont pas respectées.",
  ],
  prerequis: ["Proportion, quatrième proportionnelle.", "Notion d'échantillon prélevé au hasard."],
  deroule: [
    { duree: "3 min", etape: "Problème : combien de poissons dans l'étang ? On ne peut pas tous les compter. N est caché (graine commune notée au tableau)." },
    { duree: "7 min", etape: "Onglet <em>Expérience guidée</em> : capture de M = 100 poissons, marquage, relâcher, recapture de C = 100 et comptage de R. Les élèves calculent N̂ par quatrième proportionnelle, puis comparent avec Chapman." },
    { duree: "5 min", etape: "Chaque groupe refait la recapture (ou change de graine en mode « N choisi ») : les estimations diffèrent. Calcul de l'intervalle de confiance du programme sur la proportion de marqués, puis encadrement de N." },
    { duree: "7 min", etape: "Onglet <em>Répéter l'expérience</em> : 100 puis 1 000 répétitions, histogramme et moyenne des estimations ; on révèle N et on lit la proportion d'intervalles qui le contiennent. Onglet <em>Effort d'échantillonnage</em> : effet de M et C sur la précision." },
    { duree: "5 min", etape: "Hypothèses : choisir « Marqués plus méfiants » ou « Perte de marques » et observer le biais (moyenne nettement supérieure au vrai N). Discussion sur les précautions de terrain." },
  ],
  questions: [
    {
      q: "On marque M = 100 poissons, puis on en recapture C = 100, dont R = 20 marqués. Estimez N par la méthode de Lincoln-Petersen en justifiant par une proportionnalité.",
      r: "On suppose que la proportion de marqués est la même dans l'échantillon et dans la population : R/C = M/N, soit 20/100 = 100/N, d'où N ≈ 100 × 100 / 20 = 500 poissons. (Estimateur de Chapman : 101 × 101 / 21 − 1 ≈ 485.)",
    },
    {
      q: "Avec les mêmes données, donnez l'intervalle de confiance à 95 % de la proportion p de marqués avec la formule du programme, puis encadrez N.",
      r: "f = 20/100 = 0,2 et n = 100, donc 1/√n = 0,1 : p ∈ [0,1 ; 0,3]. Comme N = M/p, N ∈ [100/0,3 ; 100/0,1] ≈ [333 ; 1 000]. L'encadrement est large : l'estimation 500 est peu précise.",
    },
    {
      q: "Deux groupes font la même expérience sur le même étang et n'obtiennent pas la même estimation. L'un d'eux s'est-il trompé ?",
      r: "Non. Les individus capturés sont tirés au hasard, donc R varie d'un échantillon à l'autre : c'est la fluctuation d'échantillonnage. Chaque estimation est une valeur possible ; l'intervalle de confiance traduit cette incertitude.",
    },
    {
      q: "Sur 1 000 répétitions, quelle proportion des intervalles de confiance à 95 % contient le vrai N ? Que signifie « au niveau de confiance de 95 % » ?",
      r: "Environ 95 %. Cela ne veut pas dire que N a 95 % de chances d'être dans <em>un</em> intervalle donné, mais que la méthode fournit des intervalles qui contiennent N dans environ 95 % des expériences. Avec peu de marqués recapturés (R inférieur à 10 environ), l'intervalle « normal » en contient nettement moins.",
    },
    {
      q: "Si les poissons marqués deviennent méfiants et évitent le filet, l'effectif est-il surestimé ou sous-estimé ? Pourquoi ?",
      r: "Les marqués sont sous-représentés dans la recapture : R est trop petit, donc N̂ = M·C/R est trop grand. L'effectif est surestimé. Même conclusion si des marques se perdent.",
    },
  ],
  vigilance: [
    "L'estimation repose sur des hypothèses (population fermée, marquage sans effet sur la survie et la recapture, remélange homogène, marques conservées) qui ne sont qu'approchées sur le terrain : d'où le double marquage et des captures rapprochées dans le temps.",
    "Lincoln-Petersen surestime N quand R est petit et devient impossible si R = 0 ; l'estimateur de Chapman corrige presque entièrement ce biais (Chapman 1951 : il est sans biais dès que M + C ≥ N).",
    "L'intervalle « normal » N̂ ± 1,96·√Var repose sur une approximation par une loi normale : il est symétrique alors que la loi de N̂ est dissymétrique, et contient nettement moins de 95 % des fois le vrai N quand R est petit (environ 85 % pour R ≈ 9 dans la simulation). Les intervalles construits sur la proportion (Wilson, formule du programme) sont dissymétriques autour de N̂ et se comportent mieux.",
    "La formule du programme [f − 1/√n ; f + 1/√n] est prévue pour de grands échantillons ; si f ≤ 1/√n, la borne basse de p est nulle ou négative et la borne haute de N est infinie. Elle néglige le tirage sans remise, ce qui la rend prudente (intervalle plus large) quand C est une part importante de N.",
    "Dans la simulation, le filet tire les individus au hasard dans tout l'étang : le remélange homogène est toujours respecté ; le balayage du filet n'est qu'une illustration. Avec « Population ouverte », la méthode estime plutôt l'effectif au moment de la recapture ; biais et couverture sont calculés par rapport au N initial.",
    "Les répétitions et le graphique d'effort renseignent indirectement sur N : s'il doit rester secret, ne les montrer qu'après l'estimation par les élèves.",
  ],
  sources: [
    "Petersen C. G. J. (1896), « The yearly immigration of young plaice into the Limfjord from the German Sea », <em>Report of the Danish Biological Station</em> 6 ; Lincoln F. C. (1930), <em>Calculating waterfowl abundance on the basis of banding returns</em>, USDA Circular 118.",
    "Chapman D. G. (1951), « Some properties of the hypergeometric distribution with applications to zoological sample censuses », <em>University of California Publications in Statistics</em> 1, p. 131-160.",
    "Variance de l'estimateur de Chapman (M+1)(C+1)(M−R)(C−R)/((R+1)²(R+2)), attribuée à Seber (1970) ; voir Seber G. A. F., <em>The Estimation of Animal Abundance and Related Parameters</em>, Griffin, et Krebs C. J., <em>Ecological Methodology</em>, chap. 2 (zoology.ubc.ca/~krebs).",
    "Eduscol (janvier 2020), ressource « Sous-thème 3-1 : estimation d'un effectif par échantillonnage » (intervalle de confiance [f − 1/√n ; f + 1/√n]) ; Eduscol (mai 2020), « Méthode de capture-marquage-recapture » (principes fondamentaux de la méthode, d'après Seber et Felton 1981).",
    "Intervalle de Wilson pour une proportion : Wilson E. B. (1927), <em>Journal of the American Statistical Association</em> 22, p. 209-212. Valeurs du module : simulation (tirages sans remise, loi hypergéométrique), pas de données de terrain.",
  ],
} satisfies Fiche;

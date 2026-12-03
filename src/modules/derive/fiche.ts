import type { Fiche } from "../../core/fiche";

export default {
  notions: [
    "Modèle de Hardy-Weinberg : dans une population de grand effectif, sans mutation, migration ni sélection, avec unions au hasard, les fréquences des allèles restent stables et les génotypes sont en proportions p², 2pq, q².",
    "Écarts au modèle expliqués par les forces évolutives : <strong>dérive génétique</strong> (hasard de l'échantillonnage des gamètes) et <strong>sélection naturelle</strong>.",
    "La dérive est d'autant plus rapide que l'effectif est petit ; elle conduit à la fixation ou à la perte des allèles et à une baisse de la diversité génétique (hétérozygotie).",
    "Effet fondateur et goulot d'étranglement : une réduction, même brève, de l'effectif fait perdre de la diversité.",
    "Capacités : calculer des fréquences génotypiques à partir des fréquences alléliques ; utiliser une simulation pour étudier l'effet de la taille de la population ; distinguer modèle, simulation et observation.",
  ],
  prerequis: [
    "Allèle, génotype, homozygote, hétérozygote ; méiose et fécondation.",
    "Fréquence, probabilité ; loi des grands nombres (en lien avec les mathématiques).",
  ],
  deroule: [
    { duree: "5 min", etape: "Cocher « Population infinie », s = 0, p₀ = 0,3 : la fréquence de A reste égale à 0,3 et les génotypes sont exactement en proportions p², 2pq, q². Faire calculer ces proportions (question 1) avant de les lire sur le graphique." },
    { duree: "7 min", etape: "Décocher « Population infinie » : 20 populations, p₀ = 0,5, 200 générations. Comparer N = 10, N = 100 et N = 1 000 (question 2). Lire le graphique de fixation et celui de l'hétérozygotie, comparé à la courbe théorique." },
    { duree: "5 min", etape: "100 populations, N = 20, p₀ = 0,2, 1 000 générations. Dans le tableau « Simulation et théorie », comparer la proportion de populations où A est fixé à p₀ (question 3). Changer de graine pour voir varier le résultat dans son intervalle de confiance." },
    { duree: "5 min", etape: "Dérive contre sélection : s = 0,01, codominance, p₀ = 0,1, 100 populations, 1 000 générations ; comparer N = 20 et N = 2 000 (question 4)." },
    { duree: "3 min", etape: "Goulot (N = 10 pendant 5 générations) ou effet fondateur (5 fondateurs) : observer la chute de l'hétérozygotie (question 5). Bilan ; pour aller plus loin, ouvrir EvoLab complet." },
  ],
  questions: [
    {
      q: "Une population de 1 000 individus est à l'équilibre de Hardy-Weinberg avec une fréquence p = 0,3 pour l'allèle A. Combien d'individus de chaque génotype attend-on ?",
      r: "p² = 0,09, 2pq = 2 × 0,3 × 0,7 = 0,42, q² = 0,49 (et 0,09 + 0,42 + 0,49 = 1) : environ 90 AA, 420 Aa et 490 aa.",
    },
    {
      q: "Avec 20 populations neutres partant de p₀ = 0,5, comparez l'évolution de la fréquence de A pour N = 10 et pour N = 1 000. Comment l'expliquer ?",
      r: "Avec N = 10, les fréquences varient fortement d'une génération à l'autre et A est fixé ou perdu en quelques dizaines de générations dans la plupart des populations. Avec N = 1 000, les fréquences restent proches de 0,5. À chaque génération, les 2N copies du gène sont tirées au hasard : plus l'échantillon est petit, plus l'écart dû au hasard est grand (la variance de p augmente d'environ p₀q₀/(2N) par génération au début). C'est la dérive génétique.",
    },
    {
      q: "Sans sélection, avec p₀ = 0,2, dans quelle proportion des populations l'allèle A finit-il par se fixer ? Pourquoi ?",
      r: "Dans environ 20 % des populations, soit une proportion égale à p₀ : la dérive ne favorise aucun allèle (en moyenne, la fréquence de A reste égale à p₀), et à la fin chaque population a soit fixé A, soit fixé a. La valeur observée fluctue autour de 0,2 (voir l'intervalle de confiance).",
    },
    {
      q: "Un allèle A avantageux (s = 0,01, codominance) part de p₀ = 0,1. Se fixe-t-il toujours ? Comparez N = 20 et N = 2 000.",
      r: "Non. Selon la formule de Kimura, la probabilité de fixation vaut environ 0,12 pour N = 20 (presque comme un allèle neutre : 0,1) et environ 0,98 pour N = 2 000. Dans une petite population, la dérive l'emporte sur une sélection faible et un allèle avantageux peut disparaître ; dans une grande population, la sélection l'emporte.",
    },
    {
      q: "Une population de 1 000 individus passe par un goulot de 10 individus pendant 5 générations. De combien l'hétérozygotie attendue diminue-t-elle pendant le goulot ?",
      r: "Chaque génération multiplie l'hétérozygotie attendue par (1 − 1/(2N)). Pendant le goulot : (1 − 1/20)⁵ = 0,95⁵ ≈ 0,77, soit une perte d'environ 23 % en 5 générations, contre (1 − 1/2 000)⁵ ≈ 0,998 sans goulot. La diversité perdue ne revient pas quand l'effectif remonte (sans mutation ni migration).",
    },
  ],
  vigilance: [
    "Ce sont des <em>simulations</em> : deux tirages ne donnent pas le même résultat. Les valeurs « théorie » sont des calculs (espérances ou approximations), à comparer aux moyennes de nombreuses populations, avec leur intervalle de confiance.",
    "Le modèle de Hardy-Weinberg suppose une population infinie. Dans une population finie, les génotypes restent proches de p², 2pq, q² à chaque génération, mais les fréquences alléliques dérivent.",
    "Hypothèses du modèle de Wright-Fisher : générations séparées, unions au hasard, pas de mutation ni de migration, N constant (sauf goulot). N est ici l'effectif efficace : dans une population réelle, il est souvent bien inférieur au nombre d'individus recensés.",
    "« Codominance » (h = 0,5) signifie ici que la valeur sélective des hétérozygotes est intermédiaire (effet additif) ; s s'applique aux homozygotes AA (w = 1 + s).",
    "La probabilité de fixation de Kimura et les temps moyens de Kimura et Ohta sont des approximations (diffusion) valables pour N constant. Le temps moyen observé ne porte que sur les populations déjà fixées : il est sous-estimé si la durée est trop courte.",
    "Effet fondateur : la génération 0 est un tirage au sort de n individus de la population source ; la population compte ensuite N individus.",
    "EvoLab complet (plusieurs allèles, mutation, migration, statistiques) n'existe qu'en version en ligne et en anglais.",
  ],
  sources: [
    "Moteur : portage en TypeScript du modèle wf_locus (version 1.0.0) d'EvoLab, evolab/engine/evolab/models/wf_locus.py ; valeurs de référence des tests recalculées avec l'implémentation Python d'EvoLab.",
    "Hardy G. H. (1908) Mendelian proportions in a mixed population. <em>Science</em> 28 : 49–50. Weinberg W. (1908) Über den Nachweis der Vererbung beim Menschen.",
    "Wright S. (1931) Evolution in Mendelian populations. <em>Genetics</em> 16 : 97–159.",
    "Kimura M. (1962) On the probability of fixation of mutant genes in a population. <em>Genetics</em> 47 : 713–719.",
    "Kimura M., Ohta T. (1969) The average number of generations until fixation of a mutant gene in a finite population. <em>Genetics</em> 61 : 763–771.",
    "Nei M., Maruyama T., Chakraborty R. (1975) The bottleneck effect and genetic variability in populations. <em>Evolution</em> 29 : 1–10.",
    "Programme d'enseignement scientifique de terminale générale, thème 3 « Une histoire du vivant », 3.1 La biodiversité et son évolution (BO spécial n° 8 du 25 juillet 2019).",
  ],
} satisfies Fiche;

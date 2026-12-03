import type { Fiche } from "../../core/fiche";

export default {
  notions: [
    "<strong>Automatismes – évolutions et variations</strong> : appliquer un taux d'évolution pour calculer une valeur finale ou initiale ; calculer un taux d'évolution et l'exprimer en pourcentage ; taux équivalent à plusieurs évolutions successives ; taux réciproque ; calculs de pourcentages et de proportions (automatismes de seconde à entretenir).",
    "<strong>Phénomènes d'évolution</strong> : taux d'évolution moyen correspondant à n évolutions successives ; modèles linéaire, quadratique et exponentiel ; reconnaître un phénomène de croissance linéaire ou exponentielle et savoir le modéliser.",
    "<strong>Analyse de l'information chiffrée</strong> : nuage de points, ajustement affine, point moyen, interpolation et extrapolation (plusieurs ajustements possibles, aucune connaissance théorique attendue sur les moindres carrés).",
    "<strong>Phénomènes aléatoires</strong> : simuler une succession de tirages aléatoires indépendants (tirages avec remise dans une urne) pour poursuivre l'approche vulgarisée de la loi des grands nombres ; distinguer le modèle probabiliste et la situation réelle ; jeux simples (pile ou face, « croix ou pile » de d'Alembert, problème du grand-duc de Toscane).",
    "Fluctuation d'échantillonnage et intervalle p ± 1/√n : réinvestissement du programme de <em>seconde</em> ; l'intervalle à 95 % p ± 1,96√(p(1−p)/n) et la prise de décision sont des prolongements, hors capacités attendues.",
  ],
  prerequis: [
    "Fréquence, probabilité d'un évènement, équiprobabilité (collège et seconde).",
    "Pourcentage d'une quantité, proportion ; fonctions affines (seconde).",
  ],
  deroule: [
    { duree: "5 min", etape: "Onglet <em>Automatismes</em>, mode « Au tableau » : 3 ou 4 questions flash (taux, coefficient multiplicateur, évolutions successives), correction au clic. Noter la graine pour redonner la série plus tard." },
    { duree: "7 min", etape: "Onglet <em>Simulations aléatoires</em> : lancer une pièce 1 fois, 10 fois, 100 fois, puis 10 000 fois avec 3 séries. Faire constater que les séries diffèrent au début puis se rapprochent de la droite « probabilité ». Passer à « Naissance » : comparer les deux modèles, la loi de probabilité est un <em>choix</em>." },
    { duree: "8 min", etape: "Onglet <em>Fluctuation</em> : 1 000 échantillons de taille 100 avec p = 0,5. Lire la proportion d'échantillons dans l'intervalle. Multiplier n par 4 : la demi-largeur est divisée par 2. Activité « Prise de décision » : pièces A et B, puis l'exemple des naissances." },
    { duree: "8 min", etape: "Onglet <em>Ajusteur</em> : jeu « Ressort » (modèle linéaire, point moyen, interpolation), puis « Chute » (le linéaire a un bon R² mais des résidus en U : le quadratique s'impose), puis « Bactéries » en échelle logarithmique. Prévoir une valeur loin des mesures et discuter l'extrapolation." },
  ],
  questions: [
    { q: "Un prix augmente de 20 %, puis baisse de 20 %. Revient-il à sa valeur initiale ?", r: "Non : CM global = 1,2 × 0,8 = 0,96, soit une baisse de 4 %. Les taux ne s'additionnent pas, ce sont les coefficients multiplicateurs qui se multiplient." },
    { q: "Après une hausse de 25 %, quelle baisse ramène à la valeur de départ ?", r: "CM' = 1 / 1,25 = 0,8, donc une baisse de 20 % (et non de 25 %)." },
    { q: "Sur 60 lancers d'un dé, on obtient 14 fois le 6. Le dé est-il truqué ?", r: "On ne peut pas conclure : f ≈ 0,233 et p = 1/6 ≈ 0,167 ; avec n = 60, l'intervalle p ± 1/√n ≈ [0,038 ; 0,296] contient f. L'écart est compatible avec la fluctuation d'échantillonnage. Il faudrait beaucoup plus de lancers." },
    { q: "Sur 10 000 naissances, on compte 5 120 garçons. Le modèle « garçon avec la probabilité 1/2 » est-il acceptable ?", r: "f = 0,512 ; l'intervalle 0,5 ± 1/√10 000 = [0,49 ; 0,51] ne contient pas f : on rejette ce modèle au seuil de 5 %. (Exemple fictif, mais proche des données démographiques : environ 105 garçons pour 100 filles.)" },
    { q: "Pour la chute d'un objet, le modèle linéaire donne R² ≈ 0,93. Est-ce un bon modèle ?", r: "Non : les résidus forment un U (positifs, puis négatifs, puis positifs). Le modèle quadratique (d = ½·g·t²) a des résidus petits et répartis au hasard. Un R² élevé ne suffit pas à valider un modèle." },
  ],
  vigilance: [
    "La probabilité est une hypothèse du modèle, la fréquence une observation : ne pas dire que la fréquence « devient égale » à la probabilité ; elle s'en rapproche avec une grande probabilité.",
    "Le hasard n'a pas de mémoire : après une série de « Pile », « Face » n'est pas plus probable (le montrer avec les derniers résultats affichés).",
    "Prise de décision : ne pas rejeter l'hypothèse ne prouve pas qu'elle est vraie ; la rejeter comporte un risque d'environ 5 % de se tromper. Les intervalles supposent n ≥ 30, np ≥ 5 et n(1 − p) ≥ 5.",
    "Les jeux de données de l'ajusteur sont <strong>fictifs</strong> : générés à partir d'un modèle (loi de Hooke, chute libre, loi de Newton du refroidissement, croissance bactérienne) avec un petit bruit. Pour le café, c'est l'écart à la température ambiante qui suit un modèle exponentiel.",
    "R² est calculé sur y (et non sur ln y pour le modèle exponentiel) ; il ne suffit pas pour choisir un modèle : regarder les résidus et le sens physique. L'extrapolation est toujours risquée.",
    "Tolérance du vérificateur : une demi-unité du rang d'arrondi demandé (ex. ± 0,05 pour un arrondi à 0,1). Le symbole % et la virgule sont acceptés dans la saisie.",
    "Alignement sur le programme 2026 à faire vérifier : le texte a été lu dans une reproduction annotée (académie de Bordeaux), le site du BO n'étant pas accessible lors du développement.",
  ],
  sources: [
    "Programme de mathématiques intégré à l'enseignement scientifique de première générale, arrêté du 26 février 2026, BO n° 14 du 2 avril 2026 (NOR MENE2602916A) ; texte consulté via la reproduction de l'académie de Bordeaux (ent2d.ac-bordeaux.fr, juin 2026).",
    "Programme de mathématiques de seconde générale et technologique (BO spécial n° 1 du 22 janvier 2019) : échantillonnage, intervalle p ± 1/√n.",
    "Rapport de masculinité à la naissance : environ 105 garçons pour 100 filles (INSEE, statistiques de l'état civil) ; valeur arrondie utilisée comme modèle.",
    "Problème du grand-duc de Toscane (Galilée) : P(somme 9) = 25/216 et P(somme 10) = 27/216 avec trois dés, par dénombrement des 216 issues.",
    "Intensité de la pesanteur g = 9,81 m·s⁻² (valeur usuelle au lycée).",
  ],
} satisfies Fiche;

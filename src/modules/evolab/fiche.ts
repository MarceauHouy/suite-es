import type { Fiche } from "../../core/fiche";

export default {
  notions: [
    "La fréquence des allèles d'une population change sous l'effet de la sélection naturelle, de la dérive génétique, des mutations et des migrations.",
    "Le modèle de Hardy-Weinberg : en l'absence de forces évolutives (population infinie, pas de sélection, de mutation ni de migration, unions au hasard), les fréquences des allèles et des génotypes restent stables.",
    "La dérive génétique est d'autant plus forte que la population est petite ; elle peut conduire à la fixation ou à la perte d'un allèle.",
    "Un écart au modèle signale l'action d'une force évolutive ; l'évolution est une grille de lecture (Terminale, 3.2).",
  ],
  prerequis: ["Gène, allèle, génotype, fréquence.", "Avoir utilisé le module Dérive & Hardy-Weinberg (conseillé)."],
  deroule: [
    { duree: "3 min", etape: "Démarrer EvoLab (connexion nécessaire la première fois). Menu <em>Library</em> : ouvrir l'expérience 16 « Drift versus selection »." },
    { duree: "5 min", etape: "Lire l'objectif et la question de l'expérience (en anglais : les traduire ensemble). Repérer les groupes (témoin neutre, groupe avec sélection) et le nombre de réplicats." },
    { duree: "8 min", etape: "Lancer la simulation. Observer les trajectoires des réplicats et la courbe théorique. Changer la taille de population <em>en cours de route</em> et observer." },
    { duree: "7 min", etape: "Onglet d'analyse : comparer la proportion de fixation dans les deux groupes. Discuter : la différence est-elle due au hasard ? (intervalles de confiance)." },
    { duree: "5 min", etape: "Bilan oral : dans quelles conditions la sélection l'emporte-t-elle sur la dérive ? Lien avec les populations réelles de petite taille (espèces menacées)." },
  ],
  questions: [
    { q: "Pourquoi EvoLab simule-t-il plusieurs « réplicats » d'une même population ?", r: "La dérive est aléatoire : deux populations identiques n'évoluent pas de la même façon. Répéter l'expérience permet de distinguer ce qui relève du hasard (variabilité entre réplicats) de l'effet d'un facteur (différence entre groupes)." },
    { q: "Dans une population de 20 individus et une autre de 2 000, où un allèle neutre a-t-il le plus de chances d'être fixé ou perdu en 100 générations ? Pourquoi ?", r: "Dans la population de 20 individus : chaque génération est un petit échantillon des gènes de la précédente, les écarts dus au hasard y sont relativement plus grands (la variance de la fréquence augmente comme 1/(2N))." },
    { q: "Un allèle avantageux (s = 0,01) peut-il disparaître ?", r: "Oui, surtout s'il est rare ou si la population est petite : la dérive peut l'éliminer avant que la sélection n'agisse. La probabilité de fixation (formule de Kimura) est supérieure à celle d'un allèle neutre, mais inférieure à 1." },
    { q: "Qu'est-ce qui distingue, dans EvoLab, une valeur « observée », une « estimation » et une « théorie » ?", r: "Observée : mesurée dans la simulation. Estimation : calculée à partir des observations avec une incertitude (intervalle de confiance). Théorie : prédiction d'un modèle mathématique, valable sous ses hypothèses." },
  ],
  vigilance: [
    "Interface et guides en anglais : prévoir un lexique (allele frequency, fixation, replicate, fitness, drift).",
    "Premier démarrage : ≈ 36 Mo à télécharger ; à faire avant la séance sur chaque poste (ensuite EvoLab fonctionne hors connexion).",
    "Non disponible dans la version hors ligne en fichier unique : utiliser alors le module Dérive & Hardy-Weinberg.",
    "Les guides d'EvoLab ne contiennent volontairement aucune conclusion pré-écrite : c'est à la classe de conclure à partir des résultats.",
  ],
  sources: [
    "EvoLab 0.1.0, <a href=\"https://github.com/MarceauHouy/evolab\">github.com/MarceauHouy/evolab</a> (MIT / CC BY 4.0) : modèles, validation et références dans docs/MODELS.md et docs/VALIDATION.md.",
    "Kimura M. (1962) On the probability of fixation of mutant genes in a population. Genetics 47:713–719.",
    "Hartl D. L., Clark A. G. (2007) Principles of Population Genetics, 4e éd. Sinauer.",
  ],
} satisfies Fiche;

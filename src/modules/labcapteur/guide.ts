import type { Guide } from "../../core/guide";

export default {
  objectif: "acquérir des mesures (micro, carte Arduino ou micro:bit, saisie), les représenter, choisir un modèle et donner un résultat avec son incertitude.",
  etapes: [
    "Onglet <strong>Mesures</strong> : choisissez la source (saisie / fichier, micro ou carte USB), puis cliquez sur <strong>▶ Démarrer l'acquisition</strong>.",
    "Exemple au micro : mesurez le niveau sonore pendant que la classe parle, puis se tait. Exportez les mesures en CSV pour un tableur.",
    "Onglet <strong>Modélisation</strong> : essayez plusieurs modèles (proportionnel, affine, exponentiel…) et comparez le R² et les résidus. Choisissez celui qui a un sens physique.",
    "Onglet <strong>Statistiques</strong> : saisissez 10 mesures d'une même grandeur et écrivez le résultat avec son incertitude-type.",
  ],
  lexique: [
    { mot: "Acquisition", def: "enregistrement automatique de mesures au cours du temps." },
    { mot: "Modèle", def: "fonction mathématique choisie pour décrire les mesures." },
    { mot: "R²", def: "indique si la courbe passe près des points (proche de 1 : très près) ; il ne suffit pas pour choisir un modèle." },
    { mot: "Résidu", def: "écart entre une mesure et le modèle ; des résidus en forme de U signalent un mauvais modèle." },
    { mot: "Incertitude-type", def: "estimation de la dispersion du résultat : la valeur vraie est probablement proche, pas forcément égale." },
  ],
} satisfies Guide;

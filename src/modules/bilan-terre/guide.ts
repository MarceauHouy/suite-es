import type { Guide } from "../../core/guide";

export default {
  objectif: "comprendre le bilan d'énergie de la Terre : ce qu'elle reçoit du Soleil, ce qu'elle renvoie (albédo) et le rôle de l'effet de serre.",
  etapes: [
    "Cliquez sur le préréglage <strong>Terre sans atmosphère</strong> et lisez la température d'équilibre. Est-elle proche des 15 °C mesurés ?",
    "Effet de serre ε à 0, faites varier l'<strong>albédo α</strong> : observez sur le schéma les flèches « réfléchi » et « absorbé par le sol ». Que se passe-t-il si la Terre devient plus blanche (glace, nuages) ?",
    "Augmentez l'<strong>effet de serre ε</strong> jusqu'au préréglage <strong>Terre actuelle</strong>. D'où vient l'énergie reçue par le sol ? Vérifiez dans le tableau que chaque bilan est équilibré.",
    "Essayez le préréglage <strong>Terre englacée</strong> : expliquez pourquoi la glace entretient le froid.",
  ],
  lexique: [
    { mot: "Albédo α", def: "part de la lumière solaire renvoyée vers l'espace : 0 = tout est absorbé, 1 = tout est réfléchi." },
    { mot: "Effet de serre", def: "l'atmosphère absorbe une partie du rayonnement infrarouge émis par le sol et en renvoie une partie vers lui." },
    { mot: "Équilibre", def: "la Terre émet autant d'énergie qu'elle en absorbe : sa température ne change plus." },
    { mot: "W/m²", def: "puissance (énergie par seconde) reçue ou émise par mètre carré." },
  ],
} satisfies Guide;

import type { Guide } from "../../core/guide";

export default {
  objectif: "estimer la taille d'une population par capture, marquage et recapture, avec un intervalle de confiance, et comprendre pourquoi les estimations varient.",
  etapes: [
    "Onglet <strong>Expérience guidée</strong> : cliquez sur <strong>① Capturer et marquer M individus</strong>, puis sur <strong>② Recapturer C individus</strong>. Comptez R, les poissons marqués repris.",
    "Calculez vous-même N ≈ M × C / R (la proportion de marqués est la même dans le filet et dans l'étang), puis comparez à l'estimation affichée.",
    "Cliquez sur <strong>Nouvelle expérience</strong> : obtenez-vous la même estimation ? Cochez « Révéler N » pour comparer au vrai nombre.",
    "Onglet <strong>Répéter l'expérience</strong> : 100 puis 1 000 répétitions. Quelle part des intervalles contient le vrai N ?",
    "Choisissez une hypothèse non respectée (marqués plus méfiants, perte de marques) : l'estimation devient-elle trop grande ou trop petite ?",
  ],
  lexique: [
    { mot: "Effectif N", def: "nombre total de poissons de l'étang : c'est l'inconnue." },
    { mot: "Estimation N̂", def: "valeur approchée de N calculée à partir des captures." },
    { mot: "Lincoln-Petersen, Chapman", def: "deux formules d'estimation ; celle de Chapman marche même si aucun marqué n'est repris." },
    { mot: "Intervalle de confiance à 95 %", def: "fourchette qui contient le vrai N dans environ 95 % des expériences." },
    { mot: "Graine du hasard", def: "nombre qui fixe le tirage au hasard : même graine et mêmes réglages = même résultat. Pratique pour que toute la classe retrouve la même expérience." },
  ],
} satisfies Guide;

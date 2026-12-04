import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Démarche de projet expérimental et numérique : choisir un capteur, acquérir des mesures, les traiter et les interpréter.",
    "Acquisition automatique de données par un microcontrôleur (Arduino, micro:bit) ou par le micro de l'ordinateur ; fréquence d'échantillonnage des mesures.",
    "Représentation graphique, choix d'un modèle (proportionnel, affine, polynomial, exponentiel), coefficient de détermination et résidus.",
    "Mesures répétées : moyenne, écart-type expérimental, incertitude-type u = s/√n ; écriture d'un résultat de mesure.",
    "Capacités : programmer une acquisition simple ; exporter et importer des données (CSV) ; confronter un modèle à des mesures.",
  ],
  prerequis: ["Notions de base de programmation (Python ou blocs).", "Notion de fonction affine, de proportionnalité."],
  deroule: [
    { duree: "5 min", etape: "Présenter les trois sources (saisie, micro, carte). Démonstration au micro : niveau sonore pendant que la classe parle puis se tait ; exporter le CSV." },
    { duree: "10 min", etape: "Par groupes : brancher une carte (programme d'exemple), régler le format des lignes, lancer une acquisition (température d'une main posée sur le capteur, lumière…)." },
    { duree: "8 min", etape: "Onglet Modélisation : essayer plusieurs modèles, comparer R² et résidus ; justifier le choix par la physique." },
    { duree: "7 min", etape: "Onglet Statistiques : 10 mesures répétées d'une même grandeur (période d'un pendule au chronomètre, saisies dans le tableau) ; écrire le résultat avec son incertitude-type." },
  ],
  questions: [
    { q: "On mesure 5 fois la période d'un pendule : 1,42 s ; 1,45 s ; 1,40 s ; 1,44 s ; 1,43 s. Donner le résultat avec son incertitude-type.", r: "Moyenne 1,428 s ; s ≈ 0,019 s ; u = s/√5 ≈ 0,009 s. Résultat : T = 1,428 s avec u = 0,009 s (ou T = 1,43 s, u = 0,01 s)." },
    { q: "Un modèle affine donne R² = 0,998 mais les résidus dessinent une parabole. Que faut-il en conclure ?", r: "Le modèle affine n'est pas adapté : les écarts ne sont pas aléatoires. Essayer un modèle quadratique ou chercher la loi physique attendue." },
    { q: "Une carte envoie la ligne « 3,4 ». Comment le module la lit-il ? Comment envoyer la valeur décimale trois virgule quatre ?", r: "Comme deux valeurs, 3 et 4. Pour envoyer 3,4 : écrire « 3.4 » (point décimal), ou utiliser le séparateur « ; » (« 1;3,4 »)." },
    { q: "Le micro indique −20 dBFS. Peut-on dire que le niveau sonore est de −20 dB ?", r: "Non : le dBFS est mesuré par rapport à la pleine échelle du convertisseur du micro, sans étalonnage. Il permet de comparer des mesures faites avec le même matériel et les mêmes réglages, pas de donner un niveau en dB." },
  ],
  vigilance: [
    "Le port série (API Web Serial) ne fonctionne que dans Chrome ou Edge sur ordinateur, et pas depuis un fichier ouvert directement (file://) dans tous les cas ; le micro peut aussi être refusé en file:// : utiliser la version en ligne ou l'import CSV.",
    "Le navigateur désactive le traitement automatique du micro (annulation d'écho, contrôle de gain) quand il le peut ; certains ordinateurs l'imposent malgré tout, ce qui fausse les niveaux.",
    "Les mesures restent dans le navigateur de l'ordinateur utilisé (stockage local) : penser à exporter en CSV.",
    "Intervalle de mesure : le minuteur du navigateur n'est pas précis à la milliseconde ; pour des phénomènes rapides, faire horodater les mesures par la carte (format x;y).",
  ],
  sources: [
    "Formats et programmes d'exemple : documentation Arduino (Serial.print) et MicroPython pour micro:bit.",
    "Incertitude-type de type A : <em>Guide pour l'expression de l'incertitude de mesure</em> (GUM, JCGM 100:2008).",
  ],
} satisfies Fiche;

import type { Fiche } from "../../core/fiche";

export default {
  notions: [
    "4.1 Le son, phénomène vibratoire : un son pur est associé à un signal sinusoïdal ; un son composé est la superposition de signaux sinusoïdaux de fréquences f₀ (fondamentale) et n·f₀ (harmoniques).",
    "La <strong>hauteur</strong> d'un son est liée à la fréquence de sa fondamentale ; le <strong>timbre</strong> est lié aux amplitudes relatives des harmoniques (spectre).",
    "Capacités : utiliser un logiciel pour visualiser le signal et le spectre d'un son ; mesurer une période sur un oscillogramme et en déduire la fréquence (f = 1/T).",
    "4.2 La musique ou l'art de faire entendre les nombres : octave (rapport 2), quinte (rapport 3/2), construction de la gamme pythagoricienne par quintes successives, non-fermeture du cycle des quintes (comma), gamme tempérée (rapport 2<sup>1/12</sup>).",
    "Capacités : calculer les fréquences des notes d'une gamme pythagoricienne et d'une gamme tempérée ; comparer des intervalles (en cents).",
  ],
  prerequis: ["Fréquence et période d'un phénomène périodique.", "Puissances et logarithme de base 2 (ou calculatrice)."],
  deroule: [
    { duree: "5 min", etape: "Générateur, son pur la3 (440 Hz), volume bas. Mesurer T sur l'oscillogramme (base de temps 1 ms/div), calculer f = 1/T et comparer à l'affichage. Faire varier f₀ : la hauteur change." },
    { duree: "7 min", etape: "Choisir carré, dent de scie puis « clarinette » à la même fondamentale : même période, même hauteur, formes et spectres différents. Comparer les colonnes « amplitude mesurée » et « amplitude réglée » ; relier spectre et timbre." },
    { duree: "5 min", etape: "Micro (ou fichier audio si le micro est indisponible) : voix, diapason, instrument. Figer, repérer f₀, les harmoniques n·f₀ et la note la plus proche ; exporter PNG/CSV pour le compte rendu." },
    { duree: "8 min", etape: "Onglet Gammes : octave = rapport 2 ; construire quelques notes pythagoriciennes par quintes (3/2, 9/8, 27/16…) et les comparer au tableau ; écouter la quinte et la tierce tempérées puis pures ; conclure sur le comma et le tempérament égal." },
  ],
  questions: [
    { q: "Sur l'oscillogramme d'un son pur, 5 périodes occupent 11,4 ms. Quelle est sa fréquence ? Quelle note est-ce ?", r: "T = 11,4 / 5 = 2,28 ms, donc f = 1/T ≈ 439 Hz : c'est le la3 (440 Hz), à quelques cents près." },
    { q: "Un signal carré a une fondamentale de 220 Hz. Quelles raies attend-on dans son spectre et avec quelles amplitudes relatives ?", r: "Seulement les harmoniques impaires : 220, 660, 1 100, 1 540 Hz… d'amplitudes relatives 1, 1/3, 1/5, 1/7 (série de Fourier du créneau)." },
    { q: "Deux sons ont la même période mais des spectres différents. Qu'est-ce qui les distingue à l'écoute ?", r: "Ils ont la même hauteur (même fondamentale) mais un timbre différent, car les amplitudes relatives de leurs harmoniques diffèrent." },
    { q: "Calculer la fréquence d'une quinte pure au-dessus de la3, puis de la quinte tempérée. Quel est l'écart en cents ?", r: "Quinte pure : 440 × 3/2 = 660 Hz ; quinte tempérée : 440 × 2<sup>7/12</sup> ≈ 659,26 Hz. Écart : 1200 × log₂(660/659,26) ≈ 1,96 cent, à peine perceptible." },
    { q: "Pourquoi le cycle des quintes de Pythagore ne se referme-t-il pas ?", r: "12 quintes donnent le rapport (3/2)<sup>12</sup> ≈ 129,75 alors que 7 octaves donnent 2<sup>7</sup> = 128 : il reste un écart de rapport ≈ 1,0136 (le comma pythagoricien, ≈ 23,5 cents). La gamme tempérée répartit cet écart en raccourcissant chaque quinte de 1,96 cent." },
  ],
  vigilance: [
    "Notation des octaves : en France, la3 = 440 Hz et do3 = 261,63 Hz (« do central ») ; la notation anglo-saxonne appelle ces notes A4 et C4.",
    "Le spectre est calculé par transformée de Fourier sur une fenêtre de 16 384 échantillons (≈ 0,34 s, fenêtre de Blackman) : les raies ont une largeur non nulle et le niveau en dB est relatif à la pleine échelle de la carte son, ce n'est pas un niveau sonore en dB SPL.",
    "Avec le micro, les amplitudes mesurées dépendent aussi du micro, de la pièce et du traitement de l'appareil : comparer les spectres de deux sons, pas leurs valeurs absolues. Le signal de l'oscilloscope est en unité arbitraire.",
    "Les profils « flûte » et « clarinette » sont des modèles simplifiés et indicatifs, pas des mesures d'instruments réels ; seuls carré et dent de scie ont des amplitudes théoriques exactes (1/n).",
    "Le générateur supprime les harmoniques au-delà de la moitié de la fréquence d'échantillonnage (environ 22 à 24 kHz) ; au-delà de 5 kHz environ, la plupart des oreilles perçoivent mal les harmoniques élevés.",
    "Le repérage de f₀ utilise l'autocorrélation : il trouve la période du signal même quand la raie f₀ est absente (« fondamentale absente »), comme notre perception de la hauteur. Sur un son non périodique (bruit, consonne), aucune fondamentale n'est affichée.",
    "Le micro n'est accessible que sur une page sécurisée (https ou localhost) et après autorisation ; dans le fichier hors ligne (file://), certains navigateurs le bloquent : utiliser le générateur ou un fichier audio.",
  ],
  sources: [
    "Programme d'enseignement scientifique de Première, thème 4 « Son et musique, porteurs d'information » (BO spécial n° 1 du 22 janvier 2019).",
    "Fréquence de référence la3 = 440 Hz : norme ISO 16:1975 ; gamme tempérée f = 440 × 2<sup>(n−69)/12</sup>.",
    "Gamme pythagoricienne : rapports (3/2)<sup>q</sup> ramenés dans l'octave ; comma pythagoricien 3<sup>12</sup>/2<sup>19</sup> ≈ 1,013 64 (23,46 cents).",
    "Séries de Fourier : créneau = (4/π) Σ sin(n·ωt)/n (n impair) ; dent de scie = (2/π) Σ sin(n·ωt)/n (au signe près).",
    "Web Audio API, W3C : AnalyserNode (FFT, fenêtre de Blackman), OscillatorNode et PeriodicWave.",
    "P. McLeod et G. Wyvill, « A smarter way to find pitch », Proceedings of the International Computer Music Conference, 2005 (autocorrélation normalisée).",
  ],
} satisfies Fiche;

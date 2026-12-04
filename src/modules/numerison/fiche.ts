import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Pour numériser un son, on procède à la discrétisation du signal analogique (échantillonnage) et à la numérisation de chaque échantillon sur un nombre fini de bits (quantification).",
    "Plus la fréquence d'échantillonnage f<sub>e</sub> est élevée et plus la quantification est fine (n bits, soit 2<sup>n</sup> niveaux), plus la numérisation est fidèle, mais plus la taille du fichier est grande.",
    "Taille d'un fichier audio non compressé : f<sub>e</sub> × n × nombre de voies × durée (en bits) ; débit binaire : f<sub>e</sub> × n × nombre de voies (en bit/s).",
    "La compression réduit la taille des fichiers ; elle peut se faire avec perte (MP3) ou sans perte (FLAC). Le taux de compression est le rapport des tailles compressée et d'origine.",
    "En prolongement : critère de Shannon-Nyquist (f<sub>e</sub> > 2 f<sub>max</sub>) et repliement d'une fréquence trop élevée vers |f − k·f<sub>e</sub>|.",
  ],
  prerequis: ["Son, fréquence, période (thème 4.1).", "Puissances de 2 ; bit et octet."],
  deroule: [
    { duree: "5 min", etape: "Sinus pur à 1 000 Hz, f<sub>e</sub> = 8 kHz, n = 3 bits : décrire les trois courbes (signal, échantillons, signal quantifié en escalier). Compter les 8 niveaux gris. Écouter A puis B (volume bas)." },
    { duree: "6 min", etape: "Augmenter n de 1 à 8 bits : le pas q = 2/2<sup>n</sup> diminue, l'erreur reste toujours entre −q/2 et +q/2 (graphique du bas). À l'écoute, le souffle de quantification disparaît." },
    { duree: "6 min", etape: "Garder f = 1 000 Hz et baisser f<sub>e</sub> : tant que f<sub>e</sub> > 2 000 Hz le signal est bien décrit. Puis f = 5 000 Hz avec f<sub>e</sub> = 8 kHz : la courbe en pointillés et l'écoute révèlent une fréquence apparente de 3 000 Hz (repliement)." },
    { duree: "8 min", etape: "Onglet « Taille et compression » : retrouver 1 411,2 kbit/s pour le CD (44 100 Hz, 16 bits, stéréo), puis la taille d'une minute (≈ 10,6 Mo). Comparer avec FLAC et MP3 dans le tableau, définir le taux de compression et compter les morceaux de 3 min dans 1 Go." },
    { duree: "5 min", etape: "Questions de synthèse ; éventuellement, importer un morceau et le dégrader (8 kHz, 4 bits)." },
  ],
  questions: [
    { q: "Calculer le débit binaire d'un son de qualité CD (44,1 kHz, 16 bits, stéréo), puis la taille d'un morceau de 3 min en Mo.", r: "Débit = 44 100 × 16 × 2 = 1 411 200 bit/s ≈ 1 411 kbit/s. Taille = 1 411 200 × 180 = 254 016 000 bits = 31 752 000 octets ≈ 31,8 Mo." },
    { q: "Un convertisseur code chaque échantillon sur 8 bits. Combien de niveaux distincts peut-il produire ? Et sur 16 bits ?", r: "2<sup>8</sup> = 256 niveaux ; 2<sup>16</sup> = 65 536 niveaux." },
    { q: "Un MP3 a un débit de 128 kbit/s. Calculer son taux de compression par rapport au CD. Peut-on retrouver le son d'origine ?", r: "128 / 1 411,2 ≈ 0,091, soit environ 9 % (fichier environ 11 fois plus petit). Non : la compression MP3 est avec perte, les informations supprimées sont définitivement perdues." },
    { q: "Pourquoi le téléphone peut-il échantillonner à 8 kHz alors que le CD utilise 44,1 kHz ?", r: "D'après le critère de Shannon-Nyquist, f<sub>e</sub> doit dépasser le double de la plus haute fréquence à transmettre. La voix au téléphone est limitée à environ 3,4 kHz (8 kHz suffit) ; le CD doit restituer tout le domaine audible, jusqu'à environ 20 kHz (44,1 kHz > 2 × 20 kHz)." },
    { q: "Un son de 5 000 Hz est échantillonné à 8 000 Hz. Quelle fréquence entend-on à la restitution ?", r: "5 000 Hz > f<sub>e</sub>/2 = 4 000 Hz : il y a repliement. Fréquence apparente |5 000 − 1 × 8 000| = 3 000 Hz." },
  ],
  vigilance: [
    "Les signaux sont normalisés : la pleine échelle du convertisseur va de −1 à +1 en unité arbitraire (u.a.) ; elle correspondrait en réalité à une tension.",
    "Le module quantifie en remplaçant chaque échantillon par le centre de l'intervalle qui le contient (erreur ≤ q/2) ; d'autres conventions existent (niveaux incluant 0, troncature), sans changer le nombre de niveaux 2<sup>n</sup>.",
    "Distinguer bit et octet, et préfixes décimaux (1 Mo = 10<sup>6</sup> o) et binaires (1 Mio = 1 024<sup>2</sup> o) : les écarts entre manuels viennent souvent de là.",
    "Le débit FLAC du tableau (55 % du CD) est un ordre de grandeur : le taux de compression sans perte dépend fortement du morceau (environ 50 à 70 %).",
    "L'écoute du son numérisé est jouée par la carte son de l'ordinateur, elle-même numérique (44,1 ou 48 kHz) : le maintien d'ordre zéro et le filtre de lissage simulent un convertisseur, ils n'en reproduisent pas tous les défauts. Garder un volume bas.",
  ],
  sources: [
    "Format du CD audio (44,1 kHz, 16 bits, 2 voies) : norme IEC 60908 (« Red Book »).",
    "Critère d'échantillonnage : C. E. Shannon, « Communication in the presence of noise », Proc. IRE 37 (1949), p. 10–21.",
    "Compression FLAC : ordre de grandeur de 50 à 70 % de la taille d'origine selon la musique (article « FLAC », Wikipédia, et retours d'utilisateurs sur hydrogenaudio.org) ; spécification du format : RFC 9639 (2024).",
    "MP3 : ISO/IEC 11172-3 (MPEG-1 Audio Layer III), débits normalisés dont 128 et 320 kbit/s.",
    "Préfixes binaires (Kio, Mio) : norme IEC 80000-13.",
    "Programme d'enseignement scientifique de Première générale, thème 4 « Son et musique, porteurs d'information », 4.3 « Le son, une information à coder » (BO spécial n° 1 du 22 janvier 2019).",
  ],
} satisfies Fiche;

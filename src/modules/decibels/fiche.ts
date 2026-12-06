import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Intensité sonore I (W·m<sup>−2</sup>) et niveau d'intensité sonore L = 10·log(I/I<sub>0</sub>), I<sub>0</sub> = 10<sup>−12</sup> W·m<sup>−2</sup> ; échelle logarithmique.",
    "Les intensités de sources incohérentes s'additionnent, pas les niveaux ; atténuation avec la distance.",
    "Domaine audible (environ 20 Hz – 20 kHz), seuil d'audibilité dépendant de la fréquence, seuil de douleur.",
    "Risques auditifs : le danger dépend du niveau et de la durée d'exposition ; protections individuelles ; perte auditive liée à l'âge (presbyacousie) et au bruit.",
    "Capacités : calculer un niveau à partir d'une intensité et inversement ; utiliser la fonction logarithme décimal ; évaluer une dose d'exposition.",
  ],
  prerequis: ["Puissances de 10 ; fonction logarithme décimal (définition et propriété log(ab) = log a + log b)."],
  deroule: [
    { duree: "7 min", etape: "Onglet Échelle : faire varier L de 10 en 10 dB et observer I. Pourquoi une échelle logarithmique ? Placer des sons du quotidien." },
    { duree: "6 min", etape: "Addition : prévoir le niveau de deux sources de 80 dB (réponse fréquente : 160 dB), puis vérifier. Démontrer +3 dB avec log 2 ≈ 0,30. Distance : −6 dB par doublement." },
    { duree: "8 min", etape: "Onglet Durée d'exposition : décrire sa journée sonore (baladeur, cantine, concert). Calculer la durée admissible à 95 dB(A) à la main (8 h / 2<sup>5</sup> = 15 min). Lire les valeurs du Code du travail et la limite des concerts." },
    { duree: "4 min", etape: "Onglet Protections : quel gain apporte un bouchon en mousse à 105 dB(A) ?" },
    { duree: "5 min", etape: "Onglet Audiogramme : lire la courbe du seuil ; faire varier l'âge. Faire écouter un son aigu (12 – 16 kHz) à volume faible : qui l'entend ? (Prévenir, volume bas, arrêter vite.)" },
  ],
  questions: [
    { q: "Quel est le niveau sonore correspondant à une intensité de 10<sup>−5</sup> W·m<sup>−2</sup> ?", r: "L = 10·log(10<sup>−5</sup> / 10<sup>−12</sup>) = 10 × 7 = 70 dB." },
    { q: "Une machine produit 85 dB. Quel niveau produisent deux machines identiques ? Quatre ?", r: "Deux : 85 + 10·log 2 ≈ 88 dB. Quatre : 85 + 10·log 4 ≈ 91 dB." },
    { q: "Pendant combien de temps peut-on écouter de la musique à 98 dB(A) sans dépasser la dose journalière ?", r: "98 − 80 = 18 dB = 6 × 3 dB : durée = 8 h / 2<sup>6</sup> = 0,125 h = 7,5 min." },
    { q: "Un concert est à 102 dB(A). Un bouchon en mousse apporte un affaiblissement de 25 dB. Quel est le niveau perçu et la durée admissible ?", r: "Environ 77 dB(A) : en dessous de 80 dB(A), la durée admissible dépasse 8 h (≈ 16 h selon la règle des 3 dB)." },
    { q: "Pourquoi les personnes âgées entendent-elles souvent mal les voix aiguës ou les consonnes « s », « f » ?", r: "La presbyacousie élève surtout le seuil d'audition dans les aigus (au-dessus de 2 kHz), là où se trouvent les composantes de ces consonnes." },
  ],
  vigilance: [
    "La dose 100 % correspond à 8 h à 80 dB(A), valeur d'action inférieure du Code du travail (protections mises à disposition) ; la valeur d'action supérieure est 85 dB(A) et la valeur limite 87 dB(A) (en tenant compte des protections).",
    "Les niveaux réglementaires sont pondérés A (dB(A)) pour tenir compte de la sensibilité de l'oreille ; le module ne fait pas de différence entre dB et dB(A) pour les calculs.",
    "La règle « +3 dB ⇒ durée ÷ 2 » est une règle d'égale énergie (3 dB ≈ 10·log 2) ; elle sert de base à la réglementation européenne et française.",
    "L − SNR est une estimation grossière : l'affaiblissement réel dépend du spectre du bruit et surtout de la bonne mise en place de la protection.",
    "Le son test du navigateur n'est pas étalonné : son niveau réel dépend du casque et du volume de l'ordinateur. Toujours commencer à volume faible.",
    "Courbe de presbyacousie : médianes de la norme ISO 7029 (en dB HL) ajoutées au seuil ISO 226 (en dB SPL) : représentation illustrative.",
  ],
  sources: [
    "ISO 226:2003, <em>Acoustique – Lignes isosoniques normales</em> : seuil d'audition en champ libre T<sub>f</sub> (valeurs reprises des implémentations publiques iso226, identiques entre elles ; l'édition 2023 modifie légèrement les basses fréquences).",
    "ISO 7029:2000, <em>Acoustique – Distribution statistique des seuils d'audition en fonction de l'âge</em>, équation (1) et tableau des coefficients α (révisée en 2017 avec un autre modèle).",
    "Code du travail, articles R4431-1 et R4431-2 (Légifrance).",
    "Code de la santé publique, article R1336-1, issu du décret n° 2017-1244 du 7 août 2017 relatif à la prévention des risques liés aux bruits et aux sons amplifiés.",
    "INRS, ED 133 <em>Le bruit</em> (2021) et ED 6510 sur les protecteurs individuels contre le bruit (2023) ; note d'information DGS/DGPR sur les sons amplifiés (5 décembre 2023).",
  ],
} satisfies Fiche;

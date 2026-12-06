import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "L'électricité est transportée sous haute tension pour réduire les pertes par effet Joule : P<sub>J</sub> = R·I² = R·P²/U² ; rôle des transformateurs.",
    "Résistance d'un conducteur R = ρL/S ; choix des matériaux (aluminium, cuivre).",
    "À chaque instant, la production d'électricité doit égaler la consommation ; sources pilotables et non pilotables (intermittentes) ; stockage (STEP, batteries) et son rendement.",
    "Un alternateur convertit l'énergie mécanique en énergie électrique ; fréquence f = p·n/60 ; rendement élevé.",
    "Capacités : calculer des pertes en ligne ; exploiter des courbes de consommation et de production ; justifier les choix d'organisation d'un réseau.",
  ],
  prerequis: ["Loi d'Ohm, puissance électrique P = U·I, effet Joule (classe de première, spécialité ou tronc commun)."],
  deroule: [
    { duree: "7 min", etape: "Onglet Transport : 100 MW sur 100 km d'aluminium (section 500 mm²). Comparer les pertes à 63 kV, 225 kV et 400 kV (environ 13 %, 1 % et 0,3 %). Faire constater que les pertes varient comme 1/U² : (400/225)² ≈ 3,2. Montrer qu'1 GW à 63 kV est impossible (pertes supérieures à P)." },
    { duree: "13 min", etape: "Onglet Équilibrer le réseau, par binômes : jouer la journée d'hiver (environ 5 min), puis l'été avec le parc éolien et solaire × 3. Comparer les bilans (écart, CO₂, alertes)." },
    { duree: "5 min", etape: "Mise en commun : rôle du nucléaire (base), de l'hydraulique et du gaz (pointe), problème du surplus solaire de midi en été, intérêt du stockage malgré ses pertes." },
    { duree: "5 min", etape: "Onglet Alternateur : relier la vitesse de rotation et le nombre de pôles à 50 Hz ; chaîne énergétique d'une centrale." },
  ],
  questions: [
    { q: "Une ligne de résistance 5 Ω transporte 500 MW sous 400 kV. Calculer l'intensité et les pertes. Même question sous 225 kV.", r: "400 kV : I = 1 250 A, P<sub>J</sub> = 5 × 1 250² ≈ 7,8 MW (1,6 %). 225 kV : I ≈ 2 222 A, P<sub>J</sub> ≈ 24,7 MW (4,9 %)." },
    { q: "Pourquoi utilise-t-on surtout l'aluminium pour les lignes aériennes alors que le cuivre conduit mieux ?", r: "L'aluminium est environ trois fois plus léger et moins cher ; à résistance égale, il faut une section 1,6 fois plus grande, mais la ligne reste plus légère, ce qui compte pour les pylônes." },
    { q: "Un alternateur hydraulique possède 12 paires de pôles. À quelle vitesse doit-il tourner pour produire du 50 Hz ?", r: "n = 60 f / p = 60 × 50 / 12 = 250 tr/min." },
    { q: "On stocke 10 GWh dans une STEP la nuit. Quelle énergie récupère-t-on le soir ? Pourquoi est-ce quand même utile ?", r: "Environ 0,78 × 10 ≈ 7,8 GWh. Cela permet de déplacer de l'énergie des heures creuses (ou d'un surplus solaire) vers les heures de pointe, et d'éviter de démarrer des centrales à gaz." },
  ],
  vigilance: [
    "Le calcul de ligne est monophasé et ne tient pas compte du facteur de puissance ni de l'effet de peau.",
    "Le jeu simplifie fortement le système électrique : pas d'échanges avec les pays voisins (importants en pratique), pas de bioénergies ni de charbon, puissances maximales et rampe du nucléaire choisies comme ordres de grandeur.",
    "La fréquence n'est décrite que qualitativement ; les seuils d'alerte (1 et 3 GW) sont des choix de jeu.",
    "Émissions de CO₂ : valeurs en cycle de vie (GIEC), et non les seules émissions directes des centrales.",
  ],
  sources: [
    "RTE, éCO2mix, données nationales définitives (jeu « eco2mix-national-cons-def », portail ODRÉ, opendata.reseaux-energies.fr), journées du 17 janvier et du 17 juillet 2024, téléchargées le 4 décembre 2026.",
    "Résistivités : <em>CRC Handbook of Chemistry and Physics</em>.",
    "Émissions en cycle de vie : GIEC, AR5 WG3, annexe III (2014), valeurs médianes.",
    "Rendement des STEP et des alternateurs : ordres de grandeur couramment cités (RTE, EDF).",
  ],
} satisfies Fiche;

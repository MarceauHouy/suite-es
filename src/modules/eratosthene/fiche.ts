import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "La forme sphérique de la Terre et la mesure de sa circonférence par Ératosthène : angle des rayons solaires parallèles, angle au centre et longueur d'arc proportionnelle.",
    "Rayon terrestre R ≈ 6 371 km ; longueur d'un arc de méridien ; distance à l'horizon d = √(2Rh) par le théorème de Pythagore.",
    "Repérage sur la sphère par la latitude et la longitude ; le plus court chemin entre deux points est un arc de grand cercle ; une carte plane déforme les distances.",
    "La triangulation et la loi des sinus : calculer des distances inaccessibles à partir d'une base et d'angles mesurés. Histoire du mètre : la mesure de la méridienne Dunkerque – Barcelone par Delambre et Méchain (1792 – 1798).",
    "Capacités : calculer la longueur du méridien à partir de données historiques ; calculer une distance sur la sphère ; utiliser la loi des sinus ; discuter la précision d'une mesure.",
  ],
  prerequis: ["Angles alternes-internes, proportionnalité arc / angle au centre.", "Théorème de Pythagore, trigonométrie dans le triangle rectangle."],
  deroule: [
    { duree: "8 min", etape: "Onglet Ératosthène : présenter les observations (puits de Syène, gnomon d'Alexandrie), faire justifier l'égalité des angles puis calculer C = d × 360/α. Discuter la longueur du stade et les hypothèses. Variante : mode « gnomon » avec une mesure faite dans la cour et une classe partenaire." },
    { duree: "5 min", etape: "Onglet Horizon : démontrer d² = 2Rh + h² ; prévoir la distance pour 1,7 m puis pour la tour Eiffel ; vérifier avec le module." },
    { duree: "8 min", etape: "Onglet Plus court chemin : Paris – Tokyo sur la carte équirectangulaire puis Mercator. Pourquoi l'avion passe-t-il près du pôle ? Comparer les longueurs." },
    { duree: "7 min", etape: "Onglet Triangulation : résoudre un triangle avec la loi des sinus, puis observer la propagation des erreurs dans une chaîne de triangles. Raconter l'expédition de Delambre et Méchain et la définition du mètre." },
  ],
  questions: [
    { q: "À Alexandrie, un gnomon de 1,00 m porte une ombre de 12,6 cm le jour où le Soleil est au zénith à Syène, 800 km plus au sud. En déduire la circonférence de la Terre.", r: "tan α = 0,126 donc α ≈ 7,18°. C = 800 × 360 / 7,18 ≈ 40 100 km (valeur actuelle ≈ 40 000 km)." },
    { q: "Pourquoi l'angle mesuré à Alexandrie est-il égal à l'angle au centre de la Terre entre les deux villes ?", r: "Les rayons du Soleil sont parallèles (Soleil très lointain). Le rayon arrivant à Syène passe par le centre de la Terre ; la verticale d'Alexandrie aussi. L'angle entre la verticale d'Alexandrie et les rayons et l'angle au centre sont alternes-internes, donc égaux." },
    { q: "Jusqu'à quelle distance voit-on la mer depuis le sommet d'un phare de 50 m (R = 6 371 km) ?", r: "d = √(2 × 6 371 000 × 50) ≈ 25 200 m, soit environ 25 km (un peu plus en réalité à cause de la réfraction)." },
    { q: "Paris et un point de l'équateur sont sur le même méridien. Calculer la distance qui les sépare (latitude de Paris 48,9° N).", r: "d = R × θ = 6 371 × 48,9 × π/180 ≈ 5 440 km." },
    { q: "Dans un triangle, la base AB mesure 10,0 km, les angles en A et B valent 60° et 70°. Calculer AC.", r: "γ = 50° ; AC = AB × sin β / sin γ = 10,0 × sin 70° / sin 50° ≈ 12,3 km." },
  ],
  vigilance: [
    "Le récit d'Ératosthène nous est connu par Cléomède (Iᵉʳ siècle) ; les données (5 000 stades, 1/50 de cercle) sont arrondies et la longueur du stade est incertaine : ne pas présenter le résultat comme « exact à 1 % près ».",
    "Syène n'est pas exactement sur le tropique ni sur le méridien d'Alexandrie (environ 3° plus à l'est).",
    "La Terre est légèrement aplatie : circonférence méridienne 40 008 km, équatoriale 40 075 km. Le module utilise une sphère de rayon moyen 6 371 km.",
    "La carte est une simplification (contours généralisés à environ 1° près) ; la carte de Mercator est coupée à 80° de latitude.",
    "La chaîne de triangles est schématique (triangles équilatéraux, erreurs indépendantes) : elle illustre la propagation des erreurs, pas le réseau réel de Delambre et Méchain.",
  ],
  sources: [
    "Cléomède, <em>Théorie élémentaire</em> (I, 7) : récit de la mesure d'Ératosthène.",
    "Rayon moyen 6 371 km et ellipsoïde WGS 84 (circonférences 40 008 km et 40 075 km) : National Geospatial-Intelligence Agency, <em>WGS 84</em>, NGA.STND.0036.",
    "Distance orthodromique : formule de haversine (R. W. Sinnott, « Virtues of the Haversine », <em>Sky and Telescope</em>, 1984).",
    "Contours des terres : Natural Earth, « Land » 1:110 m, domaine public (naturalearthdata.com).",
    "Delambre et Méchain : J.-B. Delambre, <em>Base du système métrique décimal</em> (1806 – 1810) ; K. Alder, <em>Mesurer le monde</em>, Flammarion, 2005.",
  ],
} satisfies Fiche;

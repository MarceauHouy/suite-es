import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "La puissance radiative reçue du Soleil par une surface plane est proportionnelle à l'aire de la surface et dépend de l'angle entre la normale à la surface et la direction du Soleil.",
    "De ce fait, la puissance solaire reçue par unité de surface terrestre dépend de l'heure (variation diurne), du moment de l'année (variation saisonnière) et de la latitude (zonation climatique).",
    "Les saisons s'expliquent par l'inclinaison de l'axe de rotation de la Terre (23,44°) sur le plan de son orbite, et non par la variation de la distance Terre-Soleil.",
    "Capacités : analyser, à l'aide d'un schéma, l'effet de l'inclinaison des rayons sur la puissance reçue par unité de surface ; exploiter des représentations de la puissance reçue selon la latitude et la date.",
  ],
  prerequis: ["Puissance (W), énergie (J ou kWh), puissance par unité de surface (W·m<sup>−2</sup>).", "Sinus d'un angle ; latitude ; rotation de la Terre sur elle-même et révolution autour du Soleil."],
  deroule: [
    { duree: "5 min", etape: "Onglet « Globe et faisceau », Paris, 21 juin, midi : relever h et P. Passer au 21 décembre : le Soleil est plus bas, le même faisceau s'étale sur une surface plus grande (schéma de droite), P diminue. Relier P = S × sin h." },
    { duree: "6 min", etape: "Changer de lieu (équateur, Paris, Tromsø, pôle Nord) au 21 juin puis au 21 décembre : observer sur le globe la partie éclairée de chaque latitude, la nuit polaire et le jour polaire." },
    { duree: "6 min", etape: "Onglet « Au fil de la journée » : faire varier l'heure ; comparer les courbes du 21 juin et du 21 décembre à Paris (hauteur maximale et durée du jour). L'aire sous la courbe est l'énergie reçue dans la journée." },
    { duree: "6 min", etape: "Onglet « Au fil de l'année » : comparer les moyennes journalières de l'équateur, de Paris, du cercle polaire et du pôle. Pourquoi le pôle reçoit-il en juin plus que l'équateur sur 24 h ? Lire les moyennes saisonnières." },
    { duree: "5 min", etape: "Activer « distance Terre-Soleil » : la Terre est plus proche du Soleil début janvier, mais c'est l'hiver dans l'hémisphère Nord. Conclure sur la cause des saisons ; lire la moyenne globale S/4 (lien avec le bilan radiatif)." },
  ],
  questions: [
    { q: "À midi solaire, le Soleil est à 30° au-dessus de l'horizon. Quelle puissance reçoit 1 m² de sol horizontal au sommet de l'atmosphère (S = 1 361 W·m<sup>−2</sup>) ?", r: "P = S × sin 30° = 1 361 × 0,5 ≈ 680 W·m<sup>−2</sup> : deux fois moins que si le Soleil était au zénith, car le même faisceau éclaire une surface deux fois plus grande." },
    { q: "Calculer la hauteur du Soleil à midi solaire à Paris (φ = 48,85° N) aux solstices de juin (δ = +23,44°) et de décembre (δ = −23,44°).", r: "h = 90° − φ + δ : 90 − 48,85 + 23,44 ≈ 64,6° en juin ; 90 − 48,85 − 23,44 ≈ 17,7° en décembre." },
    { q: "La Terre est plus proche du Soleil début janvier que début juillet. Pourquoi fait-il pourtant froid en janvier en France ?", r: "La distance ne change la puissance reçue que d'environ ± 3,4 %. En janvier, dans l'hémisphère Nord, le Soleil est bas et les jours sont courts à cause de l'inclinaison de l'axe : c'est cet effet, beaucoup plus grand, qui fait les saisons (l'hémisphère Sud est alors en été)." },
    { q: "Au solstice de juin, la moyenne sur 24 h reçue au pôle Nord dépasse celle de l'équateur. Comment est-ce possible alors que le Soleil y est bas ?", r: "Au pôle, le Soleil ne se couche pas (jour polaire, 24 h d'éclairement à h ≈ 23,4°), alors qu'à l'équateur la nuit dure 12 h. Mais sur l'année entière, l'équateur reçoit bien plus que le pôle, plongé six mois dans la nuit polaire." },
    { q: "Pourquoi la moyenne annuelle reçue sur toute la Terre vaut-elle S/4 ≈ 340 W·m<sup>−2</sup> ?", r: "La Terre intercepte le rayonnement sur un disque d'aire πR², mais cette puissance se répartit sur toute sa surface, d'aire 4πR² : la moyenne vaut S × πR² / (4πR²) = S/4." },
  ],
  vigilance: [
    "Aux boutons « 20 mars » et « 22 sept. », la déclinaison vaut −0,46° et +0,64° et non 0 : l'équinoxe tombe à un instant précis de la journée, alors que le module calcule pour un jour entier (formule de Spencer). À l'équateur, la durée du jour affichée est donc proche de 12 h, sans être exacte.",
    "Les valeurs sont celles reçues <strong>au sommet de l'atmosphère</strong> : au sol, l'atmosphère (nuages, absorption, diffusion) réduit fortement la puissance reçue.",
    "Heure <strong>solaire</strong> : 12 h quand le Soleil est au plus haut. En France métropolitaine, midi solaire tombe vers 13 h 50 en heure d'été et 12 h 50 en heure d'hiver à Paris (selon la longitude et l'équation du temps).",
    "La durée du jour est calculée pour le centre du Soleil, sans réfraction atmosphérique : les éphémérides donnent quelques minutes de plus. Le schéma du globe est hors échelle.",
    "La déclinaison suit la formule de Spencer pour une année moyenne : les dates exactes des équinoxes et des solstices varient d'un jour selon l'année. Années bissextiles ignorées.",
    "Erreur fréquente : attribuer les saisons à la distance Terre-Soleil. La variation de distance existe (option du module) mais son effet est faible et en opposition de phase avec les saisons de l'hémisphère Nord.",
  ],
  sources: [
    "Constante solaire S = 1 361 W·m<sup>−2</sup> : G. Kopp et J. Lean, « A new, lower value of total solar irradiance », <em>Geophys. Res. Lett.</em> 38 (2011) L01706 (via <code>core/constants.ts</code>).",
    "Déclinaison et facteur de distance (d̄/d)² : J. W. Spencer, « Fourier series representation of the position of the Sun », <em>Search</em> 2 (1971) 172 ; précision discutée dans M. Iqbal, <em>An Introduction to Solar Radiation</em>, Academic Press, 1983.",
    "Moyenne journalière Q = (S/π)(d̄/d)²[h₀ sin φ sin δ + cos φ cos δ sin h₀], cos h₀ = −tan φ tan δ : Iqbal (1983), chapitre 1.",
    "Obliquité de l'axe terrestre : 23° 26′ 21″ ≈ 23,44° (UAI, époque J2000) ; excentricité de l'orbite 0,0167.",
    "Programme d'enseignement scientifique de Première générale, thème 2 « Le Soleil, notre source d'énergie », 2.1 « Le rayonnement solaire » (BO spécial n° 1 du 22 janvier 2019).",
  ],
} satisfies Fiche;

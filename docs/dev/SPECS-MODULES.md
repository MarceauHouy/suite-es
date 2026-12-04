# Specs des modules (à donner aux sous-agents)

Chaque sous-agent reçoit : « Lis d'abord `docs/dev/BRIEF-SOUS-AGENT.md` et suis-le à la lettre. Port de
secours : 52NN. » puis la spec de son module ci-dessous (copiée telle quelle).

Thèmes (chaînes exactes pour `meta.theme` / `ordreTheme`) :
- premiere 1 « Thème 1 · Une longue histoire de la matière » · 2 « Thème 2 · Le Soleil, notre source d'énergie » ·
  3 « Thème 3 · La Terre, un astre singulier » · 4 « Thème 4 · Son et musique, porteurs d'information » ·
  5 « Projet expérimental et numérique » · 6 « Mathématiques intégrées (programme 2026) »
- terminale 1 « Thème 1 · Science, climat et société » · 2 « Thème 2 · Le futur des énergies » · 3 « Thème 3 · Une histoire du vivant »

Modules déjà faits et commités (ne pas refaire) : demi-vie (1), corps-noir (3), bilan-terre (4),
capture-recapture (17), derive (18), hasard-modeles (22), evolab (module d'intégration).

---

## 2 · maille-3d (port 5202)
meta : numero 2, nom "Maille 3D", premiere, Thème 1, ordreTheme 1, ["PC","SVT"], bo ["1.2"], motsCles (cristal, maille, cubique, chlorure de sodium, compacité, masse volumique, amorphe, verre…).
SPEC : three.js (installé, réservé à ce module). Cristaux : cubique simple (polonium α, a = 335 pm, M = 209 g/mol), CFC (cuivre, a = 361,5 pm, M = 63,55), NaCl (a = 564 pm ; Na 22,99, Cl 35,45). Rotation, zoom, vue éclatée (atomes réduits / maille seule / 2×2×2), sphères tangentes ou réduites. Comptage guidé (sommet 1/8, arête 1/4, face 1/2, centre 1 ; étiquettes texte, pas la couleur seule), ρ = Z·M/(N_A·a³) pas à pas, compacité (CS π/6 ≈ 0,52 ; CFC π/(3√2) ≈ 0,74). Cristal / amorphe (quartz contre verre de silice). Nettoyage WebGL dans onCleanup ; repli si WebGL absent. Étiquettes agrandies en projection.
TESTS : Z = 1 (CS), 4 (CFC), 4 paires (NaCl) ; ρ(Cu) ≈ 8,93–8,96 ; ρ(NaCl) ≈ 2,16–2,17 ; compacités 0,524 / 0,740 ; ρ(Po) ≈ 9,2–9,3 g/cm³.

## 5 · ensoleillement (port 5205)
meta : numero 5, "Ensoleillement", premiere, Thème 2, ordreTheme 2, ["PC","SVT"], bo ["2.1"].
SPEC : puissance solaire reçue au sommet de l'atmosphère sur surface horizontale selon latitude, heure solaire, jour. Déclinaison (Cooper δ = 23,44°·sin(360°(284+j)/365) ou mieux, citée), angle horaire, hauteur du Soleil, P = S·(d̄/d)²·max(0, sin h) (excentricité 0,0167 optionnelle). Moyenne journalière Q = (S/π)(d̄/d)²[h₀ sinφ sinδ + cosφ cosδ sin h₀], cos h₀ = −tanφ tanδ (nuit et jour polaires). Vues : globe (terminateur, rayons parallèles, axe 23,44°), P(heure), Q(jour) pour équateur / Paris 48,85°N / cercle polaire / pôle, carte latitude × jour (option). Schéma « même faisceau, plus grande surface ». Villes préréglées. Moyennes saisonnières.
TESTS : équateur équinoxe midi P = S ; moyenne journalière équateur équinoxe = S/π ≈ 433 ; Q = 0 au pôle Nord au solstice de décembre ; moyenne globale annuelle pondérée par cos φ ≈ S/4 (±1 %) ; δ ≈ +23,44° vers le 21 juin, ≈ 0 aux équinoxes.

## 6 · eratosthene (port 5206)
meta : numero 6, "Ératosthène", premiere, Thème 3, ordreTheme 3, ["PC","SVT","Maths"], bo ["3.1"].
SPEC (onglets) : 1) mesure d'Ératosthène (SVG : rayons parallèles, Syène puits, Alexandrie gnomon, α ≈ 7,2°, 5 000 stades ; C = d×360/α, R = C/2π ; stade 157,5 m ou 185 m → 39 375 / 46 250 km ; comparer 40 030 km / 6 371 km ; saisie de ses propres mesures). 2) horizon d = √(2Rh) (+ exacte √(2Rh+h²)). 3) grand cercle (haversine) contre ligne droite sur carte plane (équirectangulaire/Mercator), carte embarquée simplifiée, Paris–New York, Paris–Tokyo. 4) triangulation Delambre-Méchain (base + angles, loi des sinus, Dunkerque–Barcelone 1792–1798).
TESTS : R = 6 371 ; 5 000 × 157,5 m avec 7,2° → 39 375 km ; horizon 1,7 m ≈ 4,65 km ; Paris (48,8566 N 2,3522 E) – New York (40,7128 N 74,0060 W) ≈ 5 837 km ±10 ; loi des sinus.

## 7 · lunaisons (port 5207)
meta : numero 7, "Lunaisons", premiere, Thème 3, ordreTheme 3, ["PC","SVT"], bo ["3.3"].
SPEC : vue de dessus Soleil–Terre–Lune (hors échelle, le dire) synchronisée avec l'aspect de la Lune vu de la Terre (hémisphère Nord, noms des 8 phases en texte). Animation (jour 0–29,5), mois synodique 29,53 j / sidéral 27,32 j expliqués. Bascule référentiel géocentrique / héliocentrique (trajectoires), encart Ptolémée / Copernic / Galilée (phases de Vénus si juste). Lever/coucher de la Lune selon la phase (option).
TESTS : 1/T_syn = 1/T_sid − 1/T_an (27,3217 j ; 365,256 j → 29,53 j) ; fraction éclairée k = (1 − cos θ)/2 ; nom de phase selon l'âge.

## 8 · exoexplorer (port 5208)
meta : numero 8, "ExoExplorer", premiere, Thème 3, ordreTheme 3, ["PC","SVT"], bo ["3.3"].
SPEC : extrait EMBARQUÉ (data/, ≤ 1 500 lignes) de la NASA Exoplanet Archive, table PSCompPars (API TAP publique pendant le dev ; date + citation). Colonnes : nom, étoile, méthode, année, période (j), a (ua), rayon (R⊕), masse (M⊕), T_eq, T_eff étoile, log L/L☉ ou rayon, distance (pc). + 8 planètes du Système solaire marquées. Filtres, nuage de points configurable (log), forme par méthode, fiche planète au clic. Zone d'habitabilité : S/S⊕ = (L/L☉)/(a/ua)² ; bornes de Kopparapu (2013/2014) en fonction de T_eff, ou à défaut Kasting 0,95–1,37 ua × √L (étiqueté). Diagramme T_eff – flux avec zone et Terre. « Dans la zone ≠ habitable » ; biais de détection. N'invente aucune donnée.
TESTS : Terre 1 ua / 1 L☉ → S = 1 et dans la zone ; flux à 2 ua = 0,25 ; bornes cohérentes avec la source ; colonnes et nombre de lignes de l'extrait.

## 9 · spectro (port 5209)
meta : numero 9, "Spectro", premiere, Thème 4, ordreTheme 4, ["PC"], bo ["4.1","4.2"].
SPEC : oscilloscope (déclenchement front montant) + spectre FFT (AnalyserNode, lin/dB, axe lin/log) en direct depuis : micro (au clic ; refus, absence, file:// gérés), générateur (sinus ou harmoniques 1–8 réglables ; préréglages flûte, clarinette impaires, carré, dent de scie 1/n ; volume 0,2 par défaut, couper le son), fichier audio importé. Fondamentale détectée, harmoniques n·f₀ marquées, note la plus proche (tempérée, la3 = 440 Hz, noms français) et écart en cents. Onglet Gammes : octave ×2, tempérée 2^(1/12) contre pythagoricienne (quintes 3/2), écoute, cents. Bouton figer + export. Tout l'audio arrêté dans onCleanup.
TESTS : note(440) = la3 ; note(261,63) = do3 ; 2^(1/12) ≈ 1,059 46 ; quinte 2^(7/12) ≈ 1,4983 contre 1,5 (≈ 1,96 cent) ; fondamentale de sinus 440 et carré 220 à ±1 % ; amplitudes carré / dent de scie.

## 10 · numerison (port 5210)
meta : numero 10, "Numérison", premiere, Thème 4, ordreTheme 4, ["PC","Maths"], bo ["4.3"].
SPEC : signal (sinus, composé ou fichier) → échantillonnage fe (1–48 kHz ; 8 / 44,1 / 48) et quantification n bits (1–16). Graphiques continu + échantillons + escalier + erreur ; zoom. Écoute du signal dégradé (maintien d'ordre zéro, volume bas, A/B). Repliement si f > fe/2 (fréquence apparente |f − k·fe|). Taille = fe × n × voies × durée (ko = 1000 o, Kio = 1024), débit ; taux de compression défini. Avec/sans perte : CD 1 411,2 kbit/s, FLAC 50–60 % (ordre de grandeur sourcé), MP3 128 / 320 kbit/s ; chansons de 3 min dans 1 Go.
TESTS : 44 100 × 16 × 2 = 1 411 200 bit/s ; 1 min CD ≈ 10,58 Mo ; 2⁸ = 256 ; 5 kHz à fe = 8 kHz → 3 kHz ; erreur ≤ ½ pas ; MP3 128 / CD ≈ 9,07 %.

## 11 · decibels (port 5211)
meta : numero 11, "Décibels", premiere, Thème 4, ordreTheme 4, ["PC","SVT","Maths"], bo ["4.1","4.4"].
SPEC (onglets) : 1) L = 10·log(I/I₀), I₀ = 10⁻¹² W·m⁻², échelle d'exemples, addition L = 10·log Σ10^(Lᵢ/10), distance −6 dB par doublement (option). 2) Risques : 80 dB(A) sur 8 h, +3 dB ⇒ durée ÷ 2 (8 h / 2^((L−80)/3)) ; Code du travail R4431-2 : 80 / 85 / 87 dB(A) ; lieux musicaux 102 dB(A) sur 15 min (décret 2017-1244, à vérifier) ; dose journalière Σ durée/durée admissible. 3) Protections (mousse 25–30 dB SNR, moulés 15–25, casque). 4) Audiogramme 20 Hz–20 kHz : seuil ISO 226:2003 tabulé, presbyacousie ISO 7029 (ou modèle « illustratif » étiqueté), générateur volume bas + stop.
TESTS : 10⁻¹² → 0 dB ; 1 W·m⁻² → 120 dB ; 2 × 80 → 83,0 ; 10 × 70 → 80 ; 80 dB → 8 h, 83 → 4 h, 89 → 1 h ; dose.

## 12 · labcapteur (port 5212)
meta : numero 12, "LabCapteur", premiere, "Projet expérimental et numérique", ordreTheme 5, ["PC","SVT","Maths"], bo ["Projet"].
SPEC : outil transversal. Sources : micro (niveau RMS en dBFS — pas un sonomètre — ou fréquence dominante, intervalle 0,1–10 s), Web Serial Arduino / micro:bit (débits, lignes « v », « t;v », « v1,v2 », programmes d'exemple Arduino et micro:bit dans un details ; explication si l'API manque), saisie manuelle (DataTable, colonnes renommables), import CSV (et glisser-déposer). Tableau ↔ graphique (choix x/y), régressions du socle (équation, R², résidus), stats d'une colonne (moyenne, écart-type, IC 95 %, u = s/√n). Exports. Confirmer avant d'effacer ; localStorage dans try/catch. Flux fermés dans onCleanup.
TESTS : parseur série (« 12.5 », « 1;12,5 », « 3,4 » ambigu documenté, « 1.0,2.0 ») ; sinus amplitude 1 → −3,01 dBFS ; stats et régressions ; s/√n.

## 13 · climatlab (port 5213)
meta : numero 13, "ClimatLab", terminale, Thème 1, ordreTheme 1, ["PC","SVT"], bo ["1.2","1.3"].
SPEC : C·dT/dt = F − λT. F = 5,35·ln(C/C₀) (Myhre 1998, C₀ ≈ 278–280 ppm). λ₀ Planck ≈ 3,2 W·m⁻²·K⁻¹ ; rétroactions activables (AR6 WG1 ch. 7 : vapeur d'eau + gradient ≈ −1,3, albédo ≈ −0,35, nuages ≈ −0,42 ; permafrost = émission supplémentaire de carbone, simplification). ECS ≈ 3 °C (fourchette 2–5). Capacité ~8 W·an·m⁻²·K⁻¹ (ou deux boîtes). Scénarios SSP1-1.9 / 1-2.6 / 2-4.5 / 3-7.0 / 5-8.5 par concentrations CO₂ (Meinshausen 2020, citées). Seul le CO₂ (le dire). Projection 1850–2100 avec bande d'incertitude, observations embarquées (HadCRUT5 / GISTEMP / Berkeley, réf. 1850–1900 ; CO₂ Mauna Loa + Law Dome), sources datées, rien d'inventé. Encart « corrélation ≠ causalité ».
TESTS : F(2C₀) ≈ 3,71 ; équilibre T = F/λ ; ECS ≈ 3 ±0,5 ; solution analytique d'un échelon contre le schéma numérique ; anomalie 2011–2020 ≈ 1,1 °C ±0,1.

## 14 · atmosphere (port 5214)
meta : numero 14, "Atmosphère", terminale, Thème 1, ordreTheme 1, ["SVT","PC"], bo ["1.1"].
SPEC (onglets) : 1) frise −4,6 Ga → aujourd'hui (zoom, éons/ères ICS), composition (O₂, CO₂, N₂ qualitatives sourcées, bande d'incertitude ; Grande Oxydation 2,4–2,1 Ga), événements cliquables (fers rubanés, stromatolithes, ozone, 5 extinctions…), biodiversité (familles marines, Sepkoski simplifié). 2) diagramme d'état de l'eau (P log) : point triple 273,16 K / 611,657 Pa, critique 647,096 K / 22,064 MPa, vaporisation (IAPWS/Wagner-Pruss ou Antoine/Magnus avec plage), sublimation, fusion ; lecture T/P → état ; Terre, Mars (≈ 210 K, ≈ 600 Pa), Vénus (≈ 737 K, ≈ 9,2 MPa). 3) absorption UV ozone (Hartley ≈ 255 nm, Huggins) et ADN (≈ 260 nm), UV-C 100–280, UV-B 280–315, UV-A 315–400, solaire sommet / sol ; données tabulées sourcées.
TESTS : P_sat(100 °C) ≈ 101,3 kPa ±1 % ; P_sat(20 °C) ≈ 2,34 kPa ±2 % ; point triple ; état de 10 points ; bornes UV ; extinctions 444 / 372 / 252 / 201 / 66 Ma.

## 15 · reseau (port 5215)
meta : numero 15, "Réseau", terminale, Thème 2, ordreTheme 2, ["PC"], bo ["2.1","2.2","2.3"].
SPEC (onglets) : 1) ligne : P, U (230 V, 20 / 63 / 225 / 400 kV), R = ρL/S (Cu/Al), I = P/U (monophasé simplifié, cos φ = 1), P_J = R·P²/U², rendement, pertes(U), schéma centrale → transfo → ligne → usagers. 2) jeu offre/demande 24 h : courbe de consommation type (RTE éCO2mix, hiver/été, GW, sourcée), production pilotée (nucléaire peu modulable, hydraulique, gaz CO₂, solaire/éolien imposés, stockage STEP/batteries rendement ≈ 75–80 %), écart horaire, alerte (fréquence 50 Hz), score (écart, CO₂, stockage), jouable au clavier en 5 min. 3) alternateur f = p·n/60, animation, 3 000 / 1 500 / 750 tr/min, rendement ≈ 98–99 %, chaîne énergétique.
TESTS : P_J = R·P²/U² (U ÷ 2 ⇒ pertes × 4) ; ρ(Al) = 2,65 × 10⁻⁸, ρ(Cu) = 1,68 × 10⁻⁸ Ω·m ; p = 1, 3 000 tr/min → 50 Hz ; énergie restituée = rendement × stockée ; équilibre horaire.

## 16 · empreinte (port 5216)
meta : numero 16, "Empreinte", terminale, Thème 2, ordreTheme 2, ["PC","SVT"], bo ["2.4"].
SPEC (onglets) : 1) chaîne énergétique (convertisseurs à rendements sourcés éditables, Sankey SVG, η = Π ηᵢ, réordonnable au clavier, préréglages gaz → LED, soleil → voiture électrique, pétrole → voiture thermique). 2) gCO₂éq/kWh par source (GIEC AR5 annexe III : charbon 820, gaz CC 490, biomasse 230, PV 41–48, géothermie 38, CSP 27, hydro 24, nucléaire 12, éolien 11–12 ; ou Base Empreinte ADEME), mix → intensité ; pays seulement si vérifiés et datés ; combustibles kgCO₂/kWh PCI (ADEME). 3) calculateur d'empreinte (activité ou lycée ; facteurs ADEME datés), total, répartition, objectif ~2 t/an/personne, export CSV. 4) conversions J / Wh / kWh / TWh / tep (41,868 GJ = 11 630 kWh) / cal (4,184 J).
TESTS : 1 kWh = 3,6 × 10⁶ J ; 1 tep ≈ 11 630 kWh ; 0,33 × 0,9 × 0,95 ≈ 0,282 ; 100 % nucléaire → 12 ; 50 % charbon / 50 % éolien → 416.

## 19 · phylo (port 5219)
meta : numero 19, "Phylo", terminale, Thème 3, ordreTheme 3, ["SVT"], bo ["3.2","3.3"].
SPEC : matrice éditable (0 ancestral / 1 dérivé, clavier, ajout/suppression/renommage, groupe externe). Jeux sourcés (Lecointre & Le Guyader) : vertébrés (lamproie externe…), hominoïdes actuels, lignée humaine avec fossiles (Sahelanthropus, Ardipithecus, Australopithecus afarensis, Paranthropus, H. habilis, H. erectus, H. neanderthalensis, H. sapiens, chimpanzé externe ; états défendables, phylogénies débattues). Parcimonie : exhaustif ≤ 9 taxons (Fitch), heuristique au-delà, enracinement externe, score, ex aequo (consensus strict ou parcours), innovations sur les branches. Placement de fossile (glisser ou liste clavier) avec score ; « un fossile n'est pas un ancêtre direct ». Plus proche ancêtre commun de deux taxons. Export PNG.
TESTS : Fitch à la main ; (2n−5)!! : 4 → 3, 5 → 15, 6 → 105, 8 → 10 395 ; arbre vertébrés attendu ; chimpanzé plus proche de l'Homme (si la matrice le permet) ; placement de fossile.

## 20 · demographie (port 5220)
meta : numero 20, "Démographie", terminale, Thème 3, ordreTheme 3, ["SVT","Maths"], bo ["3.4"].
SPEC : données RÉELLES embarquées et sourcées : monde (HYDE / OWID / ONU, puis WPP 2024 1950–2023 + projection médiane 2100), France (INSEE), 1–2 pays contrastés (WPP 2024), céréales FAOSTAT 1961–. Choix du jeu et de la période ; modèle linéaire u(n+1) = u(n) + a et Malthus u(n+1) = (1+r)u(n) par régression ou curseurs ; r, T₂ = ln2/ln(1+r) (règle de 70) ; prévision et confrontation aux données postérieures et à l'ONU ; échelle log ; Verhulst en option ; Malthus population contre ressources (arithmétique) puis céréales par habitant. Tableau en lecture + CSV.
TESTS : r = 1 % → 69,66 ans ; 2 % → 35,0 ; u₀(1+r)ⁿ ; ajustement exponentiel exact ; monde 2023 ≈ 8,0 Md ±0,1 ; 1950 ≈ 2,5 Md ; France 2024 ≈ 68,4 M ±0,5.

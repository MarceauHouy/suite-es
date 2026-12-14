# Correspondance avec le programme

Tableau généré à partir des fiches d'identité des modules (`src/modules/*/meta.ts`) par `src/registry.test.ts` :
ne pas le modifier à la main (`UPDATE_DOCS=1 npx vitest run src/registry.test.ts`).

Références : programme d'enseignement scientifique de Première (BO spécial n° 1 du 22 janvier 2019, modifié par l'arrêté du
30 mai 2023) et de Terminale (BO spécial n° 8 du 25 juillet 2019) ; programme de mathématiques intégré à l'enseignement
scientifique de Première (BO n° 14 du 2 avril 2026, rentrée 2026). Numéros de sous-thèmes : voir `RAPPORT.md` (à faire vérifier).

| N° | Module | Niveau | Thème | Sous-thèmes du BO | Disciplines | Notions clés |
|---|---|---|---|---|---|---|
| 1 | [Demi-Vie](../src/modules/demi-vie/) | Première | Thème 1 · Une longue histoire de la matière | 1.1, 3.2 | PC, SVT | radioactivité, désintégration, demi-vie, aléatoire, décroissance exponentielle, noyau |
| 2 | [Maille 3D](../src/modules/maille-3d/) | Première | Thème 1 · Une longue histoire de la matière | 1.2 | PC, SVT | cristal, maille, cubique, cubique simple, cubique faces centrées, chlorure de sodium |
| 3 | [Corps Noir](../src/modules/corps-noir/) | Première | Thème 2 · Le Soleil, notre source d'énergie | 2.1 | PC | corps noir, spectre, Planck, loi de Wien, Stefan-Boltzmann, rayonnement thermique |
| 4 | [Bilan Terre](../src/modules/bilan-terre/) | Première | Thème 2 · Le Soleil, notre source d'énergie | 2.2 | PC, SVT | bilan radiatif, albédo, effet de serre, température d'équilibre, modèle, rayonnement infrarouge |
| 5 | [Ensoleillement](../src/modules/ensoleillement/) | Première | Thème 2 · Le Soleil, notre source d'énergie | 2.1 | PC, SVT | puissance solaire, rayonnement reçu, latitude, saisons, inclinaison, déclinaison |
| 6 | [Ératosthène](../src/modules/eratosthene/) | Première | Thème 3 · La Terre, un astre singulier | 3.1 | PC, SVT, Maths | forme de la Terre, Terre ronde, rayon de la Terre, Ératosthène, circonférence, rayon terrestre |
| 7 | [Lunaisons](../src/modules/lunaisons/) | Première | Thème 3 · La Terre, un astre singulier | 3.3 | PC, SVT | phases de la Lune, lunaison, mois synodique, mois sidéral, géocentrisme, héliocentrisme |
| 8 | [ExoExplorer](../src/modules/exoexplorer/) | Première | Thème 3 · La Terre, un astre singulier | 3.3 | PC, SVT | exoplanète, zone d'habitabilité, eau liquide, transit, vitesse radiale, biais de détection |
| 9 | [Spectro](../src/modules/spectro/) | Première | Thème 4 · Son et musique, porteurs d'information | 4.1, 4.2 | PC | son, fréquence, période, spectre, harmoniques, fondamentale |
| 10 | [Numérison](../src/modules/numerison/) | Première | Thème 4 · Son et musique, porteurs d'information | 4.3 | PC, Maths | numérisation, échantillonnage, quantification, fréquence d'échantillonnage, bits, taille de fichier |
| 11 | [Décibels](../src/modules/decibels/) | Première | Thème 4 · Son et musique, porteurs d'information | 4.1, 4.4 | PC, SVT, Maths | décibel, niveau d'intensité sonore, intensité sonore, logarithme, seuil d'audibilité, seuil de douleur |
| 12 | [LabCapteur](../src/modules/labcapteur/) | Première | Projet expérimental et numérique | Projet | PC, SVT, Maths | capteur, acquisition, Arduino, micro:bit, port série, microphone |
| 22 | [Hasard & Modèles](../src/modules/hasard-modeles/) | Première | Mathématiques intégrées (programme 2026) | Maths 2026 | Maths | probabilités, simulation, fréquence, loi des grands nombres, fluctuation d'échantillonnage, intervalle de fluctuation |
| 13 | [ClimatLab](../src/modules/climatlab/) | Terminale | Thème 1 · Science, climat et société | 1.2, 1.3 | PC, SVT | climat, réchauffement climatique, effet de serre, forçage radiatif, CO₂, rétroaction |
| 14 | [Atmosphère](../src/modules/atmosphere/) | Terminale | Thème 1 · Science, climat et société | 1.1 | SVT, PC | atmosphère primitive, dioxygène, Grande Oxydation, fers rubanés, stromatolithes, cyanobactéries |
| 15 | [Réseau](../src/modules/reseau/) | Terminale | Thème 2 · Le futur des énergies | 2.1, 2.2, 2.3 | PC | réseau électrique, effet Joule, haute tension, transformateur, pertes, résistance |
| 16 | [Empreinte](../src/modules/empreinte/) | Terminale | Thème 2 · Le futur des énergies | 2.4 | PC, SVT | chaîne énergétique, rendement, convertisseur, diagramme de Sankey, empreinte carbone, facteur d'émission |
| 17 | [Capture-Recapture](../src/modules/capture-recapture/) | Terminale | Thème 3 · Une histoire du vivant | 3.1 | SVT, Maths | biodiversité, estimation d'effectif, échantillonnage, capture-recapture, marquage, Lincoln-Petersen |
| 18 | [Dérive & Hardy-Weinberg](../src/modules/derive/) | Terminale | Thème 3 · Une histoire du vivant | 3.1 | SVT, Maths | dérive génétique, Hardy-Weinberg, fréquence allélique, taille de population, fixation, perte |
| 18 | [EvoLab — laboratoire complet](../src/modules/evolab/) | Terminale | Thème 3 · Une histoire du vivant | 3.1, 3.2 | SVT, Maths | EvoLab, évolution, sélection naturelle, dérive, migration, mutation |
| 19 | [Phylo](../src/modules/phylo/) | Terminale | Thème 3 · Une histoire du vivant | 3.2, 3.3 | SVT | phylogénie, arbre phylogénétique, parcimonie, matrice de caractères, état dérivé, innovation évolutive |
| 20 | [Démographie](../src/modules/demographie/) | Terminale | Thème 3 · Une histoire du vivant | 3.4 | SVT, Maths | démographie, population mondiale, suite arithmétique, suite géométrique, modèle de Malthus, temps de doublement |

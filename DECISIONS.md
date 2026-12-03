# Décisions

Choix pris pendant la construction, quand la consigne laissait une marge. Chacun est modifiable.

| # | Sujet | Décision | Raison |
|---|---|---|---|
| 1 | EvoLab | Moteur Wright-Fisher porté en TypeScript pour le module Dérive ; EvoLab complet intégré comme module de la version en ligne ; sous-module Git. | Voir `AUDIT-EVOLAB.md`. |
| 2 | Framework | **Vanilla TypeScript** + petit utilitaire `h()` (pas de Preact). | Les modules sont surtout des simulations canvas/SVG pilotées par quelques curseurs : un framework n'apporterait pas grand-chose, ajouterait une couche à apprendre aux contributeurs (profs) et du poids au fichier unique. |
| 3 | Graphiques | **Composant canvas maison** (`src/core/chart.ts`, ~400 lignes) plutôt qu'uPlot ou Chart.js. | Besoins précis et communs : axes titrés avec unités, format français, échelle log, bandes d'incertitude, zones colorées (visible), légende accessible (couleur + tracé + marqueur), export PNG/CSV, mode projection. Zéro dépendance, quelques Ko. |
| 4 | 3D | three.js, uniquement dans le module Maille 3D (chargé à la demande sur le site en ligne). | Seul module 3D. |
| 5 | PWA | Service worker écrit à la main (`scripts/post-build.mjs` génère la liste des fichiers à précacher). | Une trentaine de lignes ; évite workbox et sa chaîne de dépendances. |
| 6 | Fichier unique | `vite-plugin-singlefile`, imports dynamiques inlinés, `publicDir` désactivé. | Un seul HTML ouvrable en `file://` ; aucun service worker ni manifeste (inutiles et sources d'erreurs en `file://`). |
| 7 | CSV | Export au format français (`;`, virgule décimale, BOM UTF-8) ; import tolérant (`;` `,` tabulation, virgule ou point). | Ouverture directe dans LibreOffice / Excel en français ; import des fichiers d'élèves quelle que soit leur origine. |
| 8 | Registre | Découverte automatique des dossiers `src/modules/*/meta.ts` (glob Vite). | « Ajouter un module = ajouter une entrée » sans fichier central à éditer (et sans conflit quand plusieurs personnes ajoutent des modules). |
| 9 | Licence | MIT pour le code. | Demandée par défaut ; modifiable (par exemple ajouter CC BY 4.0 pour les fiches, comme EvoLab). |
| 10 | Thème visuel | Un seul thème clair ; le mode projection renforce contraste et taille. | Un thème sombre passe mal au vidéoprojecteur ; un seul thème = moins de cas à vérifier. |
| 11 | TypeScript | 6.0 (et non 7.0). | typescript-eslint ne prend pas encore en charge TypeScript 7. |
| 12 | Programme | Intitulés des thèmes et numéros de sous-thèmes d'après les programmes 2019 (modifiés en 2023) ; maths intégrées : programme du BO n° 14 du 2 avril 2026. | Les textes officiels n'ont pas pu être relus en ligne pendant la construction (accès refusé) : correspondance à faire vérifier (voir `RAPPORT.md`). |

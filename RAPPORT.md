# État du projet et limites connues

Mis à jour le 6 décembre 2026 (après l'audit de tous les modules).

## Modules

| État | Modules |
|---|---|
| Terminés et testés | Demi-Vie (1), Maille 3D (2), Corps Noir (3), Bilan Terre (4), Ensoleillement (5), Ératosthène (6), Lunaisons (7), ExoExplorer (8), Spectro (9), Numérison (10), Décibels (11), LabCapteur (12), ClimatLab (13), Atmosphère (14), Réseau (15), Empreinte (16), Capture-Recapture (17), Dérive & Hardy-Weinberg (18), Phylo (19), Démographie (20), EvoLab — laboratoire complet, Hasard & Modèles (22) |

Tous les modules prévus sont construits (pas de module 21). Specs d'origine : [`docs/dev/SPECS-MODULES.md`](docs/dev/SPECS-MODULES.md).

Ensoleillement : la carte latitude × jour, facultative dans la spec, n'est pas réalisée.

## À faire vérifier par un professeur

- **Numéros de sous-thèmes du BO** (champ `bo` des `meta.ts`, repris dans
  [`docs/correspondance-programme.md`](docs/correspondance-programme.md)) : attribués d'après les
  programmes de 2019 (modifiés en 2023) sans relecture des textes officiels, qui n'ont pas pu être
  ouverts pendant la construction. À confronter au BO spécial n° 1 du 22 janvier 2019 (Première,
  modifié par l'arrêté du 30 mai 2023) et au BO spécial n° 8 du 25 juillet 2019 (Terminale).
- **Mathématiques intégrées** (Hasard & Modèles) : rattachement au programme du BO n° 14 du
  2 avril 2026, également non relu.
- Les fiches prof de chaque module (notions, déroulé, corrigés).

## Limites connues

- **EvoLab complet n'est pas dans le fichier hors ligne** : son moteur (Pyodide, environ 36 Mo) ne se
  charge pas en `file://`. La carte y explique comment l'obtenir ; la dérive et Hardy-Weinberg restent
  couverts hors ligne par le module 18. Voir [`AUDIT-EVOLAB.md`](AUDIT-EVOLAB.md).
- **Micro en `file://`** : selon le navigateur, l'accès au micro peut être refusé dans le fichier hors
  ligne (modules Spectro, LabCapteur) ; ces modules proposent l'import d'un fichier.
- **Interface d'EvoLab en anglais** (projet séparé).
- **Import CSV d'une seule colonne en décimales françaises** (`1,5` par ligne) : lu comme deux colonnes,
  car indiscernable d'un CSV anglais « x,y » d'entiers. Utiliser le point-virgule comme séparateur.
- **Lecteurs d'écran** : les valeurs calculées sont annoncées à chaque mouvement de curseur (régions
  `aria-live`) ; bavard, mais les retirer couperait l'annonce des résultats. À valider avec des utilisateurs.
- **TypeScript 6** et non 7, tant que typescript-eslint ne prend pas en charge la version 7
  (voir [`DECISIONS.md`](DECISIONS.md)).

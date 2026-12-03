# Consignes communes aux sous-agents (un module chacun)

Tu construis **un seul module** de la suite « Enseignement scientifique » (lycée, voie générale,
Première et Terminale) : une app web unique (Vite + TypeScript, sans framework) qui s'ouvre sur un
launcher. Les modules sont destinés aux professeurs de SVT, de physique-chimie et de maths, utilisés
en classe au vidéoprojecteur, sur Chromebook ou tablette, avec Firefox ou Chrome.

Racine du projet : `/home/marceau/Bureau/Maison de Claude/suite-es/`

## À lire d'abord
1. `docs/API-SOCLE.md` : l'API du socle (coque, contrôles, graphiques, tableau, CSV/PNG, maths, constantes).
2. `src/core/*.ts` si un détail te manque (ne les modifie pas).
3. `src/modules/test-socle/` : exemple minimal d'utilisation (module temporaire, il sera supprimé).

## Règles strictes
- Tu n'écris **que** dans `src/modules/<ton-id>/`. Ne modifie ni `src/core`, ni `package.json`, ni
  aucun autre module, ni la config. Pas de nouvelle dépendance npm (three.js est déjà installé, réservé
  au module Maille 3D). Pas de `git`.
- Si le socle a un manque ou un bug : contourne-le localement dans ton dossier et **signale-le** dans
  ton rapport final.
- Interface **en français** (orthographe soignée, espaces insécables avant les unités, virgule décimale
  via `fmt`/`fixed`).
- **Aucun appel réseau à l'exécution, aucun CDN, aucune police externe** : tout est embarqué. Les
  données réelles sont des fichiers statiques dans ton dossier (`data/`), avec la source citée (dans le
  fichier et dans la fiche prof). Tu peux utiliser le web **pendant le développement** pour récupérer et
  vérifier des données ; si une donnée ne peut pas être vérifiée, ne l'invente pas : simplifie ou
  signale-le.
- **Exactitude scientifique d'abord** : formules et valeurs vérifiées, unités partout, distinction
  visible entre modèle, simulation et données réelles. Utilise les constantes de `core/constants.ts`.
- Accessibilité : contrôles du socle, navigation clavier, contrastes AA, **jamais d'information portée
  par la couleur seule** (motifs, tracés, libellés), cibles tactiles confortables.
- Lisible au vidéoprojecteur : le mode projection (classe `projection` sur `<html>`) agrandit le texte ;
  tes dessins canvas/SVG maison doivent suivre (`isProjection()`, `onProjectionChange`). Mise en page
  correcte à **1024 px** de large (et empilée sous 900 px).
- Performances : animations par `requestAnimationFrame`, arrêtées dans `onCleanup` (et micro, audio,
  timers, écouteurs sur `window`). Pas de calcul bloquant > 100 ms.
- Code lisible, commenté seulement pour le « pourquoi » ; pas de code mort.

## Livrables (dans `src/modules/<id>/`)
1. `meta.ts` (exactement les champs de `ModuleMeta`, valeurs fournies dans ta spec), écrit en premier et
   très soigneusement (une erreur de syntaxe dedans casse le launcher pour tout le monde).
2. `index.ts` + fichiers du module : la simulation / l'outil, fidèle à la spec.
3. `fiche.ts` : notions du BO visées, déroulé de séance de 20 à 30 min, 3 à 5 questions élèves avec
   corrigé, points de vigilance, sources.
4. `*.test.ts` (vitest) : **chaque formule** testée, avec les valeurs de référence de ta spec.

## Vérifications obligatoires avant de rendre
- `npx vitest run src/modules/<id>` → tout passe.
- `npx tsc --noEmit 2>&1 | grep "src/modules/<id>/"` → rien (ignore les erreurs des autres dossiers, en
  cours d'écriture par d'autres agents).
- `npx eslint src/modules/<id>` → rien.
- Un serveur de dev tourne déjà sur http://localhost:5180/ (ne l'arrête pas). Capture et erreurs console :
  `node scripts/shot.mjs <id> --out /tmp/shot-<id>.png` puis regarde l'image (outil Read).
  Aussi : `--projection` et `--width 1024`. Si le serveur ne répond pas, lance le tien :
  `npx vite --port <ton port de secours> --strictPort &` puis `--base http://localhost:<port>/`, et
  arrête-le à la fin.
- Corrige jusqu'à : zéro erreur console, rendu propre en mode normal, projection et 1024 px.

## Rapport final (court, en français)
Fichiers créés ; ce qui est implémenté ; valeurs de référence testées ; résultats des commandes de
vérification ; limites connues ; manques du socle rencontrés ; points à faire relire par un professeur.

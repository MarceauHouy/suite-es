# Contribuer

Merci ! Cette suite est faite pour et avec les professeurs. Toute contribution est bienvenue :
signaler une erreur scientifique, proposer une amélioration de fiche prof, corriger un texte, ajouter
un module.

## Signaler un problème

Ouvrir une *issue* sur GitHub en précisant le module, le navigateur (Firefox, Chrome…), la version
(en ligne ou fichier hors ligne) et ce qui était attendu. Pour une erreur scientifique, citer si
possible une source.

## Installer l'environnement

Prérequis : Node.js ≥ 20 et Git.

```bash
git clone --recurse-submodules https://github.com/MarceauHouy/suite-es.git
cd suite-es
npm ci
npm run dev          # http://localhost:5180
```

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement (rechargement automatique) |
| `npm test` | tests unitaires (formules, valeurs de référence, registre) |
| `npm run lint` | ESLint + vérification des types |
| `npm run build` | site en ligne (`dist/`) **et** fichier unique (`dist-offline/suite-es-hors-ligne.html`) |
| `npm run e2e` | tests de bout en bout (après `npm run build` ; `npx playwright install chromium firefox` la première fois) |
| `npm run build:evolab` | construit EvoLab (sous-module) pour l'inclure dans le site en ligne |
| `node scripts/shot.mjs <id>` | capture d'écran d'un module et erreurs console (serveur de dev lancé) |

## Ajouter un module

1. Créer le dossier `src/modules/<id>/` (`<id>` en minuscules avec tirets : ce sera la route `#/<id>`).
2. Y écrire quatre fichiers (modèles complets dans [`docs/API-SOCLE.md`](docs/API-SOCLE.md)) :
   - `meta.ts` : la fiche d'identité (nom, question d'accroche pour l'élève, niveau, thème, disciplines, sous-thèmes du BO, mots-clés, icône) ;
   - `index.ts` : la fonction `mount({ params, view, onCleanup })` qui construit le module avec le socle
     (`slider`, `Chart`, `DataTable`, `createRng`, `linearFit`…) ;
   - `fiche.ts` : la fiche prof (notions, déroulé de 20 à 30 min, 3 à 5 questions avec corrigé, sources) ;
   - `guide.ts` : le mode d'emploi de l'élève (objectif, 3 à 6 étapes concrètes dans l'interface, mots à connaître) ;
     les questions de la fiche prof y sont reprises pour que l'élève se teste.
3. Ajouter un fichier `*.test.ts` qui teste chaque formule avec des valeurs de référence sourcées.
4. Régénérer le tableau de correspondance : `UPDATE_DOCS=1 npx vitest run src/registry.test.ts`.
5. Vérifier : `npm run lint && npm test && npm run build && npm run e2e`.

C'est tout : le launcher, le routeur, la fiche prof, le mode d'emploi, le mode projection, la réinitialisation et les
deux distributions prennent le module en compte automatiquement.

## Règles

- Interface en français ; unités sur tous les axes ; valeurs scientifiques vérifiées et sourcées.
- Aucun appel réseau à l'exécution, aucun CDN : la suite doit marcher sans Internet.
- Accessibilité : contrastes AA, clavier, information jamais portée par la couleur seule.
- Pas de nouvelle dépendance sans nécessité (le fichier hors ligne embarque tout).
- Une modification = un commit au message clair ; ouvrir une *pull request* vers `main` (la CI lance
  lint, tests, build et tests de bout en bout).

## EvoLab

EvoLab est un projet à part, inclus comme sous-module Git (`evolab/`) : ses contributions se font sur
[son dépôt](https://github.com/MarceauHouy/evolab). Voir [`AUDIT-EVOLAB.md`](AUDIT-EVOLAB.md).

## Licence

En contribuant, vous acceptez que votre contribution soit publiée sous licence MIT.

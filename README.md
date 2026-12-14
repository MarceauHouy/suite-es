# Enseignement scientifique — suite de simulations

[![CI](https://github.com/MarceauHouy/suite-es/actions/workflows/ci.yml/badge.svg)](https://github.com/MarceauHouy/suite-es/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)

**▶ Utiliser l'app en ligne : <https://marceauhouy.github.io/suite-es/>**
· **⬇ Version hors ligne : [suite-es-hors-ligne.html](https://github.com/MarceauHouy/suite-es/releases/latest/download/suite-es-hors-ligne.html)** (un seul fichier, à ouvrir par double-clic)

Suite libre et gratuite de simulations et d'outils interactifs pour l'**enseignement scientifique** du
lycée (tronc commun, voie générale, **Première et Terminale**), pour les professeurs de SVT, de
physique-chimie et de mathématiques. Une seule application : une page d'accueil donne accès à tous les
modules, chacun avec un **mode d'emploi pour l'élève** (question, étapes, mots à connaître, questions
pour se tester) et une **fiche prof** (notions du programme, déroulé de séance de 20 à 30 min,
questions élèves avec corrigé, sources).

![Page d'accueil : les modules classés par niveau et par thème, avec filtres et recherche](docs/captures/launcher.png)

## Points forts

- **Fonctionne sans Internet** : aucune donnée envoyée, aucun service extérieur. En ligne, l'app
  s'installe (PWA) et marche ensuite hors connexion ; hors ligne, un seul fichier HTML suffit, même
  sur un poste de lycée sans réseau.
- **Pensée pour la classe** : mode projection (gros texte, fort contraste) pour le vidéoprojecteur,
  utilisable sur Chromebook et tablette (tactile), Firefox et Chrome.
- **Données exploitables** : chaque graphique et chaque tableau s'exporte en PNG et en CSV (format
  français, s'ouvre directement dans LibreOffice ou Excel) ; import des mesures des élèves en CSV.
- **Valeurs scientifiques vérifiées** : chaque formule est testée avec des valeurs de référence
  (Wien, Stefan, constante solaire, demi-vies, Hardy-Weinberg, Lincoln-Petersen, Malthus…).
- **Accessible** : contrastes WCAG AA, navigation au clavier, information jamais portée par la
  couleur seule.

## Les modules

| Première | Terminale |
|---|---|
| **Thème 1 · Une longue histoire de la matière** — Demi-Vie, Maille 3D | **Thème 1 · Science, climat et société** — ClimatLab, Atmosphère |
| **Thème 2 · Le Soleil, notre source d'énergie** — Corps Noir, Bilan Terre, Ensoleillement | **Thème 2 · Le futur des énergies** — Réseau, Empreinte |
| **Thème 3 · La Terre, un astre singulier** — Ératosthène, Lunaisons, ExoExplorer | **Thème 3 · Une histoire du vivant** — Capture-Recapture, Dérive & Hardy-Weinberg, EvoLab, Phylo, Démographie |
| **Thème 4 · Son et musique, porteurs d'information** — Spectro, Numérison, Décibels | |
| **Projet expérimental et numérique** — LabCapteur | |
| **Mathématiques intégrées (2026)** — Hasard & Modèles | |

Correspondance détaillée avec les sous-thèmes du programme :
[`docs/correspondance-programme.md`](docs/correspondance-programme.md). Captures de chaque module :
[`docs/captures/`](docs/captures/).

Le module **Dérive & Hardy-Weinberg** utilise le moteur d'[EvoLab](https://github.com/MarceauHouy/evolab)
porté en TypeScript ; **EvoLab complet** (laboratoire d'évolution expérimentale) est intégré à la
version en ligne. Voir [`AUDIT-EVOLAB.md`](AUDIT-EVOLAB.md).

## Utiliser

- **En ligne** : ouvrir <https://marceauhouy.github.io/suite-es/>. Pour l'installer : menu du
  navigateur → « Installer l'application » (Chrome, Edge) ou « Ajouter à l'écran d'accueil »
  (tablette). Une fois ouverte, elle fonctionne hors connexion.
- **Hors ligne** : télécharger `suite-es-hors-ligne.html` depuis la
  [dernière Release](https://github.com/MarceauHouy/suite-es/releases/latest), le copier sur le poste
  (clé USB, réseau du lycée) et l'ouvrir par double-clic. Le micro (modules Spectro, LabCapteur) peut
  y être refusé selon le navigateur : chaque module propose alors l'import d'un fichier.

## Lancer, construire, contribuer

```bash
git clone --recurse-submodules https://github.com/MarceauHouy/suite-es.git
cd suite-es
npm ci
npm run dev      # développement : http://localhost:5180
npm test         # tests unitaires
npm run build    # dist/ (site en ligne, PWA) + dist-offline/suite-es-hors-ligne.html
npm run e2e      # tests de bout en bout des deux versions (Playwright)
```

Ajouter un module = ajouter un dossier `src/modules/<id>/` avec trois fichiers : voir
[`CONTRIBUTING.md`](CONTRIBUTING.md) et l'API du socle [`docs/API-SOCLE.md`](docs/API-SOCLE.md).
Choix techniques : [`DECISIONS.md`](DECISIONS.md). État et limites connues : [`RAPPORT.md`](RAPPORT.md).

## Licence

Code sous licence [MIT](LICENSE). Les données embarquées gardent leur source et leurs conditions,
indiquées dans la fiche prof de chaque module. EvoLab : MIT (code) et CC BY 4.0 (contenus).

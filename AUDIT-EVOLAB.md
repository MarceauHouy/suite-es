# Audit d'EvoLab (phase 0)

Date : 3 décembre 2026. EvoLab se trouve dans `suite-es/evolab/` (dépôt Git propre, publié sur
<https://github.com/MarceauHouy/evolab>, tag `v0.1.0`, rien de non commité). Une archive complète de
`suite-es/` a été faite avant toute modification : `../archives/suite-es-avant-suite-2026-12-03.tar.gz`.

## 1. Ce qu'est EvoLab

| Aspect | Constat |
|---|---|
| Nature | Laboratoire d'évolution expérimentale (génétique des populations), « logiciel scientifique, pas un jeu ». Public : lycée et université. |
| Moteur | Python 3 (NumPy, SciPy, Pydantic) ; 7 modèles : Wright-Fisher un locus (sélection, dominance, mutation, migration entre dèmes, fondation, goulots), Moran, multilocus (recombinaison, déséquilibre de liaison, auto-stop), caractère quantitatif, sélection sexuelle (Kirkpatrick), compétition (Leslie-Gower), modèle spatial (clines, expansion). |
| Exécution | Le moteur Python tourne **dans le navigateur** via Pyodide (WebAssembly) dans un Web Worker : environ 31 Mo (runtime 9 Mo, SciPy 14 Mo, NumPy 3 Mo…). |
| Interface | React 19 + TypeScript + Plotly (4,8 Mo), coquille de bureau Tauri 2. Interface **en anglais**, documentation en anglais. |
| Fonctions | Protocoles expérimentaux (groupes témoin/traités, 1 à 10 000 réplicats, balayages), paramètres modifiables en cours de simulation, comparaison à la théorie (moments exacts, formule de Kimura…), analyses statistiques (Welch, Mann-Whitney, ANOVA, Hedges g, Ne, équation du sélectionneur), export PNG/SVG/CSV, fichiers de run reproductibles. 23 expériences guidées. |
| Qualité | Très bonne : 123 tests du moteur contre des résultats exacts ou publiés, parité WebAssembly / Python natif vérifiée (23/23), typecheck et tests de l'interface, paquets Linux construits et lancés. Conventions de versionnement des modèles, étiquetage honnête observé / estimation / théorie. |
| Limites pour la suite | Poids (36 Mo), worker module + `fetch` des fichiers Pyodide : **ne fonctionne pas en `file://`** ; interface en anglais ; outil dense pensé pour un usage « recherche » autant que pour la classe. |

## 2. Correspondance avec la liste des modules

| Module de la liste | Couverture par EvoLab | Commentaire |
|---|---|---|
| 18. Dérive (Hardy-Weinberg, dérive selon N, trajectoires, fixation/perte) | **Couvert entièrement, et au-delà** | Expériences 01 (Hardy-Weinberg), 02 (dérive et taille de population), 15 (variabilité des réplicats), 16 (dérive contre sélection), 06-07 (fondation, goulot). |
| 17. Capture-Recapture | **Non couvert** | Aucun modèle d'échantillonnage écologique ni d'estimation d'effectif. |
| 20. Démographie (Malthus, linéaire, données réelles, ressources) | **Non couvert** | Le modèle polygénique a une régulation de densité et la compétition Leslie-Gower, mais rien sur la démographie humaine, Malthus ou le temps de doublement. |
| 19. Phylo | Non couvert | Pas de phylogénie. |
| Terminale 3.1 « biodiversité et son évolution », 3.2 « l'évolution comme grille de lecture » | Couverts en partie (sélection naturelle, sélection sexuelle, spéciation non) | Matière d'approfondissement pour le professeur. |

## 3. Décision : (c) + intégration du laboratoire complet

**Décision retenue : extraire et porter le cœur du moteur d'EvoLab (option c) pour le module
« Dérive » de la suite, et intégrer EvoLab complet comme module « laboratoire » dans la version en
ligne (option a, limitée à la version en ligne).**

1. **Module 18 « Dérive & Hardy-Weinberg » = moteur EvoLab porté en TypeScript.** Le modèle de
   Wright-Fisher à un locus d'EvoLab (`engine/evolab/models/wf_locus.py` : tirage binomial des 2N
   allèles, sélection avec dominance s et h, proportions de Hardy-Weinberg, attendus théoriques de la
   dérive neutre, probabilité de fixation de Kimura) est réécrit en TypeScript, avec les mêmes
   formules et les mêmes vérifications théoriques que la suite de validation d'EvoLab. C'est ce qui
   permet au module de tenir dans le fichier unique hors ligne (quelques dizaines de Ko au lieu de
   36 Mo) et d'avoir une interface en français, simple, au format commun de la suite.
2. **EvoLab complet devient un module de l'app** (`#/evolab`, « EvoLab — laboratoire complet »),
   accessible depuis le launcher : son build web est copié dans le site GitHub Pages (`evolab/`) et
   chargé à la demande dans la coque commune. Il n'est donc plus une app séparée pour l'utilisateur.
   EvoLab reste développé dans son propre dépôt, inclus dans `suite-es` comme **sous-module Git**
   (historique conservé, pas de copie divergente).
3. **Pas dans le fichier unique hors ligne.** Pyodide (31 Mo) ne se charge pas en `file://` (worker
   module et `fetch` bloqués) et alourdirait de 45 Mo le fichier destiné aux postes sans réseau. Dans
   cette version, la carte EvoLab ouvre une page qui explique comment l'obtenir (version en ligne
   installable, qui fonctionne ensuite hors ligne, ou application de bureau d'EvoLab). Le programme
   de Terminale (dérive, Hardy-Weinberg) reste entièrement couvert hors ligne par le module 18.
4. **Capture-Recapture (17) et Démographie (20) restent des modules à construire** : EvoLab ne les
   couvre pas, et ce ne sont pas des modèles génétiques. Ils ne sont pas absorbés dans un « module
   Vivant » unique (option b écartée) : trois outils distincts et courts collent mieux aux trois
   séances distinctes du programme (3.1, 3.4).

Ce qui n'est **pas** dupliqué : les analyses statistiques avancées, les modèles multilocus,
quantitatif, spatial, de sélection sexuelle et de compétition, la bibliothèque de 23 expériences, les
protocoles et fichiers de run : tout cela reste dans EvoLab, accessible depuis le launcher (version en
ligne).

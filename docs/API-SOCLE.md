# API du socle (`src/core`)

Tout module s'appuie sur ce socle : il garantit que les modules se ressemblent (même coque, mêmes
contrôles, mêmes graphiques, mêmes exports) et partagent le code. Pas de framework : du TypeScript et
du DOM, avec un petit utilitaire `h()`.

## Un module = un dossier

```
src/modules/<id>/
  meta.ts       fiche d'identité (lue par le launcher et le routeur) — obligatoire
  index.ts      point d'entrée, chargé à la demande — obligatoire
  fiche.ts      fiche prof — obligatoire
  guide.ts      mode d'emploi de l'élève — obligatoire
  *.ts          code du module (modèle, vues…)
  *.test.ts     tests unitaires (vitest)
  data/…        données embarquées (CSV/JSON/TS), avec leur source
```

Le registre (`src/core/registry.ts`) découvre les dossiers automatiquement : **ajouter un module =
ajouter un dossier**. L'`id` du `meta.ts` doit être identique au nom du dossier ; la route est `#/<id>`.

### `meta.ts`

```ts
import type { ModuleMeta } from "../../core/registry";
export default {
  id: "demi-vie",
  numero: 1,                       // numéro dans la liste d'origine
  nom: "Demi-Vie",
  resume: "Désintégrations aléatoires, décroissance radioactive et datation.",
  question: "Peut-on prévoir quand un noyau radioactif va se désintégrer ?", // accroche pour l'élève
  niveau: "premiere",              // "premiere" | "terminale"
  theme: "Thème 1 · Une longue histoire de la matière",
  ordreTheme: 1,                   // ordre du thème dans le niveau
  disciplines: ["PC", "SVT"],      // "SVT" | "PC" | "Maths"
  bo: ["1.1", "3.2"],              // sous-thèmes du programme
  motsCles: ["radioactivité", "demi-vie", "datation", "carbone 14"],
  icone: "M12 3 a9 9 0 1 0 0.01 0 M12 12 L12 6", // tracé SVG, boîte 24×24, dessiné au trait
} satisfies ModuleMeta;
```

Garder ce fichier minuscule et sans import de code : il est chargé dès l'ouverture du launcher.

### `index.ts`

```ts
import type { ModuleMount } from "../../core/registry";

const mount: ModuleMount = ({ params, view, onCleanup, offline }) => {
  // params : colonne des réglages ; view : zone de visualisation
  // onCleanup(fn) : arrêter timers, animations, audio, micro… (appelé en quittant et à « Réinitialiser »)
  // offline : vrai dans le fichier unique hors ligne (file://)
};
export default mount;
```

« Réinitialiser » vide `params` et `view`, appelle les nettoyages puis rappelle `mount` : le module
n'a rien à prévoir pour la réinitialisation. Il peut aussi renvoyer une fonction de nettoyage.

### `fiche.ts`

```ts
import type { Fiche } from "../../core/fiche";
export default {
  notions: ["…"],                                   // notions et capacités du BO visées
  prerequis: ["…"],                                 // facultatif
  deroule: [{ duree: "5 min", etape: "…" }],        // séance de 20 à 30 min au total
  questions: [{ q: "…", r: "…" }],                  // 3 à 5 questions élèves avec corrigé
  vigilance: ["…"],                                 // limites du modèle, erreurs fréquentes
  sources: ["…"],                                   // sources des données et des valeurs
} satisfies Fiche;
```

### `guide.ts`

```ts
import type { Guide } from "../../core/guide";
export default {
  objectif: "comprendre que …",                    // suit « Objectif : » (minuscule initiale)
  etapes: ["Onglet <strong>…</strong> : …"],         // 3 à 6 étapes concrètes, avec les libellés exacts de l'interface
  lexique: [{ mot: "Demi-vie T", def: "durée au bout de laquelle …" }], // mots à connaître, définis simplement
} satisfies Guide;
```

Affiché en tête du module (bouton « Mode d'emploi »), ouvert tant que l'élève ne l'a pas replié une fois ;
les questions de la fiche prof y sont reprises, réponses repliées. S'adresser à l'élève (« vous »), sans jargon non défini.

Les chaînes peuvent contenir du HTML simple (`<sub>`, `<sup>`, `<em>`, `<strong>`).

## Contrôles (`core/controls.ts`)

| Fonction | Rôle |
|---|---|
| `slider({ label, min, max, step?, value, unit?, format?, log?, onInput?, onChange?, help? })` | curseur + valeur saisissable + unité |
| `select({ label, options: [{value, label}], value, onChange? })` | liste déroulante |
| `segmented({ … même signature })` | boutons exclusifs (choix visibles d'un coup) |
| `toggle({ label, value, onChange? })` | case à cocher |
| `numberInput({ label, value, min?, max?, unit?, onChange? })` | champ numérique (virgule acceptée) |
| `button(label, onClick, variant?)`, `buttonRow(...btns)` | boutons |
| `group(title, ...children)` | groupe de réglages titré (fieldset) |
| `readout(label, unit?, digits?)` → `{ el, set(value, note?) }` | valeur calculée mise en avant |
| `note(title, html, "info" \| "warning")` | encart pédagogique |
| `tabs(parent, labels, onChange?)` → panneaux | onglets accessibles |

Chaque contrôle renvoie `{ el, value, set(v, notify?), setDisabled(d) }`. Mettre plusieurs `readout`
dans un `h("div", { class: "readouts" }, …)` pour les aligner. Classe `panel` : boîte blanche bordée.

## Graphiques (`core/chart.ts`)

```ts
const chart = new Chart(view, {
  x: { label: "Temps", unit: "s" },                // min, max, log, format, includeZero
  y: { label: "Noyaux restants", min: 0 },
  title: "Décroissance radioactive",
  exportName: "demi-vie",                          // nom des fichiers PNG / CSV
  height: 360,                                     // facultatif (sinon proportionnel à la largeur)
  drawBefore: (ctx, s) => {}, drawAfter: (ctx, s) => {}, // dessins libres (s.x(v), s.y(v) → px)
  onClick: (x, y) => {},
});
chart.setSeries([
  { label: "Tirage 1", x, y, type: "step" },       // line | scatter | bars | step | area | band
  { label: "Modèle N₀·2^(−t/T)", x, y: model, dash: [6, 4] },
  { label: "Incertitude", type: "band", x, y: low, y2: high },
  { label: "", x, y, opacity: 0.3, legend: false }, // série discrète (nombreux tirages)
]);
chart.setAnnotations({ vlines: [{ x: T, label: "T" }], hlines: [{ y: N0 / 2, label: "N₀/2" }],
  xbands: [{ from: 400, to: 800, color: "rgba(0,0,0,.06)", label: "visible" }], points: [{ x, y, label }] });
chart.setAxes({ y: { log: true } });
```

- Chaque série reçoit automatiquement une couleur (palette Okabe-Ito), **un tracé et un marqueur
  différents** : l'information n'est jamais portée par la couleur seule.
- Boutons PNG et CSV intégrés (`toolbar: false` pour les masquer) ; `chart.toPNG()`, `chart.toCSV()`.
- Lecture des valeurs au survol / toucher ; suit le mode projection.
- Exporter une figure SVG maison : `downloadSVGAsPNG(svgEl, nom)` (`core/files.ts`).

## Tableau de données (`core/table.ts`)

```ts
const table = new DataTable(view, {
  columns: [{ key: "t", label: "t", unit: "s" }, { key: "u", label: "U", unit: "V" }],
  rows: [{ t: 0, u: 1.2 }],
  onChange: (rows) => redraw(),
  exportName: "mesures",
});
table.pairs("t", "u");   // { x: number[], y: number[] } (lignes complètes uniquement)
```

Saisie au clavier (Entrée passe à la ligne suivante), ajout/suppression de lignes, import CSV
(séparateur `;`, `,` ou tabulation ; virgule ou point décimal), export CSV.

## Fichiers (`core/files.ts`, `core/csv.ts`)

`downloadCSV(nom, entetes, lignes)`, `downloadBlob`, `downloadCanvasPNG(canvas, nom)`,
`downloadSVGAsPNG(svg, nom)`, `pickFile(accept)`, `importCSV()` → `{ headers, rows }`, `parseCSV`,
`toCSV`. L'export CSV est au format français (`;` et virgule décimale) pour LibreOffice et Excel.

## Mathématiques (`core/math.ts`)

- `createRng(seed)` : générateur reproductible → `next`, `int`, `uniform`, `normal`, `exponential`,
  `binomial` (exacte pour tout n), `poisson` (exacte), `gamma`, `shuffle`, `sample(n, k)`. `randomSeed()`.
- Statistiques : `mean`, `variance`, `std` (corrigé par défaut), `median`, `quantile`, `min`, `max`,
  `histogram(data, bins, lo?, hi?)`, `ciMean95(data)` (Student), `ciProportion95(k, n)` (Wilson),
  `tQuantile975(df)`.
- Régressions : `linearFit`, `quadraticFit`, `exponentialFit` → `{ coef, r2, f, equation }`.
- Divers : `linspace`, `clamp`, `lerp`, `degToRad`, `radToDeg`.

## Format (`core/format.ts`) et constantes (`core/constants.ts`)

- `fmt(x, chiffres = 3)` (format français, notation scientifique si besoin), `fixed(x, décimales)`,
  `fmtSci(x)` → « 2,898 × 10⁻³ », `withUnit(x, "nm")`, `pct(x)`, `sup(n)`, `parseNumber("3,5")`.
- Constantes : `C`, `H`, `KB`, `NA`, `SIGMA`, `WIEN_B`, `SOLAR_CONSTANT` (1 361 W·m⁻²),
  `EARTH_ALBEDO` (0,3), `EARTH_RADIUS_KM` (6 371), `SUN_TEMPERATURE`, `AU`, `SUN_RADIUS`,
  `C14_HALF_LIFE_YEARS` (5 730), `K40_HALF_LIFE_YEARS` (1,248 × 10⁹), `I0_SOUND`,
  `kelvinToCelsius`, `celsiusToKelvin`. Utiliser ces constantes plutôt que de les redéfinir.

## DOM (`core/dom.ts`) et projection (`core/projection.ts`)

- `h(tag, attrs, ...enfants)` : `on…` = écouteur, `html` = innerHTML (contenu de confiance), `style`
  objet ou chaîne. `svg(tag, attrs, ...)`, `icon(d, taille)`, `newId(prefixe)`.
- `isProjection()`, `onProjectionChange(cb)` : pour adapter un dessin canvas/SVG maison au mode
  projection (les graphiques `Chart` le font seuls).

## Règles communes

- Interface en français ; unités sur tous les axes ; valeurs scientifiques vérifiées et sourcées.
- Aucun appel réseau à l'exécution, aucun CDN : tout est embarqué.
- Accessibilité : contrôles du socle (labels reliés, clavier), contrastes AA, pas d'information par la
  couleur seule, éléments interactifs utilisables au doigt (≥ 44 px de haut si possible).
- Lisible au vidéoprojecteur (mode projection) et utilisable à 1024 px de large et sur tablette.
- Animations par `requestAnimationFrame`, arrêtées dans `onCleanup`.

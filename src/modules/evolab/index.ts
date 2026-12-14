// EvoLab complet (sous-module evolab/, build web copié dans le site en ligne sous evolab/).
// Moteur Python exécuté dans le navigateur (Pyodide) : ≈ 36 Mo, chargé seulement à la demande.
import type { ModuleMount } from "../../core/registry";
import { h } from "../../core/dom";
import { note } from "../../core/controls";

const ONLINE = "https://marceauhouy.github.io/suite-es/#/evolab";
const REPO = "https://github.com/MarceauHouy/evolab";

const EXPERIENCES: [string, string][] = [
  ["01 — Hardy-Weinberg", "proportions génotypiques p², 2pq, q²"],
  ["02 — Dérive et taille de population", "fixation et perte selon N"],
  ["15 — Variabilité des réplicats", "le hasard d'une population à l'autre"],
  ["16 — Dérive contre sélection", "quand la sélection l'emporte sur le hasard"],
  ["03 / 04 — Sélection d'un allèle dominant / récessif", "vitesse de la sélection naturelle"],
  ["06 / 07 — Effet fondateur, goulot d'étranglement", "perte de diversité"],
  ["08 — Migration", "les échanges homogénéisent les populations"],
  ["20 — Sélection sexuelle", "choix des femelles et caractère exagéré"],
];

const mount: ModuleMount = ({ params, view }) => {
  params.append(
    h("p", null, "EvoLab est le laboratoire d'évolution expérimentale dont le moteur alimente aussi le module ", h("a", { href: "#/derive" }, "Dérive & Hardy-Weinberg"), "."),
    h("p", null, "Expériences guidées utiles en Terminale (bibliothèque d'EvoLab, menu « Library ») :"),
    h("ul", { class: "evolab-list" }, ...EXPERIENCES.map(([t, d]) => h("li", null, h("strong", null, t), " : ", d))),
    note("Interface en anglais", "EvoLab est un logiciel scientifique complet (groupes témoins, réplicats, analyses statistiques). Pour une séance courte, le module <a href=\"#/derive\">Dérive & Hardy-Weinberg</a> suffit souvent."));

  if (__OFFLINE__) {
    view.append(h("div", { class: "panel" },
      h("h2", null, "EvoLab n'est pas inclus dans la version hors ligne"),
      h("p", null, "Son moteur de simulation (Python dans le navigateur, environ 36 Mo) ne peut pas fonctionner depuis un simple fichier ouvert par double-clic."),
      h("ul", null,
        h("li", null, "Version en ligne de la suite : ", h("a", { href: ONLINE, rel: "noopener" }, ONLINE), " — une fois ouverte puis installée (« Installer l'application »), elle fonctionne aussi sans connexion."),
        h("li", null, "Application de bureau d'EvoLab (Linux, Windows, macOS) : ", h("a", { href: `${REPO}/releases`, rel: "noopener" }, "téléchargements d'EvoLab"), "."),
        h("li", null, "Pour la dérive génétique et Hardy-Weinberg, le module ", h("a", { href: "#/derive" }, "Dérive & Hardy-Weinberg"), " fonctionne hors ligne."))));
    return;
  }

  const frameBox = h("div", { class: "evolab-frame" });
  const start = h("button", { type: "button", class: "btn btn-primary", onclick: () => launch() }, "Démarrer EvoLab");
  const status = h("p", { role: "status", class: "muted" });
  const intro = h("div", { class: "panel" },
    h("h2", null, "Démarrer le laboratoire"),
    h("p", null, "Le premier démarrage télécharge environ 36 Mo (moteur Python, NumPy, SciPy), puis EvoLab reste en cache et fonctionne hors connexion. Le moteur met quelques secondes à se lancer. Son interface, en anglais, est prévue pour un écran d'ordinateur : sur téléphone, elle est à l'étroit."),
    h("div", { class: "btn-row" }, start, h("a", { class: "btn", href: "./evolab/index.html", target: "_blank", rel: "noopener" }, "Ouvrir dans un nouvel onglet")),
    status);
  view.append(intro, frameBox);

  async function launch() {
    start.disabled = true;
    status.textContent = "Recherche d'EvoLab…";
    const ok = await fetch("./evolab/index.html", { method: "HEAD" }).then((r) => r.ok && (r.headers.get("content-type") ?? "").includes("html")).catch(() => false);
    if (!ok) {
      status.textContent = ""; start.disabled = false;
      intro.append(note("EvoLab n'est pas inclus dans ce build", "Construire EvoLab puis le site : <code>npm run build:evolab</code> puis <code>npm run build</code>.", "warning"));
      return;
    }
    intro.remove();
    const iframe = h("iframe", { src: "./evolab/index.html", title: "EvoLab — laboratoire d'évolution expérimentale", allow: "fullscreen" });
    frameBox.append(iframe);
    iframe.focus();
  }
};

export default mount;

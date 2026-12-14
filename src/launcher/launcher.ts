// Page d'accueil : cartes des modules par niveau puis par thème, filtres, recherche, fiches prof.
import { h, icon } from "../core/dom";
import { DISCIPLINES, NIVEAUX, loadFiche, modules, type Discipline, type ModuleMeta, type Niveau } from "../core/registry";
import { openFicheDialog } from "../core/fiche";
import { isProjection, onProjectionChange, toggleProjection } from "../core/projection";

const REPO = "https://github.com/MarceauHouy/suite-es";
const state = { query: "", niveaux: new Set<Niveau>(), disciplines: new Set<Discipline>() };
let unsub: (() => void) | undefined;

/** Texte sans accents ni majuscules, pour la recherche (NFKD : « CO₂ » devient « co2 »). */
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

function matches(m: ModuleMeta): boolean {
  if (state.niveaux.size && !state.niveaux.has(m.niveau)) return false;
  if (state.disciplines.size && !m.disciplines.some((d) => state.disciplines.has(d))) return false;
  if (!state.query) return true;
  // Début de mot (le point en fait partie : « 1.2 » est un sous-thème), pas sous-chaîne : « son » ne doit pas trouver « saisons » ni « poissons ».
  const mots = (s: string) => norm(s).split(/[^\p{L}\p{N}.]+/u).filter(Boolean);
  const hay = mots([m.nom, m.question, m.resume, m.theme, ...m.motsCles, ...m.bo, String(m.numero)].join(" "));
  return mots(state.query).every((w) => hay.some((x) => x.startsWith(w)));
}

function card(m: ModuleMeta): HTMLElement {
  return h("article", { class: "card", "data-id": m.id },
    h("div", { class: "card-icon" }, icon(m.icone, 22)),
    h("div", { class: "card-body" },
      h("h4", null, h("a", { href: `#/${m.id}`, class: "card-link" }, m.nom)),
      h("p", { class: "card-question" }, m.question),
      h("p", { class: "card-resume" }, m.resume),
      h("p", { class: "card-tags" },
        ...m.disciplines.map((d) => h("span", { class: `tag tag-${d.toLowerCase()}`, title: DISCIPLINES[d] }, d)),
        h("span", { class: "tag tag-bo", title: "Sous-thèmes du programme" }, `BO ${m.bo.join(", ")}`))),
    h("button", { type: "button", class: "btn btn-small card-fiche", "aria-label": `Fiche prof : ${m.nom}`, onclick: async () => openFicheDialog(m, await loadFiche(m.id)) }, "Fiche prof"));
}

function chip(label: string, pressed: boolean, onToggle: () => void): HTMLButtonElement {
  const b = h("button", { type: "button", class: "chip", "aria-pressed": String(pressed) }, label);
  b.addEventListener("click", () => { onToggle(); b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true"); });
  return b;
}

function aboutDialog(): void {
  const dlg = h("dialog", { class: "dialog", "aria-labelledby": "about-title" },
    h("header", { class: "dialog-head" }, h("h2", { id: "about-title" }, "À propos"), h("button", { type: "button", class: "btn btn-primary", onclick: () => dlg.close() }, "Fermer")),
    h("p", null, "Suite libre de simulations et d'outils pour l'enseignement scientifique du lycée (tronc commun, voie générale, Première et Terminale), destinée aux professeurs de SVT, de physique-chimie et de mathématiques."),
    h("ul", null,
      h("li", null, "Fonctionne sans connexion : aucune donnée n'est envoyée, aucun service extérieur n'est appelé."),
      h("li", null, __OFFLINE__ ? "Vous utilisez la version hors ligne (fichier unique)." : "Version en ligne installable : menu du navigateur → « Installer » ou « Ajouter à l'écran d'accueil »."),
      h("li", null, "Code sous licence MIT. Contributions bienvenues : ", h("a", { href: REPO, rel: "noopener" }, "dépôt GitHub"), "."),
      h("li", null, "Les valeurs scientifiques et les sources sont indiquées dans la fiche prof de chaque module.")),
    h("p", { class: "muted" }, "Version 0.1.0"));
  dlg.addEventListener("close", () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
}

export function renderLauncher(root: HTMLElement, notice?: string): void {
  unsub?.();
  document.title = "Enseignement scientifique — suite de simulations";
  const results = h("div", { class: "launcher-results" });
  const count = h("p", { class: "muted", role: "status", "aria-live": "polite" });

  const refresh = () => {
    const list = modules.filter(matches);
    count.textContent = `${list.length} module${list.length > 1 ? "s" : ""} sur ${modules.length}`;
    results.replaceChildren();
    const levels = h("div", { class: "levels" });
    for (const niv of ["premiere", "terminale"] as Niveau[]) {
      const ofLevel = list.filter((m) => m.niveau === niv);
      if (!ofLevel.length) continue;
      const sec = h("section", { class: "level", "aria-labelledby": `niv-${niv}` }, h("h2", { id: `niv-${niv}` }, NIVEAUX[niv]));
      const themes = [...new Set(ofLevel.map((m) => m.theme))];
      for (const t of themes) {
        sec.append(h("h3", { class: "theme-title" }, t), h("div", { class: "cards" }, ...ofLevel.filter((m) => m.theme === t).map(card)));
      }
      levels.append(sec);
    }
    if (list.length) results.append(levels);
    if (!list.length) results.append(h("p", { class: "empty" }, "Aucun module ne correspond. Modifiez la recherche ou les filtres."));
  };

  const search = h("input", { type: "search", id: "recherche", placeholder: "Ex. : demi-vie, CO₂…", value: state.query, autocomplete: "off" });
  search.addEventListener("input", () => { state.query = search.value.trim(); refresh(); });
  const toggleIn = <T>(set: Set<T>, v: T) => () => { if (set.has(v)) set.delete(v); else set.add(v); refresh(); };

  const projBtn = h("button", { type: "button", class: "btn", "aria-pressed": String(isProjection()), onclick: toggleProjection, title: "Gros texte et fort contraste pour le vidéoprojecteur" }, "Projection");
  unsub = onProjectionChange((on) => projBtn.setAttribute("aria-pressed", String(on)));

  root.replaceChildren(
    h("div", { class: "launcher" },
      h("header", { class: "launcher-head" },
        h("div", null,
          h("h1", { tabindex: "-1" }, "Enseignement scientifique"),
          h("p", { class: "subtitle" }, "Des simulations pour manipuler et comprendre le cours — Première et Terminale, voie générale")),
        h("div", { class: "btn-row" }, projBtn, h("button", { type: "button", class: "btn", onclick: aboutDialog }, "À propos"))),
      notice ? h("p", { class: "note note-warning", role: "alert" }, notice) : null,
      h("ol", { class: "how-to", "aria-label": "Comment ça marche" },
        h("li", null, h("strong", null, "Choisissez une activité"), " dans la colonne de votre niveau, sous le thème du cours (ou cherchez un mot : « saisons », « ADN »…)."),
        h("li", null, h("strong", null, "Lisez le mode d'emploi"), " en haut de l'activité : la question, les étapes et les mots à connaître."),
        h("li", null, h("strong", null, "Manipulez les réglages"), " et observez les résultats. Testez-vous avec les questions à la fin du mode d'emploi.")),
      h("div", { class: "launcher-tools", role: "search" },
        h("label", { for: "recherche", class: "sr-only" }, "Rechercher un module"),
        search,
        h("div", { class: "chips", role: "group", "aria-label": "Filtrer par niveau" },
          ...(["premiere", "terminale"] as Niveau[]).map((n) => chip(NIVEAUX[n], state.niveaux.has(n), toggleIn(state.niveaux, n)))),
        h("div", { class: "chips", role: "group", "aria-label": "Filtrer par discipline" },
          ...(["SVT", "PC", "Maths"] as Discipline[]).map((d) => chip(d === "PC" ? "Physique-chimie" : d === "Maths" ? "Maths" : "SVT", state.disciplines.has(d), toggleIn(state.disciplines, d)))),
        count),
      h("main", { id: "contenu" }, results),
      h("footer", { class: "launcher-foot muted" },
        "Logiciel libre (MIT) · fonctionne hors ligne · ",
        h("a", { href: REPO, rel: "noopener" }, "code source"))));
  refresh();
}

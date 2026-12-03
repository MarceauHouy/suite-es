// Coque commune des modules : en-tête (nom, niveau, thème), paramètres, visualisation,
// boutons Accueil / Fiche prof / Projection / Réinitialiser. La réinitialisation remonte le module à neuf.
import { h } from "./dom";
import { NIVEAUX, loadFiche, loadMount, type ModuleContext, type ModuleMeta } from "./registry";
import { openFicheDialog } from "./fiche";
import { isProjection, onProjectionChange, toggleProjection } from "./projection";

/** Construit la page du module dans `root` et le monte. Renvoie la fonction de sortie. */
export async function openModule(root: HTMLElement, meta: ModuleMeta): Promise<() => void> {
  const params = h("div", { class: "module-params-inner" });
  const view = h("div", { class: "module-view-inner" });
  const projBtn = h("button", { type: "button", class: "btn", "aria-pressed": String(isProjection()), onclick: toggleProjection, title: "Gros texte et fort contraste pour le vidéoprojecteur" }, "Projection");
  const unsubProj = onProjectionChange((on) => projBtn.setAttribute("aria-pressed", String(on)));
  const paramsAside = h("aside", { class: "module-params", "aria-label": "Paramètres" }, params);
  const hideBtn = h("button", { type: "button", class: "btn", "aria-expanded": "true", "aria-controls": "module-params", onclick: () => {
    const hidden = paramsAside.toggleAttribute("hidden");
    hideBtn.setAttribute("aria-expanded", String(!hidden));
    hideBtn.textContent = hidden ? "Afficher les réglages" : "Masquer les réglages";
    window.dispatchEvent(new Event("resize"));
  } }, "Masquer les réglages");
  paramsAside.id = "module-params";
  const title = h("h1", { tabindex: "-1" }, meta.nom);
  const page = h("div", { class: "module", "data-module": meta.id },
    h("header", { class: "module-head" },
      h("a", { href: "#/", class: "btn btn-home", title: "Retour à la liste des modules" }, "← Accueil"),
      h("div", { class: "module-title" }, title,
        h("p", null, `${NIVEAUX[meta.niveau]} · ${meta.theme} · BO ${meta.bo.join(", ")} · ${meta.disciplines.join(", ")}`)),
      h("div", { class: "btn-row module-actions" },
        h("button", { type: "button", class: "btn", onclick: async () => openFicheDialog(meta, await loadFiche(meta.id)) }, "Fiche prof"),
        hideBtn,
        projBtn,
        h("button", { type: "button", class: "btn", onclick: () => void mount(), title: "Revenir aux réglages de départ" }, "Réinitialiser"))),
    h("div", { class: "module-body" }, paramsAside, h("main", { class: "module-view", id: "contenu" }, view)));
  root.replaceChildren(page);
  document.title = `${meta.nom} — Enseignement scientifique`;
  title.focus({ preventScroll: true });

  let cleanups: (() => void)[] = [];
  const runCleanups = () => { for (const c of cleanups.splice(0).reverse()) { try { c(); } catch (e) { console.error(e); } } };

  async function mount() {
    runCleanups();
    params.replaceChildren(); view.replaceChildren();
    const ctx: ModuleContext = { params, view, meta, onCleanup: (fn) => cleanups.push(fn), offline: __OFFLINE__ };
    try {
      const m = await loadMount(meta.id);
      const ret = await m(ctx);
      if (typeof ret === "function") cleanups.push(ret);
    } catch (e) {
      console.error(e);
      view.replaceChildren(h("div", { class: "note note-warning", role: "alert" }, h("strong", null, "Le module n'a pas pu démarrer. "), String(e instanceof Error ? e.message : e)));
    }
  }
  await mount();
  return () => { runCleanups(); unsubProj(); cleanups = []; };
}

// Fiche prof : notions du BO, déroulé de séance, questions élèves avec corrigé. Affichée dans une boîte de dialogue imprimable.
import { h } from "./dom";
import type { ModuleMeta } from "./registry";
import { NIVEAUX } from "./registry";

export interface Fiche {
  /** Notions et capacités du programme visées (HTML court autorisé : <sub>, <sup>, <em>). */
  notions: string[];
  /** Prérequis éventuels. */
  prerequis?: string[];
  /** Déroulé de séance (20 à 30 min au total). */
  deroule: { duree: string; etape: string }[];
  /** 3 à 5 questions élèves avec leur corrigé. */
  questions: { q: string; r: string }[];
  /** Points de vigilance, limites du modèle, erreurs fréquentes. */
  vigilance?: string[];
  /** Sources des données et des valeurs scientifiques. */
  sources?: string[];
}

export function renderFiche(meta: ModuleMeta, f: Fiche): HTMLElement {
  const li = (s: string) => h("li", { html: s });
  return h("article", { class: "fiche" },
    h("p", { class: "fiche-meta" }, `${NIVEAUX[meta.niveau]} · ${meta.theme} · BO ${meta.bo.join(", ")} · ${meta.disciplines.join(", ")}`),
    h("h3", null, "Notions du programme visées"), h("ul", null, ...f.notions.map(li)),
    f.prerequis?.length ? h("div", null, h("h3", null, "Prérequis"), h("ul", null, ...f.prerequis.map(li))) : null,
    h("h3", null, "Déroulé de séance"),
    h("table", { class: "fiche-deroule" }, h("thead", null, h("tr", null, h("th", { scope: "col" }, "Durée"), h("th", { scope: "col" }, "Étape"))),
      h("tbody", null, ...f.deroule.map((d) => h("tr", null, h("td", null, d.duree), h("td", { html: d.etape }))))),
    h("h3", null, "Questions élèves"),
    h("ol", { class: "fiche-questions" }, ...f.questions.map((q) => h("li", null, h("p", { html: q.q }), h("details", null, h("summary", null, "Corrigé"), h("div", { html: q.r }))))),
    f.vigilance?.length ? h("div", null, h("h3", null, "Points de vigilance"), h("ul", null, ...f.vigilance.map(li))) : null,
    f.sources?.length ? h("div", null, h("h3", null, "Sources"), h("ul", { class: "fiche-sources" }, ...f.sources.map(li))) : null);
}

/** Ouvre la fiche dans une boîte de dialogue modale (Échap pour fermer, bouton Imprimer). */
export function openFicheDialog(meta: ModuleMeta, f: Fiche | null): void {
  const content = f ? renderFiche(meta, f) : h("p", null, "Fiche prof non disponible pour ce module.");
  const dlg = h("dialog", { class: "dialog dialog-fiche", "aria-labelledby": "fiche-title" },
    h("header", { class: "dialog-head" },
      h("h2", { id: "fiche-title" }, `Fiche prof — ${meta.nom}`),
      h("div", { class: "btn-row" },
        h("button", { type: "button", class: "btn", onclick: () => { document.body.classList.add("printing-fiche"); window.print(); document.body.classList.remove("printing-fiche"); } }, "Imprimer"),
        h("button", { type: "button", class: "btn btn-primary", onclick: () => dlg.close() }, "Fermer"))),
    content);
  dlg.addEventListener("close", () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

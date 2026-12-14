// Mode d'emploi pour l'élève : objectif, étapes à suivre dans l'interface, mots à connaître,
// questions pour se tester (reprises de la fiche prof). Affiché en tête du module, repliable.
import { h } from "./dom";
import type { Fiche } from "./fiche";

export interface Guide {
  /** Ce que l'élève va comprendre ou savoir faire, en une phrase (HTML court autorisé). */
  objectif: string;
  /** Étapes concrètes dans l'interface, dans l'ordre (3 à 6, HTML court autorisé). */
  etapes: string[];
  /** Mots du module à connaître, définis simplement. */
  lexique?: { mot: string; def: string }[];
  /** false : pas de ligne « réglages / graphiques / Réinitialiser » (module sans réglages, comme EvoLab). */
  aideReglages?: false;
}

const KEY = "suite-es:guide-vu:";

/** Le guide s'ouvre tout seul tant que l'élève ne l'a pas replié une fois dans ce module (choix mémorisé). */
export function guideOuvertParDefaut(id: string): boolean {
  try { return localStorage.getItem(KEY + id) === null; } catch { return true; }
}
export function memoriserGuide(id: string): void {
  try { localStorage.setItem(KEY + id, "1"); } catch { /* stockage indisponible : le guide se rouvrira */ }
}

export function renderGuide(g: Guide, question: string, fiche: Fiche | null): HTMLElement {
  const li = (s: string) => h("li", { html: s });
  return h("div", { class: "guide-body" },
    h("p", { class: "guide-question" }, question),
    h("p", null, h("strong", null, "Objectif : "), h("span", { html: g.objectif })),
    h("div", { class: "guide-cols" },
      h("div", null,
        h("h3", null, "Comment faire"),
        h("ol", { class: "guide-etapes" }, ...g.etapes.map(li)),
        g.aideReglages === false ? null : h("p", { class: "help" }, "Changez les réglages, puis observez les résultats. Survolez ou touchez un graphique pour lire une valeur. « Réinitialiser » remet les réglages de départ.")),
      g.lexique?.length ? h("div", null,
        h("h3", null, "Mots à connaître"),
        h("dl", { class: "guide-lexique" }, ...g.lexique.flatMap((l) => [h("dt", null, l.mot), h("dd", { html: l.def })]))) : null),
    fiche?.questions.length ? h("details", { class: "guide-verif" },
      h("summary", null, `Pour vérifier que vous avez compris (${fiche.questions.length} questions)`),
      h("ol", { class: "guide-questions fiche-questions" }, ...fiche.questions.map((q) =>
        h("li", null, h("p", { html: q.q }), h("details", null, h("summary", null, "Voir la réponse"), h("div", { html: q.r })))))) : null);
}

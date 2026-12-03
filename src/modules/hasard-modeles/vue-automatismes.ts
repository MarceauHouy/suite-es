// Onglet « Automatismes » : séries d'exercices courts corrigés, mode élève et mode « au tableau ».
import { toggle, slider, segmented, numberInput, button, buttonRow, group, readout } from "../../core/controls";
import { h, newId } from "../../core/dom";
import { fmt } from "../../core/format";
import { randomSeed } from "../../core/math";
import { TYPES_EXERCICES, genererSerie, verifier, type Exercice } from "./evolutions";

export function montageAutomatismes(params: HTMLElement, view: HTMLElement): void {
  const types = TYPES_EXERCICES.map((t) => ({ id: t.id, c: toggle({ label: t.label, value: true }) }));
  const nombre = slider({ label: "Nombre de questions", min: 5, max: 20, step: 1, value: 10 });
  const graine = numberInput({ label: "Graine de la série", value: 100, min: 0, max: 2 ** 31 - 1, digits: 10 });
  const mode = segmented({ label: "Mode", value: "eleve", options: [{ value: "eleve", label: "Élève (saisie)" }, { value: "tableau", label: "Au tableau" }], onChange: () => afficher() });
  params.append(
    group("Mode", mode.el),
    group("Série", nombre.el, graine.el,
      buttonRow(button("Nouvelle série", () => { graine.set(randomSeed()); demarrer(); }, "primary"), button("Rejouer cette série", () => demarrer())),
      h("p", { class: "help" }, "Noter la graine pour redonner exactement la même série (mêmes types cochés, même nombre de questions).")),
    group("Types d'exercices", ...types.map((t) => t.c.el)),
  );

  let serie: Exercice[] = [];
  let i = 0;
  let resultats: ("juste" | "faux" | null)[] = [];
  let corrigee = false;
  const score = readout("Score"), progression = readout("Question");
  const zone = h("div", { class: "hm-auto" });
  view.append(h("div", { class: "readouts" }, progression.el, score.el), zone);

  function demarrer(): void {
    serie = genererSerie(types.filter((t) => t.c.value).map((t) => t.id), Math.round(nombre.value), Math.round(graine.value));
    i = 0; resultats = serie.map(() => null); corrigee = false;
    afficher();
  }

  function majCompteurs(): void {
    const faits = resultats.filter((r) => r !== null).length;
    if (mode.value === "tableau") score.set("—", "non compté en mode tableau");
    else score.set(`${resultats.filter((r) => r === "juste").length} / ${faits}`);
    progression.set(i < serie.length ? `${i + 1} / ${serie.length}` : "Terminé");
  }

  function correction(e: Exercice): HTMLElement {
    return h("div", { class: "hm-correction" }, h("div", { html: e.correction }),
      h("p", { class: "help" }, `Réponse attendue : ${fmt(Math.round(e.reponse * 10 ** e.decimales) / 10 ** e.decimales, 10)}${e.unite ? " " + e.unite : ""}${e.tolerance ? ` (tolérance ± ${fmt(e.tolerance, 3)})` : " (valeur exacte)"}.`));
  }

  function afficher(): void {
    majCompteurs();
    if (i >= serie.length) return bilan();
    const e = serie[i];
    const nav = buttonRow(
      button("← Précédente", () => { i--; corrigee = resultats[i] !== null; afficher(); }),
      button(i === serie.length - 1 ? "Terminer" : "Question suivante →", () => { i++; corrigee = i < serie.length && resultats[i] !== null; afficher(); }, "primary"),
    );
    (nav.firstElementChild as HTMLButtonElement).disabled = i === 0;

    if (mode.value === "tableau") {
      const zoneCorr = h("div");
      const voir = button("Afficher la correction", () => { zoneCorr.replaceChildren(correction(e)); voir.remove(); }, "primary");
      zone.replaceChildren(h("div", { class: "panel hm-tableau" },
        h("p", { class: "hm-enonce", html: e.enonce }), h("p", { class: "help" }, e.arrondi), voir, zoneCorr), nav);
      return;
    }

    const id = newId("rep");
    const champ = h("input", { type: "text", id, inputmode: "decimal", autocomplete: "off", class: "hm-champ" });
    const retour = h("div", { "aria-live": "polite" });
    const valider = button("Valider", () => {
      const v = verifier(champ.value, e.reponse, e.tolerance);
      if (v === "illisible") { retour.replaceChildren(h("p", { class: "hm-verdict" }, "Réponse illisible : saisir un nombre (virgule acceptée).")); return; }
      resultats[i] = v; corrigee = true; champ.disabled = true; valider.disabled = true;
      retour.replaceChildren(h("p", { class: `hm-verdict hm-${v}` }, v === "juste" ? "✓ Juste !" : "✗ Faux."), correction(e));
      majCompteurs();
    }, "primary");
    champ.addEventListener("keydown", (ev) => { if (ev.key === "Enter") valider.click(); });
    if (corrigee) { champ.disabled = true; valider.disabled = true; retour.replaceChildren(h("p", { class: `hm-verdict hm-${resultats[i]}` }, resultats[i] === "juste" ? "✓ Juste" : "✗ Faux"), correction(e)); }
    zone.replaceChildren(h("div", { class: "panel" },
      h("p", { class: "hm-enonce-eleve", html: e.enonce }), h("p", { class: "help" }, e.arrondi),
      h("div", { class: "control" }, h("label", { for: id }, "Votre réponse"), h("div", { class: "input-unit" }, champ, e.unite ? h("span", { class: "unit" }, e.unite) : null)),
      buttonRow(valider), retour), nav);
    if (!corrigee) champ.focus({ preventScroll: true });
  }

  function bilan(): void {
    const justes = resultats.filter((r) => r === "juste").length;
    zone.replaceChildren(h("div", { class: "panel" },
      h("h3", null, mode.value === "tableau" ? "Série terminée" : `Série terminée : ${justes} réponse${justes > 1 ? "s" : ""} juste${justes > 1 ? "s" : ""} sur ${serie.length}`),
      h("ol", null, ...serie.map((e, k) => h("li", null, h("span", { html: e.enonce }), " ",
        h("strong", null, resultats[k] === "juste" ? "— Juste" : resultats[k] === "faux" ? "— Faux" : "— Non répondu")))),
      buttonRow(button("Revoir la première question", () => { i = 0; corrigee = resultats[0] !== null; afficher(); }), button("Rejouer cette série", () => demarrer(), "primary"))));
  }

  demarrer();
}

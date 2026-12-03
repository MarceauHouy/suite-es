// Onglet « Simulations aléatoires » : fréquence observée et probabilité (loi des grands nombres).
import { select, slider, segmented, toggle, numberInput, button, buttonRow, group, readout, note } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { randomSeed } from "../../core/math";
import { construireExperience, Serie, type Experience, type IdExperience, type ReglagesExperience } from "./hasard";

const EXPERIENCES: { value: IdExperience; label: string; aide: string }[] = [
  { value: "piece", label: "Pile ou face", aide: "Pièce équilibrée : P(Pile) = 1/2." },
  { value: "de", label: "Dé équilibré", aide: "Six faces équiprobables : P(6) = 1/6." },
  { value: "de-truque", label: "Dé truqué", aide: "Dé lesté : P(6) = 0,3 et 0,14 pour chacune des autres faces." },
  { value: "urne", label: "Urne (tirage avec remise)", aide: "On tire une boule, on note sa couleur, on la remet." },
  { value: "naissance", label: "Naissance : fille ou garçon", aide: "Deux modèles possibles : la loi de probabilité est une hypothèse, elle ne se démontre pas." },
  { value: "croix-pile", label: "Croix ou pile (d’Alembert)", aide: "Deux lancers d'une pièce : obtient-on au moins un pile ? D'Alembert pensait 2/3 ; le modèle équiprobable donne 3/4." },
  { value: "trois-des", label: "Somme de trois dés (Toscane)", aide: "Le 10 sort-il plus souvent que le 9 ? P(9) = 25/216 et P(10) = 27/216." },
  { value: "perso", label: "Expérience personnalisée", aide: "Épreuve de Bernoulli : succès avec la probabilité p." },
];
const MAX_LANCERS = 200_000;

export function montageSimulation(params: HTMLElement, view: HTMLElement): void {
  const reglages: ReglagesExperience = { urne: [3, 2, 5], p: 0.3, naissance: "egal" };
  let exp: Experience = construireExperience("piece", reglages);
  let series: Serie[] = [];
  let suivie = exp.suivie;

  const choix = select({ label: "Expérience", options: EXPERIENCES, value: "piece", onChange: () => changerExperience() });
  const aide = h("p", { class: "help" });
  const urne = (["Rouges", "Vertes", "Bleues"] as const).map((c, i) => slider({
    label: `Boules ${c.toLowerCase()}`, min: 0, max: 10, step: 1, value: reglages.urne[i],
    onChange: (v) => { reglages.urne[i] = v; changerExperience(); },
  }));
  const pPerso = slider({ label: "Probabilité p du succès", min: 0, max: 1, step: 0.01, value: reglages.p, format: (v) => fixed(v, 2), onChange: (v) => { reglages.p = v; changerExperience(); } });
  const modeleNaissance = segmented({
    label: "Modèle choisi", value: "egal",
    options: [{ value: "egal", label: "1/2 – 1/2" }, { value: "reel", label: "105 garçons pour 100 filles" }],
    onChange: (v) => { reglages.naissance = v; changerExperience(); },
  });
  const zoneSuivie = h("div");
  const nbSeries = slider({ label: "Nombre de séries superposées", min: 1, max: 5, step: 1, value: 3, onChange: () => recommencer() });
  const graine = numberInput({ label: "Graine (même graine = mêmes tirages)", value: 2026, min: 0, max: 2 ** 31 - 1, digits: 10, onChange: () => recommencer() });
  const boutons = [1, 10, 100, 10_000].map((k) => button(k === 1 ? "1 fois" : `${fmt(k, 6)} fois`, () => lancer(k), k === 100 ? "primary" : "secondary"));
  const logX = toggle({ label: "Axe des répétitions logarithmique", value: true, onChange: (v) => { chart.setAxes({ x: { log: v } }); } });

  params.append(
    group("Expérience aléatoire", choix.el, aide, ...urne.map((u) => u.el), pPerso.el, modeleNaissance.el, zoneSuivie),
    group("Lancer (chaque série)", buttonRow(...boutons), buttonRow(button("Recommencer", () => recommencer()))),
    group("Réglages", nbSeries.el, graine.el, buttonRow(button("Graine au hasard", () => { graine.set(randomSeed()); recommencer(); }, "small")), logX.el),
  );

  const rN = readout("Répétitions par série"), rF = readout("Fréquence observée (série 1)", "", 4), rP = readout("Probabilité (modèle)", "", 4), rE = readout("Écart fréquence − probabilité", "", 3);
  const derniers = h("p", { class: "hm-derniers", "aria-live": "polite" });
  view.append(h("div", { class: "readouts" }, rN.el, rF.el, rP.el, rE.el), derniers);
  const chart = new Chart(view, {
    x: { label: "Nombre de répétitions", log: true }, y: { label: "Fréquence observée", min: 0, max: 1 },
    title: "Évolution de la fréquence avec le nombre de répétitions", exportName: "frequence-repetitions",
    ariaLabel: "Fréquence observée de l'issue suivie en fonction du nombre de répétitions, pour chaque série, et probabilité du modèle",
  });
  const barres = new Chart(view, {
    x: { label: "Issue", format: (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? exp.issues[Math.round(v)] ?? "" : "") },
    y: { label: "Fréquence ou probabilité", min: 0 },
    title: "Fréquences observées (série 1) et probabilités du modèle", exportName: "frequences-probabilites", height: 300,
  });
  view.append(note("Modèle ou simulation ?", "La <strong>probabilité</strong> est une hypothèse du modèle choisi (équiprobabilité, composition de l'urne…) : elle ne se démontre pas. La <strong>fréquence</strong> est observée sur une simulation et fluctue d'une série à l'autre. Plus le nombre de répétitions augmente, plus la fréquence se rapproche de la probabilité : c'est la <em>loi des grands nombres</em>."));

  function changerExperience(): void {
    const id = choix.value as IdExperience;
    exp = construireExperience(id, reglages);
    aide.textContent = EXPERIENCES.find((e) => e.value === id)?.aide ?? "";
    urne.forEach((u) => (u.el.hidden = id !== "urne"));
    pPerso.el.hidden = id !== "perso";
    modeleNaissance.el.hidden = id !== "naissance";
    suivie = exp.suivie;
    const sel = select({ label: "Issue suivie", value: String(suivie), options: exp.issues.map((l, i) => ({ value: String(i), label: l })), onChange: (v) => { suivie = Number(v); dessiner(); } });
    zoneSuivie.replaceChildren(sel.el);
    recommencer();
  }

  function recommencer(): void {
    series = Array.from({ length: nbSeries.value }, (_, i) => new Serie(graine.value + 7919 * i, exp.probas));
    dessiner();
  }

  function lancer(k: number): void {
    for (const s of series) s.lancer(Math.min(k, MAX_LANCERS - s.n));
    dessiner();
  }

  function dessiner(): void {
    const n = series[0]?.n ?? 0;
    boutons.forEach((b) => (b.disabled = n >= MAX_LANCERS));
    const p = exp.probas[suivie];
    const nom = exp.issues[suivie];
    const comptes = series[0].comptes(exp.issues.length);
    const f = n ? comptes[suivie] / n : NaN;
    rN.set(fmt(n, 7), n >= MAX_LANCERS ? `maximum atteint (${fmt(MAX_LANCERS, 7)})` : "");
    rF.set(f, n ? `${fmt(comptes[suivie], 7)} fois « ${nom} »` : "aucun lancer");
    rP.set(p, `P(« ${nom} »)`);
    rE.set(n ? fixed(f - p, 4) : "—");
    derniers.textContent = n ? `Derniers résultats (série 1) : ${series[0].derniers(20).map((i) => exp.issues[i]).join(" · ")}` : "Cliquer sur un bouton « Lancer » pour commencer.";

    chart.setSeries(series.map((s, i) => ({ label: `Série ${i + 1}`, ...s.courbe(suivie), width: 1.5 })));
    chart.setAnnotations({ hlines: [{ y: p, label: `probabilité ${fmt(p, 4)}`, dash: [6, 4] }] });
    const xs = exp.issues.map((_, i) => i);
    barres.setAxes({ x: { min: -0.6, max: exp.issues.length - 0.4 } });
    barres.setSeries([
      { label: "Fréquence observée (série 1)", type: "bars", x: xs, y: comptes.map((c) => (n ? c / n : 0)), barWidth: 0.6 },
      // marqueurs plutôt que barres : deux séries de barres ne se distingueraient que par la couleur
      { label: "Probabilité du modèle", type: "scatter", x: xs, y: exp.probas, marker: "diamond", markerSize: 9 },
    ]);
  }

  changerExperience();
}

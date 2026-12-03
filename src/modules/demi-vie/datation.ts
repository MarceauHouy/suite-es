// Mode « Datation » : âge d'un échantillon à partir d'un rapport isotopique (C14 ou K-Ar).
import { slider, group, readout, segmented, select, note } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fmtSci } from "../../core/format";
import { C14_HALF_LIFE_YEARS, K40_HALF_LIFE_YEARS } from "../../core/constants";
import { linspace } from "../../core/math";
import { C14_LIMIT_YEARS, K40_AR_FRACTION, ageC14, ageKAr, arKFromAge, ratioC14 } from "./model";
import { EXEMPLES_C14, EXEMPLES_KAR, type Exemple } from "./data/exemples";

/** Âge lisible : « 5 300 ans », « 1,75 million d'années », « 4,5 milliards d'années ». */
export function fmtAge(y: number): string {
  if (y < 1e6) return `${fmt(y, 3)}\u00a0ans`;
  if (y < 1e9) return `${fmt(y / 1e6, 3)} ${y < 2e6 ? "million" : "millions"} d'années`;
  return `${fmt(y / 1e9, 3)} ${y < 2e9 ? "milliard" : "milliards"} d'années`;
}

export function mountDatation(params: HTMLElement, view: HTMLElement, onCleanup: (fn: () => void) => void): void {
  const method = segmented({ label: "Méthode", value: "c14", onChange: show,
    options: [{ value: "c14", label: "Carbone 14" }, { value: "kar", label: "Potassium-argon" }] });

  const exampleSelect = (list: Exemple[], apply: (e: Exemple) => void, detail: HTMLElement) => select({
    label: "Exemple", value: "",
    options: [{ value: "", label: "— choisir un exemple —" }, ...list.map((e, i) => ({ value: String(i), label: `${e.nom} : ${fmtAge(e.age)}` }))],
    onChange: (v) => { if (v === "") { detail.textContent = ""; return; } const e = list[Number(v)]; detail.textContent = `${e.detail} Âge publié ≈ ${fmtAge(e.age)} ; rapport calculé avec le modèle.`; apply(e); },
  });

  // ----- carbone 14 -----
  const c14Detail = h("p", { class: "help" });
  const c14 = slider({ label: "Rapport ¹⁴C/¹²C mesuré", min: 0.1, max: 100, value: 50, log: true, unit: "%", format: (v) => fmt(v, 3), onInput: renderC14,
    help: "En % du rapport d'un organisme vivant aujourd'hui." });
  const c14Ex = exampleSelect(EXEMPLES_C14, (e) => { c14.set(ratioC14(e.age)); renderC14(); }, c14Detail);
  const c14Params = group("Carbone 14 (organismes morts)", c14.el, c14Ex.el, c14Detail);

  // ----- potassium-argon -----
  const karDetail = h("p", { class: "help" });
  const kar = slider({ label: "Rapport ⁴⁰Ar/⁴⁰K mesuré", min: 1e-5, max: 1.5, value: arKFromAge(1.75e6), log: true, format: (v) => fmtSci(v, 3), onInput: renderKAr,
    help: "Argon 40 produit par désintégration, divisé par le potassium 40 restant dans la roche." });
  const karEx = exampleSelect(EXEMPLES_KAR, (e) => { kar.set(arKFromAge(e.age)); renderKAr(); }, karDetail);
  const karParams = group("Potassium-argon (roches volcaniques)", kar.el, karEx.el, karDetail);

  params.append(group("Datation", method.el), c14Params, karParams);

  // ----- vue carbone 14 -----
  const rAge = readout("Âge de l'échantillon"), rHalves = readout("Demi-vies écoulées"), rLeft = readout("Nucléide père restant");
  view.append(h("div", { class: "readouts" }, rAge.el, rHalves.el, rLeft.el));
  const calc = h("div", { class: "panel dv-calc", "aria-live": "polite" });
  view.append(calc);
  const limitWarn = note("Hors limite", "Au-delà d'environ 50 000 ans, il reste moins de 0,24 % du ¹⁴C initial : trop peu pour une mesure fiable. Le carbone 14 ne date pas les roches anciennes ni les dinosaures.", "warning");
  view.append(limitWarn);

  const c14View = h("div", { class: "dv-stack" });
  const c14Chart = new Chart(c14View, {
    x: { label: "Âge", unit: "ans", min: 0, max: 62_000 }, y: { label: "¹⁴C/¹²C", unit: "% de l'actuel", min: 0, max: 105 },
    title: "Carbone 14 : rapport restant en fonction de l'âge", exportName: "demi-vie-datation-c14",
  });
  const c14Ages = linspace(0, 62_000, 249);
  c14View.append(note("Principe",
    "Un organisme vivant échange du carbone avec son milieu : son rapport ¹⁴C/¹²C reste égal à celui de l'atmosphère. À sa mort, les échanges cessent et le ¹⁴C "
    + `se désintègre (T = ${fmt(C14_HALF_LIFE_YEARS, 4)}\u00a0ans) : le rapport diminue de moitié tous les ${fmt(C14_HALF_LIFE_YEARS, 4)}\u00a0ans. `
    + "On en déduit t = T·log<sub>2</sub>(N<sub>0</sub>/N), où N/N<sub>0</sub> est le rapport mesuré rapporté à l'actuel."));

  // ----- vue potassium-argon -----
  const karView = h("div", { class: "dv-stack" });
  const karChart = new Chart(karView, {
    x: { label: "Âge", unit: "ans", log: true, min: 1e4, max: 6e9 }, y: { label: "⁴⁰Ar/⁴⁰K", log: true, min: 1e-6, max: 2 },
    title: "Potassium-argon : rapport ⁴⁰Ar/⁴⁰K en fonction de l'âge (échelles logarithmiques)", exportName: "demi-vie-datation-kar",
  });
  const karAges = Array.from({ length: 241 }, (_, i) => 1e4 * (6e5 ** (i / 240)));
  const branchChart = new Chart(karView, {
    x: { label: "Temps écoulé", unit: "milliards d'années", min: 0, max: 6 }, y: { label: "Quantité", unit: "% du ⁴⁰K initial", min: 0, max: 105 },
    title: "Devenir de 100 noyaux de ⁴⁰K", exportName: "demi-vie-k40-branches", height: 300,
  });
  const gaT = linspace(0, 6, 121);
  const decayed = gaT.map((g) => 1 - 2 ** (-(g * 1e9) / K40_HALF_LIFE_YEARS));
  branchChart.setSeries([
    { label: "⁴⁰K restant", x: gaT, y: decayed.map((d) => 100 * (1 - d)), color: "#0072B2", dash: [] },
    { label: "⁴⁰Ca formé (≈ 89,3 %)", x: gaT, y: decayed.map((d) => 100 * (1 - K40_AR_FRACTION) * d), color: "#6b7280", dash: [2, 3] },
    { label: "⁴⁰Ar formé (≈ 10,7 %)", x: gaT, y: decayed.map((d) => 100 * K40_AR_FRACTION * d), color: "#D55E00", dash: [8, 4], width: 2.5 },
  ]);
  branchChart.setAnnotations({ hlines: [{ y: 100 * K40_AR_FRACTION, label: "10,72 %", color: "#4d5562" }], vlines: [{ x: K40_HALF_LIFE_YEARS / 1e9, label: "T ≈ 1,25 milliard d'années", color: "#4d5562" }] });
  karView.append(note("Principe",
    "Dans une lave en fusion, l'argon (un gaz) s'échappe : à la solidification, la roche ne contient pas d'argon. Ensuite, l'⁴⁰Ar produit par la désintégration du ⁴⁰K "
    + "reste piégé dans les cristaux. Mais seule une fraction f ≈ 10,72 % des désintégrations du ⁴⁰K donne de l'⁴⁰Ar (capture électronique) ; "
    + "les autres (≈ 89,28 %, radioactivité β<sup>−</sup>) donnent du ⁴⁰Ca, indiscernable du calcium déjà présent. "
    + "Ainsi Ar = f·(K<sub>0</sub> − K) avec K<sub>0</sub> = K·2<sup>t/T</sup>, d'où t = (T/ln 2)·ln(1 + (Ar/K)/f)."));

  view.append(c14View, karView);

  function setLeft(fraction: number) { rLeft.set(`${fmt(fraction * 100, 3)}\u00a0%`, "de la quantité initiale"); }

  function renderC14() {
    const r = c14.value, age = ageC14(r), halves = age / C14_HALF_LIFE_YEARS;
    rAge.set(fmtAge(age), age > C14_LIMIT_YEARS ? "au-delà de la limite de la méthode" : "");
    rHalves.set(fmt(halves, 3), `T = ${fmt(C14_HALF_LIFE_YEARS, 4)}\u00a0ans`);
    setLeft(r / 100);
    calc.innerHTML = `<strong>Calcul</strong> : t = T × log<sub>2</sub>(100 / ${fmt(r, 3)}) = ${fmt(C14_HALF_LIFE_YEARS, 4)} × ${fmt(Math.log2(100 / r), 4)} ≈ <strong>${fmtAge(age)}</strong>`;
    limitWarn.hidden = age <= C14_LIMIT_YEARS;
    c14Chart.setSeries([{ label: "Modèle : 100 × 2^(−t/T)", x: c14Ages, y: c14Ages.map((a) => ratioC14(a)), color: "#0072B2", dash: [] }]);
    const inRange = age <= 62_000;
    c14Chart.setAnnotations({
      xbands: [{ from: C14_LIMIT_YEARS, to: 62_000, color: "rgba(179,92,0,.12)", label: "hors limite" }],
      hlines: [{ y: r, label: `${fmt(r, 3)}\u00a0%`, color: "#b3006b" }],
      vlines: inRange ? [{ x: age, label: fmtAge(age), color: "#b3006b" }] : [],
      points: inRange ? [{ x: age, y: r, label: "échantillon", color: "#b3006b" }] : [],
    });
  }

  function renderKAr() {
    const r = kar.value, age = ageKAr(r), halves = age / K40_HALF_LIFE_YEARS;
    rAge.set(fmtAge(age), age > 4.6e9 ? "plus vieux que la Terre (≈ 4,6 milliards d'années) : rapport impossible" : "");
    rHalves.set(fmt(halves, 3), "T ≈ 1,25 milliard d'années");
    setLeft(2 ** -halves);
    calc.innerHTML = `<strong>Calcul</strong> : t = (T / ln 2) × ln(1 + (Ar/K) / f) = (${fmtSci(K40_HALF_LIFE_YEARS, 4)} / ${fmt(Math.LN2, 4)}) × ln(1 + ${fmtSci(r, 3)} / ${fmt(K40_AR_FRACTION, 4)}) ≈ <strong>${fmtAge(age)}</strong>`;
    limitWarn.hidden = true;
    karChart.setSeries([{ label: "Modèle : Ar/K = f·(2^(t/T) − 1)", x: karAges, y: karAges.map((a) => arKFromAge(a)), color: "#0072B2", dash: [] }]);
    karChart.setAnnotations({
      hlines: [{ y: r, label: fmtSci(r, 3), color: "#b3006b" }],
      vlines: [{ x: age, label: fmtAge(age), color: "#b3006b" }],
      points: [{ x: age, y: r, label: "échantillon", color: "#b3006b" }],
    });
  }

  function show() {
    const isC14 = method.value === "c14";
    c14Params.hidden = !isC14; c14View.hidden = !isC14;
    karParams.hidden = isC14; karView.hidden = isC14;
    if (isC14) renderC14(); else renderKAr();
  }

  show();
  onCleanup(() => { c14Chart.destroy(); karChart.destroy(); branchChart.destroy(); });
}

import type { ModuleMount } from "../../core/registry";
import { slider, group, readout, segmented, toggle, note } from "../../core/controls";
import { Chart } from "../../core/chart";
import { DataTable } from "../../core/table";
import { createRng } from "../../core/math";
import { h } from "../../core/dom";

const mount: ModuleMount = ({ params, view }) => {
  const T = slider({ label: "Demi-vie", min: 1, max: 50, step: 1, value: 10, unit: "s", onInput: draw });
  const N = slider({ label: "N₀", min: 10, max: 100000, value: 1000, log: true, onInput: draw });
  params.append(group("Réglages", T.el, N.el, segmented({ label: "Mode", options: [{ value: "a", label: "Un" }, { value: "b", label: "Deux" }], value: "a" }).el, toggle({ label: "Option", value: true }).el));
  const r = readout("Demi-vie lue", "s");
  view.append(h("div", { class: "readouts" }, r.el), note("Modèle", "Un <em>modèle</em> simplifie."));
  const chart = new Chart(view, { x: { label: "Temps", unit: "s" }, y: { label: "Noyaux restants" }, title: "Décroissance", exportName: "test" });
  const t2 = new Chart(view, { x: { label: "Longueur d'onde", unit: "nm", log: true }, y: { label: "Effectif" } });
  new DataTable(view, { columns: [{ key: "t", label: "t", unit: "s" }, { key: "n", label: "N" }], rows: [{ t: 0, n: 100 }, { t: 1, n: 50 }] });
  function draw() {
    const rng = createRng(1); const x: number[] = [], y: number[] = [], y2: number[] = [];
    let n = N.value; for (let t = 0; t <= 100; t++) { x.push(t); y.push(n); y2.push(N.value * 2 ** (-t / T.value)); n -= rng.binomial(n, 1 - 2 ** (-1 / T.value)); }
    chart.setSeries([{ label: "Simulation", x, y, type: "step" }, { label: "Modèle N₀·2^(−t/T)", x, y: y2 }, { label: "pts", type: "scatter", x: x.filter((_, i) => i % 10 === 0), y: y.filter((_, i) => i % 10 === 0) }]);
    chart.setAnnotations({ vlines: [{ x: T.value, label: "T" }], hlines: [{ y: N.value / 2, label: "N₀/2" }] });
    r.set(T.value);
    t2.setSeries([{ label: "Histo", type: "bars", x: [10, 20, 30, 40], y: [3, 5, 2, 7] }]);
  }
  draw();
};
export default mount;

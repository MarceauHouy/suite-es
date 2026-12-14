// Mode « Simulation » : une population de N₀ noyaux, tirages aléatoires animés, comparaison au modèle.
import { slider, group, readout, toggle, numberInput, button, buttonRow, note, voirSurMobile } from "../../core/controls";
import { Chart, type Series, type Annotations } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt } from "../../core/format";
import { randomSeed } from "../../core/math";
import { decayProbability, firstHalfTime, meanRuns, modelN, simulate, type Run } from "./model";
import { NucleusGrid } from "./grid";

const DURATION_IN_T = 8; // on simule 8 demi-vies : il reste N₀/256
const EXTRA_BATCH = 10;
const EXTRA_MAX = 50;

export function mountSimulation(params: HTMLElement, view: HTMLElement, onCleanup: (fn: () => void) => void): { pause(): void } {
  let seed = 1;
  let run: Run;
  let extras: Run[] = [];
  let k = 0;
  let steps = 0;
  let playing = false;
  let raf = 0;
  let cursorT = 15;

  // ----- réglages -----
  const N0 = slider({ label: "Nombre initial de noyaux N₀", min: 10, max: 100_000, value: 100, log: true, format: (v) => fmt(v, 6), onChange: () => restart(true) });
  const preset = (n: number) => button(fmt(n, 6), () => { N0.set(n); restart(true); }, "small", `N₀ = ${fmt(n, 6)}`);
  const T = slider({ label: "Demi-vie T", min: 1, max: 60, step: 1, value: 10, unit: "s", onChange: () => restart(true) });
  const dt = slider({ label: "Pas de temps Δt", min: 0.1, max: 10, step: 0.1, value: 1, unit: "s", format: (v) => fmt(v, 2), onChange: () => restart(true),
    help: "À chaque pas, chaque noyau a la probabilité p = 1 − 2^(−Δt/T) de se désintégrer." });
  const seedIn = numberInput({ label: "Graine du hasard", value: seed, min: 1, max: 2 ** 31 - 1, digits: 10, onChange: (v) => { seed = Math.round(v); restart(true); },
    help: "Même graine ⇒ même tirage : pratique pour retrouver une expérience." });
  const playBtn = button("▶ Lecture", () => { if (playing) pause(); else { play(); voirSurMobile(grid.el); } }, "primary");
  const speed = slider({ label: "Vitesse", min: 1, max: 200, value: 20, log: true, unit: "pas/s", format: (v) => fmt(v, 3) });
  const showModel = toggle({ label: "Modèle N₀·2^(−t/T)", value: true, onChange: render });
  const showMarks = toggle({ label: "Repères N₀/2, N₀/4, N₀/8 et T, 2T, 3T", value: true, onChange: render });
  const showMean = toggle({ label: "Moyenne des tirages superposés", value: true, onChange: render });
  const logY = toggle({ label: "Échelle logarithmique (N)", value: false, onChange: render });

  params.append(
    group("Population", N0.el, buttonRow(preset(10), preset(100), preset(1000), preset(10_000), preset(100_000)), T.el, dt.el),
    group("Hasard", seedIn.el, buttonRow(button("Nouveau tirage", () => { seed = randomSeed(); seedIn.set(seed); restart(true); }))),
    group("Animation", buttonRow(playBtn, button("Pas à pas", stepOnce), button("Aller à la fin", () => { pause(); k = steps; render(); })), speed.el),
    group("Plusieurs tirages",
      buttonRow(button(`Ajouter ${EXTRA_BATCH} tirages`, addExtras), button("Effacer", () => { extras = []; render(); })),
      h("p", { class: "help" }, "Mêmes N₀, T et Δt, autres graines : comparer N₀ = 10, 100 et 10 000."),
      showMean.el),
    group("Affichage", showModel.el, showMarks.el, logY.el));

  // ----- vue -----
  const rT = readout("Temps t", "s"), rN = readout("Noyaux restants N"), rD = readout("Désintégrés au dernier pas"), rP = readout("Probabilité par pas p");
  const rHalf = readout("N ≤ N₀/2 atteint à", "s");
  view.append(h("div", { class: "readouts" }, rT.el, rN.el, rD.el, rP.el, rHalf.el));
  const row = h("div", { class: "dv-row" });
  const chartBox = h("div", { class: "dv-chart" });
  row.append(chartBox);
  view.append(row);
  const chart = new Chart(chartBox, {
    x: { label: "Temps t", unit: "s" }, y: { label: "Noyaux restants N" },
    title: "Décroissance d'une population de noyaux", exportName: "demi-vie-simulation",
    onClick: (x) => setCursor(x),
  });
  const grid = new NucleusGrid(row);
  const gridInfo = h("p", { class: "help" });
  // borne haute = durée maximale (8 × 60 s) ; ramenée à la durée simulée dans setCursor
  const cursor = slider({ label: "Lecture au curseur : t", min: 0, max: DURATION_IN_T * 60, step: 0.1, value: cursorT, unit: "s", format: (v) => fmt(v, 3),
    onInput: (v) => setCursor(v), help: "On peut aussi cliquer sur le graphique, ou le survoler pour lire un point." });
  const rCurRun = readout("N (tirage affiché)"), rCurModel = readout("N (modèle)"), rCurSpread = readout("Tous les tirages : min – max");
  view.append(gridInfo,
    h("div", { class: "panel dv-cursor" }, cursor.el, h("div", { class: "readouts" }, rCurRun.el, rCurModel.el, rCurSpread.el)),
    note("Hasard individuel, régularité collective",
      "On ne peut pas prévoir <strong>quand</strong> un noyau donné va se désintégrer : seule sa probabilité de le faire pendant Δt est connue. "
      + "Pourtant, pour un grand nombre de noyaux, la moitié a disparu au bout de T, quel que soit le moment où l'on commence à compter : "
      + "la décroissance est prévisible. Avec 10 noyaux, deux tirages diffèrent beaucoup ; avec 10 000, ils se superposent presque.", "explication"),
    note("Simulation ou modèle ?",
      "Les courbes en escalier sont des <em>simulations</em> (tirages au hasard). La courbe en tirets est le <em>modèle</em> N(t) = N<sub>0</sub>·2<sup>−t/T</sup> : "
      + "elle décrit la moyenne d'un très grand nombre de tirages, pas un tirage particulier."));

  function restart(autoplay: boolean) {
    pause();
    steps = Math.ceil((DURATION_IN_T * T.value) / dt.value - 1e-9);
    run = simulate(N0.value, T.value, dt.value, steps, seed);
    extras = [];
    k = 0;
    // shortcut: le slider du socle n'a pas de setRange, on ajuste l'attribut max du curseur natif
    cursor.el.querySelector("input[type=range]")!.setAttribute("max", String(steps * dt.value));
    setCursor(cursorT);
    if (autoplay) play();
  }

  function setCursor(x: number) {
    cursorT = Math.min(Math.max(0, x), steps * dt.value);
    cursor.set(cursorT);
    render();
  }

  function addExtras() {
    const base = extras.length;
    const n = Math.min(EXTRA_BATCH, EXTRA_MAX - base);
    for (let i = 0; i < n; i++) extras.push(simulate(N0.value, T.value, dt.value, steps, (seed + 7919 * (base + i + 1)) % 2147483647 || 1));
    render();
  }

  function play() {
    if (k >= steps) k = 0;
    playing = true; playBtn.textContent = "⏸ Pause";
    let last = performance.now(), acc = 0;
    const frame = (now: number) => {
      acc += ((now - last) / 1000) * speed.value; last = now;
      const adv = Math.floor(acc);
      if (adv > 0) { acc -= adv; k = Math.min(steps, k + adv); render(); }
      if (k >= steps) { pause(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  function pause() { playing = false; cancelAnimationFrame(raf); playBtn.textContent = "▶ Lecture"; }
  function stepOnce() { pause(); if (k < steps) { k++; render(); } }

  function render() {
    const n0 = N0.value, Tv = T.value, tMax = steps * dt.value;
    const t = run.t, n = run.n;
    const series: Series[] = extras.map((r, i) => ({ label: `Tirage supplémentaire ${i + 1}`, type: "step", x: r.t, y: r.n, color: "#6b7280", dash: [], width: 1, opacity: 0.5, legend: false }));
    if (extras.length && showMean.value) {
      series.push({ label: `Moyenne de ${extras.length + 1} tirages`, x: t, y: meanRuns([run, ...extras]), color: "#009E73", dash: [2, 3], width: 2.5 });
    }
    if (showModel.value) {
      const mt = Array.from({ length: 201 }, (_, i) => (i / 200) * tMax);
      series.push({ label: "Modèle N₀·2^(−t/T)", x: mt, y: mt.map((v) => modelN(n0, v, Tv)), color: "#D55E00", dash: [8, 4], width: 2 });
    }
    series.push({ label: `Tirage affiché (graine ${seed})`, type: "step", x: t.slice(0, k + 1), y: n.slice(0, k + 1), color: "#0072B2", dash: [], width: 2.5 });
    chart.setAxes({ x: { min: 0, max: tMax }, y: logY.value ? { log: true, min: 0.8, max: n0 * 1.3 } : { log: false, min: 0, max: n0 * 1.05 } });
    chart.setSeries(series);

    const ann: Annotations = { vlines: [], hlines: [] };
    if (showMarks.value) {
      for (const m of [1, 2, 3]) {
        ann.hlines!.push({ y: n0 / 2 ** m, label: `N₀/${2 ** m}`, color: "#4d5562" });
        ann.vlines!.push({ x: m * Tv, label: m === 1 ? "T" : `${m}T`, color: "#4d5562" });
      }
    }
    ann.vlines!.push({ x: cursorT, color: "#b3006b", dash: [] });
    chart.setAnnotations(ann);

    const p = decayProbability(dt.value, Tv);
    rT.set(fmt(t[k], 4));
    rN.set(fmt(n[k], 6), `sur ${fmt(n0, 6)}`);
    rD.set(k > 0 ? fmt(n[k - 1] - n[k], 6) : "—");
    rP.set(fmt(p, 3), `soit ${fmt(p * 100, 3)}\u00a0% des noyaux restants en moyenne`);
    const th = firstHalfTime({ ...run, t: t.slice(0, k + 1), n: n.slice(0, k + 1) });
    rHalf.set(Number.isFinite(th) ? fmt(th, 3) : "—", `modèle : T = ${fmt(Tv, 3)}\u00a0s`);

    const ci = Math.floor(cursorT / dt.value + 1e-9);
    rCurRun.set(ci <= k ? fmt(n[ci], 6) : "—", ci <= k ? `à t = ${fmt(t[ci], 4)}\u00a0s` : "pas encore simulé");
    rCurModel.set(fmt(modelN(n0, cursorT, Tv), 4), `${fmt(cursorT / Tv, 3)} demi-vie(s) : N₀/${fmt(2 ** (cursorT / Tv), 3)}`);
    if (extras.length && ci > k) rCurSpread.set("—", "pas encore simulé");
    else if (extras.length) {
      const vals = [run, ...extras].map((r) => r.n[ci]);
      rCurSpread.set(`${fmt(Math.min(...vals), 6)} – ${fmt(Math.max(...vals), 6)}`, `${vals.length} tirages`);
    } else rCurSpread.set("—", "ajouter des tirages");

    grid.set(run.decayStep, k);
    gridInfo.hidden = !!run.decayStep;
    gridInfo.textContent = "Grille des noyaux affichée jusqu'à N₀ = 400 ; au-delà, le nombre de désintégrations de chaque pas est tiré selon la loi binomiale.";
  }

  restart(false);
  onCleanup(() => { pause(); chart.destroy(); grid.destroy(); });
  return { pause };
}

import type { ModuleMount } from "../../core/registry";
import { button, buttonRow, group, note, numberInput, readout, segmented, slider, toggle, voirSurMobile } from "../../core/controls";
import { Chart, PALETTE, type Series } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt } from "../../core/format";
import { ciMean95, ciProportion95, randomSeed } from "../../core/math";
import { WrightFisher, expectedH, hardyWeinberg, initialFreq, theoryValues, varianceP, type TheoryValues, type WFParams } from "./model";

type Evenement = "aucun" | "goulot" | "fondateurs";

const GENOTYPES = ["AA", "Aa", "aa"];
const BLUE = PALETTE[0], ORANGE = PALETTE[1], GREEN = PALETTE[2], PINK = PALETTE[3], YELLOW = PALETTE[4], GREY = PALETTE[6];
const intFmt = (v: number) => fmt(Math.round(v), 6);

const mount: ModuleMount = ({ params, view, onCleanup, offline }) => {
  // ---------- réglages ----------
  const infinite = toggle({ label: "Population infinie (aucune dérive)", value: false, onChange: () => { syncDisabled(); rebuild(); },
    help: "Modèle déterministe : les fréquences suivent exactement les équations, sans hasard d'échantillonnage." });
  const N = slider({ label: "Effectif N", min: 2, max: 10000, value: 100, log: true, unit: "individus", format: intFmt, onInput: rebuild });
  const p0 = slider({ label: "Fréquence initiale de A (p₀)", min: 0.01, max: 0.99, step: 0.01, value: 0.5, format: (v) => fmt(v, 2), onInput: rebuild });
  const R = slider({ label: "Populations simulées", min: 1, max: 100, step: 1, value: 20, format: intFmt, onInput: () => { syncChosen(); rebuild(); },
    help: "Des populations indépendantes, toutes parties des mêmes conditions." });
  const G = slider({ label: "Durée", min: 10, max: 1000, value: 200, log: true, unit: "générations", format: intFmt, onInput: rebuild });

  const s = slider({ label: "Coefficient de sélection s", min: -0.5, max: 0.5, step: 0.01, value: 0, format: (v) => fmt(v, 2), onInput: rebuild,
    help: "Valeurs sélectives : w(AA) = 1 + s, w(Aa) = 1 + h·s, w(aa) = 1. s = 0 : allèles neutres." });
  const hDom = segmented({ label: "A par rapport à a", value: "0.5", onChange: rebuild, options: [
    { value: "1", label: "A dominant (h = 1)" }, { value: "0.5", label: "Codominance (h = 0,5)" }, { value: "0", label: "A récessif (h = 0)" }] });

  const evt = segmented<Evenement>({ label: "Événement", value: "aucun", onChange: () => { syncDisabled(); rebuild(); }, options: [
    { value: "aucun", label: "Aucun" }, { value: "goulot", label: "Goulot" }, { value: "fondateurs", label: "Effet fondateur" }] });
  const Nb = slider({ label: "Effectif pendant le goulot", min: 2, max: 1000, value: 10, log: true, unit: "individus", format: intFmt, onInput: rebuild });
  const gStart = slider({ label: "Début du goulot (n° de génération)", min: 1, max: 1000, step: 1, value: 20, format: intFmt, onInput: rebuild });
  const gLen = slider({ label: "Durée du goulot", min: 1, max: 100, step: 1, value: 5, unit: "générations", format: intFmt, onInput: rebuild });
  const nF = slider({ label: "Nombre de fondateurs", min: 1, max: 1000, value: 5, log: true, unit: "individus", format: intFmt, onInput: rebuild,
    help: "La génération 0 est un échantillon au hasard de la population source (fréquence p₀), puis la population compte N individus." });
  const goulotBox = h("div", null, Nb.el, gStart.el, gLen.el);
  const fondBox = h("div", null, nF.el);

  let seed = 2026;
  const seedIn = numberInput({ label: "Graine du hasard", value: seed, min: 0, max: 999999, digits: 6, onChange: (v) => { seed = Math.round(v); seedIn.set(seed); rebuild(); },
    help: "Même graine et mêmes réglages : mêmes tirages (expérience reproductible)." });
  const newDraw = button("Nouveau tirage", () => { seed = randomSeed() % 1000000; seedIn.set(seed); rebuild(); });

  const playBtn = button("▶ Lecture", () => { setPlaying(!playing); if (playing) voirSurMobile(trajChart.el); }, "primary");
  const speed = slider({ label: "Vitesse", min: 1, max: 200, value: 20, log: true, unit: "générations/s", format: intFmt });
  const makeChosen = (max: number, value: number) => slider({ label: "Population observée (génotypes)", min: 1, max, step: 1, value, format: (v) => `n° ${Math.round(v)}`, onInput: () => draw(shownT()) });
  let chosen = makeChosen(R.value, 1);

  params.append(
    group("Population", infinite.el, N.el, p0.el, R.el, G.el),
    group("Sélection naturelle", s.el, hDom.el),
    group("Goulot ou effet fondateur", evt.el, goulotBox, fondBox),
    group("Hasard", seedIn.el, buttonRow(newDraw)),
    group("Animation",
      buttonRow(playBtn, button("Pas à pas", stepOnce, "secondary", "Avancer d'une génération"),
        button("Début", () => { setPlaying(false); shown = 0; kick(); }), button("Fin", () => { setPlaying(false); shown = G.value; kick(); })),
      speed.el, chosen.el),
    group("Aller plus loin",
      h("p", { class: "help", html: "Ce module reprend le moteur à un locus d'<strong>EvoLab</strong>. Le laboratoire complet ajoute plusieurs allèles, mutation, migration, consanguinité, analyses statistiques et 23 expériences guidées (interface en anglais, version en ligne)." +
        (offline ? " Dans ce fichier hors ligne, la page explique comment l'obtenir." : "") }),
      h("a", { class: "btn", href: "#/evolab" }, "Ouvrir EvoLab complet")),
  );

  // ---------- vue ----------
  const rGen = readout("Génération");
  const rP = readout("Fréquence de A (moyenne)", "", 3);
  const rFix = readout("A fixé (p = 1)");
  const rLost = readout("A perdu (p = 0)");
  view.append(h("div", { class: "readouts" }, rGen.el, rP.el, rFix.el, rLost.el));

  const gridStyle = "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:0.8rem;margin-top:0.8rem";
  const xAxis = { label: "Temps", unit: "générations", min: 0 };
  const trajChart = new Chart(view, { x: { ...xAxis }, y: { label: "Fréquence de l'allèle A", min: 0, max: 1 }, title: "Fréquence de A dans chaque population (simulation)", exportName: "derive-frequences" });
  const grid = h("div", { style: gridStyle });
  view.append(grid);
  const fixChart = new Chart(grid, { x: { ...xAxis }, y: { label: "Proportion des populations", min: 0, max: 1 }, title: "Fixation et perte de A", exportName: "derive-fixation", height: 280 });
  const hetChart = new Chart(grid, { x: { ...xAxis }, y: { label: "Hétérozygotie", min: 0 }, title: "Hétérozygotie : simulation et théorie", exportName: "derive-heterozygotie", height: 280 });
  const genoChart = new Chart(grid, {
    x: { label: "Génotype", min: -0.6, max: 2.6, format: (v) => (Number.isInteger(Math.round(v * 1e6) / 1e6) ? GENOTYPES[Math.round(v)] ?? "" : "") },
    y: { label: "Fréquence du génotype", min: 0, max: 1 }, title: "Génotypes d'une population : observé et Hardy-Weinberg", exportName: "derive-genotypes", height: 280,
  });

  const theoryBody = h("tbody");
  view.append(h("div", { class: "panel", style: "margin-top:0.8rem;overflow-x:auto" },
    h("table", { class: "data-table" },
      h("caption", null, "Simulation et théorie"),
      h("thead", null, h("tr", null, h("th", { scope: "col", style: "text-align:left" }, "Grandeur"), h("th", { scope: "col" }, "Observé (simulation)"), h("th", { scope: "col" }, "Théorie"))),
      theoryBody)));
  view.append(
    note("Modèle de Wright-Fisher (moteur EvoLab)", "Générations séparées ; N individus diploïdes ; à chaque génération, les adultes sont triés par la sélection (valeurs sélectives w), forment des gamètes qui s'unissent au hasard (proportions de Hardy-Weinberg), puis N descendants sont <em>tirés au sort</em> : c'est ce tirage qui crée la dérive. Ni mutation, ni migration. Les courbes « théorie » sont des calculs, les autres des <em>simulations</em>."),
  );

  // ---------- état ----------
  let wf: WrightFisher;
  let simG = G.value;
  let det: WrightFisher | null = null;
  let tv: TheoryValues = { fixation: null, times: null };
  let EH: Float64Array | null = null, VarP: Float64Array | null = null, pInit = 0.5;
  let gens = new Float64Array(0);
  let shown = G.value;
  let playing = false, raf = 0, last = 0, drawnT = -1, drawnAt = 0;
  const shownT = () => Math.min(Math.floor(shown), wf.t);

  function prm(): WFParams {
    const e = evt.value;
    return {
      N: N.value, p0: p0.value, s: s.value, h: Number(hDom.value),
      founders: e === "fondateurs" ? nF.value : null,
      schedule: e === "goulot" ? [{ generation: gStart.value, N: Nb.value }, { generation: gStart.value + gLen.value, N: N.value }] : [],
    };
  }

  function syncDisabled(): void {
    const inf = infinite.value;
    for (const c of [N, R, evt, Nb, gStart, gLen, nF, seedIn]) c.setDisabled(inf);
    chosen.setDisabled(inf || R.value < 2);
    newDraw.disabled = inf;
    goulotBox.hidden = evt.value !== "goulot";
    fondBox.hidden = evt.value !== "fondateurs";
  }

  /** Le curseur de la population observée va de 1 à R : on le recrée quand R change. */
  function syncChosen(): void {
    const next = makeChosen(Math.max(2, R.value), Math.min(chosen.value, R.value));
    next.setDisabled(R.value < 2);
    chosen.el.replaceWith(next.el);
    chosen = next;
  }

  function rebuild(): void {
    const P = prm(), Gv = G.value, inf = infinite.value;
    const atEnd = shown >= simG; // affichage en fin de simulation : on y reste si la durée change
    if (inf) { P.founders = null; P.schedule = []; }
    wf = new WrightFisher(P, R.value, Gv, seed, inf);
    det = inf ? null : new WrightFisher(P, 1, Gv, 0, true).runAll();
    pInit = initialFreq(P);
    const neutral = P.s === 0 && !inf;
    EH = neutral ? expectedH(P, Gv) : null;
    VarP = EH ? varianceP(pInit, EH) : null;
    tv = inf ? { fixation: null, times: null } : theoryValues(P);
    gens = Float64Array.from({ length: Gv + 1 }, (_, i) => i);
    for (const c of [trajChart, fixChart, hetChart]) c.setAxes({ x: { max: Gv } });
    fixChart.el.hidden = inf;
    trajChart.setTitle(inf ? "Fréquence de A dans une population infinie (calcul déterministe)" : "Fréquence de A dans chaque population (simulation)");
    hetChart.setTitle(inf ? "Hétérozygotie (calcul déterministe)" : "Hétérozygotie : simulation et théorie");
    shown = atEnd ? Gv : Math.min(shown, Gv);
    simG = Gv;
    drawnT = -1;
    kick();
  }

  // ---------- animation (le calcul est étalé sur les images pour ne jamais bloquer) ----------
  function setPlaying(on: boolean): void {
    if (on && shown >= G.value) shown = 0;
    playing = on;
    playBtn.textContent = on ? "⏸ Pause" : "▶ Lecture";
    if (on) kick();
  }
  function stepOnce(): void { setPlaying(false); shown = Math.min(G.value, Math.floor(shown) + 1); kick(); }
  function kick(): void { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now: number): void {
    raf = 0;
    if (playing) {
      shown = Math.min(G.value, shown + (speed.value * (now - last)) / 1000);
      if (shown >= G.value) setPlaying(false);
    }
    last = now;
    const need = Math.floor(shown), t0 = performance.now();
    while (wf.t < need && performance.now() - t0 < 8) wf.step();
    const t = shownT();
    // pendant le rattrapage du calcul, on ne redessine que toutes les 150 ms (le tracé coûte plus que le calcul)
    if (t !== drawnT && (wf.t >= need || now - drawnAt > 150)) { draw(t); drawnAt = now; }
    if (playing || wf.t < need) raf = requestAnimationFrame(frame);
  }
  onCleanup(() => { cancelAnimationFrame(raf); raf = 0; playing = false; [trajChart, fixChart, hetChart, genoChart].forEach((c) => c.destroy()); });

  // ---------- dessin ----------
  function draw(t: number): void {
    drawnT = t;
    const Rn = wf.R, x = gens.subarray(0, t + 1), inf = wf.infinite;
    const k = Math.min(Math.round(chosen.value), Rn) - 1;

    // trajectoires
    const op = Rn <= 5 ? 0.9 : Math.max(0.18, 1.6 / Math.sqrt(Rn));
    const traj: Series[] = [];
    if (EH && VarP && Rn > 1) {
      const lo = new Float64Array(t + 1), hi = new Float64Array(t + 1);
      for (let i = 0; i <= t; i++) { const sd = Math.sqrt(VarP[i]); lo[i] = Math.max(0, pInit - 2 * sd); hi[i] = Math.min(1, pInit + 2 * sd); }
      traj.push({ label: "Théorie : p₀ ± 2 écarts-types (dérive neutre)", type: "band", x, y: lo, y2: hi, color: GREEN, opacity: 0.55 });
    }
    // au-delà de ~600 points par courbe, les pas sont plus fins qu'un pixel : on n'en trace qu'un sur `stride`
    const stride = Rn > 10 ? Math.ceil((t + 1) / 600) : 1;
    const thin = (a: Float64Array) => (stride === 1 ? a.subarray(0, t + 1) : Float64Array.from({ length: Math.ceil(t / stride) + 1 }, (_, i) => a[Math.min(t, i * stride)]));
    const xs = thin(gens);
    for (let r = 0; r < Rn; r++) {
      if (r === k && Rn > 1) continue;
      traj.push({ label: inf ? "Population infinie (calcul déterministe)" : "Populations simulées (une courbe chacune)", x: xs, y: thin(wf.p[r]), color: BLUE, dash: [], width: 1.2, opacity: inf ? 1 : op, legend: r === (k === 0 && Rn > 1 ? 1 : 0), exportable: Rn <= 20 });
    }
    if (Rn > 1) {
      traj.push({ label: `Population n° ${k + 1}`, x, y: wf.p[k].subarray(0, t + 1), color: ORANGE, dash: [], width: 2.6 });
      const m = new Float64Array(t + 1);
      for (let i = 0; i <= t; i++) { let sum = 0; for (let r = 0; r < Rn; r++) sum += wf.p[r][i]; m[i] = sum / Rn; }
      traj.push({ label: "Moyenne des populations", x, y: m, color: YELLOW, dash: [2, 3], width: 2.2 });
    }
    if (det) traj.push({ label: "Théorie : population infinie (sans dérive)", x, y: det.p[0].subarray(0, t + 1), color: GREY, dash: [8, 4], width: 2 });
    trajChart.setSeries(traj);
    const sched = wf.prm.schedule ?? [];
    trajChart.setAnnotations(sched.length && !inf
      ? { xbands: [{ from: sched[0].generation, to: Math.min(G.value, sched[1].generation), color: "rgba(0,0,0,.07)", label: "goulot" }] }
      : {});

    // fixation et perte au cours du temps
    const fix = new Float64Array(t + 1), lost = new Float64Array(t + 1);
    let nFix = 0, nLost = 0;
    const tFix: number[] = [], tLoss: number[] = [];
    for (let r = 0; r < Rn; r++) {
      const a = wf.absorbed[r];
      if (a < 0 || a > t) continue;
      const fixed = wf.p[r][a] === 1;
      (fixed ? fix : lost)[a]++;
      if (fixed) { nFix++; tFix.push(a); } else { nLost++; tLoss.push(a); }
    }
    for (let i = 1; i <= t; i++) { fix[i] += fix[i - 1]; lost[i] += lost[i - 1]; }
    for (let i = 0; i <= t; i++) { fix[i] /= Rn; lost[i] /= Rn; }
    if (!inf) {
      fixChart.setSeries([
        { label: "A fixé (p = 1)", type: "step", x, y: fix, color: BLUE, dash: [] },
        { label: "A perdu (p = 0)", type: "step", x, y: lost, color: ORANGE, dash: [8, 4] },
      ]);
      fixChart.setAnnotations(tv.fixation ? { hlines: [{ y: tv.fixation.value, label: `théorie : fixation finale de A ≈ ${fmt(tv.fixation.value, 3)}`, dash: [2, 3] }] } : {});
    }

    // hétérozygotie
    const He = new Float64Array(t + 1), Ho = new Float64Array(t + 1);
    for (let i = 0; i <= t; i++) {
      let a = 0, b = 0;
      for (let r = 0; r < Rn; r++) { const p = wf.p[r][i]; a += 2 * p * (1 - p); b += wf.fAa[r][i]; }
      He[i] = a / Rn; Ho[i] = b / Rn;
    }
    const het: Series[] = inf
      ? [{ label: "2pq (calcul déterministe, égal à la proportion d'hétérozygotes)", x, y: He, color: BLUE, dash: [] }]
      : [{ label: "2pq calculé sur chaque population (moyenne)", x, y: He, color: BLUE, dash: [] },
        { label: "Proportion d'hétérozygotes Aa observée (moyenne)", x, y: Ho, color: PINK, dash: [2, 3], opacity: 0.85 }];
    if (EH) het.push({ label: "Théorie : H₀ · Π(1 − 1/(2N))", x, y: EH.subarray(0, t + 1), color: GREY, dash: [8, 4], width: 2 });
    hetChart.setSeries(het);

    // génotypes de la population choisie
    const pk = wf.p[k][t], obs = [wf.fAA[k][t], wf.fAa[k][t], 1 - wf.fAA[k][t] - wf.fAa[k][t]];
    genoChart.setTitle(`Génotypes ${inf ? "" : `de la population n° ${k + 1} `}à la génération ${t} : observé et Hardy-Weinberg`);
    genoChart.setSeries([
      { label: inf ? "Calcul déterministe" : "Observé (simulation)", type: "bars", x: [-0.2, 0.8, 1.8], y: obs, barWidth: 0.38, color: BLUE },
      { label: `Hardy-Weinberg : p², 2pq, q² avec p = ${fmt(pk, 3)}`, type: "bars", x: [0.2, 1.2, 2.2], y: hardyWeinberg(pk), barWidth: 0.38, color: ORANGE },
    ]);

    // valeurs lues
    let mean = 0;
    for (let r = 0; r < Rn; r++) mean += wf.p[r][t];
    mean /= Rn;
    rGen.set(`${t} / ${G.value}`, wf.t < Math.floor(shown) ? "calcul en cours…" : undefined);
    rP.set(mean, inf ? "population infinie" : `${Rn} population${Rn > 1 ? "s" : ""}`);
    rFix.set(inf ? "—" : `${nFix} / ${Rn}`);
    rLost.set(inf ? "—" : `${nLost} / ${Rn}`);
    fillTheory(t, Rn, nFix, tFix, tLoss, Array.from(wf.p, (row) => 2 * row[t] * (1 - row[t])), inf);
  }

  function fillTheory(t: number, Rn: number, nFix: number, tFix: number[], tLoss: number[], Hs: number[], inf: boolean): void {
    const rows: [string, string, string, string][] = [];
    const avg = (a: number[]) => (a.length ? fmt(a.reduce((u, v) => u + v, 0) / a.length, 3) + ` (${a.length} pop.)` : "—");
    if (inf) {
      rows.push([`Fréquence de A à la génération ${t}`, "— (aucun tirage au sort)", fmt(wf.p[0][t], 4), wf.prm.s === 0 ? "Sans sélection ni dérive, p reste égal à p₀ : équilibre de Hardy-Weinberg." : "Équation de sélection p′ = (p²w<sub>AA</sub> + pq w<sub>Aa</sub>) / w̄, itérée."]);
    } else {
      const ci = ciProportion95(nFix, Rn);
      const f = tv.fixation;
      rows.push(["Proportion de populations où A est fixé", `${fmt(nFix / Rn, 3)} (IC 95 % : ${fmt(ci.low, 2)} à ${fmt(ci.high, 2)})`, f ? (f.approx ? "≈ " : "") + fmt(f.value, 3) : "—",
        f ? `${f.formula}${f.approx ? " (Kimura 1962, approximation de diffusion, N constant)" : " (exact, quel que soit l'historique de N)"}. Probabilité <em>finale</em> : à comparer quand toutes les populations sont fixées ou ont perdu A.`
          : "Pas de formule simple : sélection avec un effectif qui varie (goulot) ou une fréquence de départ tirée au hasard (fondateurs)."]);
      if (tv.times) {
        rows.push(["Temps moyen de fixation de A (si A se fixe)", avg(tFix), "≈ " + fmt(tv.times.tFix, 3) + " générations", "t̄ = −4N(1 − p₀) ln(1 − p₀) / p₀ (Kimura et Ohta 1969, neutre, N constant, approximation). Sous-estimé tant que des populations ne sont pas fixées."]);
        rows.push(["Temps moyen de perte de A (si A disparaît)", avg(tLoss), "≈ " + fmt(tv.times.tLoss, 3) + " générations", "t̄ = −4N p₀ ln p₀ / (1 − p₀) (Kimura et Ohta 1969, mêmes conditions)."]);
      }
      const hc = ciMean95(Hs);
      const He = Rn > 1 ? `${fmt(hc.mean, 3)} (IC 95 % : ${fmt(Math.max(0, hc.low), 2)} à ${fmt(hc.high, 2)})` : fmt(hc.mean, 3);
      if (EH) rows.push([`Hétérozygotie 2pq moyenne à la génération ${t}`, He, fmt(EH[t], 3), "E[H<sub>t</sub>] = H₀ Π (1 − 1/(2N<sub>τ</sub>)), soit H₀(1 − 1/(2N))<sup>t</sup> à N constant (dérive neutre, exact)."]);
      else rows.push([`Hétérozygotie 2pq moyenne à la génération ${t}`, He, "—", "La formule H₀(1 − 1/(2N))<sup>t</sup> ne vaut que pour des allèles neutres (s = 0)."]);
    }
    theoryBody.replaceChildren(...rows.map(([a, b, c, d]) => h("tr", null,
      h("th", { scope: "row", style: "text-align:left;font-weight:normal;vertical-align:top" }, h("strong", null, a), h("div", { class: "help", html: d })),
      h("td", { style: "vertical-align:top" }, b), h("td", { style: "vertical-align:top" }, c))));
  }

  syncDisabled();
  rebuild();
};
export default mount;

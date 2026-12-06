import type { ModuleMount } from "../../core/registry";
import { button, buttonRow, group, note, numberInput, readout, segmented, select, slider, tabs, toggle } from "../../core/controls";
import { Chart } from "../../core/chart";
import { ciProportion95, createRng, histogram, mean, quantile, randomSeed, std } from "../../core/math";
import { h } from "../../core/dom";
import { fmt, pct } from "../../core/format";
import { drawFish, Pond } from "./pond";
import { chapman, chapmanVariance, ciChapman, ciProgramme, ciWilson, contains, lincolnPetersen, sampleWeighted, simulateOnce, trial, type Scenario, type Trial, type Violation } from "./model";

// l'attribut hidden est écrasé par le display de .control (socle) : on passe par le style
const showEl = (el: HTMLElement, on: boolean) => { el.style.display = on ? "" : "none"; };
const f4 = (x: number) => fmt(x, 4);
const ivl = (i: { low: number; high: number }) => `[${f4(i.low)} ; ${f4(i.high)}]`;

const VIOLATIONS: { value: Violation; label: string; help: string; consequence: string }[] = [
  { value: "aucune", label: "Aucune (hypothèses respectées)", help: "", consequence: "" },
  { value: "mefiants", label: "Marqués plus méfiants", help: "Baisse de la probabilité d'être recapturé pour un individu déjà capturé.",
    consequence: "Les marqués évitent le filet : ils sont sous-représentés dans la recapture, R est trop petit et N est <strong>surestimé</strong>." },
  { value: "perte", label: "Perte de marques", help: "Proportion des marques perdues avant la recapture.",
    consequence: "Des marqués passent inaperçus à la recapture : R est trop petit et N est <strong>surestimé</strong>." },
  { value: "arrivees", label: "Population ouverte (arrivées)", help: "Individus non marqués arrivés avant la recapture, en % de N.",
    consequence: "Des non-marqués s'ajoutent : la proportion de marqués baisse et l'on estime plutôt l'effectif au moment de la recapture, <strong>supérieur au N initial</strong>." },
];

const HYPOTHESES: { text: string; broken: Violation | null }[] = [
  { text: "Population fermée : ni naissance, ni mort, ni migration entre les deux captures.", broken: "arrivees" },
  { text: "Le marquage n'a d'effet ni sur la survie ni sur la probabilité d'être recapturé.", broken: "mefiants" },
  { text: "Les marqués se remélangent de façon homogène dans la population avant la recapture.", broken: null },
  { text: "Les marques ne se perdent pas et sont toujours repérées.", broken: "perte" },
];

const PRECISION_M = [10, 20, 30, 50, 75, 100, 150, 200, 300, 400, 500];

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  let seed = randomSeed() % 1_000_000;
  let N = 0;
  let tab = 0;

  // ---------- réglages ----------
  const nMode = segmented({ label: "Effectif réel N", value: "hasard", options: [{ value: "hasard", label: "Tiré au hasard" }, { value: "choisi", label: "Choisi" }],
    onChange: (v) => { showEl(nSlider.el, v === "choisi"); newPopulation(); } });
  const nSlider = slider({ label: "N choisi", min: 50, max: 2000, step: 10, value: 500, unit: "individus", onChange: newPopulation });
  showEl(nSlider.el, false);
  const seedIn = numberInput({ label: "Graine du hasard", value: seed, min: 0, max: 999_999, digits: 6, onChange: (v) => { seed = Math.round(v); seedIn.set(seed); newPopulation(); },
    help: "Même graine ⇒ même N et mêmes tirages : toute la classe peut refaire la même expérience." });
  const reveal = toggle({ label: "Révéler N", value: false, onChange: () => { showGuided(); showReps(); } });
  const mS = slider({ label: "Première capture M", min: 5, max: 500, step: 5, value: 100, unit: "individus", onChange: () => paramsChanged(false) });
  const cS = slider({ label: "Recapture C", min: 5, max: 500, step: 5, value: 100, unit: "individus", onChange: () => paramsChanged(true) });
  const viol = select({ label: "Hypothèse non respectée", value: "aucune", options: VIOLATIONS.map(({ value, label }) => ({ value, label })), onChange: () => paramsChanged(false) });
  const inten = slider({ label: "Intensité", min: 10, max: 80, step: 5, value: 40, unit: "%", onChange: () => paramsChanged(false), help: " " });
  viol.el.querySelector("select")!.style.maxWidth = "100%";
  params.append(
    group("Population", nMode.el, nSlider.el, seedIn.el, buttonRow(button("Nouvelle graine", () => seedIn.set(randomSeed() % 1_000_000, true))), reveal.el),
    group("Échantillonnage", mS.el, cS.el),
    group("Hypothèses du modèle", viol.el, inten.el),
  );

  const scenario = (): Scenario => ({ N, M: mS.value, C: cS.value, violation: viol.value, intensity: inten.value / 100 });

  // ---------- vues ----------
  const [pGuided, pReps, pEffort] = tabs(view, ["Expérience guidée", "Répéter l'expérience", "Effort d'échantillonnage"], (i) => { tab = i; if (i === 2) showEffort(); });

  // ----- expérience guidée -----
  const status = h("p", { role: "status", "aria-live": "polite", style: { margin: "0", fontSize: "1.05em" } });
  const b1 = button("① Capturer et marquer M individus", step1, "primary");
  const b2 = button("② Recapturer C individus", step2, "primary");
  const b3 = button("Nouvelle expérience", resetGuided);
  const pondBox = h("div", { class: "panel", style: { padding: "0.5rem" } });
  const legend = h("div", { class: "muted", style: { display: "flex", flexWrap: "wrap", gap: "0.4rem 1.4rem", alignItems: "center", marginTop: "0.4rem" } });
  const rM = readout("Marqués M"), rC = readout("Recapturés C"), rR = readout("Marqués recapturés R");
  const rLP = readout("N̂ Lincoln-Petersen"), rCh = readout("N̂ Chapman"), rN = readout("Vrai N");
  const rSeber = readout("IC 95 % normal (Seber)"), rWil = readout("IC 95 % par la proportion (Wilson)"), rProg = readout("IC du programme (f ± 1/√C)");
  const calc = note("Calcul", "");
  const hyp = note("Hypothèses du modèle", "");
  pGuided.append(status, buttonRow(b1, b2, b3), pondBox,
    h("div", { class: "readouts" }, rM.el, rC.el, rR.el, rN.el),
    h("h3", { style: { margin: "0" } }, "Estimation (modèle)"),
    h("div", { class: "readouts" }, rLP.el, rCh.el, rSeber.el, rWil.el, rProg.el), calc, hyp);
  const pond = new Pond(pondBox);
  pondBox.append(legend);
  onCleanup(() => pond.destroy());

  const legendItem = (marked: boolean, captured: boolean, text: string) => {
    const c = h("canvas", { width: 44, height: 32, style: { width: "44px", height: "32px" }, "aria-hidden": "true" });
    drawFish(c.getContext("2d")!, 22, 16, 0, 28, { marked, captured }, 2);
    return h("span", { style: { display: "inline-flex", alignItems: "center", gap: "0.3rem" } }, c, text);
  };
  legend.append(legendItem(false, false, "non marqué"), legendItem(true, false, "marqué (disque blanc à croix ⊕)"), legendItem(false, true, "pris dans le filet (cerclé)"));

  // phase : 0 avant capture, 1 capture en cours, 2 marqués relâchés, 3 recapture en cours, 4 recapture faite
  let phase = 0, grng = createRng(seed + 1), timer = 0, result: { M: number; C: number; R: number } | null = null;
  onCleanup(() => clearTimeout(timer));

  function step1() {
    const s = scenario(), m = Math.min(s.M, N);
    phase = 1; showGuided();
    const idx = sampleWeighted(new Array(N).fill(1), m, grng);
    pond.capture(idx, () => {
      for (const i of idx) { pond.fish[i].marked = true; pond.fish[i].handled = true; }
      timer = window.setTimeout(() => {
        pond.release();
        if (s.violation === "perte") for (const i of idx) if (grng.next() < s.intensity) pond.fish[i].marked = false;
        phase = 2; showGuided();
      }, 900);
    });
  }

  function step2() {
    const s = scenario();
    pond.release();
    if (s.violation === "arrivees" && pond.fish.length === N) pond.add(Math.round(s.intensity * N));
    const w = pond.fish.map((f) => (f.handled && s.violation === "mefiants" ? 1 - s.intensity : 1));
    const c = Math.min(s.C, pond.fish.length);
    const idx = sampleWeighted(w, c, grng);
    phase = 3; showGuided();
    pond.capture(idx, () => {
      result = { M: Math.min(s.M, N), C: c, R: idx.filter((i) => pond.fish[i].marked).length };
      phase = 4; showGuided();
    });
  }

  function resetGuided() {
    clearTimeout(timer);
    pond.setPopulation(N);
    grng = createRng(seed + 1);
    phase = 0; result = null;
    showGuided();
  }

  function showGuided() {
    const s = scenario(), m = Math.min(s.M, N);
    b1.disabled = phase !== 0;
    b2.disabled = phase !== 2 && phase !== 4;
    b2.textContent = phase === 4 ? "② Refaire la recapture" : "② Recapturer C individus";
    status.innerHTML = [
      `<strong>Étape 1.</strong> Le filet va prélever M = ${m} individus au hasard dans l'étang ; ils seront marqués puis relâchés.`,
      "Capture et marquage en cours…",
      `<strong>Étape 2.</strong> Les ${m} individus marqués ont été relâchés et se remélangent avec les autres. Recapturez C individus et comptez les marqués.`,
      "Recapture en cours…",
      result ? `<strong>Étape 3.</strong> Sur C = ${result.C} individus recapturés, R = ${result.R} portent une marque. Estimez N ci-dessous.` : "",
    ][phase];
    rM.set(phase >= 2 ? String(m) : "—");
    rC.set(result ? String(result.C) : "—");
    rR.set(result ? String(result.R) : "—");
    const extra = pond.fish.length - N;
    rN.set(reveal.value ? fmt(N, 6) : "caché", reveal.value && extra > 0 ? `+ ${extra} arrivés avant la recapture` : "");
    pond.canvas.setAttribute("aria-label", `Étang simulé : ${pond.fish.length > 0 && reveal.value ? pond.fish.length + " individus, " : ""}${phase >= 2 ? m + " marqués. " : ""}${result ? `Recapture : ${result.C} individus dont ${result.R} marqués.` : ""}`);
    if (!result) {
      for (const r of [rLP, rCh, rSeber, rWil, rProg]) r.set("—");
      calc.querySelector("div")!.innerHTML = "N̂<sub>LP</sub> = M·C/R (Lincoln-Petersen) et N̂<sub>Chapman</sub> = (M+1)(C+1)/(R+1) − 1, moins biaisé et utilisable même si R = 0. Idée : la proportion de marqués dans la recapture, R/C, est voisine de la proportion de marqués dans la population, M/N.";
    } else {
      const { M, C, R } = result, nCh = chapman(M, C, R), se = ciChapman(M, C, R), wi = ciWilson(M, C, R), pr = ciProgramme(M, C, R), p = ciProportion95(R, C);
      const inside = (i: { low: number; high: number }) => (reveal.value ? (contains(i, N) ? "contient le vrai N" : "ne contient pas le vrai N") : "");
      rLP.set(R > 0 ? f4(lincolnPetersen(M, C, R)) : "impossible", R > 0 ? "" : "R = 0 : division par zéro");
      rCh.set(f4(nCh));
      rSeber.set(ivl(se), [R < 10 ? "approximation normale peu fiable (R < 10)" : "approximation normale", inside(se)].filter(Boolean).join(" · "));
      rWil.set(ivl(wi), inside(wi));
      rProg.set(ivl(pr), inside(pr));
      calc.querySelector("div")!.innerHTML =
        `N̂<sub>LP</sub> = M·C/R = ${M} × ${C} / ${R} = ${R > 0 ? f4(lincolnPetersen(M, C, R)) : "impossible (R = 0)"}<br>` +
        `N̂<sub>Chapman</sub> = (M+1)(C+1)/(R+1) − 1 = ${M + 1} × ${C + 1} / ${R + 1} − 1 ≈ ${f4(nCh)}<br>` +
        `Variance (Seber 1970) = (M+1)(C+1)(M−R)(C−R) / ((R+1)²(R+2)) ≈ ${f4(chapmanVariance(M, C, R))} ; IC 95 % ≈ N̂ ± 1,96·√Var = ${ivl(se)} (approximation par une loi normale)<br>` +
        `Proportion marquée p = R/C = ${fmt(R / C, 3)} ; IC de Wilson sur p : [${fmt(p.low, 3)} ; ${fmt(p.high, 3)}] ⇒ N ∈ [M/p<sub>haut</sub> ; M/p<sub>bas</sub>] = ${ivl(wi)}<br>` +
        `Formule du programme (grands échantillons) : p ∈ [f − 1/√C ; f + 1/√C] = [${fmt(R / C - 1 / Math.sqrt(C), 3)} ; ${fmt(R / C + 1 / Math.sqrt(C), 3)}] ⇒ N ∈ ${ivl(pr)}${R / C <= 1 / Math.sqrt(C) ? " (borne basse de p négative : borne haute de N infinie)" : ""}`;
    }
    const v = VIOLATIONS.find((x) => x.value === s.violation)!;
    hyp.querySelector("div")!.innerHTML = `<ul style="margin:0.3rem 0;padding-left:1.2rem">${HYPOTHESES.map((x) =>
      `<li>${x.broken === s.violation ? "✘ <strong>Non respectée ici :</strong> " : "✔ "}${x.text}</li>`).join("")}</ul>${v.consequence ? `<p style="margin:0">${v.consequence}</p>` : ""}`;
    hyp.className = `note ${v.consequence ? "note-warning" : "note-info"}`;
  }

  // ----- répétitions -----
  let trials: Trial[] = [], rrng = createRng(seed + 2);
  const nb = readout("Expériences"), rMean = readout("Moyenne des N̂ Chapman"), rSd = readout("Écart-type des N̂"), rLPm = readout("Moyenne des N̂ Lincoln-Petersen");
  const rBias = readout("Biais relatif (Chapman)"), rCovS = readout("IC normal contenant N"), rCovW = readout("IC Wilson contenant N");
  const histNote = h("p", { class: "muted", style: { margin: "0" } });
  pReps.append(
    note("Simulation rapide", "Chaque expérience refait, sans animation, la capture de M individus, leur marquage, leur relâcher puis la recapture de C individus, avec le même N et les mêmes hypothèses. On observe la <em>fluctuation d'échantillonnage</em> des estimations."),
    buttonRow(...[1, 10, 100, 1000].map((n) => button(`${n === 1000 ? "1 000" : n} fois`, () => runReps(n), n === 100 ? "primary" : "secondary")), button("Effacer", resetReps)),
    h("div", { class: "readouts" }, nb.el, rMean.el, rSd.el, rLPm.el, rBias.el, rCovS.el, rCovW.el));
  const hist = new Chart(pReps, { x: { label: "Estimation N̂ (Chapman)", unit: "individus" }, y: { label: "Nombre d'expériences", min: 0 }, title: "Histogramme des estimations", exportName: "capture-recapture-histogramme", height: 300 });
  pReps.append(histNote);
  const ciChart = new Chart(pReps, {
    x: { label: "Expérience n°", unit: "" }, y: { label: "Effectif estimé", unit: "individus" }, title: "Les 60 derniers intervalles de confiance à 95 % (normal, Seber)", exportName: "capture-recapture-intervalles", height: 300,
    drawBefore: (ctx, sc) => {
      const last = trials.slice(-60), first = trials.length - last.length, lw = sc.font > 14 ? 3 : 2;
      ctx.save();
      ctx.beginPath(); ctx.rect(sc.plot.left, sc.plot.top, sc.plot.width, sc.plot.height); ctx.clip();
      last.forEach((t, i) => {
        const miss = reveal.value && !contains(t.seber, N);
        ctx.strokeStyle = miss ? "#D55E00" : "#0072B2"; ctx.lineWidth = lw; ctx.setLineDash(miss ? [4, 3] : []);
        ctx.beginPath(); ctx.moveTo(sc.x(first + i + 1), sc.y(t.seber.low)); ctx.lineTo(sc.x(first + i + 1), sc.y(t.seber.high)); ctx.stroke();
      });
      ctx.restore();
    },
  });
  const ciNote = h("p", { class: "muted", style: { margin: "0" } });
  pReps.append(ciNote);
  onCleanup(() => { hist.destroy(); ciChart.destroy(); });

  function runReps(n: number) {
    const s = scenario();
    for (let i = 0; i < n; i++) trials.push(trial(s, rrng));
    showReps();
  }

  function resetReps() { trials = []; rrng = createRng(seed + 2); showReps(); }

  function showReps() {
    const n = trials.length, ch = trials.map((t) => t.ch), lp = trials.map((t) => t.lp).filter(Number.isFinite);
    nb.set(n ? String(n) : "0");
    rMean.set(n ? f4(mean(ch)) : "—");
    rSd.set(n > 1 ? f4(std(ch)) : "—");
    rLPm.set(lp.length ? f4(mean(lp)) : "—", n > lp.length ? `${n - lp.length} expérience(s) avec R = 0 exclue(s)` : "");
    rBias.set(n && reveal.value ? pct(mean(ch) / N - 1, 2) : "—", reveal.value ? "" : "révéler N pour le calculer");
    const cov = (k: "seber" | "wilson") => (n ? pct(trials.filter((t) => contains(t[k], N)).length / n, 3) : "—");
    const ok = viol.value === "aucune" ? "attendu ≈ 95 %" : "hypothèse violée : 95 % non garanti";
    rCovS.set(cov("seber"), viol.value === "aucune" && n && mean(trials.map((t) => t.R)) < 10 ? "≈ 95 % seulement si R ≳ 10" : ok);
    rCovW.set(cov("wilson"), ok);
    if (!n) {
      hist.setSeries([]); hist.setAnnotations({}); ciChart.setSeries([]); ciChart.setAnnotations({});
      histNote.textContent = ""; ciNote.textContent = "";
      return;
    }
    // la queue droite (R très petit) écrase l'histogramme : on coupe au 99ᵉ centile au-delà de 100 expériences
    const lo = Math.min(...ch), hi = n > 100 ? quantile(ch, 0.99) : Math.max(...ch);
    const hg = histogram(ch, Math.max(5, Math.min(40, Math.round(Math.sqrt(n)))), lo, hi);
    hist.setSeries([{ label: "Estimations de Chapman", type: "bars", x: hg.centers, y: hg.counts, barWidth: hg.width * 0.95 }]);
    // étiquettes fusionnées quand les deux traits se touchent (sinon elles se chevauchent)
    const close = Math.abs(mean(ch) - N) < 0.04 * (hi - lo || 1);
    hist.setAnnotations({ vlines: [{ x: mean(ch), label: reveal.value && close ? "moyenne ≈ vrai N" : "moyenne", dash: [6, 4] }, ...(reveal.value ? [{ x: N, label: close ? "" : "vrai N" }] : [])] });
    const out = ch.filter((v) => v > hi).length;
    histNote.textContent = out ? `${out} estimation(s) supérieure(s) à ${f4(hi)} non représentée(s).` : "";
    const last = trials.slice(-60), first = n - last.length;
    const ys = last.flatMap((t) => [t.seber.low, t.seber.high]).concat(reveal.value ? [N] : []);
    ciChart.setAxes({ y: { min: Math.min(...ys), max: Math.max(...ys) }, x: { min: first + 0.5, max: first + last.length + 0.5 } });
    ciChart.setSeries([{ label: "N̂ Chapman (trait vertical : IC à 95 %)", type: "scatter", x: last.map((_, i) => first + i + 1), y: last.map((t) => t.ch) }]);
    ciChart.setAnnotations(reveal.value ? { hlines: [{ y: N, label: "vrai N" }] } : {});
    ciNote.textContent = reveal.value ? "Trait plein : l'intervalle contient le vrai N ; pointillés : il le manque." : "Révélez N pour voir quels intervalles le contiennent.";
  }

  // ----- effort d'échantillonnage -----
  let effortDirty = true;
  pEffort.append(note("Précision et effort", "Pour chaque valeur de M, 300 expériences simulées donnent l'erreur typique des estimations de Chapman : √(moyenne des (N̂ − N)²), rapportée au vrai N. Elle tient compte à la fois de la dispersion et du biais. Quand M et C sont petits devant N, elle vaut environ 1/√R, où R ≈ M·C/N est le nombre attendu de marqués recapturés : quadrupler R divise l'erreur par deux."));
  const effort = new Chart(pEffort, { x: { label: "Première capture M", unit: "individus", min: 0 }, y: { label: "Erreur relative typique de N̂", unit: "%", min: 0 }, title: "Précision de l'estimation selon l'effort de capture", exportName: "capture-recapture-effort", height: 340 });
  onCleanup(() => effort.destroy());

  function showEffort() {
    if (!effortDirty) return;
    effortDirty = false;
    const s = scenario(), rng = createRng(seed + 3);
    const rmse = (M: number, C: number) => 100 * Math.sqrt(mean(Array.from({ length: 300 }, () => { const r = simulateOnce({ ...s, M, C }, rng); return (chapman(r.M, r.C, r.R) - N) ** 2; }))) / N;
    effort.setSeries([
      { label: "C = M", x: PRECISION_M, y: PRECISION_M.map((m) => rmse(m, m)), marker: "circle" },
      { label: `C fixé à ${s.C}`, x: PRECISION_M, y: PRECISION_M.map((m) => rmse(m, s.C)), marker: "square" },
    ]);
    effort.setAnnotations({ vlines: [{ x: s.M, label: "M actuel", dash: [6, 4] }] });
  }

  // ---------- changements de réglages ----------
  function newPopulation() {
    N = nMode.value === "hasard" ? 50 + createRng(seed).int(1951) : nSlider.value;
    resetGuided(); resetReps();
    effortDirty = true; if (tab === 2) showEffort();
  }

  function paramsChanged(keepMarks: boolean) {
    const v = VIOLATIONS.find((x) => x.value === viol.value)!;
    showEl(inten.el, v.value !== "aucune");
    inten.el.querySelector(".help")!.textContent = v.help;
    if (keepMarks && phase >= 2 && phase !== 3) { pond.release(); result = null; phase = 2; showGuided(); } else resetGuided();
    resetReps();
    effortDirty = true; if (tab === 2) showEffort();
  }

  showEl(inten.el, false);
  newPopulation();
};

export default mount;

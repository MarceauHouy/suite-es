import type { ModuleMount } from "../../core/registry";
import { slider, segmented, toggle, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { pickFile } from "../../core/files";
import {
  partials, evalPartials, levels, levelValues, quantStep, quantize, nyquist, isWellSampled,
  apparentFrequency, foldedSigned, sampleAndHold, type Composante,
} from "./model";
import { Player } from "./audio";
import { buildSizeTab } from "./taille";

type Source = "sinus" | "compose" | "fichier";
interface AudioFile { data: Float32Array; rate: number; name: string; from: number }

const SYNTH_SECONDS = 2;
const FILE_SECONDS = 10;
const hz = (v: number) => `${fixed(v, 0)} Hz`;

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const player = new Player();
  onCleanup(() => player.close());
  let file: AudioFile | null = null;

  // ---------- réglages ----------
  const src = segmented<Source>({
    label: "Signal", value: "sinus",
    options: [{ value: "sinus", label: "Sinus pur" }, { value: "compose", label: "Son composé" }, { value: "fichier", label: "Fichier audio" }],
    onChange: (v) => { if (v === "fichier" && !file) void importFile(); else changed(); },
  });
  const importBtn = button("Importer un fichier audio…", () => void importFile());
  const fileInfo = h("div", { class: "help", role: "status" });
  const fileBox = h("div", { class: "control" }, importBtn, fileInfo);
  const F = slider({ label: "Fréquence du signal f", min: 20, max: 20_000, log: true, value: 1000, unit: "Hz", format: (v) => fixed(v, 0), onInput: update, onChange: refreshAudio, help: "Son composé : f est le fondamental, harmoniques 2f et 3f ajoutées (sauf au-delà de 20 kHz)." });

  const presetOf = (v: number) => (v === 8 ? "8" : v === 44.1 ? "44.1" : v === 48 ? "48" : "");
  const FE = slider({ label: "Fréquence d'échantillonnage fe", min: 1, max: 48, step: 0.1, value: 8, unit: "kHz", format: (v) => fixed(v, 1), onInput: () => { preset.set(presetOf(FE.value)); update(); }, onChange: refreshAudio });
  const preset = segmented<string>({
    label: "Préréglages de fe", value: "8",
    options: [{ value: "8", label: "8 kHz · téléphone" }, { value: "44.1", label: "44,1 kHz · CD" }, { value: "48", label: "48 kHz" }],
    onChange: (v) => { FE.set(Number(v)); changed(); },
  });
  const N = slider({ label: "Quantification n", min: 1, max: 16, step: 1, value: 3, unit: "bits", format: (v) => String(v), onInput: update, onChange: refreshAudio });
  const ZOOM = slider({ label: "Durée affichée (zoom)", min: 0.1, max: 20, log: true, value: 3, unit: "ms", onInput: update });

  const playBtn = button("▶ Écouter", play, "primary");
  const stopBtn = button("■ Stop", stop);
  const status = h("div", { class: "help", role: "status", "aria-live": "polite" }, "Arrêté.");
  const AB = segmented<"A" | "B">({
    label: "Comparaison A/B", value: "B",
    options: [{ value: "A", label: "A · original" }, { value: "B", label: "B · numérisé" }],
    onChange: (v) => { player.select(v); showStatus(); },
  });
  const VOL = slider({ label: "Volume", min: 0, max: 100, step: 1, value: 20, unit: "%", format: (v) => String(v), onInput: (v) => player.setVolume(v / 100) });
  const SMOOTH = toggle({ label: "Lisser le son numérisé (passe-bas à fe/2, comme un vrai convertisseur)", value: true, onChange: refreshAudio });

  params.append(
    group("Signal analogique", src.el, fileBox, F.el),
    group("Numérisation", FE.el, preset.el, N.el),
    group("Écoute", buttonRow(playBtn, stopBtn), status, AB.el, VOL.el, SMOOTH.el),
    group("Affichage", ZOOM.el),
  );

  // ---------- vue ----------
  const [tabSignal, tabTaille] = tabs(view, ["Échantillonnage et quantification", "Taille et compression"]);
  const rTe = readout("Période d'échantillonnage Te", "ms");
  const rNyq = readout("fe / 2", "Hz");
  const rLev = readout("Niveaux 2ⁿ");
  const rStep = readout("Pas de quantification q", "u.a.");
  const rApp = readout("Fréquence apparente", "Hz");
  const alias = h("div");
  tabSignal.append(h("div", { class: "readouts" }, rTe.el, rNyq.el, rLev.el, rStep.el, rApp.el), alias);

  let levelLines: number[] = [];
  const chart = new Chart(tabSignal, {
    x: { label: "Temps", unit: "ms" }, y: { label: "Amplitude", unit: "u.a.", min: -1.05, max: 1.05 },
    title: "Signal analogique, échantillons et signal numérisé", exportName: "numerison-signal", height: 340,
    drawBefore: (ctx, s) => {
      // niveaux de quantification disponibles (seulement s'ils restent distinguables)
      if (!levelLines.length) return;
      ctx.save(); ctx.strokeStyle = "rgba(0,0,0,.13)"; ctx.lineWidth = 1;
      for (const v of levelLines) { const y = Math.round(s.y(v)) + 0.5; ctx.beginPath(); ctx.moveTo(s.plot.left, y); ctx.lineTo(s.plot.left + s.plot.width, y); ctx.stroke(); }
      ctx.restore();
    },
  });
  const errChart = new Chart(tabSignal, {
    x: { label: "Temps", unit: "ms" }, y: { label: "Erreur de quantification", unit: "u.a." },
    title: "Erreur de quantification e = valeur quantifiée − valeur échantillonnée", exportName: "numerison-erreur", height: 220,
  });
  tabSignal.append(note("Lecture des graphiques",
    "Les traits horizontaux gris (jusqu'à 6 bits) sont les 2<sup>n</sup> niveaux disponibles. Chaque échantillon est remplacé par le niveau le plus proche : l'erreur ne dépasse jamais un demi-pas (q/2). " +
    "La pleine échelle va de −1 à +1 (unité arbitraire) ; le signal synthétique a une amplitude de 0,9."));

  const sizeTab = buildSizeTab(tabTaille);

  // ---------- calculs ----------
  const synthPartials = (): Composante[] => partials(src.value === "fichier" ? "sinus" : src.value, Math.round(F.value));
  const fe = () => FE.value * 1000;
  const fileSample = (f: AudioFile) => (t: number) => f.data[Math.min(f.data.length - 1, Math.max(0, Math.round(t * f.rate)))];

  function update() {
    const isFile = src.value === "fichier" && file !== null;
    const n = N.value, q = quantStep(n), fs = fe(), win = ZOOM.value / 1000;
    F.setDisabled(src.value === "fichier");
    fileBox.hidden = src.value !== "fichier";

    const ps = synthPartials();
    const t0 = isFile ? (file!.data.length / file!.rate) / 2 : 0;
    const signal = isFile ? fileSample(file!) : (t: number) => evalPartials(ps, t);

    // signal « continu » : finement échantillonné pour l'affichage
    const xs: number[] = [], ys: number[] = [];
    if (isFile) {
      const i0 = Math.round(t0 * file!.rate), i1 = Math.round((t0 + win) * file!.rate);
      for (let i = i0; i <= i1; i++) { xs.push((i / file!.rate - t0) * 1000); ys.push(file!.data[Math.min(i, file!.data.length - 1)]); }
    } else {
      const fMax = Math.max(...ps.map((p) => p.f));
      const pts = Math.min(20_000, Math.max(1000, Math.ceil(win * fMax * 40)));
      for (let i = 0; i <= pts; i++) { const t = (i / pts) * win; xs.push(t * 1000); ys.push(signal(t)); }
    }

    // échantillons, valeurs quantifiées, erreurs
    const sx: number[] = [], sy: number[] = [], qy: number[] = [], ey: number[] = [];
    for (let k = Math.ceil(t0 * fs - 1e-9); k / fs <= t0 + win + 1e-12; k++) {
      const v = signal(k / fs), vq = quantize(v, n);
      sx.push((k / fs - t0) * 1000); sy.push(v); qy.push(vq); ey.push(vq - v);
    }
    // prolonge le dernier palier jusqu'au bord de la fenêtre
    const stepX = qy.length ? [...sx, win * 1000] : [], stepY = qy.length ? [...qy, qy[qy.length - 1]] : []; // fenêtre plus courte que Te : aucun échantillon

    const series: Parameters<Chart["setSeries"]>[0] = [
      { label: isFile ? "Son du fichier (référence)" : "Signal analogique", x: xs, y: ys, width: 2 },
      { label: "Échantillons (un tous les Te)", type: "scatter", x: sx, y: sy, markerSize: sx.length > 200 ? 2.5 : 4.5 },
      { label: `Signal quantifié sur ${n} bit${n > 1 ? "s" : ""}`, type: "step", x: stepX, y: stepY },
    ];
    const fMax = isFile ? NaN : Math.max(...ps.map((p) => p.f));
    const aliased = !isFile && !isWellSampled(fMax, fs);
    if (aliased) {
      const folded = ps.map((p) => ({ f: foldedSigned(p.f, fs), a: p.a }));
      series.push({ label: "Sinusoïde(s) passant par les mêmes échantillons (repliement)", x: xs, y: xs.map((t) => evalPartials(folded, t / 1000)), dash: [3, 3], width: 2.5 });
    }
    levelLines = n <= 6 ? levelValues(n) : [];
    chart.setSeries(series);
    errChart.setSeries([{ label: "Erreur à chaque échantillon", type: "scatter", x: sx, y: ey, markerSize: sx.length > 200 ? 2.5 : 4.5 }]);
    errChart.setAxes({ y: { min: -q * 0.75, max: q * 0.75 }, x: { min: 0, max: win * 1000 } });
    errChart.setAnnotations({ hlines: [{ y: q / 2, label: "+q/2" }, { y: -q / 2, label: "−q/2" }] });
    chart.setAxes({ x: { min: 0, max: win * 1000 } });

    rTe.set(1000 / fs);
    rNyq.set(fixed(nyquist(fs), 0));
    rLev.set(fixed(levels(n), 0));
    rStep.set(fmt(q, 3), "pleine échelle 2 u.a. / 2ⁿ");
    if (isFile) rApp.set("—", "son du fichier : nombreuses fréquences");
    else rApp.set(fixed(apparentFrequency(ps[0].f, fs), 0), aliased && apparentFrequency(ps[0].f, fs) !== ps[0].f ? "repliée !" : "fondamental");

    alias.replaceChildren(isFile
      ? note("Repliement dans un son réel", `Toutes les composantes du son au-delà de fe/2 = ${hz(nyquist(fs))} sont repliées vers des fréquences plus basses. C'est pour cela qu'un convertisseur réel filtre le son <em>avant</em> de l'échantillonner (filtre anti-repliement).`)
      : aliased
        ? note("Repliement (aliasing) : critère de Shannon-Nyquist non respecté",
          `La fréquence maximale du signal, f<sub>max</sub> = ${hz(fMax)}, dépasse fe/2 = ${hz(nyquist(fs))}. ` +
          "Les échantillons sont aussi ceux d'une sinusoïde de fréquence apparente |f − k·fe| (k entier le plus proche de f/fe) : " +
          ps.map((p) => `${hz(p.f)} → |${fixed(p.f, 0)} − ${Math.round(p.f / fs)} × ${fixed(fs, 0)}| = <strong>${hz(apparentFrequency(p.f, fs))}</strong>`).join(" ; ") +
          ". On entend cette fréquence-là à la place de la vraie.", "warning")
        : note("Critère de Shannon-Nyquist respecté",
          `fe = ${hz(fs)} est supérieure au double de la fréquence maximale du signal (2 × ${hz(fMax)} = ${hz(2 * fMax)}) : les échantillons permettent de reconstituer le signal.`));

    sizeTab.update(fs, n);
  }

  // ---------- fichier audio ----------
  async function importFile() {
    const f = await pickFile("audio/*");
    if (!f) { if (!file) src.set("sinus"); changed(); return; }
    fileInfo.textContent = "Décodage…";
    try {
      const ctx = player.context;
      const buf = await ctx.decodeAudioData(await f.arrayBuffer());
      // extrait de 10 s, pris après l'éventuelle introduction (à 30 s) si le morceau est assez long
      const from = Math.max(0, Math.min(30, buf.duration - FILE_SECONDS));
      const i0 = Math.floor(from * buf.sampleRate), len = Math.min(buf.length - i0, Math.floor(FILE_SECONDS * buf.sampleRate));
      const data = new Float32Array(len);
      for (let c = 0; c < buf.numberOfChannels; c++) { const ch = buf.getChannelData(c); for (let i = 0; i < len; i++) data[i] += ch[i0 + i] / buf.numberOfChannels; }
      let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
      if (peak > 0) for (let i = 0; i < len; i++) data[i] *= 0.9 / peak;
      file = { data, rate: buf.sampleRate, name: f.name, from };
      fileInfo.textContent = `${f.name} : extrait de ${fixed(len / buf.sampleRate, 1)} s à partir de ${fixed(from, 0)} s, voies mélangées en mono, normalisé. Le fichier est déjà numérique : il sert ici de référence « originale ».`;
      src.set("fichier");
    } catch {
      fileInfo.textContent = "Ce fichier n'a pas pu être décodé par le navigateur (essayer un fichier WAV, MP3 ou OGG).";
      if (!file) src.set("sinus");
    }
    changed();
  }

  // ---------- écoute ----------
  function buffers(): [Float32Array, Float32Array] {
    const rate = player.context.sampleRate;
    if (src.value === "fichier" && file) {
      const s = fileSample(file);
      const len = Math.round((file.data.length / file.rate) * rate);
      const a = new Float32Array(len); for (let i = 0; i < len; i++) a[i] = s(i / rate);
      return [a, sampleAndHold(s, fe(), N.value, rate, len)];
    }
    const ps = synthPartials();
    const len = Math.round(SYNTH_SECONDS * rate);
    const a = new Float32Array(len); for (let i = 0; i < len; i++) a[i] = evalPartials(ps, i / rate);
    return [a, sampleAndHold((t) => evalPartials(ps, t), fe(), N.value, rate, len)];
  }
  function play() {
    const [a, b] = buffers();
    const ctxNyq = player.context.sampleRate / 2;
    const cut = nyquist(fe());
    player.setVolume(VOL.value / 100);
    player.play(a, b, SMOOTH.value && cut < 0.9 * ctxNyq ? cut : null);
    showStatus();
  }
  function stop() { player.stop(); showStatus(); }
  function showStatus() {
    status.textContent = player.playing ? `Lecture en boucle : ${AB.value === "A" ? "A, son original" : "B, son numérisé"}.` : "Arrêté.";
  }
  function refreshAudio() { if (player.playing) play(); }
  function changed() { update(); refreshAudio(); }

  update();
};
export default mount;

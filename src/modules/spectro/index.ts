import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { Chart, type Annotations } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { pickFile } from "../../core/files";
import { AudioEngine, type SourceKind } from "./audio";
import { PRESETS, type Preset, detectPitch, nearestNote, noteLabel, midiToFreq, peakNear, triggerIndex } from "./music";
import { mountGammes } from "./gammes";
import "./spectro.css";

const PRESET_LABELS: Record<Preset | "perso", string> = {
  sinus: "Son pur (sinus)", flute: "« Flûte » (profil simplifié)", clarinette: "« Clarinette » (harmoniques impaires)",
  carre: "Carré (1/n, n impair)", scie: "Dent de scie (1/n)", perso: "Personnalisé",
};
// notes naturelles de do1 à do6 (numéros MIDI)
const NOTES = Array.from({ length: 61 }, (_, i) => 36 + i).filter((m) => [0, 2, 4, 5, 7, 9, 11].includes(m % 12));
const DIVS = [0.1, 0.2, 0.5, 1, 2, 5, 10]; // ms par division, 10 divisions

const mount: ModuleMount = ({ params, view, onCleanup, offline }) => {
  const engine = new AudioEngine();
  let frozen = false;
  let pitch: { f: number; clarity: number } | null = null;
  let scopeScale = 1;

  // ---------- réglages : source ----------
  const status = h("p", { class: "spectro-status", role: "status" });
  const say = (msg: string, warn = false) => { status.textContent = msg; status.classList.toggle("warn", warn); };

  const amps = [...PRESETS.sinus];
  const preset = select<Preset | "perso">({
    label: "Timbre", value: "sinus",
    options: (Object.keys(PRESET_LABELS) as (Preset | "perso")[]).map((v) => ({ value: v, label: PRESET_LABELS[v] })),
    onChange: (v) => { if (v === "perso") return; PRESETS[v].forEach((a, i) => { amps[i] = a; harm[i].set(a); }); updateGen(); },
  });
  const noteSel = select<string>({
    label: "Note prédéfinie", value: "69",
    options: [{ value: "", label: "Autre fréquence" }, ...NOTES.map((m) => ({ value: String(m), label: `${noteLabel(m)} (${fmt(midiToFreq(m), 5)} Hz)` }))],
    onChange: (v) => { if (v) { f0.set(midiToFreq(Number(v))); updateGen(); } },
  });
  const f0 = slider({ label: "Fondamentale f₀", min: 20, max: 5000, value: 440, unit: "Hz", log: true, format: (v) => fmt(v, 5),
    onInput: () => { noteSel.set(""); updateGen(); } });
  const harm = amps.map((a, i) => slider({
    label: i === 0 ? "Harmonique 1 (fondamentale)" : `Harmonique ${i + 1}`, min: 0, max: 1, step: 0.01, value: a, format: (v) => fixed(v, 2),
    onInput: (v) => { amps[i] = v; preset.set("perso"); updateGen(); },
  }));
  function updateGen() { engine.setGenerator(f0.value, amps); }

  const genBtn = button("Démarrer le générateur", () => {
    if (engine.source === "gen") stopSource();
    else { engine.startGenerator(f0.value, amps); genBtn.textContent = "Arrêter le générateur"; say("Générateur en marche."); }
  }, "primary");
  const micBtn = button("Activer le micro", async () => {
    if (engine.source === "mic") { stopSource(); return; }
    say("Demande d'accès au micro…");
    try { await engine.startMic(offline); if ((engine.source as string | null) !== "mic") return; micBtn.textContent = "Couper le micro"; say("Micro actif : faites un son près de l'appareil."); }
    catch (e) { say((e as Error).message, true); }
  }, "primary");
  const fileBtn = button("Importer un fichier audio…", async () => {
    const file = await pickFile("audio/*,.wav,.mp3,.ogg");
    if (!file) return;
    say(`Décodage de « ${file.name} »…`);
    try { const d = await engine.startFile(file); if ((engine.source as string | null) !== "file") return; fileStop.disabled = false; say(`« ${file.name} » (${fmt(d, 3)} s) lu en boucle.`); }
    catch (e) { say((e as Error).message, true); }
  }, "primary");
  const fileStop = button("Arrêter la lecture", () => stopSource());
  fileStop.disabled = true;

  function stopSource() {
    engine.stop();
    genBtn.textContent = "Démarrer le générateur"; micBtn.textContent = "Activer le micro"; fileStop.disabled = true;
    say("Source arrêtée.");
  }

  const panes: Record<SourceKind, HTMLElement> = {
    gen: h("div", null, preset.el, noteSel.el, f0.el, h("div", { class: "spectro-harm" }, ...harm.map((s) => s.el)), buttonRow(genBtn),
      note("Amplitudes", "Le navigateur ramène le maximum du signal à 1 : seuls les <strong>rapports</strong> entre harmoniques comptent. Les harmoniques au-delà de la moitié de la fréquence d'échantillonnage sont supprimées.")),
    mic: h("div", null, buttonRow(micBtn),
      note("Micro", `L'accès est demandé seulement au clic. Le micro n'est jamais renvoyé vers les haut-parleurs.${offline ? " Dans le fichier hors ligne (file://), certains navigateurs le bloquent : utilisez alors le générateur ou un fichier." : ""}`)),
    file: h("div", null, buttonRow(fileBtn, fileStop), h("p", { class: "help" }, "wav, mp3 ou ogg ; le fichier reste sur l'appareil.")),
  };
  const source = segmented<SourceKind>({
    label: "Source du son", value: "gen",
    options: [{ value: "gen", label: "Générateur" }, { value: "mic", label: "Micro" }, { value: "file", label: "Fichier" }],
    onChange: (v) => { if (engine.source) stopSource(); showPane(v); say(""); },
  });
  const showPane = (v: SourceKind) => { for (const k of Object.keys(panes) as SourceKind[]) panes[k].hidden = k !== v; };
  showPane("gen");

  // ---------- réglages : écoute et affichage ----------
  const volume = slider({ label: "Volume", min: 0, max: 1, step: 0.05, value: 0.2, format: (v) => fixed(v, 2), onInput: (v) => engine.setVolume(v) });
  const muteBtn = button("Couper le son", () => {
    const m = muteBtn.getAttribute("aria-pressed") !== "true";
    engine.setMuted(m); muteBtn.setAttribute("aria-pressed", String(m)); muteBtn.textContent = m ? "Rétablir le son" : "Couper le son";
  });
  muteBtn.setAttribute("aria-pressed", "false");

  const div = select<string>({ label: "Base de temps (10 divisions)", value: "1", options: DIVS.map((d) => ({ value: String(d), label: `${fmt(d)} ms/div` })) });
  const yScale = segmented<"db" | "lin">({ label: "Échelle du spectre", value: "lin", options: [{ value: "lin", label: "Linéaire" }, { value: "db", label: "Décibels" }], onChange: setSpecAxes });
  const xScale = segmented<"lin" | "log">({ label: "Axe des fréquences", value: "lin", options: [{ value: "lin", label: "Linéaire" }, { value: "log", label: "Logarithmique" }], onChange: setSpecAxes });
  const fmaxSel = select<string>({ label: "Fréquence maximale affichée", value: "5000", options: [1000, 2000, 5000, 10000, 20000].map((f) => ({ value: String(f), label: `${fmt(f / 1000)} kHz` })), onChange: setSpecAxes });

  const analyseParams = h("div", null,
    group("Source", source.el, panes.gen, panes.mic, panes.file, status),
    group("Affichage", div.el, yScale.el, xScale.el, fmaxSel.el));
  params.append(analyseParams, group("Écoute", volume.el, buttonRow(muteBtn), h("p", { class: "help" }, "Volume bas par défaut : montez-le progressivement.")));

  // ---------- vue ----------
  const [pAnalyse, pGammes] = tabs(view, ["Oscilloscope et spectre", "Gammes"], (i) => { analyseParams.hidden = i !== 0; });

  const rF = readout("Fondamentale f₀", "Hz", 4), rT = readout("Période T", "ms", 3), rN = readout("Note la plus proche"), rC = readout("Écart à la note", "cents");
  const freezeBtn = button("Figer l'affichage", () => {
    frozen = !frozen;
    freezeBtn.setAttribute("aria-pressed", String(frozen));
    freezeBtn.textContent = frozen ? "Reprendre l'affichage" : "Figer l'affichage";
  }, "primary", "Geler les courbes pour les lire et les exporter (boutons PNG et CSV)");
  freezeBtn.setAttribute("aria-pressed", "false");

  const scope = new Chart(pAnalyse, {
    title: "Oscilloscope : signal en fonction du temps (déclenchement sur front montant)",
    x: { label: "Temps", unit: "ms", min: 0, max: 10 }, y: { label: "Signal", unit: "u.a.", min: -1, max: 1 },
    exportName: "spectro-oscillogramme", height: 260, legend: false,
  });
  const spectrum = new Chart(pAnalyse, {
    title: "Spectre en amplitude (transformée de Fourier)",
    x: { label: "Fréquence", unit: "Hz", min: 0, max: 5000 }, y: { label: "Amplitude relative", min: 0, max: 1.05 },
    exportName: "spectro-spectre", height: 280, legend: false,
  });
  const harmBody = h("tbody");
  const harmTable = h("div", { class: "table-wrap spectro-table" }, h("table", { class: "data-table" },
    h("caption", null, "Harmoniques repérées (amplitude relative : la plus grande = 1)"),
    h("thead", null, h("tr", null, h("th", { scope: "col" }, "Rang n"), h("th", { scope: "col" }, "n·f₀ (Hz)"), h("th", { scope: "col" }, "Pic mesuré (Hz)"), h("th", { scope: "col" }, "Amplitude mesurée"), h("th", { scope: "col" }, "Amplitude réglée"))),
    harmBody));
  pAnalyse.prepend(
    h("div", { class: "spectro-bar" }, freezeBtn, h("span", { class: "help" }, "Figez puis utilisez les boutons PNG et CSV de chaque graphique.")),
    h("div", { class: "readouts" }, rF.el, rT.el, rN.el, rC.el));
  pAnalyse.append(harmTable,
    note("Lecture", "Un son <strong>périodique</strong> a un spectre de raies aux fréquences n·f₀ : la fondamentale f₀ = 1/T fixe la <strong>hauteur</strong>, les amplitudes relatives des harmoniques fixent le <strong>timbre</strong>. Le repérage de f₀ se fait par autocorrélation du signal : il fonctionne même si la raie f₀ est absente du spectre."));

  mountGammes(pGammes, engine);

  function setSpecAxes() {
    const fmax = Number(fmaxSel.value), log = xScale.value === "log";
    spectrum.setAxes({
      x: { min: log ? 20 : 0, max: fmax, log },
      y: yScale.value === "db" ? { label: "Niveau", unit: "dB", min: -120, max: 0 } : { label: "Amplitude relative", unit: undefined, min: 0, max: 1.05 },
    });
  }

  // ---------- boucle d'affichage ----------
  let td = new Float32Array(0), fd = new Float32Array(0);
  let raf = 0, lastDraw = 0, lastDetect = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const an = engine.analyser;
    if (frozen || !engine.source || !an || pAnalyse.hidden || now - lastDraw < 33) return;
    lastDraw = now;
    if (td.length !== an.fftSize) { td = new Float32Array(an.fftSize); fd = new Float32Array(an.frequencyBinCount); }
    an.getFloatTimeDomainData(td);
    an.getFloatFrequencyData(fd);
    const sr = engine.ctx!.sampleRate;
    const detect = now - lastDetect > 150;
    if (detect) { lastDetect = now; pitch = detectPitch(td, sr); }
    drawScope(sr);
    drawSpectrum(sr, detect);
  };
  raf = requestAnimationFrame(frame);

  function drawScope(sr: number) {
    const win = Number(div.value) * 10;
    const n = Math.round((win / 1000) * sr);
    const P = Math.ceil(pitch ? sr / pitch.f : 2048);
    const from = Math.max(1, td.length - n - P - 2);
    const t0 = triggerIndex(td, from, P + 1);
    const i0 = Math.ceil(t0);
    const x: number[] = [], y: number[] = [];
    let amp = 0;
    for (let i = i0; i < Math.min(td.length, i0 + n + 1); i++) {
      x.push(((i - t0) / sr) * 1000); y.push(td[i]);
      amp = Math.max(amp, Math.abs(td[i]));
    }
    // échelle verticale automatique, par paliers 1-2-5 et avec hystérésis pour une image calme
    if (amp > scopeScale || amp < scopeScale * 0.35) {
      scopeScale = 1;
      for (const s of [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 1.2, 2]) if (s >= amp * 1.05) { scopeScale = s; break; }
    }
    scope.setAxes({ x: { min: 0, max: win }, y: { min: -scopeScale, max: scopeScale } });
    scope.setSeries([{ label: "Signal", x, y, width: 2 }]);
    const T = pitch ? 1000 / pitch.f : 0;
    scope.setAnnotations(pitch && T <= win ? { vlines: [{ x: T, label: `T = ${fmt(T, 3)} ms` }] } : {});
  }

  function drawSpectrum(sr: number, updateText: boolean) {
    const binHz = sr / (2 * fd.length);
    const fmax = Math.min(Number(fmaxSel.value), sr / 2);
    const db = yScale.value === "db";
    const kmax = Math.floor(fmax / binHz);
    let peak = -Infinity;
    for (let k = 1; k <= kmax; k++) peak = Math.max(peak, fd[k]);
    const toY = (d: number) => (db ? Math.max(d, -200) : Number.isFinite(d) && Number.isFinite(peak) ? 10 ** ((d - peak) / 20) : 0); // silence exact : −∞ partout
    const x: number[] = [], y: number[] = [];
    for (let k = 1; k <= kmax; k++) { x.push(k * binHz); y.push(toY(fd[k])); }
    spectrum.setSeries([{ label: "Spectre", x, y, width: 1.5 }]);

    const found: { n: number; f: number; db: number }[] = [];
    if (pitch) {
      for (let n = 1; n <= 8 && n * pitch.f < sr / 2; n++) {
        const fn = n * pitch.f;
        const p = peakNear(fd, binHz, fn, Math.max(2.5 * binHz, 0.03 * fn));
        if (p) found.push({ n, ...p });
      }
    }
    const strongest = Math.max(...found.map((p) => p.db));
    const visible = found.filter((p) => p.db > strongest - 50);
    const ann: Annotations = { points: visible.filter((p) => p.f <= fmax).map((p) => ({ x: p.f, y: toY(p.db), label: p.n === 1 ? "f₀" : `${p.n}f₀` })) };
    if (pitch && !visible.some((p) => p.n === 1) && pitch.f <= fmax) ann.vlines = [{ x: pitch.f, label: "f₀ (raie absente)" }];
    spectrum.setAnnotations(ann);

    if (!updateText) return;
    if (pitch) {
      const nn = nearestNote(pitch.f);
      rF.set(pitch.f); rT.set(1000 / pitch.f);
      rN.set(nn.label, `${fmt(nn.fNote, 5)} Hz en gamme tempérée`);
      const c = Math.round(nn.cents);
      rC.set(`${c > 0 ? "+" : c < 0 ? "−" : ""}${Math.abs(c)}`, Math.abs(nn.cents) < 5 ? "juste" : nn.cents > 0 ? "trop haut" : "trop bas");
    } else for (const r of [rF, rT, rN, rC]) r.set("—", r === rF ? "signal trop faible ou non périodique" : "");
    const maxSet = Math.max(...amps);
    harmBody.replaceChildren(...visible.map((p) => h("tr", null,
      h("td", null, String(p.n)), h("td", null, fmt(p.n * pitch!.f, 4)), h("td", null, fmt(p.f, 4)),
      h("td", null, fixed(10 ** ((p.db - strongest) / 20), 2)),
      h("td", null, engine.source === "gen" && maxSet > 0 ? fixed(amps[p.n - 1] / maxSet, 2) : "—"))));
  }

  onCleanup(() => { cancelAnimationFrame(raf); engine.close(); });
};
export default mount;

import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { Chart } from "../../core/chart";
import { DataTable, type Row } from "../../core/table";
import { h } from "../../core/dom";
import { fmt } from "../../core/format";
import { parseCSV } from "../../core/csv";
import { linearFit, quadraticFit, exponentialFit, linspace } from "../../core/math";
import { lireLigne, dbfs, frequenceDominante, statistiques, proportionnel, arrondirResultat } from "./model";
import { ARDUINO, MICROBIT } from "./exemples";
import "./labcapteur.css";

type Col = "x" | "y1" | "y2";
const COLS: Col[] = ["x", "y1", "y2"];
const CLE = "suite-es:labcapteur";
const MAX_LIGNES = 5000;

interface Etat { noms: Record<Col, string>; unites: Record<Col, string>; rows: Row[] }
const DEFAUT: Etat = { noms: { x: "t", y1: "y1", y2: "y2" }, unites: { x: "s", y1: "", y2: "" }, rows: [] };
function charger(): Etat {
  try { const s = localStorage.getItem(CLE); if (s) { const e = JSON.parse(s) as Etat; if (e?.noms && Array.isArray(e.rows)) return { noms: { ...DEFAUT.noms, ...e.noms }, unites: { ...DEFAUT.unites, ...e.unites }, rows: e.rows.filter((r) => r && typeof r.x === "number") }; } } catch { /* stockage indisponible ou données illisibles */ }
  return structuredClone(DEFAUT);
}
function sauver(e: Etat) { try { localStorage.setItem(CLE, JSON.stringify(e)); } catch { /* quota dépassé ou stockage interdit : on continue sans sauvegarde */ } }

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const etat = charger();

  // ---------- réglages : source ----------
  const source = segmented<"saisie" | "micro" | "serie">({ label: "Source des données", value: "saisie", options: [{ value: "saisie", label: "Saisie / fichier" }, { value: "micro", label: "Micro" }, { value: "serie", label: "Carte (USB)" }], onChange: majSource });
  const mesureMicro = segmented<"niveau" | "frequence">({ label: "Grandeur mesurée par le micro", value: "niveau", options: [{ value: "niveau", label: "Niveau (dBFS)" }, { value: "frequence", label: "Fréquence dominante" }] });
  const INTERVALLE = slider({ label: "Intervalle entre deux mesures", min: 0.1, max: 10, log: true, value: 0.5, unit: "s", format: (v) => fmt(v, 2) });
  const DEBIT = select<string>({ label: "Débit du port série (bauds)", value: "9600", options: ["9600", "19200", "57600", "115200"].map((v) => ({ value: v, label: v })) });
  const FORMAT = select<"v" | "xy" | "vv">({ label: "Format des lignes reçues", value: "v", options: [
    { value: "v", label: "v : une valeur (l'ordinateur ajoute le temps)" },
    { value: "xy", label: "x;y ou x,y : abscisse puis valeur(s)" },
    { value: "vv", label: "v1,v2 : deux valeurs (l'ordinateur ajoute le temps)" }] });
  const btnAcq = button("▶ Démarrer l'acquisition", () => (acquisition ? arreter() : demarrer()), "primary");
  const etatAcq = h("p", { class: "help", role: "status" });
  const serieAbsente = note("Port série indisponible", "Ce navigateur ne permet pas de dialoguer avec une carte par USB (API Web Serial). Utiliser Chrome ou Edge sur ordinateur, ouvrir la suite par une adresse http(s), ou enregistrer les mesures sur la carte puis importer un fichier CSV.", "warning");
  const exemples = h("details", { class: "lab-details" }, h("summary", null, "Programmes d'exemple (Arduino, micro:bit)"),
    h("h4", null, "Arduino (capteur sur l'entrée A0)"), h("pre", null, h("code", null, ARDUINO)),
    h("h4", null, "micro:bit (MicroPython, température et lumière)"), h("pre", null, h("code", null, MICROBIT)),
    h("p", { class: "help" }, "Une ligne par mesure. Séparer les valeurs par « ; » ou « , » ; utiliser le point comme séparateur décimal (« 3,4 » est lu comme deux valeurs : 3 et 4)."));
  const blocMicro = h("div", null, mesureMicro.el, h("p", { class: "help" }, "Le niveau en dBFS est relatif à la pleine échelle du micro (0 dBFS au maximum) : ce n'est pas un sonomètre, il n'est pas étalonné en dB."));
  const blocSerie = h("div", null, DEBIT.el, FORMAT.el, serieAbsente, exemples);
  const gSource = group("Acquisition", source.el, blocMicro, blocSerie, INTERVALLE.el, btnAcq, etatAcq);

  // ---------- réglages : colonnes ----------
  const champsNom = COLS.map((c) => {
    const nom = h("input", { type: "text", value: etat.noms[c], "aria-label": `Nom de la colonne ${c}`, class: "lab-input" }) as HTMLInputElement;
    const unite = h("input", { type: "text", value: etat.unites[c], "aria-label": `Unité de la colonne ${c}`, class: "lab-input lab-unite", placeholder: "unité" }) as HTMLInputElement;
    const maj = () => { etat.noms[c] = nom.value.trim() || c; etat.unites[c] = unite.value.trim(); sauver(etat); construireTable(); update(); };
    nom.addEventListener("change", maj); unite.addEventListener("change", maj);
    return h("div", { class: "lab-col" }, h("span", null, c === "x" ? "Abscisse" : c === "y1" ? "Colonne 2" : "Colonne 3"), nom, unite);
  });
  let confirmer = false;
  const btnEffacer = button("Effacer toutes les mesures", () => {
    if (!confirmer) { confirmer = true; btnEffacer.textContent = "Confirmer l'effacement ?"; btnEffacer.classList.add("btn-danger"); setTimeout(() => { confirmer = false; btnEffacer.textContent = "Effacer toutes les mesures"; btnEffacer.classList.remove("btn-danger"); }, 4000); return; }
    confirmer = false; btnEffacer.textContent = "Effacer toutes les mesures"; btnEffacer.classList.remove("btn-danger");
    etat.rows = []; sauver(etat); table.setRows([]); update();
  }, "small");
  const gCols = group("Colonnes", ...champsNom, buttonRow(btnEffacer));

  // ---------- réglages : analyse ----------
  const colY = segmented<"y1" | "y2">({ label: "Grandeur en ordonnée", value: "y1", options: [{ value: "y1", label: "Colonne 2" }, { value: "y2", label: "Colonne 3" }], onChange: update });
  const modele = select<"aucun" | "prop" | "lin" | "quad" | "exp">({ label: "Modèle", value: "aucun", options: [
    { value: "aucun", label: "Aucun" }, { value: "prop", label: "Proportionnel y = k·x" }, { value: "lin", label: "Affine y = a·x + b" },
    { value: "quad", label: "Polynôme de degré 2" }, { value: "exp", label: "Exponentiel y = A·e^(k·x)" }], onChange: update });
  const colStat = segmented<Col>({ label: "Statistiques de la colonne", value: "y1", options: COLS.map((c) => ({ value: c, label: c === "x" ? "Abscisse" : c === "y1" ? "Colonne 2" : "Colonne 3" })), onChange: update });
  const gAna = group("Analyse", colY.el, modele.el, colStat.el);
  params.append(gSource, gCols, gAna);

  // ---------- vue ----------
  let onglet = 0;
  const [tDonnees, tModele, tStats] = tabs(view, ["Mesures", "Modélisation", "Statistiques"], (i) => { onglet = i; update(); });
  const depot = h("div", { class: "lab-depot", tabindex: 0 }, "Déposer ici un fichier CSV (ou utiliser « Importer CSV » sous le tableau)");
  const zoneTable = h("div");
  const graphe = new Chart(h("div"), { x: { label: "x" }, y: { label: "y" }, exportName: "mesures", height: 320 });
  tDonnees.append(graphe.el, depot, zoneTable,
    note("Conseils", "Les mesures sont gardées dans ce navigateur (même après fermeture), jusqu'à « Effacer ». Exporter le tableau en CSV pour le rouvrir dans un tableur ou le rendre au professeur."));

  const rEq = readout("Équation du modèle"), rR2 = readout("Coefficient de détermination R²"), rNpts = readout("Points utilisés");
  const gModele = new Chart(h("div"), { x: { label: "x" }, y: { label: "y" }, exportName: "modele", height: 320 });
  const gResidus = new Chart(h("div"), { x: { label: "x" }, y: { label: "Résidu (mesure − modèle)" }, title: "Résidus", exportName: "residus", height: 220 });
  tModele.append(h("div", { class: "readouts" }, rEq.el, rR2.el, rNpts.el), gModele.el, gResidus.el,
    note("Choisir un modèle", "Un R² proche de 1 ne suffit pas : les résidus doivent être petits et répartis au hasard autour de zéro. S'ils dessinent une courbe, le modèle n'est pas adapté. Le modèle doit aussi avoir un sens physique (une proportionnalité passe par l'origine)."));

  const rMoy = readout("Moyenne"), rS = readout("Écart-type expérimental s"), rU = readout("Incertitude-type u = s/√n"), rN = readout("Nombre de mesures n"), rIC = readout("Intervalle de confiance à 95 %");
  const gHist = new Chart(h("div"), { x: { label: "Valeur" }, y: { label: "Nombre de mesures", min: 0 }, title: "Répartition des mesures", exportName: "histogramme", height: 260 });
  const rRes = h("p", { class: "lab-resultat" });
  tStats.append(h("div", { class: "readouts" }, rN.el, rMoy.el, rS.el, rU.el, rIC.el), rRes, gHist.el,
    note("Mesures répétées", "Quand on répète une mesure, on obtient des valeurs dispersées. On prend la moyenne comme résultat ; l'incertitude-type sur cette moyenne vaut u = s/√n : elle diminue quand on fait plus de mesures. On écrit le résultat avec u arrondie à 1 ou 2 chiffres significatifs et la moyenne arrondie au même rang."));

  // ---------- tableau ----------
  let table: DataTable;
  function construireTable() {
    zoneTable.replaceChildren();
    table = new DataTable(zoneTable, {
      columns: COLS.map((c) => ({ key: c, label: etat.noms[c], unit: etat.unites[c] || undefined })),
      rows: etat.rows, exportName: "labcapteur", maxHeight: 360,
      onChange: (rows) => { etat.rows = rows; sauver(etat); update(); },
    });
  }
  construireTable();

  function importerTexte(texte: string) {
    const p = parseCSV(texte);
    const num = p.headers.map((_, j) => j).filter((j) => p.rows.some((r) => typeof r[j] === "number")).slice(0, 3);
    if (!num.length) { etatAcq.textContent = "Fichier sans colonne numérique."; return; }
    num.forEach((j, i) => { etat.noms[COLS[i]] = p.headers[j] || COLS[i]; etat.unites[COLS[i]] = ""; });
    etat.rows = p.rows.slice(0, MAX_LIGNES).map((r) => Object.fromEntries(num.map((j, i) => [COLS[i], typeof r[j] === "number" ? r[j] : ""])));
    champsNom.forEach((el, i) => { const [nom, unite] = el.querySelectorAll("input"); nom.value = etat.noms[COLS[i]]; unite.value = ""; });
    sauver(etat); construireTable(); update();
  }
  depot.addEventListener("dragover", (e) => { e.preventDefault(); depot.classList.add("survol"); });
  depot.addEventListener("dragleave", () => depot.classList.remove("survol"));
  depot.addEventListener("drop", (e) => {
    e.preventDefault(); depot.classList.remove("survol");
    const f = e.dataTransfer?.files[0];
    if (f) void f.text().then(importerTexte);
  });

  // ---------- acquisition ----------
  let acquisition = false, t0 = 0, minuterie = 0;
  let ctx: AudioContext | null = null, flux: MediaStream | null = null, analyseur: AnalyserNode | null = null;
  let port: SerialPortLike | null = null, lecteur: ReadableStreamDefaultReader<string> | null = null, finPipe: Promise<void> | null = null;

  function ajouter(r: Row) {
    if (etat.rows.length >= MAX_LIGNES) { arreter(); etatAcq.textContent = `Limite de ${MAX_LIGNES} mesures atteinte.`; return; }
    etat.rows.push(r); table.setRows(etat.rows); sauver(etat); update();
  }
  // nouvelle acquisition sur un tableau non vide : le temps reprend après la dernière mesure (abscisses croissantes)
  const origine = () => { const xs = etat.rows.map((r) => r.x).filter((x): x is number => typeof x === "number"); return performance.now() - (xs.length ? (Math.max(...xs) + INTERVALLE.value) * 1000 : 0); };
  const temps = () => Math.round((performance.now() - t0) / 10) / 100;

  async function demarrer() {
    btnAcq.disabled = true; // pas de second démarrage pendant la demande d'autorisation
    try {
      if (source.value === "micro") {
        flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        ctx = new AudioContext(); void ctx.resume(); analyseur = ctx.createAnalyser(); analyseur.fftSize = 8192;
        ctx.createMediaStreamSource(flux).connect(analyseur);
        const buf = new Float32Array(analyseur.fftSize), spec = new Float32Array(analyseur.frequencyBinCount);
        t0 = origine();
        const mesurer = () => {
          if (!analyseur || !ctx) return;
          if (mesureMicro.value === "niveau") { analyseur.getFloatTimeDomainData(buf); ajouter({ x: temps(), y1: Math.round(dbfs(buf) * 10) / 10 }); }
          else { analyseur.getFloatFrequencyData(spec); const amp = Array.from(spec, (d) => 10 ** (d / 20)); ajouter({ x: temps(), y1: Math.round(frequenceDominante(amp, ctx.sampleRate, analyseur.fftSize)) }); }
        };
        if (!etat.rows.length) { etat.noms = { x: "t", y1: mesureMicro.value === "niveau" ? "niveau" : "fréquence", y2: "y2" }; etat.unites = { x: "s", y1: mesureMicro.value === "niveau" ? "dBFS" : "Hz", y2: "" }; construireTable(); champsNom.forEach((el, i) => { const [n, u] = el.querySelectorAll("input"); n.value = etat.noms[COLS[i]]; u.value = etat.unites[COLS[i]]; }); }
        minuterie = window.setInterval(mesurer, INTERVALLE.value * 1000);
      } else if (source.value === "serie") {
        const serial = (navigator as Navigator & { serial?: SerialLike }).serial;
        if (!serial) return;
        port = await serial.requestPort();
        await port.open({ baudRate: Number(DEBIT.value) });
        const decodeur = new TextDecoderStream();
        finPipe = port.readable!.pipeTo(decodeur.writable).catch(() => undefined);
        lecteur = decodeur.readable.getReader();
        t0 = origine();
        void lireSerie();
      } else return;
      acquisition = true; btnAcq.textContent = "■ Arrêter l'acquisition"; etatAcq.textContent = "Acquisition en cours…";
    } catch (e) {
      etatAcq.textContent = `Impossible de démarrer : ${(e as Error).message || e}. Vérifier l'autorisation du navigateur.`;
      arreter();
    } finally { btnAcq.disabled = false; }
  }

  async function lireSerie() {
    let reste = "", derniere = 0;
    while (lecteur) {
      let r: ReadableStreamReadResult<string>;
      try { r = await lecteur.read(); } catch { break; }
      if (r.done) break;
      reste += r.value;
      const lignes = reste.split(/\r?\n/); reste = lignes.pop() ?? "";
      for (const l of lignes) {
        const v = lireLigne(l);
        if (!v) continue;
        const t = temps();
        if (FORMAT.value !== "xy" && t - derniere < INTERVALLE.value * 0.999) continue; // l'intervalle limite le nombre de points gardés
        derniere = t;
        if (FORMAT.value === "xy") ajouter({ x: v[0], y1: v[1] ?? "", y2: v[2] ?? "" });
        else ajouter({ x: t, y1: v[0], y2: FORMAT.value === "vv" ? (v[1] ?? "") : "" });
      }
    }
  }

  function arreter() {
    acquisition = false; btnAcq.textContent = "▶ Démarrer l'acquisition";
    if (etatAcq.textContent === "Acquisition en cours…") etatAcq.textContent = "Acquisition arrêtée.";
    clearInterval(minuterie);
    flux?.getTracks().forEach((t) => t.stop()); flux = null;
    void ctx?.close(); ctx = null; analyseur = null;
    // le port ne se ferme qu'une fois le pipe terminé (sinon « locked stream » et port resté ouvert)
    const l = lecteur, p = port, fin = finPipe; lecteur = null; port = null; finPipe = null;
    void l?.cancel().catch(() => undefined).then(() => fin).then(() => p?.close()).catch(() => undefined);
  }
  onCleanup(() => { arreter(); graphe.destroy(); gModele.destroy(); gResidus.destroy(); gHist.destroy(); });

  function majSource() {
    if (acquisition) arreter();
    blocMicro.hidden = source.value !== "micro";
    blocSerie.hidden = source.value !== "serie";
    serieAbsente.hidden = "serial" in navigator;
    INTERVALLE.el.hidden = btnAcq.hidden = source.value === "saisie";
    btnAcq.disabled = source.value === "serie" && !("serial" in navigator);
    etatAcq.textContent = source.value === "saisie" ? "Saisir les valeurs dans le tableau, ou importer un fichier CSV." : "";
  }

  // ---------- analyse ----------
  const lab = (c: Col) => etat.noms[c] + (etat.unites[c] ? ` (${etat.unites[c]})` : "");
  function update() {
    const y = colY.value;
    const { x: xs, y: ys } = table.pairs("x", y);
    if (onglet === 0) {
      graphe.setAxes({ x: { label: lab("x") }, y: { label: lab("y1") } });
      const s2 = table.pairs("x", "y2");
      graphe.setSeries([
        { label: lab("y1"), type: "scatter", x: table.pairs("x", "y1").x, y: table.pairs("x", "y1").y, marker: "circle" },
        ...(s2.x.length ? [{ label: lab("y2"), type: "scatter" as const, x: s2.x, y: s2.y, marker: "square" as const }] : []),
      ]);
    } else if (onglet === 1) {
      gModele.setAxes({ x: { label: lab("x") }, y: { label: lab(y) } }); gResidus.setAxes({ x: { label: lab("x") } });
      const series = [{ label: "Mesures", type: "scatter" as const, x: xs, y: ys, marker: "circle" as const }];
      let f: ((t: number) => number) | null = null;
      rNpts.set(String(xs.length));
      if (modele.value !== "aucun" && xs.length >= (modele.value === "quad" ? 3 : 2)) {
        if (modele.value === "prop") { const p = proportionnel(xs, ys); f = p.f; rEq.set(`y = ${fmt(p.k, 4)}·x`); rR2.set(fmt(p.r2, 4)); }
        else {
          const fit = modele.value === "lin" ? linearFit(xs, ys) : modele.value === "quad" ? quadraticFit(xs, ys) : exponentialFit(xs, ys);
          f = fit.f; rEq.set(fit.equation); rR2.set(fmt(fit.r2, 4), modele.value === "exp" && ys.some((v) => v <= 0) ? "valeurs ≤ 0 ignorées" : undefined);
        }
      } else { rEq.set("—", modele.value === "aucun" ? "choisir un modèle" : "pas assez de points"); rR2.set("—"); }
      if (f && !xs.every((t) => Number.isFinite(f!(t)))) { f = null; rEq.set("—", "ajustement impossible (abscisses toutes identiques, ou moins de 2 valeurs > 0 pour l'exponentielle)"); rR2.set("—"); }
      if (f) {
        const lo = Math.min(...xs), hi = Math.max(...xs), ts = linspace(modele.value === "prop" ? Math.min(0, lo) : lo, hi, 200);
        gModele.setSeries([...series, { label: "Modèle", x: ts, y: ts.map(f) }]);
        gResidus.setSeries([{ label: "Résidus", type: "scatter", x: xs, y: xs.map((t, i) => ys[i] - f!(t)), marker: "circle" }]);
        gResidus.setAnnotations({ hlines: [{ y: 0 }] });
      } else { gModele.setSeries(series); gResidus.setSeries([]); }
    } else {
      const v = table.column(colStat.value), st = statistiques(v), u = etat.unites[colStat.value];
      gHist.setAxes({ x: { label: lab(colStat.value) } });
      if (!st) { [rN, rMoy, rS, rU, rIC].forEach((r) => r.set("—")); rRes.textContent = ""; gHist.setSeries([]); return; }
      rN.set(String(st.n)); rMoy.set(`${fmt(st.moyenne, 5)} ${u}`); rS.set(`${fmt(st.s, 3)} ${u}`); rU.set(`${fmt(st.u, 2)} ${u}`);
      rIC.set(st.ic ? `[${fmt(st.ic.low, 5)} ; ${fmt(st.ic.high, 5)}]` : "—", st.n < 2 ? "au moins 2 mesures" : "moyenne ± t·s/√n");
      const ar = arrondirResultat(st.moyenne, st.u);
      rRes.textContent = st.n > 1 ? `Résultat : ${etat.noms[colStat.value]} = ${ar.valeur} ${u}, avec une incertitude-type u = ${ar.u} ${u} (n = ${st.n}).` : "";
      const k = Math.max(5, Math.min(20, Math.round(Math.sqrt(st.n)))), w = (st.max - st.min) / k || 1;
      const centres = Array.from({ length: k }, (_, i) => st.min + (i + 0.5) * w);
      const nb = centres.map((_, i) => v.filter((x) => (i === k - 1 ? x >= st.min + i * w : x >= st.min + i * w && x < st.min + (i + 1) * w)).length);
      gHist.setSeries([{ label: "Mesures", type: "bars", x: centres, y: nb, barWidth: w * 0.95 }]);
    }
  }

  majSource();
  update();
};
export default mount;

// Types minimaux de l'API Web Serial (absente des définitions TypeScript standard).
interface SerialPortLike { open(o: { baudRate: number }): Promise<void>; close(): Promise<void>; readable: ReadableStream<BufferSource> | null }
interface SerialLike { requestPort(): Promise<SerialPortLike> }

import type { ModuleMount } from "../../core/registry";
import { slider, segmented, toggle, group, readout, note, tabs } from "../../core/controls";
import { Chart, PALETTE } from "../../core/chart";
import { h, svg } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { isProjection } from "../../core/projection";
import { pSat, pSub, pFus, etat, TRIPLE, CRITIQUE, T_FUS_MIN, BANDES_UV, transmission, type Etat } from "./model";
import { EONS, ERES, EXTINCTIONS, EVENEMENTS, O2_PAL, type Evenement } from "./frise";
import { O3, SOLEIL } from "./uv";
import "./atmosphere.css";

const PLANETES = [{ nom: "Terre", T: 288, P: 101325 }, { nom: "Mars", T: 210, P: 600 }, { nom: "Vénus", T: 737, P: 9.2e6 }];
const NOMS_ETAT: Record<Etat, string> = { solide: "glace (solide)", liquide: "eau liquide", gaz: "vapeur (gaz)", supercritique: "fluide supercritique" };
const pa = (p: number) => (p >= 1e6 ? `${fmt(p / 1e6, 3)} MPa` : p >= 1e3 ? `${fmt(p / 1e3, 3)} kPa` : `${fmt(p, 3)} Pa`);

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  // ---------- réglages ----------
  const ZOOM = segmented<"tout" | "phan">({ label: "Période affichée", value: "tout", options: [{ value: "tout", label: "4,6 Ga → aujourd'hui" }, { value: "phan", label: "Phanérozoïque" }], onChange: update });
  const T = slider({ label: "Température T", min: 150, max: 800, step: 1, value: 288, unit: "K", format: (v) => `${fixed(v, 0)}`, onInput: update });
  const P = slider({ label: "Pression P", min: 0.1, max: 1e8, log: true, value: 101325, unit: "Pa", format: (v) => fmt(v, 3), onInput: update });
  const DU = slider({ label: "Épaisseur de la couche d'ozone", min: 0, max: 500, step: 10, value: 300, unit: "DU", format: (v) => fixed(v, 0), onInput: update });
  const ZEN = slider({ label: "Hauteur du Soleil (angle zénithal)", min: 0, max: 75, step: 1, value: 48, unit: "°", format: (v) => fixed(v, 0), onInput: update });
  const LOGUV = toggle({ label: "Échelle logarithmique", value: true, onChange: update });
  const gF = group("Frise", ZOOM.el), gE = group("Point étudié", T.el, P.el, h("p", { class: "help" }, "Cliquer sur le diagramme pour choisir un point.")), gU = group("Rayonnement UV", DU.el, ZEN.el, LOGUV.el);
  params.append(gF, gE, gU);
  let onglet = 0;
  const [t1, t2, t3] = tabs(view, ["Histoire de l'atmosphère", "Diagramme d'état de l'eau", "Ozone et UV"], (i) => { onglet = i; update(); });

  // ---------- 1. frise ----------
  const frise = h("div", { class: "panel atm-frise" });
  const info = h("div", { class: "panel atm-info", "aria-live": "polite" });
  const cO2 = new Chart(h("div"), { x: { label: "Temps", unit: "Ma", format: (v) => fmt(-v, 4) }, y: { label: "Dioxygène (fraction du niveau actuel)", log: true, min: 1e-7, max: 3 }, title: "Dioxygène atmosphérique (fourchettes indicatives)", exportName: "dioxygene-atmosphere", height: 300, legend: true });
  let choisi: Evenement = EVENEMENTS[3];
  t1.append(frise, info, cO2.el,
    note("Indices géologiques du dioxygène", "Les fers rubanés (fer oxydé précipité dans l'océan), la disparition des anomalies isotopiques du soufre vers 2,4 Ga et l'apparition de paléosols rouges oxydés datent l'accumulation du dioxygène, produit par la photosynthèse des cyanobactéries. Le dioxyde de carbone, abondant dans l'atmosphère primitive, a été piégé dans les roches carbonatées, la matière organique et les combustibles fossiles."),
    note("Incertitudes", "Les teneurs anciennes en dioxygène sont reconstituées indirectement ; les fourchettes varient d'un facteur 10 à 100 selon les auteurs. Elles sont figurées ici en bandes, en échelle logarithmique.", "warning"));
  function dessinerFrise() {
    const phan = ZOOM.value === "phan", t0 = phan ? 538.8 : 4567, W = 900, fs = isProjection() ? 15 : 12;
    if (choisi.ma > t0) choisi = EXTINCTIONS[2];
    const x = (ma: number) => 10 + ((t0 - ma) / t0) * (W - 20);
    const s = svg("svg", { viewBox: `0 0 ${W} 170`, width: "100%", role: "group", "aria-label": "Frise chronologique ; les événements sont des boutons" });
    // texte blanc sur les couleurs ICS sombres (contraste AA) ; luminance relative WCAG
    const sombre = (hex: string) => { const [r, g, b] = [1, 3, 5].map((k) => { const c = parseInt(hex.slice(k, k + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18; };
    const rang = (ints: typeof EONS, y: number, hgt: number) => ints.filter((i) => i.fin < t0).forEach((i) => {
      const x1 = x(Math.min(i.debut, t0)), x2 = x(i.fin);
      s.append(svg("rect", { x: x1, y, width: x2 - x1, height: hgt, fill: i.couleur, stroke: "#fff" }));
      if (x2 - x1 > i.nom.length * fs * 0.55) s.append(svg("text", { x: (x1 + x2) / 2, y: y + hgt / 2 + fs / 3, "text-anchor": "middle", "font-size": fs, fill: sombre(i.couleur) ? "#fff" : "#000" }, i.nom));
    });
    rang(EONS, 10, 28); rang(ERES, 40, 24);
    const pas = phan ? 100 : 500;
    for (let ma = 0; ma <= t0; ma += pas) s.append(svg("line", { x1: x(ma), y1: 64, x2: x(ma), y2: 70, stroke: "#333" }), svg("text", { x: x(ma), y: 82, "text-anchor": ma === 0 ? "end" : "middle", "font-size": fs - 1 }, ma >= 1000 ? `${fmt(ma / 1000, 2)} Ga` : `${ma} Ma`));
    const tous = [...EVENEMENTS, ...EXTINCTIONS].filter((e) => e.ma <= t0);
    tous.forEach((e, k) => {
      const ext = EXTINCTIONS.includes(e), cx = x(e.ma), y = ext ? 130 : 105 + (k % 2) * 0;
      if (e.jusqua) s.append(svg("rect", { x: cx, y: y - 5, width: x(e.jusqua) - cx, height: 10, fill: PALETTE[0], opacity: 0.3 }));
      const b = svg("g", { class: "atm-ev", tabindex: 0, role: "button", "aria-pressed": String(e === choisi), "aria-label": `${e.nom}, ${e.ma >= 1000 ? fmt(e.ma / 1000, 3) + " Ga" : fmt(e.ma, 4) + " Ma"}` },
        ext ? svg("path", { d: `M${cx} ${y - 9} L${cx + 8} ${y + 7} L${cx - 8} ${y + 7} Z`, fill: e === choisi ? "#b00020" : "#c0392b", stroke: e === choisi ? "#000" : "none", "stroke-width": 2 })
          : svg("circle", { cx, cy: y, r: 7, fill: e === choisi ? "#0b5cad" : PALETTE[0], stroke: e === choisi ? "#000" : "none", "stroke-width": 2 }));
      const go = () => { choisi = e; update(); };
      b.addEventListener("click", go);
      b.addEventListener("keydown", (ev) => { if ((ev as KeyboardEvent).key === "Enter" || (ev as KeyboardEvent).key === " ") { ev.preventDefault(); go(); } });
      s.append(b);
    });
    s.append(svg("text", { x: 10, y: 160, "font-size": fs - 1, fill: "#444" }, "● événements (bandes : durée)   ▲ cinq grandes extinctions"));
    frise.replaceChildren(s);
    const age = choisi.ma >= 1000 ? `${fmt(choisi.ma / 1000, 3)} Ga` : `${fmt(choisi.ma, 4)} Ma`;
    info.replaceChildren(h("strong", null, `${choisi.nom} — ${choisi.jusqua ? `de ${age} à ${choisi.jusqua >= 1000 ? fmt(choisi.jusqua / 1000, 3) + " Ga" : choisi.jusqua + " Ma"}` : age}`), h("p", null, choisi.texte));
    const xs = O2_PAL.flatMap((o) => [-o.de, -o.a]);
    cO2.setSeries([
      { label: "Fourchette indicative", type: "band", x: xs, y: O2_PAL.flatMap((o) => [o.bas, o.bas]), y2: O2_PAL.flatMap((o) => [o.haut, o.haut]), color: PALETTE[0], opacity: 0.35 },
      { label: "Niveau actuel (21 %)", x: [-4000, 0], y: [1, 1], color: "#000", dash: [5, 4] },
      { label: "Carbonifère : environ 35 % (Beerling et Berner 2000)", type: "scatter", x: [-300], y: [35 / 21], color: PALETTE[1], marker: "diamond" },
    ]);
    cO2.setAxes({ x: { label: "Temps", unit: "Ma", format: (v) => fmt(-v, 4), min: phan ? -540 : -4000, max: 0 }, y: { label: "Dioxygène (fraction du niveau actuel)", log: true, min: phan ? 0.1 : 1e-7, max: 3 } });
    cO2.setAnnotations({ vlines: [{ x: -choisi.ma, label: choisi.nom }], xbands: [{ from: -2400, to: -2100, color: "rgba(213,94,0,0.08)" }] });
  }

  // ---------- 2. diagramme de l'eau ----------
  const rEtat = readout("État de l'eau"), rPs = readout("Pression de vapeur saturante à T");
  const cEau = new Chart(h("div"), { x: { label: "Température", unit: "K", min: 150, max: 800 }, y: { label: "Pression", unit: "Pa", log: true, min: 0.1, max: 1e8 }, title: "Diagramme d'état de l'eau", exportName: "diagramme-eau", height: 440, legend: true, onClick: (x, y) => { T.set(Math.round(x)); P.set(y); update(); } });
  t2.append(h("div", { class: "readouts" }, rEtat.el, rPs.el), cEau.el,
    note("Lecture", "Les trois courbes séparent les domaines du solide, du liquide et du gaz ; elles se rejoignent au point triple (273,16 K ; 611,657 Pa). Au-delà du point critique (647,096 K ; 22,064 MPa), liquide et gaz ne se distinguent plus. La pente négative de la courbe de fusion traduit le fait que la glace est moins dense que l'eau liquide."),
    note("L'eau liquide, une singularité de la Terre", "À la surface de Mars (environ 210 K, 600 Pa), l'eau est à l'état de glace ou de vapeur : la pression est à peine supérieure à celle du point triple. Sur Vénus (environ 737 K, 9,2 MPa), elle ne peut être que gazeuse. La Terre se trouve dans le domaine de l'eau liquide, ce qui a permis l'apparition de la vie et le développement des océans."),
    note("Domaine de validité", "Formulations de l'IAPWS (2011) : vaporisation de 273,16 K au point critique, sublimation de la glace Ih jusqu'au point triple, fusion de 251,165 K au point triple. Au-delà de 100 MPa apparaissent d'autres variétés de glace, non représentées.", "warning"));

  // ---------- 3. UV ----------
  const rUVC = readout("UV-C transmis (200-280 nm)"), rUVB = readout("UV-B transmis (280-315 nm)"), rUVA = readout("UV-A transmis (315-400 nm)");
  const cSig = new Chart(h("div"), { x: { label: "Longueur d'onde", unit: "nm", min: 200, max: 400 }, y: { label: "Section efficace", unit: "cm²", log: true }, title: "Absorption de l'ozone (bande de Hartley et de Huggins)", exportName: "absorption-ozone", height: 280 });
  const cSol = new Chart(h("div"), { x: { label: "Longueur d'onde", unit: "nm", min: 280, max: 400 }, y: { label: "Éclairement spectral", unit: "W·m⁻²·nm⁻¹" }, title: "Rayonnement solaire ultraviolet", exportName: "uv-solaire", height: 320, legend: true });
  t3.append(h("div", { class: "readouts" }, rUVC.el, rUVB.el, rUVA.el), cSig.el, cSol.el,
    note("L'ozone, filtre des UV", "L'ozone stratosphérique absorbe fortement entre 200 et 300 nm (maximum vers 255 nm). Une colonne de 300 unités Dobson (une couche de 3 mm d'ozone pur aux conditions normales) arrête la quasi-totalité des UV-C et la majeure partie des UV-B. L'ADN absorbe lui aussi fortement les UV, avec un maximum vers 260 nm : c'est pourquoi les UV-C et UV-B sont mutagènes, et pourquoi la vie n'a pu coloniser les continents qu'après la formation de la couche d'ozone."),
    note("Calcul simplifié", "La courbe « ozone seul » applique la loi de Beer-Lambert au spectre hors atmosphère, sans diffusion par les molécules d'air ni absorption par les autres gaz : elle reste donc au-dessus du spectre mesuré au sol. Le spectre de référence au sol (ASTM G173) correspond à un Soleil à 48° du zénith (masse d'air 1,5).", "warning"));

  onCleanup(() => { cO2.destroy(); cEau.destroy(); cSig.destroy(); cSol.destroy(); });
  const groupes = [gF, gE, gU];

  function dessinerEau() {
    const lin = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
    const tv = lin(TRIPLE.T, CRITIQUE.T, 120), ts = lin(150, TRIPLE.T, 60), tf = lin(T_FUS_MIN, TRIPLE.T, 60);
    cEau.setSeries([
      { label: "Vaporisation (liquide ↔ gaz)", x: tv, y: tv.map(pSat), color: PALETTE[0], width: 2.5, dash: [] },
      { label: "Sublimation (solide ↔ gaz)", x: ts, y: ts.map(pSub), color: PALETTE[6], width: 2.5, dash: [6, 3] },
      { label: "Fusion (solide ↔ liquide)", x: tf, y: tf.map(pFus), color: PALETTE[2], width: 2.5, dash: [2, 2] },
      { label: "Point étudié", type: "scatter", x: [T.value], y: [P.value], color: PALETTE[1], marker: "cross", markerSize: 9 },
    ]);
    cEau.setAnnotations({
      points: [{ x: TRIPLE.T, y: TRIPLE.P, label: "point triple" }, { x: CRITIQUE.T, y: CRITIQUE.P, label: "point critique" }, ...PLANETES.map((p) => ({ x: p.T, y: p.P, label: p.nom }))],
      hlines: [{ y: 101325, label: "1 atm" }],
    });
    const e = etat(T.value, P.value);
    rEtat.set(NOMS_ETAT[e], `${fixed(T.value, 0)} K (${fixed(T.value - 273.15, 0)} °C), ${pa(P.value)}`);
    rPs.set(T.value >= TRIPLE.T && T.value <= CRITIQUE.T ? pa(pSat(T.value)) : T.value < TRIPLE.T ? pa(pSub(T.value)) : "—", T.value < TRIPLE.T ? "pression de sublimation (glace)" : T.value > CRITIQUE.T ? "au-delà du point critique" : "ébullition si P est inférieure");
  }
  function dessinerUV() {
    const du = DU.value, z = ZEN.value;
    cSig.setSeries([{ label: "O₃, 295 K (Brion et al. 1998)", x: O3.lambda, y: O3.sigma, color: PALETTE[3] }]);
    const bandes = BANDES_UV.map((b, i) => ({ from: Math.max(b.min, 200), to: b.max, color: ["rgba(123,20,22,0.08)", "rgba(213,94,0,0.08)", "rgba(230,168,23,0.08)"][i], label: b.nom }));
    cSig.setAnnotations({ xbands: bandes, vlines: [{ x: 260, label: "ADN (max.)" }] });
    const sig = (l: number) => O3.sigma[O3.lambda.indexOf(l)];
    const oz = SOLEIL.lambda.map((l, i) => SOLEIL.sommet[i] * transmission(sig(l), du, z));
    cSol.setAxes({ x: { label: "Longueur d'onde", unit: "nm", min: 280, max: 400 }, y: { label: "Éclairement spectral", unit: "W·m⁻²·nm⁻¹", log: LOGUV.value, ...(LOGUV.value ? { min: 1e-6, max: 3 } : {}) } });
    cSol.setSeries([
      { label: "Hors atmosphère (ASTM G173)", x: SOLEIL.lambda, y: SOLEIL.sommet, color: "#000", dash: [] },
      { label: `Après ${du} DU d'ozone seulement (calcul)`, x: SOLEIL.lambda, y: oz.map((v) => Math.max(v, 1e-9)), color: PALETTE[3], dash: [6, 3] },
      { label: "Mesure de référence au sol (ASTM G173, AM1,5)", x: SOLEIL.lambda, y: SOLEIL.sol.map((v) => Math.max(v, 1e-9)), color: PALETTE[0], dash: [2, 2] },
    ]);
    cSol.setAnnotations({ xbands: bandes.slice(1) });
    // fraction transmise par bande (sur la grille 2 nm ; pour les UV-C, spectre hors atmosphère supposé plat faute de données sous 280 nm)
    const frac = (a: number, b: number) => { const ls = O3.lambda.filter((l) => l >= a && l < b); return ls.reduce((s, l) => s + transmission(sig(l), du, z), 0) / ls.length; };
    const pct = (f: number) => (f < 1e-4 ? "< 0,01 %" : `${fmt(100 * f, 3)} %`);
    // UV-B et UV-A : moyenne pondérée par l'éclairement solaire hors atmosphère (sinon on surestime la part transmise)
    const fracSoleil = (a: number, b: number) => { let num = 0, den = 0; SOLEIL.lambda.forEach((l, i) => { if (l >= a && l < b) { num += transmission(sig(l), du, z) * SOLEIL.sommet[i]; den += SOLEIL.sommet[i]; } }); return num / den; };
    rUVC.set(pct(frac(200, 280)), "ozone seul ; sous 242 nm, le dioxygène arrête aussi les UV-C"); rUVB.set(pct(fracSoleil(280, 316)), "pondéré par le spectre solaire"); rUVA.set(pct(fracSoleil(316, 401)), "absorption par l'ozone seule");
  }
  function update() {
    groupes.forEach((g, i) => { g.hidden = i !== onglet; });
    if (onglet === 0) dessinerFrise(); else if (onglet === 1) dessinerEau(); else dessinerUV();
  }
  update();
};
export default mount;

import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { Chart, PALETTE } from "../../core/chart";
import { h, svg } from "../../core/dom";
import { fmt, fixed, fmtSci } from "../../core/format";
import { linspace, clamp } from "../../core/math";
import { resistance, intensite, pertesJoule, rendementLigne, frequence, ecart, niveau, RENDEMENT_STOCKAGE, type Heure } from "./model";
import { JOURNEES, RESISTIVITE, CO2 } from "./data";
import "./reseau.css";

const TENSIONS = [{ v: 230, l: "230 V (distribution, logement)" }, { v: 20e3, l: "20 kV (distribution)" }, { v: 63e3, l: "63 kV (répartition)" }, { v: 225e3, l: "225 kV (transport)" }, { v: 400e3, l: "400 kV (transport, grandes distances)" }];
const watts = (p: number) => (p >= 1e9 ? `${fmt(p / 1e9, 3)} GW` : p >= 1e6 ? `${fmt(p / 1e6, 3)} MW` : p >= 1e3 ? `${fmt(p / 1e3, 3)} kW` : `${fmt(p, 3)} W`);
// Paramètres du jeu (ordres de grandeur, simplifiés)
const JEU = { gazMax: 15, hydroMax: 16, stockPuissance: 5, stockEnergie: 30, nucMin: 25, nucMax: 61, rampeNuc: 1 };

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  // ---------- réglages ligne ----------
  const P = slider({ label: "Puissance transportée P", min: 1e3, max: 2e9, log: true, value: 1e9, unit: "W", format: (v) => fmtSci(v, 3), onInput: update });
  const U = select<string>({ label: "Tension de la ligne U", value: "400000", options: TENSIONS.map((t) => ({ value: String(t.v), label: t.l })), onChange: update });
  const MAT = segmented<"aluminium" | "cuivre">({ label: "Conducteur", value: "aluminium", options: [{ value: "aluminium", label: "Aluminium" }, { value: "cuivre", label: "Cuivre" }], onChange: update });
  const L = slider({ label: "Longueur L", min: 0.1, max: 1000, log: true, value: 100, unit: "km", format: (v) => fmt(v, 3), onInput: update });
  const S = slider({ label: "Section S", min: 1.5, max: 2000, log: true, value: 500, unit: "mm²", format: (v) => fmt(v, 3), onInput: update });
  const gLigne = group("Ligne électrique", P.el, U.el, MAT.el, L.el, S.el);
  // ---------- réglages jeu ----------
  const JOUR = segmented<"hiver" | "ete">({ label: "Journée", value: "hiver", options: [{ value: "hiver", label: "Hiver" }, { value: "ete", label: "Été" }], onChange: recommencer });
  const ENR = segmented<string>({ label: "Parc éolien et solaire", value: "1", options: [{ value: "1", label: "Actuel" }, { value: "2", label: "× 2" }, { value: "3", label: "× 3" }], onChange: recommencer });
  const gJeu = group("Partie", JOUR.el, ENR.el, h("p", { class: "help" }, "Consommation, éolien et solaire : courbes réelles de RTE pour cette journée (éCO2mix)."));
  // ---------- réglages alternateur ----------
  const POLES = segmented<string>({ label: "Paires de pôles p", value: "1", options: [{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "4", label: "4" }], onChange: update });
  const N = slider({ label: "Vitesse de rotation n", min: 0, max: 3600, step: 10, value: 3000, unit: "tr/min", format: (v) => fixed(v, 0), onInput: update });
  const gAlt = group("Alternateur", POLES.el, N.el, buttonRow(...[3000, 1500, 750].map((n) => button(`${n} tr/min`, () => { N.set(n); update(); }, "small"))));
  params.append(gLigne, gJeu, gAlt);
  const groupes = [gLigne, gJeu, gAlt];
  let onglet = 0;
  const montrer = () => groupes.forEach((g, i) => { g.hidden = i !== onglet; });
  const [t1, t2, t3] = tabs(view, ["Transport et pertes", "Équilibrer le réseau", "Alternateur"], (i) => { onglet = i; montrer(); update(); });

  // ---------- 1. ligne ----------
  const rI = readout("Intensité I = P/U", "A"), rR = readout("Résistance R = ρL/S", "Ω"), rPJ = readout("Pertes P_J = R·P²/U²"), rEta = readout("Rendement de la ligne");
  const schema = h("div", { class: "panel" });
  const cPertes = new Chart(h("div"), { x: { label: "Tension U", unit: "V", log: true }, y: { label: "Pertes (part de P)", unit: "%", log: true }, title: "Pertes en fonction de la tension (même ligne, même puissance)", exportName: "pertes-tension", height: 280 });
  t1.append(h("div", { class: "readouts" }, rI.el, rR.el, rPJ.el, rEta.el), schema, cPertes.el,
    note("Pourquoi la haute tension ?", "À puissance P fixée, l'intensité vaut I = P/U : plus la tension est élevée, plus l'intensité est faible. Les pertes par effet Joule R·I² = R·P²/U² sont donc divisées par 4 quand on double la tension, et par 100 quand on la multiplie par 10. Des transformateurs élèvent la tension à la sortie des centrales et l'abaissent près des usagers.", "explication"),
    note("Simplifications", "Ligne monophasée équivalente, facteur de puissance égal à 1, résistivité à 20 °C. Le réseau réel est triphasé, avec des faisceaux de plusieurs câbles par phase ; il perd environ 2 % de l'énergie transportée sur le réseau de transport.", "warning"));

  // ---------- 2. jeu ----------
  let heure = 0;
  const joue: (Heure & { conso: number })[] = [];
  let stock = JEU.stockEnergie / 2, hydroRestant = 0, nucPrec = 0;
  const NUC = slider({ label: "Nucléaire (peu modulable : ± 1 GW par heure)", min: JEU.nucMin, max: JEU.nucMax, step: 0.5, value: 51, unit: "GW", format: (v) => fixed(v, 1), onInput: majJeu });
  const HYD = slider({ label: "Hydraulique (barrages)", min: 0, max: JEU.hydroMax, step: 0.5, value: 9, unit: "GW", format: (v) => fixed(v, 1), onInput: majJeu });
  const GAZ = slider({ label: "Centrales à gaz", min: 0, max: JEU.gazMax, step: 0.5, value: 5, unit: "GW", format: (v) => fixed(v, 1), onInput: majJeu });
  const STO = slider({ label: "Stockage (+ : restitue, − : stocke)", min: -JEU.stockPuissance, max: JEU.stockPuissance, step: 0.5, value: 0, unit: "GW", format: (v) => fixed(v, 1), onInput: majJeu });
  const titreHeure = h("h3", { class: "res-heure", "aria-live": "polite" });
  const jauge = h("div", { class: "res-jauge", role: "status", "aria-live": "polite" });
  const btnSuiv = button("Valider l'heure ▶ (Entrée)", () => valider(), "primary");
  const btnAuto = button("Répartition automatique", () => auto(), "small");
  const btnRe = button("Recommencer", () => recommencer(), "small");
  const rEcart = readout("Écart cumulé |production − consommation|", "GWh"), rCO2 = readout("Émissions de la journée", "t CO₂éq"), rAlert = readout("Heures en alerte"), rStock = readout("Stockage disponible", "GWh"), rHyd = readout("Eau des barrages restante", "GWh");
  const bilan = h("div");
  const cJeu = new Chart(h("div"), { x: { label: "Heure", min: 0, max: 24 }, y: { label: "Puissance", unit: "GW", min: 0 }, title: "Production empilée et consommation", exportName: "equilibre-reseau", height: 330, legend: true });
  const panneau = h("div", { class: "res-jeu panel" }, titreHeure, jauge, NUC.el, HYD.el, GAZ.el, STO.el, buttonRow(btnSuiv, btnAuto, btnRe));
  panneau.addEventListener("keydown", (e) => { if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); valider(); } });
  t2.append(note("But du jeu", "Heure par heure, ajuster la production pilotable pour suivre la consommation (courbe noire). L'éolien et le solaire sont imposés par la météo du jour. Le nucléaire varie lentement, l'eau des barrages est limitée (celle réellement turbinée ce jour-là), le gaz émet beaucoup de CO₂, le stockage restitue 78 % de l'énergie stockée. Valider avec Entrée."),
    h("div", { class: "res-grid" }, panneau, h("div", null, cJeu.el)),
    h("div", { class: "readouts" }, rEcart.el, rCO2.el, rAlert.el, rStock.el, rHyd.el), bilan,
    note("Pourquoi l'équilibre est vital", "À chaque instant, la production doit égaler la consommation. Un excès de production accélère les alternateurs et la fréquence du réseau dépasse 50 Hz ; un déficit la fait baisser. Au-delà de certains écarts, des protections déconnectent automatiquement des consommateurs (délestage) ou des centrales, au risque d'une panne générale. Le réseau français est aussi relié à ses voisins (échanges), non représentés ici.", "warning"));

  function j() { return JOURNEES[JOUR.value]; }
  const enr = () => Number(ENR.value);
  function recommencer() {
    heure = 0; joue.length = 0; stock = JEU.stockEnergie / 2; hydroRestant = j().hydrauliqueGWh; nucPrec = j().nucleaireReel;
    NUC.set(j().nucleaireReel); HYD.set(Math.round(j().hydrauliqueGWh / 24 * 2) / 2); STO.set(0);
    GAZ.set(clamp(Math.round((j().consommation[0] - NUC.value - HYD.value - (j().eolien[0] + j().solaire[0]) * enr()) * 2) / 2, 0, JEU.gazMax));
    bilan.replaceChildren(); majJeu();
  }
  const heureCourante = (): Heure => ({ nucleaire: NUC.value, hydraulique: HYD.value, gaz: GAZ.value, eolien: j().eolien[heure] * enr(), solaire: j().solaire[heure] * enr(), stockage: STO.value });
  function contraindre() {
    if (heure > 0) NUC.set(clamp(NUC.value, nucPrec - JEU.rampeNuc, nucPrec + JEU.rampeNuc));
    if (HYD.value > hydroRestant) HYD.set(Math.floor(hydroRestant * 2) / 2);
    if (STO.value > 0 && STO.value > stock * RENDEMENT_STOCKAGE) STO.set(Math.floor(stock * RENDEMENT_STOCKAGE * 2) / 2);
    if (STO.value < 0 && -STO.value > JEU.stockEnergie - stock) STO.set(-Math.floor((JEU.stockEnergie - stock) * 2) / 2);
  }
  function majJeu() {
    if (heure >= 24) return;
    contraindre();
    const hc = heureCourante(), c = j().consommation[heure], e = ecart(hc, c), nv = niveau(e);
    titreHeure.textContent = `${heure} h – ${heure + 1} h · consommation ${fixed(c, 1)} GW · éolien ${fixed(hc.eolien, 1)} GW · solaire ${fixed(hc.solaire, 1)} GW`;
    jauge.className = `res-jauge ${nv}`;
    jauge.textContent = nv === "equilibre" ? `Équilibre (écart ${fixed(e, 1).replace(/^−?0,0$/, "0,0").replace(/^(?=[^−])/, "+")} GW) : fréquence ≈ 50 Hz` : e > 0 ? `Surproduction de ${fixed(e, 1)} GW : la fréquence monte au-dessus de 50 Hz${nv === "alerte" ? " — ALERTE" : ""}` : `Déficit de ${fixed(-e, 1)} GW : la fréquence baisse sous 50 Hz${nv === "alerte" ? " — ALERTE, risque de délestage" : ""}`;
    dessinerJeu(hc);
  }
  function valider() {
    if (heure >= 24) return;
    contraindre();
    const hc = heureCourante();
    joue.push({ ...hc, conso: j().consommation[heure] });
    hydroRestant -= hc.hydraulique;
    stock += hc.stockage > 0 ? -hc.stockage / RENDEMENT_STOCKAGE : -hc.stockage; // restituer x GWh vide x/η GWh du stock
    nucPrec = hc.nucleaire; heure++;
    if (heure >= 24) finir(); else majJeu();
  }
  function auto() {
    while (heure < 24) {
      const c = j().consommation[heure], fatal = j().eolien[heure] * enr() + j().solaire[heure] * enr();
      NUC.set(clamp(c - fatal - 6, nucPrec - JEU.rampeNuc, nucPrec + JEU.rampeNuc));
      let reste = c - fatal - NUC.value;
      HYD.set(clamp(Math.min(reste, hydroRestant / (24 - heure) * 1.3), 0, Math.min(JEU.hydroMax, hydroRestant)));
      reste -= HYD.value;
      STO.set(clamp(reste > 0 ? Math.min(reste, stock * RENDEMENT_STOCKAGE) : -Math.min(-reste, JEU.stockEnergie - stock), -JEU.stockPuissance, JEU.stockPuissance));
      reste -= STO.value;
      GAZ.set(clamp(reste, 0, JEU.gazMax));
      valider();
    }
  }
  function totaux() {
    const ec = joue.reduce((s, x) => s + Math.abs(ecart(x, x.conso)), 0);
    const co2 = joue.reduce((s, x) => s + (x.gaz * CO2.gaz + x.nucleaire * CO2.nucleaire + x.hydraulique * CO2.hydraulique + x.eolien * CO2.eolien + x.solaire * CO2.solaire), 0); // 1 GWh × 1 g/kWh = 10⁶ g = 1 t
    return { ec, co2, alertes: joue.filter((x) => niveau(ecart(x, x.conso)) === "alerte").length };
  }
  function finir() {
    const t = totaux();
    titreHeure.textContent = "Journée terminée";
    jauge.className = "res-jauge"; jauge.textContent = "";
    dessinerJeu(null);
    bilan.replaceChildren(note("Bilan de la journée", `Écart cumulé : ${fixed(t.ec, 1)} GWh ; ${t.alertes} heure(s) en alerte ; émissions : ${fmt(t.co2, 3)} t CO₂éq, dont ${fmt(joue.reduce((s, x) => s + x.gaz, 0) * CO2.gaz, 3)} t dues au gaz. Pour comparer : le ${j().date}, le gaz a réellement produit ${j().gazGWh} GWh, mais la France exportait aussi de l'électricité vers ses voisins, ce que le jeu ne représente pas. Recommencer en essayant de réduire le gaz sans créer d'alerte.`, t.alertes ? "warning" : "info"));
  }
  function dessinerJeu(courante: Heure | null) {
    const lignes = courante ? [...joue, { ...courante, conso: j().consommation[heure] }] : joue;
    const hs = lignes.flatMap((_, i) => [i, i + 1]);
    const pile = (f: (x: Heure) => number) => lignes.flatMap((x) => [f(x), f(x)]);
    const couches: [string, (x: Heure) => number, string][] = [
      ["Nucléaire", (x) => x.nucleaire, PALETTE[4]], ["Hydraulique", (x) => x.hydraulique, PALETTE[5]], ["Éolien", (x) => x.eolien, PALETTE[2]],
      ["Solaire", (x) => x.solaire, "#e6c229"], ["Stockage restitué", (x) => Math.max(0, x.stockage), PALETTE[3]], ["Gaz", (x) => x.gaz, PALETTE[1]]];
    let bas = lignes.flatMap(() => [0, 0]);
    const series = couches.map(([nom, f, couleur]) => {
      const haut = bas.map((b, i) => b + pile(f)[i]);
      const s = { label: nom, type: "band" as const, x: hs, y: bas, y2: haut, color: couleur, opacity: 0.75 };
      bas = haut; return s;
    });
    const xs = linspace(0, 24, 25), cs = [...j().consommation, j().consommation[23]];
    cJeu.setSeries([...series, { label: "Consommation", type: "step" as const, x: xs, y: cs, color: "#000", width: 2.5, dash: [] }]);
    cJeu.setAnnotations(courante ? { xbands: [{ from: heure, to: heure + 1, color: "rgba(11,92,173,0.08)", label: "heure en cours" }] } : {});
    const t = totaux();
    rEcart.set(fixed(t.ec, 1)); rCO2.set(fmt(t.co2, 3)); rAlert.set(String(t.alertes));
    rStock.set(`${fixed(stock, 1)} / ${JEU.stockEnergie}`); rHyd.set(`${fixed(hydroRestant, 0)} / ${j().hydrauliqueGWh}`);
  }

  // ---------- 3. alternateur ----------
  const rF = readout("Fréquence f = p·n/60", "Hz"), rN50 = readout("Vitesse pour 50 Hz", "tr/min");
  const rotor = svg("g", {});
  const dessinAlt = svg("svg", { viewBox: "0 0 240 240", width: 240, role: "img", class: "res-alt", "aria-label": "Rotor de l'alternateur en rotation (vitesse ralentie)" },
    svg("circle", { cx: 120, cy: 120, r: 110, fill: "#e8edf2", stroke: "#1b1b1b", "stroke-width": 3 }), rotor);
  const cSinus = new Chart(h("div"), { x: { label: "Temps", unit: "ms", min: 0, max: 60 }, y: { label: "Tension (relative)", min: -1.2, max: 1.2 }, title: "Tension produite", exportName: "tension-alternateur", height: 220 });
  t3.append(h("div", { class: "readouts" }, rF.el, rN50.el), h("div", { class: "res-grid" }, h("figure", { class: "panel res-fig" }, dessinAlt, h("figcaption", { class: "help" }, "Rotor (électroaimant) vu de face, rotation ralentie 50 fois.")), cSinus.el),
    h("h3", null, "Chaîne énergétique d'une centrale"), h("div", { class: "panel" }, chaineSvg()),
    note("Principe", "Le rotor de l'alternateur est un électroaimant entraîné par une turbine (vapeur, eau, vent). Sa rotation fait varier le champ magnétique dans les bobines du stator, où apparaît une tension alternative. Pour obtenir 50 Hz, un rotor à une paire de pôles doit tourner à 3 000 tr/min ; avec plus de pôles, il tourne moins vite (alternateurs hydrauliques). Le rendement d'un gros alternateur atteint 98 à 99 %."));
  function chaineSvg() {
    const s = svg("svg", { viewBox: "0 0 680 120", width: "100%", role: "img", "aria-label": "Chaîne énergétique : énergie thermique, turbine, énergie mécanique, alternateur, énergie électrique ; pertes thermiques à chaque étape." });
    const boite = (x: number, t: string) => [svg("rect", { x, y: 30, width: 120, height: 44, rx: 22, fill: "#eef5fb", stroke: "#0b5cad" }), svg("text", { x: x + 60, y: 57, "text-anchor": "middle", "font-size": 14 }, t)];
    const fleche = (x1: number, x2: number, t: string) => [svg("line", { x1, y1: 52, x2: x2 - 6, y2: 52, stroke: "#1b1b1b", "stroke-width": 2 }), svg("path", { d: `M${x2} 52 l-8 -5 v10 z`, fill: "#1b1b1b" }), svg("text", { x: (x1 + x2) / 2, y: 22, "text-anchor": "middle", "font-size": 12 }, t)];
    s.append(...fleche(0, 70, "thermique"), ...boite(70, "Turbine"), ...fleche(190, 300, "mécanique"), ...boite(300, "Alternateur"), ...fleche(420, 530, "électrique"), ...boite(530, "Réseau"));
    s.append(svg("text", { x: 140, y: 100, "text-anchor": "middle", "font-size": 12, fill: "#c0392b" }, "pertes ≈ 60 % (centrale thermique)"), svg("text", { x: 360, y: 100, "text-anchor": "middle", "font-size": 12, fill: "#c0392b" }, "pertes ≈ 1 à 2 %"));
    return s;
  }
  let angle = 0, raf = 0, tPrec = performance.now();
  function anime(t: number) {
    angle += ((N.value / 60) * 360 * (t - tPrec)) / 1000 / 50; tPrec = t;
    rotor.setAttribute("transform", `rotate(${angle % 360} 120 120)`);
    raf = requestAnimationFrame(anime);
  }
  function dessinerRotor() {
    const p = Number(POLES.value);
    rotor.replaceChildren(...Array.from({ length: 2 * p }, (_, k) => {
      const a = (k * 360) / (2 * p);
      return svg("g", { transform: `rotate(${a} 120 120)` }, svg("rect", { x: 105, y: 30, width: 30, height: 80, rx: 6, fill: k % 2 ? "#0b5cad" : "#c0392b" }), svg("text", { x: 120, y: 52, "text-anchor": "middle", fill: "#fff", "font-size": 16, "font-weight": 700 }, k % 2 ? "S" : "N"));
    }), svg("circle", { cx: 120, cy: 120, r: 12, fill: "#1b1b1b" }));
  }
  onCleanup(() => { cancelAnimationFrame(raf); cPertes.destroy(); cJeu.destroy(); cSinus.destroy(); });

  function update() {
    if (onglet === 0) {
      const p = P.value, u = Number(U.value), R = resistance(RESISTIVITE[MAT.value], L.value * 1e3, S.value * 1e-6);
      const pj = pertesJoule(R, p, u), eta = rendementLigne(R, p, u);
      rI.set(fmt(intensite(p, u), 3)); rR.set(fmt(R, 3)); rPJ.set(watts(pj), `${fmt((100 * pj) / p, 3)} % de P`);
      rEta.set(eta > 0 ? `${fixed(100 * eta, eta > 0.999 ? 3 : 1)} %` : "0 %", eta <= 0 ? "pertes supérieures à P : ligne inutilisable" : undefined);
      const us = linspace(Math.log10(230), Math.log10(400e3), 100).map((e) => 10 ** e);
      const part = (v: number) => (100 * pertesJoule(R, p, v)) / p;
      const ok = us.filter((v) => part(v) < 100);
      cPertes.setSeries([{ label: "P_J / P (seules les tensions où les pertes restent inférieures à P)", x: ok, y: ok.map(part) }]);
      cPertes.setAnnotations({ points: TENSIONS.filter((t) => part(t.v) < 100).map((t) => ({ x: t.v, y: part(t.v), label: t.v >= 1e3 ? `${t.v / 1e3} kV` : "230 V" })), vlines: [{ x: u }] });
      schema.replaceChildren(schemaLigne(u));
    } else if (onglet === 1) { if (heure < 24) majJeu(); else dessinerJeu(null); }
    else {
      const p = Number(POLES.value), f = frequence(p, N.value);
      rF.set(fixed(f, 1)); rN50.set(fixed(3000 / p, 0));
      dessinerRotor();
      const ts = linspace(0, 60, 400);
      cSinus.setSeries([{ label: `f = ${fixed(f, 1)} Hz`, x: ts, y: ts.map((t) => Math.sin(2 * Math.PI * f * t / 1000)) }]);
      cancelAnimationFrame(raf); tPrec = performance.now(); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) raf = requestAnimationFrame(anime);
    }
    if (onglet !== 2) cancelAnimationFrame(raf);
  }
  function schemaLigne(u: number) {
    const s = svg("svg", { viewBox: "0 0 700 110", width: "100%", role: "img", "aria-label": "Centrale, transformateur élévateur, ligne haute tension, transformateur abaisseur, usagers." });
    const etape = (x: number, t1: string, t2: string) => [svg("rect", { x, y: 30, width: 110, height: 46, rx: 6, fill: "#f4f6f8", stroke: "#1b1b1b" }), svg("text", { x: x + 55, y: 50, "text-anchor": "middle", "font-size": 13 }, t1), svg("text", { x: x + 55, y: 67, "text-anchor": "middle", "font-size": 11, fill: "#555" }, t2)];
    s.append(...etape(0, "Centrale", "≈ 20 kV"), ...etape(150, "Transformateur", "élévateur"), svg("line", { x1: 260, y1: 53, x2: 440, y2: 53, stroke: "#0b5cad", "stroke-width": 4 }),
      svg("text", { x: 350, y: 42, "text-anchor": "middle", "font-size": 13, fill: "#0b5cad", "font-weight": 700 }, `ligne : ${u >= 1e3 ? u / 1e3 + " kV" : u + " V"}`),
      ...etape(440, "Transformateur", "abaisseur"), ...etape(590, "Usagers", "230 V"));
    s.append(svg("line", { x1: 110, y1: 53, x2: 150, y2: 53, stroke: "#1b1b1b", "stroke-width": 2 }), svg("line", { x1: 550, y1: 53, x2: 590, y2: 53, stroke: "#1b1b1b", "stroke-width": 2 }));
    return s;
  }

  montrer();
  recommencer();
  update();
};
export default mount;

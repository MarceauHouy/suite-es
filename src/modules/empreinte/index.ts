import type { ModuleMount } from "../../core/registry";
import { slider, select, numberInput, button, group, readout, note, tabs } from "../../core/controls";
import { Chart, PALETTE } from "../../core/chart";
import { h, svg } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { isProjection } from "../../core/projection";
import { rendementGlobal, bilanChaine, intensiteMix, empreinte, convertir, UNITES, type Unite } from "./model";
import { CHAINES, SOURCES_ELEC, COMBUSTIBLES, ACTIVITES, EMPREINTE_FRANCE, OBJECTIF_2050, type Convertisseur } from "./data";
import "./empreinte.css";

const NOMS_UNITES: Record<Unite, string> = { J: "joule (J)", kJ: "kilojoule (kJ)", MJ: "mégajoule (MJ)", GJ: "gigajoule (GJ)", Wh: "wattheure (Wh)", kWh: "kilowattheure (kWh)", MWh: "mégawattheure (MWh)", TWh: "térawattheure (TWh)", tep: "tonne d'équivalent pétrole (tep)", cal: "calorie (cal)", kcal: "kilocalorie (kcal)" };

const COURTS = ["Charbon", "Gaz CC", "Biomasse", "PV toit", "PV centrale", "Géoth.", "CSP", "Hydro", "Nucléaire", "Éol. terre", "Éol. mer"];

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const [t1, t2, t3, t4] = tabs(view, ["Chaîne énergétique", "Électricité et CO₂", "Mon empreinte", "Conversions"], (i) => { onglet = i; montrer(); });
  let onglet = 0;

  // ---------- 1. chaîne ----------
  const PRESET = select<string>({ label: "Chaîne", value: "gazLed", options: Object.entries(CHAINES).map(([value, c]) => ({ value, label: c.nom })), onChange: () => { charger(); dessinerChaine(); } });
  const ENTREE = slider({ label: "Énergie à l'entrée", min: 1, max: 1000, step: 1, value: 100, unit: "kWh", format: (v) => fixed(v, 0), onInput: () => dessinerChaine() });
  const gChaine = group("Chaîne énergétique", PRESET.el, ENTREE.el);
  let etapes: Convertisseur[] = [];
  const charger = () => { etapes = CHAINES[PRESET.value].etapes.map((e) => ({ ...e })); };
  const rEta = readout("Rendement global η = Π ηᵢ"), rUtile = readout("Énergie utile", "kWh"), rPertes = readout("Pertes totales", "kWh");
  const sankey = h("div", { class: "panel" }), liste = h("ol", { class: "emp-liste" });
  t1.append(h("div", { class: "readouts" }, rEta.el, rUtile.el, rPertes.el), sankey, h("h3", null, "Étapes (modifiables, réordonnables)"), liste,
    note("Rendement d'une chaîne", "Le rendement global est le produit des rendements de chaque convertisseur : il est toujours inférieur au plus petit d'entre eux. L'énergie n'est pas détruite : les « pertes » sont surtout de l'énergie thermique dissipée dans l'environnement."),
    note("Valeurs indicatives", "Les rendements marqués « ordre de grandeur » ne proviennent pas d'une source précise : les modifier selon le matériel étudié.", "warning"));
  function dessinerChaine() {
    const E0 = ENTREE.value, b = bilanChaine(E0, etapes.map((e) => e.eta)), eta = rendementGlobal(etapes.map((e) => e.eta));
    rEta.set(`${fmt(100 * eta, 3)} %`); rUtile.set(fmt(b.length ? b[b.length - 1].utile : E0, 3)); rPertes.set(fmt(E0 - (b.length ? b[b.length - 1].utile : E0), 3));
    // Sankey : bande horizontale dont l'épaisseur est proportionnelle à l'énergie ; les pertes descendent en rouge
    const fs = isProjection() ? 15 : 12, n = Math.max(1, etapes.length), W = 900, Hmax = 120, x0 = 20, pas = (W - 140) / n, y0 = 40;
    const k = Hmax / E0;
    const s = svg("svg", { viewBox: `0 0 ${W} 330`, width: "100%", role: "img", "aria-label": `Diagramme de Sankey : ${etapes.map((e, i) => `${e.nom}, ${fmt(b[i].pertes, 3)} kWh perdus`).join(" ; ")}` });
    b.forEach((st, i) => {
      const x = x0 + i * pas, hIn = st.entree * k, hU = st.utile * k, hP = st.pertes * k; // épaisseurs proportionnelles à l'énergie
      s.append(svg("rect", { x, y: y0, width: pas, height: hU, fill: PALETTE[0], opacity: 0.55 }));
      if (hP > 0.3) s.append(svg("path", { d: `M${x + pas * 0.15} ${y0 + hU} h${Math.min(hP, pas * 0.7)} v${190 - hU} h${-Math.min(hP, pas * 0.7)} z`, fill: "#c0392b", opacity: 0.45 }));
      s.append(svg("rect", { x: x + pas - 6, y: y0 - 6, width: 12, height: hIn + 12, fill: "#1b1b1b", rx: 2 }));
      s.append(svg("text", { x: x + pas * 0.15, y: y0 + 200 + fs, "font-size": fs - 1, fill: "#7a0014" }, `pertes ${fmt(st.pertes, 3)} kWh`));
      s.append(svg("text", { x: x + pas - 2, y: y0 - 12, "font-size": fs - 1, "text-anchor": "end" }, `${etapes[i].nom.length > 26 ? etapes[i].nom.slice(0, 25) + "…" : etapes[i].nom} (${fmt(100 * etapes[i].eta, 3)} %)`));
    });
    const xf = x0 + b.length * pas, hf = (b.length ? b[b.length - 1].utile : E0) * k;
    s.append(svg("text", { x: xf + 10, y: y0 + Math.max(hf / 2, 6) + fs / 3, "font-size": fs, "font-weight": 700, fill: PALETTE[0] }, `utile : ${fmt(b.length ? b[b.length - 1].utile : E0, 3)} kWh`));
    s.append(svg("text", { x: x0, y: y0 + 200 + fs * 2.6, "font-size": fs - 1, fill: "#444" }, `entrée : ${fmt(E0, 3)} kWh (${etapes[0]?.entree ?? ""})`));
    sankey.replaceChildren(s);
    liste.replaceChildren(...etapes.map((e, i) => {
      const inp = numberInput({ label: `${e.nom} : rendement`, value: Math.round(e.eta * 1000) / 10, min: 1, max: 100, unit: "%", digits: 3, onChange: (v) => { e.eta = Math.min(1, Math.max(0.01, v / 100)); dessinerChaine(); } });
      const bouger = (d: number) => { const j = i + d; if (j < 0 || j >= etapes.length) return; [etapes[i], etapes[j]] = [etapes[j], etapes[i]]; dessinerChaine(); (liste.children[j]?.querySelector<HTMLButtonElement>(`button[data-dir="${d}"]:not(:disabled)`) ?? liste.children[j]?.querySelector<HTMLButtonElement>("button:not(:disabled)"))?.focus(); };
      const haut = button("↑", () => bouger(-1), "small", `Monter « ${e.nom} »`), bas = button("↓", () => bouger(1), "small", `Descendre « ${e.nom} »`);
      haut.dataset.dir = "-1"; bas.dataset.dir = "1"; haut.disabled = i === 0; bas.disabled = i === etapes.length - 1;
      return h("li", { class: "emp-etape" }, h("div", null, h("strong", null, e.nom), h("span", { class: "help" }, ` ${e.entree} → ${e.sortie} · ${e.source}`)), inp.el, h("div", { class: "btn-row" }, haut, bas));
    }));
  }

  // ---------- 2. électricité ----------
  const parts = SOURCES_ELEC.map((src, i) => slider({ label: src.nom, min: 0, max: 100, step: 1, value: [0, 7, 1, 0, 2, 0, 0, 12, 68, 8, 2][i] ?? 0, unit: "%", format: (v) => fixed(v, 0), help: `${src.g} gCO₂éq/kWh`, onInput: () => dessinerMix() }));
  const gMix = group("Mix électrique (parts relatives)", ...parts.map((p) => p.el), h("p", { class: "help" }, "Valeurs de départ : ordre de grandeur du mix de production français ; les parts sont normalisées à 100 %."));
  const rMix = readout("Intensité carbone du mix", "gCO₂éq/kWh"), rKwh = readout("Pour 1 000 kWh (un an de chauffe-eau)", "kgCO₂éq");
  const cSrc = new Chart(h("div"), { x: { label: "Source", min: -0.6, max: SOURCES_ELEC.length - 0.4, format: (v) => (Number.isInteger(Math.round(v * 1e6) / 1e6) ? (COURTS[Math.round(v)] ?? "") : "") }, y: { label: "Émissions en cycle de vie", unit: "gCO₂éq/kWh", log: true, min: 5, max: 1000 }, title: "Émissions par kWh électrique selon la source (GIEC, médianes)", exportName: "co2-par-source", height: 300 });
  const tabComb = h("table", { class: "data-table" }, h("caption", null, "Combustibles : émissions par kWh de chaleur produite (PCI, combustion et amont). ADEME, Base Carbone."),
    h("thead", null, h("tr", null, h("th", { scope: "col" }, "Combustible"), h("th", { scope: "col" }, "kgCO₂éq/kWh PCI"), h("th", { scope: "col" }, "Mise à jour"))),
    h("tbody", null, ...COMBUSTIBLES.map((c) => h("tr", null, h("td", null, c.nom), h("td", null, fixed(c.kg, 3)), h("td", null, c.date)))));
  t2.append(h("div", { class: "readouts" }, rMix.el, rKwh.el), cSrc.el, h("div", { class: "panel" }, tabComb),
    note("Lecture", "Les émissions en cycle de vie incluent la construction, le combustible et le démantèlement. Une centrale à charbon émet environ 70 fois plus par kWh qu'une éolienne ou une centrale nucléaire. Pour comparer, une chaudière au gaz émet environ 239 gCO₂éq par kWh de chaleur, une chaudière au fioul 324 g."),
    note("Pas de comparaison entre pays", "L'intensité carbone réelle d'un pays varie d'une heure à l'autre (importations, météo) : utiliser des données datées, par exemple éCO2mix de RTE pour la France.", "warning"));
  function dessinerMix() {
    const g = intensiteMix(SOURCES_ELEC.map((src, i) => ({ g: src.g, part: parts[i].value })));
    rMix.set(fmt(g, 3)); rKwh.set(fmt(g, 3), "1 000 kWh × g/kWh = kg");
    cSrc.setSeries([{ label: "gCO₂éq/kWh", type: "bars", x: SOURCES_ELEC.map((_, i) => i), y: SOURCES_ELEC.map((s) => s.g), color: PALETTE[1] }]);
    cSrc.setAnnotations({ hlines: g > 0 ? [{ y: g, label: `mix : ${fmt(g, 3)} g/kWh` }] : [] });
  }

  // ---------- 3. empreinte ----------
  const qs = ACTIVITES.map((a) => slider({ label: a.nom, min: 0, max: a.max, step: a.pas, value: ({ voiture: 100, bus: 30, tgv: 1000, avionCourt: 0, avionLong: 0, boeuf: 2, poulet: 3, vege: 5, streaming: 10, smartphone: 0, ordinateur: 0 } as Record<string, number>)[a.id] ?? 0, unit: a.unite, format: (v) => fixed(v, 0), onInput: () => dessinerEmpreinte() }));
  const postes = [...new Set(ACTIVITES.map((a) => a.poste))];
  const gEmp = group("Mes activités", ...postes.map((p) => h("div", null, h("h4", { class: "emp-poste" }, p), ...qs.filter((_, i) => ACTIVITES[i].poste === p).map((q) => q.el))));
  const rTot = readout("Total de ces activités", "t CO₂éq/an"), rObj = readout("Objectif 2050 (≈ 2 t pour tout)");
  const cEmp = new Chart(h("div"), { x: { label: "Poste", min: -0.6, max: postes.length + 1.4, format: (v) => (Number.isInteger(Math.round(v * 1e6) / 1e6) ? ([...postes, "Moyenne France", "Objectif 2050"][Math.round(v)] ?? "") : "") }, y: { label: "Émissions", unit: "t CO₂éq/an", min: 0 }, title: "Répartition de l'empreinte de ces activités", exportName: "mon-empreinte", height: 300 });
  t3.append(h("div", { class: "readouts" }, rTot.el, rObj.el), cEmp.el,
    note("Ce que compte ce calculateur", "Seules les activités listées sont comptées (facteurs d'émission de l'ADEME, impactco2.fr, cycle de vie complet ; avion avec l'effet des traînées). L'empreinte moyenne d'un Français, 8,2 t CO₂éq en 2024 (SDES), inclut aussi le logement, les achats, les services publics… Pour un bilan complet : nosgestesclimat.fr (ADEME)."),
    note("Objectif de 2 tonnes", "Pour limiter le réchauffement à un niveau compatible avec l'accord de Paris, l'empreinte moyenne devrait approcher 2 t CO₂éq par personne et par an en 2050 (ADEME). La stratégie nationale bas-carbone de 2026 vise entre 2,3 et 3,1 t.", "warning"));
  function dessinerEmpreinte() {
    const lignes = ACTIVITES.map((a, i) => ({ quantite: qs[i].value, kgAn: a.kg, poste: a.poste }));
    const tot = empreinte(lignes);
    rTot.set(fixed(tot, 2), `moyenne française, tout compris : ${fixed(EMPREINTE_FRANCE, 1)} t (SDES, 2024)`);
    rObj.set(`${fmt((100 * tot) / OBJECTIF_2050, 3)} %`, "part du budget de 2 t utilisée par ces seules activités");
    const parPoste = postes.map((p) => empreinte(lignes.filter((l) => l.poste === p)));
    cEmp.setSeries([
      { label: "Ces activités", type: "bars", x: postes.map((_, i) => i), y: parPoste, color: PALETTE[0] },
      { label: "Repères", type: "bars", x: [postes.length, postes.length + 1], y: [EMPREINTE_FRANCE, OBJECTIF_2050], color: PALETTE[6] },
    ]);
  }

  // ---------- 4. conversions ----------
  const VAL = numberInput({ label: "Valeur", value: 1, digits: 6, onChange: () => dessinerConv() });
  const UN = select<Unite>({ label: "Unité", value: "tep", options: (Object.keys(UNITES) as Unite[]).map((u) => ({ value: u, label: NOMS_UNITES[u] })), onChange: () => dessinerConv() });
  const gConv = group("Convertir", VAL.el, UN.el);
  const tabConv = h("tbody");
  t4.append(h("div", { class: "panel" }, h("table", { class: "data-table" }, h("caption", null, "Équivalences"), h("thead", null, h("tr", null, h("th", { scope: "col" }, "Unité"), h("th", { scope: "col" }, "Valeur"))), tabConv)),
    note("Définitions", "1 Wh = 3 600 J (un watt pendant une heure) ; 1 kWh = 3,6 MJ ; 1 TWh = 10⁹ kWh. 1 tep = 41,868 GJ = 11 630 kWh (convention de l'AIE). 1 cal = 4,184 J (calorie thermochimique) ; la « Calorie » des étiquettes alimentaires est une kilocalorie."));
  function dessinerConv() {
    tabConv.replaceChildren(...(Object.keys(UNITES) as Unite[]).map((u) => h("tr", { class: u === UN.value ? "emp-sel" : "" }, h("td", null, NOMS_UNITES[u]), h("td", null, fmt(convertir(VAL.value, UN.value, u), 6)))));
  }

  params.append(gChaine, gMix, gEmp, gConv);
  const groupes = [gChaine, gMix, gEmp, gConv];
  function montrer() { groupes.forEach((g, i) => { g.hidden = i !== onglet; }); }
  onCleanup(() => { cSrc.destroy(); cEmp.destroy(); });
  charger(); montrer(); dessinerChaine(); dessinerMix(); dessinerEmpreinte(); dessinerConv();
};
export default mount;

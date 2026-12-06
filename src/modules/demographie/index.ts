import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, toggle, group, readout, note, tabs } from "../../core/controls";
import { Chart, PALETTE } from "../../core/chart";
import { DataTable } from "../../core/table";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { lineaire, malthus, verhulst, doublement, regle70, ajusteLineaire, ajusteMalthus, valeurA } from "./model";
import { ONU, MONDE_HISTORIQUE, type Serie } from "./data-onu";
import { FRANCE, FRANCE_METRO, CEREALES } from "./data-france";

interface Jeu { nom: string; unite: string; donnees: Serie; onu?: Serie; source: string }
const concat = (a: Serie, b: Serie): Serie => ({ annees: [...a.annees, ...b.annees], valeurs: [...a.valeurs, ...b.valeurs] });
const JEUX: Record<string, Jeu> = {
  monde: { nom: "Monde, 1950-2023 (ONU)", unite: "millions", donnees: ONU.monde.estimations, onu: ONU.monde.projection, source: "ONU, WPP 2024" },
  mondeLong: { nom: "Monde, 1700-2023 (HYDE puis ONU)", unite: "millions", donnees: concat({ annees: MONDE_HISTORIQUE.annees.filter((a) => a >= 1700), valeurs: MONDE_HISTORIQUE.valeurs.filter((_, i) => MONDE_HISTORIQUE.annees[i] >= 1700) }, ONU.monde.estimations), onu: ONU.monde.projection, source: "HYDE 3.3 / OWID puis ONU, WPP 2024" },
  france: { nom: "France, 1982-2025 (INSEE)", unite: "millions", donnees: FRANCE, onu: undefined, source: "INSEE, 1er janvier" },
  franceMetro: { nom: "France métropolitaine, 1946-2025 (INSEE)", unite: "millions", donnees: FRANCE_METRO, source: "INSEE, 1er janvier" },
  nigeria: { nom: "Nigeria, 1950-2023 (ONU)", unite: "millions", donnees: ONU.nigeria.estimations, onu: ONU.nigeria.projection, source: "ONU, WPP 2024" },
  japon: { nom: "Japon, 1950-2023 (ONU)", unite: "millions", donnees: ONU.japon.estimations, onu: ONU.japon.projection, source: "ONU, WPP 2024" },
  cereales: { nom: "Céréales, production mondiale 1961-2024 (FAO)", unite: "millions de tonnes", donnees: CEREALES, source: "FAOSTAT" },
};
const an = (v: number) => String(Math.round(v));
type Modele = "lineaire" | "malthus" | "verhulst";

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const JEU = select<string>({ label: "Données", value: "monde", options: Object.entries(JEUX).map(([value, j]) => ({ value, label: j.nom })), onChange: () => { bornes(); update(); } });
  const DEBUT = slider({ label: "Début de l'ajustement", min: 1700, max: 2024, step: 1, value: 1950, format: an, onInput: update });
  const FIN = slider({ label: "Fin de l'ajustement", min: 1700, max: 2025, step: 1, value: 1980, format: an, onInput: update });
  const HORIZON = slider({ label: "Prévoir jusqu'en", min: 2000, max: 2100, step: 1, value: 2023, format: an, onInput: update });
  const MOD = segmented<Modele>({ label: "Modèle", value: "malthus", options: [{ value: "lineaire", label: "Linéaire" }, { value: "malthus", label: "Malthus" }, { value: "verhulst", label: "Verhulst" }], onChange: update });
  const AUTO = toggle({ label: "Régression automatique (sinon curseurs)", value: true, onChange: update });
  const U0 = slider({ label: "u₀ (valeur au début)", min: 1, max: 10000, log: true, value: 2500, format: (v) => fmt(v, 4), onInput: update });
  const A = slider({ label: "a (augmentation par an)", min: -5, max: 120, step: 0.1, value: 50, format: (v) => fixed(v, 1), onInput: update });
  const R = slider({ label: "r (taux annuel)", min: -1, max: 4, step: 0.01, value: 1.8, unit: "%", format: (v) => fixed(v, 2), onInput: update });
  const K = slider({ label: "K (capacité, Verhulst)", min: 10, max: 30000, log: true, value: 11000, format: (v) => fmt(v, 3), onInput: update });
  const LOG = toggle({ label: "Échelle logarithmique", value: false, onChange: update });
  params.append(group("Données", JEU.el, DEBUT.el, FIN.el, HORIZON.el), group("Modèle", MOD.el, AUTO.el, U0.el, A.el, R.el, K.el, LOG.el));

  const [t1, t2, t3] = tabs(view, ["Modéliser", "Malthus : population et ressources", "Tableau"], () => update());
  const rEq = readout("Modèle"), rR = readout("Taux annuel r"), rT2 = readout("Temps de doublement T₂ = ln 2 / ln(1 + r)", "ans"), rPrev = readout("Prévision"), rObs = readout("Valeur observée ou projection ONU");
  const chart = new Chart(h("div"), { x: { label: "Année", format: an }, y: { label: "Population" }, title: "Données et modèle", exportName: "demographie-modele", height: 380, legend: true });
  t1.append(h("div", { class: "readouts" }, rEq.el, rR.el, rT2.el, rPrev.el, rObs.el), chart.el,
    note("Méthode", "Ajuster le modèle sur une période (points pleins), puis le prolonger et le confronter aux données postérieures (points gris) et à la projection de l'ONU (variante moyenne, en tirets). Une suite arithmétique u(n+1) = u(n) + a donne une droite ; une suite géométrique u(n+1) = (1 + r)·u(n) (Malthus) donne une droite en échelle logarithmique. Le modèle de Verhulst ajoute un plafond K : u(n+1) = u(n) + r·u(n)·(1 − u(n)/K)."),
    note("Règle de 70", "Pour un petit taux r, T₂ ≈ 70 / (r en %) : à 1 % par an, une population double en 70 ans environ (69,7 ans exactement)."),
    note("Un modèle n'est pas une prédiction", "Les projections de l'ONU reposent sur des hypothèses de fécondité, de mortalité et de migrations, et non sur le prolongement d'une courbe. La croissance mondiale ralentit depuis les années 1960 : aucun modèle de Malthus à taux constant ne décrit bien toute la période.", "warning"));

  const rMal = readout("Population (Malthus) en 2050", "Md"), rRes = readout("Céréales (modèle linéaire) en 2050", "Mt"), rParHab = readout("Céréales par habitant", "kg/an");
  const cMal = new Chart(h("div"), { x: { label: "Année", format: an }, y: { label: "Indice (1961 = 100)", log: true }, title: "Population mondiale et production de céréales (base 100 en 1961)", exportName: "malthus-population-ressources", height: 320, legend: true });
  const cHab = new Chart(h("div"), { x: { label: "Année", format: an }, y: { label: "Céréales par habitant", unit: "kg/an" }, title: "Production de céréales par habitant (monde)", exportName: "cereales-par-habitant", height: 260 });
  t2.append(note("La thèse de Malthus (1798)", "Selon Malthus, la population croît de façon géométrique alors que les subsistances ne croissent que de façon arithmétique : la population finirait par manquer de nourriture. On compare ici ces deux modèles, ajustés sur 1961-1990, avec les données réelles."),
    h("div", { class: "readouts" }, rMal.el, rRes.el, rParHab.el), cMal.el, cHab.el,
    note("Ce que montrent les données", "Depuis 1961, la production de céréales a crû plus vite que la population (révolution verte : engrais, irrigation, variétés sélectionnées), et la population mondiale ralentit. La production par habitant a augmenté, ce qui n'empêche pas la sous-nutrition (inégalités d'accès, usages pour l'élevage et les agrocarburants).", "warning"));

  const tableEl = h("div");
  t3.append(tableEl);
  let table: DataTable | null = null;
  onCleanup(() => { chart.destroy(); cMal.destroy(); cHab.destroy(); });

  function bornes() {
    const d = JEUX[JEU.value].donnees, a0 = d.annees[0], a1 = d.annees[d.annees.length - 1];
    DEBUT.set(a0); FIN.set(Math.min(a1, a0 + Math.min(30, Math.round((a1 - a0) / 2))));
    HORIZON.set(Math.max(2000, a1));
    U0.set(d.valeurs[0]);
  }
  function update() {
    const jeu = JEUX[JEU.value], d = jeu.donnees;
    const debut = Math.max(d.annees[0], Math.min(DEBUT.value, FIN.value - 2)), a1 = Math.min(d.annees[d.annees.length - 1], Math.max(FIN.value, debut + 2));
    const dans = d.annees.map((a, i) => [a, d.valeurs[i]] as const).filter(([a]) => a >= debut && a <= a1);
    const xs = dans.map(([a]) => a), ys = dans.map(([, v]) => v);
    // origine n = 0 : première donnée de la fenêtre, comme dans les ajustements (données décennales avant 1950)
    const a0 = xs[0] ?? debut;
    const auto = AUTO.value, m = MOD.value;
    for (const c of [U0, A, R, K]) c.el.hidden = false;
    A.el.hidden = m !== "lineaire"; R.el.hidden = m === "lineaire"; K.el.hidden = m !== "verhulst";
    if (auto && xs.length >= 2) {
      if (m === "lineaire") { const f = ajusteLineaire(xs, ys); U0.set(f.u0); A.set(f.a); }
      else if (m === "malthus") { const f = ajusteMalthus(xs, ys); U0.set(f.u0); R.set(100 * f.r); }
      else { U0.set(ys[0]); } // Verhulst : réglage aux curseurs (r, K)
    }
    const u0 = U0.value, r = R.value / 100;
    const modele = (an: number) => { const n = an - a0; return m === "lineaire" ? lineaire(u0, A.value, n) : m === "malthus" ? malthus(u0, r, n) : verhulst(u0, r, K.value, Math.round(n)); };
    const fin = Math.max(HORIZON.value, a1);
    const am = Array.from({ length: fin - a0 + 1 }, (_, i) => a0 + i);
    const avant = d.annees.map((a, i) => [a, d.valeurs[i]] as const).filter(([a]) => a < a0 || a > a1);
    chart.setAxes({ x: { label: "Année", format: an }, y: { label: jeu.unite === "millions" ? "Population (millions)" : `Production (${jeu.unite})`, log: LOG.value } });
    chart.setSeries([
      { label: `Données ajustées (${jeu.source})`, type: "scatter", x: xs, y: ys, color: PALETTE[0], marker: "circle" },
      { label: "Autres données", type: "scatter", x: avant.map(([a]) => a), y: avant.map(([, v]) => v), color: PALETTE[6], marker: "circle", markerSize: 3, opacity: 0.6 },
      ...(jeu.onu && fin > jeu.onu.annees[0] ? [{ label: "Projection ONU (variante moyenne)", x: jeu.onu.annees.filter((a) => a <= fin), y: jeu.onu.valeurs.filter((_, i) => jeu.onu!.annees[i] <= fin), color: PALETTE[2], dash: [6, 4] }] : []),
      { label: m === "lineaire" ? "Modèle linéaire" : m === "malthus" ? "Modèle de Malthus" : "Modèle de Verhulst", x: am, y: am.map(modele), color: PALETTE[1], width: 2.5, dash: [] },
    ]);
    chart.setAnnotations({ xbands: [{ from: a0, to: a1, color: "rgba(0,114,178,0.07)", label: "période d'ajustement" }] });
    const u = jeu.unite === "millions" ? " M" : " Mt";
    rEq.set(m === "lineaire" ? `u(n) = ${fmt(u0, 4)} + ${fixed(A.value, 2)}·n` : m === "malthus" ? `u(n) = ${fmt(u0, 4)} × ${fixed(1 + r, 4)}ⁿ` : `Verhulst, K = ${fmt(K.value, 3)}${u}`, `n = années depuis ${a0}`);
    if (m === "lineaire") { rR.set("—"); rT2.set("—"); }
    else { rR.set(`${fixed(100 * r, 2)} %`); rT2.set(r > 0 ? fixed(doublement(r), 1) : "—", r > 0 ? `règle de 70 : ${fixed(regle70(r), 1)} ans` : "pas de doublement (r ≤ 0)"); }
    const prev = modele(HORIZON.value);
    rPrev.set(`${fmt(prev, 4)}${u}`, `en ${HORIZON.value}`);
    const obs = valeurA(d.annees, d.valeurs, HORIZON.value), proj = jeu.onu ? valeurA(jeu.onu.annees, jeu.onu.valeurs, HORIZON.value) : null;
    rObs.set(obs !== null ? `${fmt(obs, 4)}${u}` : proj !== null ? `${fmt(proj, 4)}${u}` : "—", obs !== null ? `observé, écart ${fixed((100 * (prev - obs)) / obs, 1)} %` : proj !== null ? `ONU, écart ${fixed((100 * (prev - proj)) / proj, 1)} %` : "aucune donnée pour cette année");
    malthusRes();
    tableau(jeu);
  }
  function malthusRes() {
    const P = ONU.monde.estimations, C = CEREALES;
    const ref = (s: Serie) => s.annees.map((a, i) => [a, s.valeurs[i]] as const).filter(([a]) => a >= 1961 && a <= 1990);
    const fp = ajusteMalthus(ref(P).map(([a]) => a), ref(P).map(([, v]) => v)), fc = ajusteLineaire(ref(C).map(([a]) => a), ref(C).map(([, v]) => v));
    const p61 = valeurA(P.annees, P.valeurs, 1961)!, c61 = C.valeurs[0];
    const ans = Array.from({ length: 2100 - 1961 + 1 }, (_, i) => 1961 + i);
    const popM = (a: number) => malthus(fp.u0, fp.r, a - 1961), cerL = (a: number) => lineaire(fc.u0, fc.a, a - 1961);
    cMal.setSeries([
      { label: "Population réelle (ONU)", type: "scatter", x: P.annees.filter((a) => a >= 1961), y: P.valeurs.filter((_, i) => P.annees[i] >= 1961).map((v) => (100 * v) / p61), color: PALETTE[0], marker: "circle", markerSize: 3 },
      { label: `Population, Malthus (r = ${fixed(100 * fp.r, 2)} %, ajusté 1961-1990)`, x: ans, y: ans.map((a) => (100 * popM(a)) / p61), color: PALETTE[0], dash: [6, 4] },
      { label: "Céréales réelles (FAO)", type: "scatter", x: C.annees, y: C.valeurs.map((v) => (100 * v) / c61), color: PALETTE[1], marker: "square", markerSize: 3 },
      { label: `Céréales, modèle linéaire (+${fixed(fc.a, 1)} Mt/an, ajusté 1961-1990)`, x: ans, y: ans.map((a) => (100 * cerL(a)) / c61), color: PALETTE[1], dash: [2, 3] },
    ]);
    const parHab = C.annees.map((a, i) => { const p = valeurA(P.annees, P.valeurs, a) ?? valeurA(ONU.monde.projection.annees, ONU.monde.projection.valeurs, a); return p ? (1000 * C.valeurs[i]) / p : NaN; });
    cHab.setSeries([{ label: "Céréales par habitant", x: C.annees, y: parHab, color: PALETTE[2], marker: "circle", markerSize: 3 }]);
    rMal.set(fixed(popM(2050) / 1000, 1), `ONU : ${fixed(valeurA(ONU.monde.projection.annees, ONU.monde.projection.valeurs, 2050)! / 1000, 1)} Md`);
    rRes.set(fmt(cerL(2050), 4), `soit ${fixed((1000 * cerL(2050)) / popM(2050), 0)} kg par habitant (Malthus)`);
    rParHab.set(`${fixed(parHab[0], 0)} → ${fixed(parHab[parHab.length - 1], 0)}`, `de ${C.annees[0]} à ${C.annees[C.annees.length - 1]}`);
  }
  function tableau(jeu: Jeu) {
    const rows = [...jeu.donnees.annees.map((a, i) => ({ annee: String(a), valeur: jeu.donnees.valeurs[i], type: "observé" })), ...(jeu.onu ? jeu.onu.annees.map((a, i) => ({ annee: String(a), valeur: jeu.onu!.valeurs[i], type: "projection ONU" })) : [])];
    const cols = [{ key: "annee", label: "Année", type: "text" as const, editable: false }, { key: "valeur", label: jeu.unite === "millions" ? "Population" : "Production", unit: jeu.unite, editable: false, digits: 4 }, { key: "type", label: "Nature", type: "text" as const, editable: false }];
    if (table) table.setRows(rows);
    else table = new DataTable(tableEl, { columns: cols, rows, editableRows: false, importable: false, exportName: "demographie", maxHeight: 520, caption: jeu.nom });
    tableEl.querySelector("caption")?.replaceChildren(`${jeu.nom}. Source : ${jeu.source}.`);
  }
  bornes();
  update();
};
export default mount;

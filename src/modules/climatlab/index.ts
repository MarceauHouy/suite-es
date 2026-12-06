import type { ModuleMount } from "../../core/registry";
import { segmented, toggle, group, readout, note, tabs } from "../../core/controls";
import { Chart, PALETTE } from "../../core/chart";
import { h } from "../../core/dom";
import { fixed } from "../../core/format";
import { forcage, lambda, ecs, simuler, co2, F2X, C0, CAPA, type Retroactions } from "./model";
import { HADCRUT, SSP, type Scenario } from "./data";

const SCENARIOS = Object.keys(SSP) as Scenario[];
const COULEURS: Record<Scenario, string> = { "SSP1-1.9": "#1a9850", "SSP1-2.6": "#2c7bb6", "SSP2-4.5": "#e6a817", "SSP3-7.0": "#d7301f", "SSP5-8.5": "#7b1416" };
const an = (v: number) => String(Math.round(v));
const ANS = Array.from({ length: 2100 - 1850 + 1 }, (_, i) => 1850 + i);

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const SC = segmented<Scenario>({ label: "Scénario mis en avant", value: "SSP2-4.5", options: SCENARIOS.map((s) => ({ value: s, label: s.replace("SSP", "") })), onChange: update });
  const R: Record<keyof Retroactions, ReturnType<typeof toggle>> = {
    vapeurGradient: toggle({ label: "Vapeur d'eau et gradient thermique (+1,30)", value: true, onChange: update }),
    albedo: toggle({ label: "Albédo de surface : neige, glace (+0,35)", value: true, onChange: update }),
    nuages: toggle({ label: "Nuages (+0,42)", value: true, onChange: update }),
  };
  const OCEAN = toggle({ label: "Océan profond (inertie sur des siècles)", value: true, onChange: update });
  params.append(group("Scénario", SC.el, h("p", { class: "help" }, "Concentrations de CO₂ des scénarios SSP du GIEC (AR6). Chiffre après le tiret : forçage total visé en 2100 (W/m²).")),
    group("Rétroactions (W·m⁻²·K⁻¹)", h("p", { class: "help" }, "Réponse de Planck (rayonnement du corps noir) : −3,22, toujours active."), R.vapeurGradient.el, R.albedo.el, R.nuages.el, OCEAN.el));

  const [t1, t2] = tabs(view, ["Projection 1850-2100", "Bilan radiatif et sensibilité"], () => update());
  const rEcs = readout("Sensibilité climatique (2 × CO₂)", "°C"), r2100 = readout("Réchauffement en 2100", "°C"), rObs = readout("Observé 2011-2020 (HadCRUT5)", "°C"), rMod = readout("Modèle 2011-2020", "°C");
  const cT = new Chart(h("div"), { x: { label: "Année", format: an }, y: { label: "Écart à 1850-1900", unit: "°C" }, title: "Température de surface globale : observations et modèle", exportName: "climatlab-temperature", height: 380, legend: true });
  const cC = new Chart(h("div"), { x: { label: "Année", format: an }, y: { label: "CO₂", unit: "ppm" }, title: "Concentration en CO₂ : observations et scénarios", exportName: "climatlab-co2", height: 260, legend: true });
  t1.append(h("div", { class: "readouts" }, rEcs.el, r2100.el, rObs.el, rMod.el), cT.el, cC.el,
    note("Le modèle", "Bilan d'énergie de la surface : C·dT/dt = F − λ·T − γ·(T − T<sub>océan</sub>). Le forçage du CO₂ vaut F = 5,35·ln(C/C₀) (C₀ = 278 ppm). λ résulte de la réponse de Planck diminuée des rétroactions activées. La bande colorée correspond à la fourchette probable de la sensibilité climatique selon le GIEC (2,5 à 4 °C pour un doublement)."),
    note("Seul le CO₂ est pris en compte", "Le méthane, le protoxyde d'azote et les aérosols (qui refroidissent) ne sont pas modélisés : leurs effets se compensent en partie aujourd'hui, mais pas exactement. L'accord du modèle avec les observations est donc en partie fortuit. Les vrais modèles de climat résolvent l'atmosphère et l'océan en trois dimensions.", "warning"),
    note("Corrélation n'est pas causalité", "Que température et CO₂ augmentent ensemble ne prouve pas à soi seul que l'un cause l'autre. La causalité repose sur la physique : l'absorption infrarouge du CO₂ mesurée en laboratoire, le forçage radiatif observé par satellite, et des signatures comme le refroidissement de la stratosphère, que d'autres causes (Soleil, volcans) ne produiraient pas."));

  const rF = readout("Forçage pour 2 × CO₂", "W/m²"), rL = readout("Paramètre de rétroaction λ", "W·m⁻²·K⁻¹"), rTeq = readout("Équilibre ΔT = F/λ", "°C"), rTr = readout("Après 70 ans", "°C");
  const cF = new Chart(h("div"), { x: { label: "Concentration en CO₂", unit: "ppm", min: 200, max: 1200 }, y: { label: "Forçage radiatif", unit: "W/m²" }, title: "Forçage du CO₂ : F = 5,35·ln(C/C₀)", exportName: "climatlab-forcage", height: 260 });
  const cE = new Chart(h("div"), { x: { label: "Années après le doublement", min: 0, max: 300 }, y: { label: "Réchauffement", unit: "°C", min: 0 }, title: "Réponse à un doublement brutal du CO₂", exportName: "climatlab-echelon", height: 300, legend: true });
  t2.append(h("div", { class: "readouts" }, rF.el, rL.el, rTeq.el, rTr.el), cF.el, cE.el,
    note("Lecture", "Le forçage croît comme le logarithme de la concentration : chaque doublement ajoute environ 3,7 W/m². À l'équilibre, le réchauffement vaut F/λ. Les rétroactions positives diminuent λ et amplifient le réchauffement. Avec l'océan profond, la surface atteint vite une partie du réchauffement, puis le reste arrive sur plusieurs siècles."),
    note("Valeurs du GIEC (AR6, 2021)", "Planck −3,22 ; vapeur d'eau et gradient +1,30 ; albédo +0,35 ; nuages +0,42 W·m⁻²·K⁻¹ (estimations centrales du tableau 7.10). Sensibilité climatique : meilleure estimation 3 °C, fourchette probable 2,5 à 4 °C, très probable 2 à 5 °C. L'AR6 retient un forçage de 3,93 W/m² pour 2 × CO₂, un peu au-dessus de la formule de Myhre (3,71) utilisée ici.", "info"));
  onCleanup(() => { cT.destroy(); cC.destroy(); cF.destroy(); cE.destroy(); });

  function update() {
    const r: Retroactions = { vapeurGradient: R.vapeurGradient.value, albedo: R.albedo.value, nuages: R.nuages.value };
    const l = lambda(r), opt = OCEAN.value ? {} : { gamma: 0 }, s = SC.value;
    rEcs.set(fixed(ecs(l), 2), "réchauffement à l'équilibre");
    // ancrage : écart à la moyenne 1850-1900 du modèle, comme pour les observations
    const ref = (T: number[]) => T.slice(0, 51).reduce((a, x) => a + x, 0) / 51;
    const run = (sc: Scenario, ll: number) => { const T = simuler(ANS.map((a) => forcage(co2(a, sc))), ll, opt); const m = ref(T); return T.map((x) => x - m); };
    const courbes = SCENARIOS.map((sc) => ({ sc, T: run(sc, l) }));
    const sel = courbes.find((c) => c.sc === s)!.T;
    // fourchette probable du GIEC, en absolu : λ tel que l'ECS vaille 2,5 °C puis 4 °C (indépendant des rétroactions cochées)
    const bas = run(s, F2X / 2.5), haut = run(s, F2X / 4);
    cT.setSeries([
      { label: "HadCRUT5, intervalle à 95 %", type: "band", x: HADCRUT.annees, y: HADCRUT.bas, y2: HADCRUT.haut, color: "#555", opacity: 0.25, legend: false },
      { label: "Observations (HadCRUT5)", x: HADCRUT.annees, y: HADCRUT.anomalie, color: "#000", width: 1.5, dash: [] },
      { label: `${s} : fourchette probable`, type: "band", x: ANS, y: bas, y2: haut, color: COULEURS[s], opacity: 0.18, legend: false },
      ...courbes.map((c) => ({ label: c.sc, x: ANS.filter((a) => a >= 2015), y: c.T.filter((_, i) => ANS[i] >= 2015), color: COULEURS[c.sc], width: c.sc === s ? 3 : 1.5, dash: c.sc === s ? [] : [5, 4] })),
      { label: "Modèle (historique)", x: ANS.filter((a) => a <= 2025), y: sel.filter((_, i) => ANS[i] <= 2025), color: COULEURS[s], width: 2, dash: [2, 2], legend: false },
    ]);
    cT.setAnnotations({ hlines: [{ y: 1.5, label: "+1,5 °C" }, { y: 2, label: "+2 °C" }] });
    cC.setSeries([
      ...SCENARIOS.map((sc) => ({ label: sc, x: ANS.filter((a) => a >= 2025), y: ANS.filter((a) => a >= 2025).map((a) => co2(a, sc)), color: COULEURS[sc], width: sc === s ? 3 : 1.5, dash: sc === s ? [] : [5, 4] })),
      { label: "Observé (carottes de glace puis Mauna Loa)", x: ANS.filter((a) => a <= 2025), y: ANS.filter((a) => a <= 2025).map((a) => co2(a, s)), color: "#000", width: 2, dash: [] },
    ]);
    const i2100 = ANS.length - 1;
    r2100.set(fixed(sel[i2100], 1), `${s}, fourchette ${fixed(bas[i2100], 1)} à ${fixed(haut[i2100], 1)} °C`);
    const moy = (xs: number[], ys: number[]) => { const v = ys.filter((_, i) => xs[i] >= 2011 && xs[i] <= 2020); return v.reduce((a, x) => a + x, 0) / v.length; };
    rObs.set(fixed(moy(HADCRUT.annees, HADCRUT.anomalie), 2), "GIEC : 1,09 [0,95 à 1,20] °C");
    rMod.set(fixed(moy(ANS, sel), 2));

    // onglet 2
    const cs = Array.from({ length: 101 }, (_, i) => 200 + i * 10);
    cF.setSeries([{ label: "F", x: cs, y: cs.map((c) => forcage(c)) }]);
    cF.setAnnotations({ vlines: [{ x: 2 * C0, label: "2 × C₀" }, { x: co2(2025, s), label: "2025" }] });
    const ts = Array.from({ length: 300 }, (_, i) => i + 1), F = ts.map(() => F2X);
    const planck = lambda({ vapeurGradient: false, albedo: false, nuages: false });
    const T2 = simuler(F, l), T1 = simuler(F, l, { gamma: 0 }), Tp = simuler(F, planck, opt);
    cE.setSeries([
      { label: "Avec océan profond", x: ts, y: T2, color: PALETTE[0], dash: [] },
      { label: "Surface seule (C = 8 W·an·m⁻²·K⁻¹)", x: ts, y: T1, color: PALETTE[1] },
      { label: "Planck seul, sans rétroactions", x: ts, y: Tp, color: PALETTE[6] },
    ]);
    cE.setAxes({ x: { label: "Années après le doublement", min: 0, max: 300 }, y: { label: "Réchauffement", unit: "°C", min: 0, max: Math.ceil((F2X / l) * 1.25) } });
    cE.setAnnotations({ hlines: [{ y: F2X / l, label: `équilibre ${fixed(F2X / l, 1)} °C` }] });
    rF.set(fixed(F2X, 2)); rL.set(fixed(l, 2)); rTeq.set(fixed(F2X / l, 2)); rTr.set(fixed((OCEAN.value ? T2 : T1)[69], 2), OCEAN.value ? `océan profond : C = ${CAPA.profond}, γ = ${CAPA.gamma}` : "sans océan profond");
  }
  update();
};
export default mount;

import type { ModuleMount } from "../../core/registry";
import { slider, group, readout, segmented, toggle, note, button, buttonRow } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fixed } from "../../core/format";
import { linspace } from "../../core/math";
import { isProjection, onProjectionChange } from "../../core/projection";
import { downloadSVGAsPNG } from "../../core/files";
import { SOLAR_CONSTANT, EARTH_ALBEDO, kelvinToCelsius, celsiusToKelvin } from "../../core/constants";
import { bilan, tEquilibre, tSurface, EPS_TERRE } from "./model";
import { createSchema } from "./schema";

/** Température moyenne mesurée à la surface de la Terre (≈ 15 °C). */
const T_MESUREE = 288;

const PRESETS = [
  { nom: "Terre sans atmosphère", albedo: EARTH_ALBEDO, eps: 0 },
  { nom: "Terre actuelle", albedo: EARTH_ALBEDO, eps: EPS_TERRE },
  { nom: "Terre englacée", albedo: 0.6, eps: EPS_TERRE },
];

// Pourquoi S/4 : la Terre intercepte un disque πR² mais répartit l'énergie sur sa sphère 4πR².
const SCHEMA_S4 = `<svg viewBox="0 0 320 130" width="100%" style="max-width:360px;display:block;margin:.4em 0" role="img" aria-label="Rayons solaires parallèles interceptés par le disque de la Terre (πR²), répartis sur toute la sphère (4πR²)">
  <g stroke="#7a5000" stroke-width="2" marker-end="url(#bt-pointe)">
    ${[25, 45, 65, 85, 105].map((y) => `<line x1="8" y1="${y}" x2="${y === 25 || y === 105 ? 300 : 170}" y2="${y}"/>`).join("")}
  </g>
  <defs><marker id="bt-pointe" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#7a5000"/></marker></defs>
  <ellipse cx="150" cy="65" rx="10" ry="40" fill="#f0b323" fill-opacity=".5" stroke="#16181d" stroke-dasharray="4 3"/>
  <circle cx="210" cy="65" r="40" fill="#9fb7d6" stroke="#16181d" stroke-width="1.5"/>
  <text x="150" y="122" text-anchor="middle" font-size="12" fill="#16181d">disque πR²</text>
  <text x="210" y="69" text-anchor="middle" font-size="12" fill="#16181d">sphère 4πR²</text>
  <text x="10" y="14" font-size="12" fill="#16181d">S = 1 361 W·m⁻²</text>
</svg>`;

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const sAlbedo = slider({ label: "Albédo α", min: 0, max: 1, step: 0.01, value: EARTH_ALBEDO, format: (v) => fixed(v, 2), onInput: update, help: "Fraction du rayonnement solaire renvoyée vers l'espace (nuages, glace, sol…)." });
  const sEps = slider({ label: "Effet de serre ε", min: 0, max: 1, step: 0.01, value: EPS_TERRE, format: (v) => fixed(v, 2), onInput: update, help: "Fraction de l'infrarouge émis par le sol absorbée par l'atmosphère." });
  const presetBtns = PRESETS.map((p) => button(p.nom, () => { sAlbedo.set(p.albedo); sEps.set(p.eps); update(); }));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anim = toggle({ label: "Animer les flux", value: !reduce, onChange: (on) => (on ? start() : stop()) });
  const abscisse = segmented<"eps" | "albedo">({ label: "Abscisse du graphique", options: [{ value: "eps", label: "Effet de serre ε" }, { value: "albedo", label: "Albédo α" }], value: "eps", onChange: () => update() });
  params.append(
    group("Réglages", sAlbedo.el, sEps.el),
    group("Préréglages", buttonRow(...presetBtns)),
    group("Affichage", anim.el, abscisse.el),
    note("Constante solaire", `S = 1 361 W·m⁻² (puissance reçue par m² perpendiculaire aux rayons, au sommet de l'atmosphère). Moyenne sur toute la Terre : S/4 ≈ 340 W·m⁻².${SCHEMA_S4}La Terre intercepte le rayonnement sur la surface d'un disque (πR²), mais la rotation le répartit sur toute la sphère (4πR²) : rapport πR²/4πR² = 1/4.`),
  );

  const rTeq = readout("Sans atmosphère", "K");
  const rTs = readout("Surface Tₛ", "K");
  const rTa = readout("Atmosphère Tₐ", "K");
  rTeq.el.querySelector(".readout-label")!.innerHTML = "Sans atmosphère T<sub>eq</sub>";
  view.append(h("div", { class: "readouts" }, rTeq.el, rTs.el, rTa.el));

  const schema = createSchema();
  view.append(h("div", { class: "panel" },
    h("div", { class: "chart-head" }, h("div", { class: "chart-title" }, "Flux d'énergie (moyenne globale, W·m⁻²)"),
      h("div", { class: "chart-tools" }, button("PNG", () => downloadSVGAsPNG(schema.el, "bilan-radiatif-flux"), "small", "Enregistrer l'image du schéma"))),
    schema.el,
    h("p", { class: "help" }, "Flèches pleines : rayonnement visible venu du Soleil. Flèches hachurées : rayonnement infrarouge. Épaisseur proportionnelle à la puissance.")));

  const tbody = h("tbody");
  view.append(h("div", { class: "panel" },
    h("div", { class: "chart-title" }, "Vérification des bilans (W·m⁻²)"),
    h("div", { class: "table-scroll" }, h("table", { class: "data-table" },
      h("thead", null, h("tr", null, h("th", { style: "text-align:left" }, "Système"), h("th", null, "Reçoit"), h("th", null, "Émet ou renvoie"), h("th", null, "Écart"), h("th", null, "État"))),
      tbody)),
    h("p", { class: "help" }, "À l'équilibre, chaque système émet autant de puissance qu'il en reçoit : sa température reste constante.")));

  const chart = new Chart(view, { x: { label: "Effet de serre ε", min: 0, max: 1 }, y: { label: "Température de surface", unit: "K", includeZero: false }, title: "Température de surface du modèle", exportName: "bilan-terre-temperature" });
  onCleanup(() => chart.destroy());

  view.append(note("Qu'est-ce qu'un modèle ?", `Un <strong>modèle</strong> est une représentation simplifiée de la réalité, faite pour comprendre et prévoir. Celui-ci suppose :
<ul><li>une seule couche d'atmosphère, de température uniforme ;</li>
<li>une atmosphère transparente au rayonnement visible (tout le solaire non réfléchi chauffe le sol) ;</li>
<li>aucun transfert par convection ni évaporation, pas de nuages explicites (ils sont inclus dans l'albédo) ;</li>
<li>des valeurs moyennes sur toute la Terre, jour et nuit, toutes saisons.</li></ul>
Un modèle se <strong>confronte aux mesures</strong> : sans effet de serre il donne ≈ 255 K (−18 °C), alors que la température moyenne mesurée est ≈ 288 K (15 °C). L'écart montre qu'il faut ajouter l'effet de serre ; la valeur de ε est ici <em>ajustée</em> pour retrouver 288 K, ce n'est pas une mesure.`));

  // le SVG est mis à l'échelle de sa largeur : on vise une taille de texte réelle (≈ 13 px, 17 px en projection)
  let fontPx = 0;
  const fitFont = () => {
    const width = schema.el.getBoundingClientRect().width || 840;
    const px = Math.round(Math.min(20, Math.max(15, ((isProjection() ? 17 : 13) * 840) / width)));
    if (px !== fontPx) { fontPx = px; schema.setFontSize(px); update(); }
  };
  const ro = new ResizeObserver(fitFont);
  ro.observe(schema.el);
  onCleanup(() => ro.disconnect());
  onCleanup(onProjectionChange(fitFont));

  function update() {
    const a = sAlbedo.value, e = sEps.value;
    const b = bilan(SOLAR_CONSTANT, a, e);
    rTeq.set(fixed(b.teq, 1), `${fixed(kelvinToCelsius(b.teq), 1)} °C`);
    rTs.set(fixed(b.ts, 1), `${fixed(kelvinToCelsius(b.ts), 1)} °C`);
    rTa.set(e > 0 ? fixed(b.ta, 1) : "—", e > 0 ? `${fixed(kelvinToCelsius(b.ta), 1)} °C` : "pas d'absorption");
    schema.update(b, e);
    tbody.replaceChildren(...b.equilibres.map((q) => {
      const ecart = q.entrees - q.sorties;
      return h("tr", null, h("td", { style: "text-align:left" }, q.nom), h("td", null, fixed(q.entrees, 1)), h("td", null, fixed(q.sorties, 1)), h("td", null, fixed(Math.abs(ecart) < 1e-9 ? 0 : ecart, 1)),
        h("td", { style: "white-space:nowrap" }, Math.abs(ecart) < 1e-9 ? "✓ équilibre" : "✗ déséquilibre"));
    }));

    const xs = linspace(0, 1, 101);
    const ref = [{ y: T_MESUREE, label: "Moyenne mesurée ≈ 288 K", dash: [6, 4] }, { y: celsiusToKelvin(0), label: "0 °C", dash: [2, 3] }];
    if (abscisse.value === "eps") {
      chart.setAxes({ x: { label: "Effet de serre ε" } });
      chart.setSeries([{ label: `Tₛ (α = ${fixed(a, 2)})`, x: xs, y: xs.map((x) => tSurface(SOLAR_CONSTANT, a, x)) }]);
      chart.setAnnotations({ hlines: [...ref, { y: b.teq, label: "T éq. sans atmosphère", dash: [10, 3, 2, 3] }], points: [{ x: e, y: b.ts }] });
    } else {
      chart.setAxes({ x: { label: "Albédo α" } });
      chart.setSeries([
        { label: `Tₛ (ε = ${fixed(e, 2)})`, x: xs, y: xs.map((x) => tSurface(SOLAR_CONSTANT, x, e)) },
        { label: "Sans atmosphère (ε = 0)", x: xs, y: xs.map((x) => tEquilibre(SOLAR_CONSTANT, x)), dash: [8, 4] },
      ]);
      chart.setAnnotations({ hlines: ref, points: [{ x: a, y: b.ts }] });
    }
  }

  let raf = 0;
  const loop = (now: number) => { schema.tick(now / 1000); raf = requestAnimationFrame(loop); };
  function start() { if (!raf) raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  onCleanup(stop);

  update();
  if (anim.value) start();
};
export default mount;

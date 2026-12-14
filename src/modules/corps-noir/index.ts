import type { ModuleMount } from "../../core/registry";
import { slider, group, readout, segmented, toggle, note, button, buttonRow } from "../../core/controls";
import { Chart, PALETTE, type Scales } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt } from "../../core/format";
import { linspace } from "../../core/math";
import { SUN_TEMPERATURE, kelvinToCelsius } from "../../core/constants";
import { planck, wienLambdaMax, stefanPower, domain, blackbodyRGB, wavelengthRGB, colorName, GLOW_THRESHOLD } from "./planck";

interface Preset { nom: string; T: number; info: string }
const PRESETS: Preset[] = [
  { nom: "Soleil", T: SUN_TEMPERATURE, info: "Température effective de la surface du Soleil : 5 772 K. Avec la valeur arrondie T ≈ 5 800 K, on trouve λ<sub>max</sub> ≈ 500 nm." },
  { nom: "Lampe à incandescence", T: 2800, info: "Filament de tungstène : 2 700 à 3 000 K. L'essentiel du rayonnement est infrarouge : la lampe chauffe plus qu'elle n'éclaire." },
  { nom: "Corps humain", T: 310, info: "Peau et corps ≈ 310 K (37 °C) : λ<sub>max</sub> ≈ 9,3 µm, dans l'infrarouge, que détectent les caméras thermiques." },
  { nom: "Terre", T: 288, info: "Température moyenne de la surface ≈ 288 K (15 °C) : λ<sub>max</sub> ≈ 10 µm, dans l'infrarouge." },
];
const MAX_PINNED = 2; // + le spectre actuel = 3 spectres superposés au plus
const N = 600;

interface Curve { T: number; nom?: string }

const fmtT = (T: number) => `${fmt(T, 4)} K`;
const fmtLambda = (l: number) => (l < 1e-6 ? `${fmt(l * 1e9, 3)} nm` : `${fmt(l * 1e6, 3)} µm`);
const describe = (c: Curve) => `T = ${fmtT(c.T)}${c.nom ? ` (${c.nom.toLowerCase()})` : ""}`;

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  let preset: Preset | null = PRESETS[0];
  let pinned: Curve[] = [];
  let k = 1e9; // facteur m → unité de l'axe des abscisses

  // --- réglages ---
  const temp = slider({
    label: "Température de surface", min: 200, max: 10000, value: SUN_TEMPERATURE, log: true, unit: "K",
    help: "Curseur logarithmique ; la valeur peut aussi être saisie au clavier.",
    onInput: () => { preset = null; update(); },
  });
  const presetInfo = h("p", { class: "help", html: "" });
  const presetBtns = PRESETS.map((p) => button(p.nom, () => { preset = p; temp.set(p.T); update(); }));
  params.append(group("Corps étudié", temp.el, h("div", { class: "control-label" }, "Préréglages"), buttonRow(...presetBtns), presetInfo));

  const addBtn = button("Mémoriser ce spectre", () => { pinned.push({ T: temp.value, nom: preset?.nom }); update(); }, "primary");
  const pinnedList = h("ul", { style: { listStyle: "none", padding: "0", margin: "0", display: "grid", gap: "0.4rem" } });
  params.append(group("Comparer", h("p", { class: "help" }, "Superposez jusqu'à 3 spectres : le spectre actuel et 2 spectres mémorisés."), addBtn, pinnedList));

  const scale = segmented({ label: "Axe des longueurs d'onde", options: [{ value: "lin", label: "Linéaire" }, { value: "log", label: "Logarithmique" }], value: "lin", onChange: update, help: "L'échelle logarithmique (100 nm à 100 µm) montre ensemble le Soleil et le corps humain." });
  const norm = toggle({ label: "Normaliser (maximum de chaque courbe = 1)", value: false, onChange: update, help: "Pour comparer les formes de spectres de températures très différentes." });
  params.append(group("Affichage", scale.el, norm.el));

  // --- visualisation ---
  const rT = readout("Température", "K");
  const rL = readout("λmax (loi de Wien)");
  const rP = readout("Puissance surfacique σT⁴", "W·m⁻²");
  const swatch = h("span", { "aria-hidden": "true", style: { width: "2.4rem", height: "2.4rem", borderRadius: "50%", border: "2px solid var(--border)", flex: "none" } });
  const swatchName = h("span", { style: { fontWeight: "700" } });
  const rC = h("div", { class: "readout", role: "status", "aria-live": "polite", style: { maxWidth: "20rem" } },
    h("span", { class: "readout-label" }, "Couleur perçue (approximative)"),
    h("span", { style: { display: "flex", alignItems: "center", gap: "0.6rem", marginTop: "0.2rem" } }, swatch, swatchName));
  view.append(h("div", { class: "readouts" }, rT.el, rL.el, rP.el, rC));

  const chart = new Chart(view, {
    x: { label: "Longueur d'onde λ", unit: "nm" },
    y: { label: "Luminance spectrale B(λ, T)", unit: "W·m⁻²·m⁻¹·sr⁻¹", min: 0 },
    title: "Spectre du corps noir (modèle de Planck)",
    exportName: "corps-noir",
    ariaLabel: "Spectre de Planck : luminance spectrale en fonction de la longueur d'onde, avec la bande du visible et le maximum donné par la loi de Wien",
    drawBefore: drawDomains,
  });
  onCleanup(() => chart.destroy());

  view.append(
    note("La couleur d'une étoile renseigne sur sa température",
      "Plus une étoile est chaude, plus λ<sub>max</sub> est petite et plus sa couleur tire vers le bleu : Bételgeuse (≈ 3 600 K) paraît orangée, " +
      "le Soleil (5 772 K) blanc-jaune, Sirius (≈ 9 900 K) blanc bleuté. En repérant λ<sub>max</sub> sur le spectre d'une étoile, " +
      "la loi de Wien donne sa température de surface : T = b / λ<sub>max</sub>, avec b = 2,898 × 10<sup>−3</sup> m·K.", "explication"),
    note("Modèle, pas mesure",
      "Les courbes sont <strong>calculées</strong> avec la loi de Planck pour un corps noir idéal. Le Soleil, un filament, la peau ou le sol " +
      "n'en sont que des approximations. La pastille indique une teinte approchée (calcul colorimétrique CIE 1931), pas la luminosité : " +
      "sous ≈ 800 K, un corps chaud n'émet pas assez de lumière visible pour briller dans le noir."));

  function drawDomains(ctx: CanvasRenderingContext2D, s: Scales) {
    const { left, top, width, height } = s.plot;
    const px = (nm: number) => s.x(nm * 1e-9 * k);
    const a = px(400), b = px(800);
    const g = ctx.createLinearGradient(a, 0, b, 0);
    for (let nm = 400; nm <= 800; nm += 20) {
      const [r, gg, bb] = wavelengthRGB(nm);
      g.addColorStop((px(nm) - a) / (b - a), `rgba(${r},${gg},${bb},0.25)`);
    }
    ctx.fillStyle = g; ctx.fillRect(a, top, b - a, height);
    const fg = getComputedStyle(chart.el).getPropertyValue("--fg").trim() || "#111";
    ctx.strokeStyle = fg; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
    for (const x of [a, b]) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + height); ctx.stroke(); }
    ctx.setLineDash([]); ctx.fillStyle = fg; ctx.textBaseline = "top";
    const y = top + 4; // en haut : les axes réservent ≈ 12 % de marge au-dessus du maximum des courbes
    // étiquette centrée si elle tient, sinon le mot court (UV/IR) ou, pour le visible, à côté de la bande
    const label = (from: number, to: number, long: string, short: string) => {
      const lo = Math.max(from, left), hi = Math.min(to, left + width), w = hi - lo;
      const text = ctx.measureText(long).width + 8 < w ? long : ctx.measureText(short).width + 8 < w ? short : "";
      if (text) { ctx.textAlign = "center"; ctx.fillText(text, (lo + hi) / 2, y); }
    };
    label(left, a, "ultraviolet", "UV");
    label(b, left + width, "infrarouge", "IR");
    if (ctx.measureText("visible").width + 8 < b - a) { ctx.textAlign = "center"; ctx.fillText("visible", (a + b) / 2, y); }
    else { ctx.textAlign = "left"; ctx.fillText("◂ visible", b + 3, y + s.font * 1.3); }
  }

  function update() {
    const T = temp.value;
    const curves: Curve[] = [{ T, nom: preset?.nom }, ...pinned];
    const log = scale.value === "log";
    const lo = log ? 1e-7 : 0;
    const hi = log ? 1e-4 : Math.max(1e-6, ...curves.map((c) => 4.5 * wienLambdaMax(c.T)));
    const unit = log || hi > 3e-6 ? "µm" : "nm";
    k = unit === "µm" ? 1e6 : 1e9;
    const lambdas = log ? linspace(-7, -4, N).map((e) => 10 ** e) : linspace(hi / N, hi, N);
    const xs = lambdas.map((l) => l * k);
    const peaks = curves.map((c) => planck(wienLambdaMax(c.T), c.T));
    const scaleOf = (i: number) => (norm.value ? peaks[i] : 1);

    chart.setAxes({
      x: { unit, log, min: lo * k, max: hi * k },
      y: norm.value ? { label: "Luminance spectrale relative", unit: undefined, max: 1.12 } : { label: "Luminance spectrale B(λ, T)", unit: "W·m⁻²·m⁻¹·sr⁻¹", max: 1.15 * Math.max(...peaks) },
    });
    chart.setSeries(curves.map((c, i) => ({
      label: `${i === 0 ? "Actuel" : "Mémorisé"} : ${describe(c)}, λmax = ${fmtLambda(wienLambdaMax(c.T))}`,
      x: xs,
      y: lambdas.map((l) => planck(l, c.T) / scaleOf(i)),
    })));
    chart.setAnnotations({
      vlines: curves.map((c, i) => ({ x: wienLambdaMax(c.T) * k, color: PALETTE[i] })),
      points: curves.map((c, i) => ({ x: wienLambdaMax(c.T) * k, y: peaks[i] / scaleOf(i), color: PALETTE[i], label: i === 0 ? `λmax = ${fmtLambda(wienLambdaMax(c.T))}` : undefined })),
    });

    const lm = wienLambdaMax(T);
    rT.set(fmt(T, 4), `soit ${fmt(Math.round(kelvinToCelsius(T)), 6)} °C${preset ? ` · ${preset.nom}` : ""}`);
    rL.set(fmtLambda(lm), `domaine : ${domain(lm)}`);
    rP.set(fmt(stefanPower(T), 3));
    swatch.style.background = T < GLOW_THRESHOLD ? "#000" : `rgb(${blackbodyRGB(T).join(",")})`;
    swatchName.textContent = colorName(T);
    presetInfo.innerHTML = preset?.info ?? "";

    const full = pinned.length >= MAX_PINNED;
    addBtn.disabled = full;
    addBtn.title = full ? "3 spectres au plus : retirez un spectre mémorisé" : "";
    pinnedList.replaceChildren(...pinned.map((c, i) => h("li", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" } },
      h("span", null, `${describe(c)} · λmax = ${fmtLambda(wienLambdaMax(c.T))}`),
      h("button", { type: "button", class: "btn btn-small", "aria-label": `Retirer le spectre ${describe(c)}`, onclick: () => { pinned = pinned.filter((_, j) => j !== i); update(); } }, "Retirer"))));
  }
  update();
};
export default mount;

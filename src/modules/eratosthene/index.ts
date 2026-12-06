import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, numberInput, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { createRng, std, linspace } from "../../core/math";
import { EARTH_RADIUS_KM } from "../../core/constants";
import { onProjectionChange } from "../../core/projection";
import {
  circonference, rayon, angleGnomon, horizon, horizonExact, haversine, longueurLigneCarte, loiDesSinus, chaine, erreurChaine,
  STADES, VILLES, CIRCONFERENCE_SPHERE_KM, type Projection,
} from "./model";
import { figureEratosthene, figureHorizon, carte, figureTriangle } from "./vues";
import "./eratosthene.css";

const HAUTEURS = [
  { nom: "Élève (yeux à 1,7 m)", h: 1.7 },
  { nom: "Phare (50 m)", h: 50 },
  { nom: "Tour Eiffel (330 m)", h: 330 },
  { nom: "Mont Blanc (4 806 m)", h: 4806 },
  { nom: "Avion de ligne (11 km)", h: 11_000 },
];
const pct = (x: number) => `${x >= 0 ? "+" : "−"}${fixed(Math.abs(100 * x), 1)} %`;

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  // ---------- 1. Ératosthène ----------
  const mode = segmented<"angle" | "gnomon">({ label: "Mesure à Alexandrie", value: "angle", options: [{ value: "angle", label: "Angle mesuré" }, { value: "gnomon", label: "Gnomon et ombre" }], onChange: update });
  const ALPHA = slider({ label: "Angle des rayons avec la verticale α", min: 1, max: 30, step: 0.1, value: 7.2, unit: "°", format: (v) => fixed(v, 1), onInput: update });
  const GNOMON = numberInput({ label: "Hauteur du gnomon", value: 1, min: 0.01, unit: "m", onChange: update });
  const OMBRE = numberInput({ label: "Longueur de l'ombre", value: 0.126, min: 0.001, unit: "m", onChange: update, digits: 3 });
  const unite = segmented<"stades" | "km">({ label: "Distance Syène – Alexandrie en", value: "stades", options: [{ value: "stades", label: "stades" }, { value: "km", label: "km (mes mesures)" }], onChange: (u) => { DIST.set(u === "km" ? 787.5 : 5000); update(); } });
  const DIST = numberInput({ label: "Distance", value: 5000, min: 1, onChange: update });
  const stade = segmented<"egyptien" | "attique">({ label: "Longueur du stade", value: "egyptien", options: [{ value: "egyptien", label: "157,5 m" }, { value: "attique", label: "185 m" }], onChange: update });
  const gEra = group("Expérience d'Ératosthène", mode.el, ALPHA.el, GNOMON.el, OMBRE.el, unite.el, DIST.el, stade.el);

  // ---------- 2. Horizon ----------
  const HAUT = slider({ label: "Hauteur des yeux h", min: 0.5, max: 12_000, log: true, value: 1.7, unit: "m", format: (v) => fmt(v, 3), onInput: update });
  const gHor = group("Horizon", HAUT.el, buttonRow(...HAUTEURS.map((x) => button(x.nom, () => { HAUT.set(x.h); update(); }))));

  // ---------- 3. Carte ----------
  const opts = VILLES.map((v, i) => ({ value: String(i), label: v.nom }));
  const VA = select<string>({ label: "Départ", value: "0", options: opts, onChange: update });
  const VB = select<string>({ label: "Arrivée", value: "1", options: opts, onChange: update });
  const proj = segmented<Projection>({ label: "Projection de la carte", value: "equirect", options: [{ value: "equirect", label: "Équirectangulaire" }, { value: "mercator", label: "Mercator" }], onChange: update });
  const gCarte = group("Plus court chemin", VA.el, VB.el, proj.el);

  // ---------- 4. Triangulation ----------
  const BASE = slider({ label: "Base mesurée c = AB", min: 100, max: 20_000, step: 1, value: 11_842, unit: "m", format: (v) => fixed(v, 0), onInput: update });
  const A1 = slider({ label: "Angle en A (α)", min: 5, max: 150, step: 0.1, value: 62, unit: "°", format: (v) => fixed(v, 1), onInput: update });
  const B1 = slider({ label: "Angle en B (β)", min: 5, max: 150, step: 0.1, value: 55, unit: "°", format: (v) => fixed(v, 1), onInput: update });
  const NTRI = slider({ label: "Triangles dans la chaîne", min: 1, max: 150, step: 1, value: 90, format: (v) => fixed(v, 0), onInput: update });
  const SIGMA = slider({ label: "Précision des angles (écart-type)", min: 0.5, max: 30, step: 0.5, value: 2, unit: "″", format: (v) => fixed(v, 1), onInput: update, help: "1″ (seconde d'arc) = 1/3 600 de degré." });
  const gTri = group("Triangulation", BASE.el, A1.el, B1.el, NTRI.el, SIGMA.el);

  params.append(gEra, gHor, gCarte, gTri);
  const groupes = [gEra, gHor, gCarte, gTri];
  let onglet = 0;
  const montrer = () => groupes.forEach((g, i) => { g.hidden = i !== onglet; });

  const [tEra, tHor, tCarte, tTri] = tabs(view, ["Ératosthène", "Horizon", "Plus court chemin", "Triangulation"], (i) => { onglet = i; montrer(); update(); });

  // vue 1
  const rAlpha = readout("Angle α", "°"), rD = readout("Distance d", "km"), rC = readout("Circonférence C = d × 360/α", "km"), rR = readout("Rayon R = C/2π", "km");
  const boxEra = h("div", { class: "panel" });
  tEra.append(h("div", { class: "readouts" }, rAlpha.el, rD.el, rC.el, rR.el), boxEra,
    note("Le raisonnement d'Ératosthène (IIIᵉ siècle av. J.-C.)",
      "Le jour du solstice d'été, à midi, le Soleil éclaire le fond d'un puits à Syène (aujourd'hui Assouan) : il y est au zénith. Au même moment, à Alexandrie, plus au nord, un gnomon (bâton vertical) porte une ombre : les rayons font un angle α ≈ 7,2° avec la verticale, soit 1/50 de tour. " +
      "Les rayons du Soleil étant parallèles, cet angle est aussi l'angle au centre de la Terre entre les deux villes. L'arc Syène – Alexandrie (≈ 5 000 stades) vaut donc 1/50 de la circonférence."),
    note("Hypothèses et limites",
      "Soleil assez lointain pour que ses rayons soient parallèles ; Terre sphérique ; Syène et Alexandrie sur le même méridien (en réalité Syène est environ 3° plus à l'est) ; distance estimée d'après des temps de trajet. " +
      "La longueur du stade utilisé est discutée par les historiens : selon la valeur retenue, le résultat est très proche de la réalité ou trop grand d'environ 15 %.", "warning"));

  // vue 2
  const rH = readout("Hauteur h", "m"), rDh = readout("Distance à l'horizon √(2Rh)", "km"), rDe = readout("Formule exacte √(2Rh + h²)", "km");
  const boxHor = h("div", { class: "panel" });
  tHor.append(h("div", { class: "readouts" }, rH.el, rDh.el, rDe.el), boxHor,
    note("D'où vient la formule ?", "La ligne de visée vers l'horizon est tangente à la Terre, donc perpendiculaire au rayon au point de tangence. Théorème de Pythagore : (R + h)² = R² + d², soit d² = 2Rh + h² ≈ 2Rh car h est très petit devant R."),
    note("Limite", "La réfraction atmosphérique courbe légèrement les rayons lumineux : on voit en pratique un peu plus loin (environ 8 % de plus). Le relief et les obstacles ne sont pas pris en compte.", "warning"));

  // vue 3
  const rOrtho = readout("Plus court chemin (grand cercle)", "km"), rLigne = readout("Ligne droite sur la carte", "km"), rEcart = readout("Allongement");
  const boxCarte = h("div", { class: "panel era-carte-box" });
  tCarte.append(h("div", { class: "readouts" }, rOrtho.el, rLigne.el, rEcart.el), boxCarte,
    h("p", { class: "help" }, "Trait plein bleu : plus court chemin sur la sphère (arc de grand cercle). Pointillés rouges : ligne droite tracée sur la carte, plus longue en réalité."),
    note("Pourquoi le plus court chemin paraît-il courbe ?",
      "Le plus court chemin entre deux points d'une sphère est l'arc du grand cercle qui les relie (cercle centré sur le centre de la Terre). Une carte plane déforme forcément la sphère : sur la carte, ce chemin apparaît courbé vers le pôle. C'est la route que suivent à peu près les avions long-courriers. " +
      "Distance orthodromique : d = R × angle au centre (en radians), calculée ici par la formule de haversine avec R = 6 371 km."));

  // vue 4
  const rGamma = readout("Angle en C (γ = 180° − α − β)", "°"), rAC = readout("AC = b = c·sin β / sin γ", "m"), rBC = readout("BC = a = c·sin α / sin γ", "m");
  const boxTri = h("div", { class: "panel" });
  const rErr = readout("Erreur relative typique sur la chaîne"), rErrMC = readout("Contrôle par simulation (500 chaînes)");
  const chartErr = new Chart(h("div"), {
    x: { label: "Nombre de triangles n", min: 0 }, y: { label: "Erreur relative (1 écart-type)", unit: "ppm", min: 0 },
    title: "Propagation des erreurs de mesure des angles le long de la chaîne", exportName: "eratosthene-chaine", height: 280,
  });
  tTri.append(h("div", { class: "readouts" }, rGamma.el, rAC.el, rBC.el), boxTri,
    note("Principe de la triangulation", "On mesure une seule longueur au sol, la base, avec une grande précision. On vise ensuite un point éloigné C depuis A et depuis B. La loi des sinus (a / sin α = b / sin β = c / sin γ) donne les deux autres côtés, qui servent de base au triangle suivant : de proche en proche, on calcule des distances de centaines de kilomètres sans les arpenter."),
    h("h3", null, "Une chaîne de triangles (schématique, triangles équilatéraux)"),
    h("div", { class: "readouts" }, rErr.el, rErrMC.el), chartErr.el,
    note("Delambre et Méchain (1792 – 1798)",
      "Pour définir le mètre comme la dix-millionième partie du quart du méridien terrestre, Jean-Baptiste Delambre (de Dunkerque à Rodez) et Pierre Méchain (de Rodez à Barcelone) mesurent par triangulation l'arc de méridien Dunkerque – Barcelone, environ 9,7° de latitude et 1 075 km. " +
      "Les angles sont mesurés au cercle répétiteur de Borda ; deux bases sont mesurées au sol, près de Melun et de Perpignan, la seconde servant de contrôle. Le mètre étalon en platine est déposé aux Archives en 1799."));


  function update() {
    if (onglet === 0) {
      const alpha = mode.value === "angle" ? ALPHA.value : angleGnomon(GNOMON.value, OMBRE.value);
      ALPHA.el.hidden = mode.value !== "angle";
      GNOMON.el.hidden = OMBRE.el.hidden = mode.value !== "gnomon";
      stade.el.hidden = unite.value !== "stades";
      const dKm = unite.value === "stades" ? (DIST.value * STADES[stade.value]) / 1000 : DIST.value;
      const C = circonference(dKm, alpha);
      rAlpha.set(fmt(alpha, 3), mode.value === "gnomon" ? "tan α = ombre / hauteur" : undefined);
      rD.set(fmt(dKm, 4), unite.value === "stades" ? `${fmt(DIST.value, 4)} stades de ${fmt(STADES[stade.value], 4)} m` : undefined);
      rC.set(fmt(C, 4), `${pct(C / CIRCONFERENCE_SPHERE_KM - 1)} par rapport à 40 030 km`);
      rR.set(fmt(rayon(C), 4), `${pct(rayon(C) / EARTH_RADIUS_KM - 1)} par rapport à 6 371 km`);
      boxEra.replaceChildren(figureEratosthene(alpha));
    } else if (onglet === 1) {
      const hm = HAUT.value, R = EARTH_RADIUS_KM * 1000;
      const d = horizon(R, hm) / 1000;
      rH.set(fmt(hm, 4)); rDh.set(fmt(d, 4)); rDe.set(fmt(horizonExact(R, hm) / 1000, 4));
      boxHor.replaceChildren(figureHorizon(hm, d));
    } else if (onglet === 2) {
      const a = VILLES[Number(VA.value)], b = VILLES[Number(VB.value)];
      const d = haversine(a, b), L = a === b ? 0 : longueurLigneCarte(a, b, proj.value);
      rOrtho.set(fmt(d, 4)); rLigne.set(fmt(L, 4)); rEcart.set(d > 0 ? pct(L / d - 1) : "—", "trajet de la ligne droite / plus court chemin");
      boxCarte.replaceChildren(carte(a, b, VILLES, proj.value));
    } else {
      const c = BASE.value, al = A1.value, be = B1.value;
      if (al + be >= 179) { rGamma.set("—", "α + β doit rester inférieur à 180°"); rAC.set("—"); rBC.set("—"); boxTri.replaceChildren(); }
      else {
        const t = loiDesSinus(c, al, be);
        rGamma.set(fmt(t.gamma, 3)); rAC.set(fmt(t.b, 5)); rBC.set(fmt(t.a, 5));
        boxTri.replaceChildren(figureTriangle(c, al, be, t.a, t.b));
      }
      const n = NTRI.value, sigma = SIGMA.value / 3600;
      const e = erreurChaine(n, sigma);
      const rng = createRng(2026); // même tirage à chaque mise à jour : le contrôle ne doit pas sautiller
      const mc = std(Array.from({ length: 500 }, () => chaine(1, n, () => rng.normal(0, sigma)) - 1));
      rErr.set(`${fmt(e * 1e6, 3)} ppm`, `σ·√(2n/3) ; sur 1 000 km : ± ${fmt(e * 1e6, 3)} m`);
      rErrMC.set(`${fmt(mc * 1e6, 3)} ppm`, "écart-type de 500 chaînes simulées");
      const ns = linspace(0, 150, 151);
      chartErr.setSeries([{ label: "Formule σ·√(2n/3)", x: ns, y: ns.map((k) => erreurChaine(k, sigma) * 1e6) }]);
      chartErr.setAnnotations({ points: [{ x: n, y: mc * 1e6, label: "simulation" }], vlines: [{ x: n, label: `n = ${n}` }] });
    }
  }

  montrer();
  onCleanup(onProjectionChange(update));
  onCleanup(() => chartErr.destroy());
  update();
};
export default mount;

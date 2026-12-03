// Schéma SVG des flux du modèle à une couche : épaisseur des flèches proportionnelle à la puissance,
// valeur écrite sur chaque flèche, tirets animés le long des flèches pour figurer le transport d'énergie.
import { svg, newId } from "../../core/dom";
import { fixed } from "../../core/format";
import { kelvinToCelsius } from "../../core/constants";
import type { Bilan } from "./model";

const W = 840, HT = 500;
/** px par W·m⁻² : le flux maximal possible (σT_s⁴ = 680 W·m⁻² pour α = 0 et ε = 1) fait 68 px. */
const K = 0.1;
// couleurs écrites en dur (et non en variables CSS) pour que l'export PNG les conserve
const SOLAIRE = "#F0B323", SOLAIRE_BORD = "#7a5000", IR = "#C85000", IR_BORD = "#6b2b00", TEXTE = "#16181d";

type Cle = "incident" | "reflechi" | "absorbeSol" | "irSol" | "irTransmis" | "irAbsorbe" | "atmVersEspace" | "atmVersSol";

interface Fleche {
  cle: Cle;
  kind: "sol" | "ir";
  x1: number; y1: number; x2: number; y2: number;
  tete: boolean;
  noms: string[];
  /** Position de l'étiquette : à droite ou à gauche de la flèche (décalée de sa demi-épaisseur), ou fixe. */
  label: { side: "droite" | "gauche" | "fixe"; x: number; y: number };
}

const FLECHES: Fleche[] = [
  { cle: "incident", kind: "sol", x1: 170, y1: 8, x2: 170, y2: 150, tete: false, noms: ["Solaire incident (S/4)"], label: { side: "droite", x: 170, y: 52 } },
  { cle: "reflechi", kind: "sol", x1: 158, y1: 150, x2: 62, y2: 16, tete: true, noms: ["Réfléchi"], label: { side: "fixe", x: 8, y: 112 } },
  { cle: "absorbeSol", kind: "sol", x1: 170, y1: 150, x2: 170, y2: 430, tete: true, noms: ["Absorbé", "par le sol"], label: { side: "droite", x: 170, y: 322 } },
  { cle: "irSol", kind: "ir", x1: 430, y1: 430, x2: 430, y2: 300, tete: false, noms: ["IR émis par le sol"], label: { side: "droite", x: 430, y: 402 } },
  { cle: "irTransmis", kind: "ir", x1: 430, y1: 300, x2: 430, y2: 8, tete: true, noms: ["IR transmis", "vers l'espace"], label: { side: "gauche", x: 430, y: 92 } },
  { cle: "irAbsorbe", kind: "ir", x1: 440, y1: 300, x2: 528, y2: 236, tete: true, noms: ["IR absorbé", "par l'atmosphère"], label: { side: "fixe", x: 545, y: 276 } },
  { cle: "atmVersEspace", kind: "ir", x1: 640, y1: 200, x2: 640, y2: 8, tete: true, noms: ["Réémis vers", "l'espace"], label: { side: "droite", x: 640, y: 92 } },
  { cle: "atmVersSol", kind: "ir", x1: 770, y1: 260, x2: 770, y2: 430, tete: true, noms: ["Réémis vers", "le sol"], label: { side: "gauche", x: 770, y: 342 } },
];

/** Polygone d'une flèche droite de (x1,y1) à (x2,y2), d'épaisseur w, avec ou sans pointe. */
function arrowPoints(f: Fleche, w: number): string {
  const dx = f.x2 - f.x1, dy = f.y2 - f.y1, L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const head = f.tete ? Math.min(L * 0.4, Math.max(14, w * 0.8)) : 0;
  const hw = w / 2, hh = f.tete ? hw + 8 : hw;
  const bx = f.x2 - ux * head, by = f.y2 - uy * head;
  const p = (x: number, y: number, s: number) => `${(x + nx * s).toFixed(1)},${(y + ny * s).toFixed(1)}`;
  return f.tete
    ? [p(f.x1, f.y1, hw), p(bx, by, hw), p(bx, by, hh), `${f.x2},${f.y2}`, p(bx, by, -hh), p(bx, by, -hw), p(f.x1, f.y1, -hw)].join(" ")
    : [p(f.x1, f.y1, hw), p(f.x2, f.y2, hw), p(f.x2, f.y2, -hw), p(f.x1, f.y1, -hw)].join(" ");
}

export interface Schema {
  el: SVGSVGElement;
  update(b: Bilan, eps: number): void;
  /** Avance l'animation des tirets (t en secondes). */
  tick(t: number): void;
  setFontSize(px: number): void;
}

export function createSchema(): Schema {
  const hatch = newId("ir-hachures");
  const root = svg("svg", { viewBox: `0 0 ${W} ${HT}`, width: "100%", role: "img", "aria-labelledby": newId("schema"), style: "display:block;max-height:70vh", "font-family": "system-ui, sans-serif" });
  const title = svg("title", { id: root.getAttribute("aria-labelledby")! });
  root.append(title);
  // infrarouge : hachures en plus de la couleur pour ne pas porter l'information par la couleur seule
  root.append(svg("defs", {}, svg("pattern", { id: hatch, patternUnits: "userSpaceOnUse", width: 9, height: 9, patternTransform: "rotate(45)" },
    svg("rect", { width: 9, height: 9, fill: IR }), svg("rect", { width: 3, height: 9, fill: "#ffffff", "fill-opacity": 0.35 }))));
  root.append(
    svg("rect", { x: 0, y: 0, width: W, height: 200, fill: "#eef2f8" }),
    svg("text", { x: 8, y: 188, fill: TEXTE, "font-weight": 600 }, "Espace"),
  );
  const atm = svg("rect", { x: 0, y: 200, width: W, height: 60, fill: "#9fb7d6", stroke: "#4a6b94", "stroke-dasharray": "6 4" });
  const atmTxt1 = svg("text", { x: 200, y: 224, fill: TEXTE, "font-weight": 600 });
  const atmTxt2 = svg("text", { x: 200, y: 248, fill: TEXTE });
  const solTxt = svg("text", { x: 195, y: 486, fill: TEXTE });
  root.append(atm, atmTxt1, atmTxt2,
    svg("rect", { x: 0, y: 430, width: W, height: HT - 430, fill: "#d8c7a0", stroke: "#6b5a33" }),
    svg("text", { x: 195, y: 462, fill: TEXTE, "font-weight": 600 }, "Sol (océans, continents)"), solTxt);

  const items = FLECHES.map((f) => {
    const poly = svg("polygon", { fill: f.kind === "sol" ? SOLAIRE : `url(#${hatch})`, stroke: f.kind === "sol" ? SOLAIRE_BORD : IR_BORD, "stroke-width": 1.5, "stroke-linejoin": "round" });
    const flow = svg("line", { x1: f.x1, y1: f.y1, x2: f.x2, y2: f.y2, stroke: "#ffffff", "stroke-opacity": 0.8, "stroke-linecap": "round", "stroke-dasharray": "4 16" });
    const text = svg("text", { fill: TEXTE, stroke: "#ffffff", "stroke-width": 4, "paint-order": "stroke", "stroke-linejoin": "round" });
    root.append(poly, flow);
    return { f, poly, flow, text };
  });
  // étiquettes au-dessus de toutes les flèches
  for (const it of items) root.append(it.text);

  let lineH = 19;
  const placeLabel = (it: (typeof items)[number], w: number, valeur: string) => {
    const { label } = it.f;
    const x = label.side === "droite" ? label.x + w / 2 + 8 : label.side === "gauche" ? label.x - w / 2 - 8 : label.x;
    it.text.setAttribute("text-anchor", label.side === "gauche" ? "end" : "start");
    it.text.replaceChildren(...[...it.f.noms, valeur].map((s, i) =>
      svg("tspan", { x, y: label.y + i * lineH, "font-weight": i === it.f.noms.length ? 700 : 400 }, s)));
  };

  return {
    el: root,
    update(b, eps) {
      for (const it of items) {
        const v = b[it.f.cle];
        const w = Math.max(1, v * K);
        it.poly.setAttribute("points", arrowPoints(it.f, w));
        it.poly.setAttribute("opacity", v < 0.05 ? "0.35" : "1");
        it.flow.setAttribute("stroke-width", String(Math.min(3, w / 3)));
        it.flow.style.display = w > 4 ? "" : "none";
        placeLabel(it, w, `${fixed(v, 0)} W·m⁻²`);
      }
      atm.setAttribute("fill-opacity", String(0.12 + 0.6 * eps));
      if (eps > 0) {
        atmTxt1.textContent = `Atmosphère (ε = ${fixed(eps, 2)})`;
        atmTxt2.textContent = `Tₐ = ${fixed(b.ta, 0)} K (${fixed(kelvinToCelsius(b.ta), 0)} °C)`;
      } else {
        atmTxt1.textContent = "Atmosphère transparente";
        atmTxt2.textContent = "(ε = 0 : pas d'effet de serre)";
      }
      solTxt.textContent = `Tₛ = ${fixed(b.ts, 0)} K (${fixed(kelvinToCelsius(b.ts), 0)} °C)`;
      title.textContent = `Schéma des flux : solaire incident ${fixed(b.incident, 0)}, réfléchi ${fixed(b.reflechi, 0)}, absorbé par le sol ${fixed(b.absorbeSol, 0)}, infrarouge émis par le sol ${fixed(b.irSol, 0)}, absorbé par l'atmosphère ${fixed(b.irAbsorbe, 0)}, réémis vers le sol et vers l'espace ${fixed(b.atmVersSol, 0)} W par m² chacun.`;
    },
    tick(t) {
      for (const it of items) it.flow.setAttribute("stroke-dashoffset", String(-t * 40));
    },
    setFontSize(px) {
      lineH = Math.round(px * 1.2);
      root.setAttribute("font-size", String(px));
    },
  };
}

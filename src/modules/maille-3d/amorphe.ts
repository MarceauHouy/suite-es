// Onglet « Cristal ou amorphe ? » : schéma 2D quartz (ordonné) contre verre de silice (désordonné).
import { h, svg, newId } from "../../core/dom";
import { button, buttonRow, note } from "../../core/controls";
import { createRng, randomSeed } from "../../core/math";
import { downloadSVGAsPNG } from "../../core/files";
import { nidAbeilles, verre, type Reseau } from "./reseau";

const COLS = 16, ROWS = 12;
// même fenêtre de cadrage pour les deux schémas (unité : longueur d'une liaison Si–Si)
const X0 = 1.2, Y0 = 1.4, L = 10.6, H = 10.6;

function dessin(r: Reseau, titre: string): SVGSVGElement {
  const clip = newId("m3clip");
  const g = svg("g", { "clip-path": `url(#${clip})` });
  for (const [a, b] of r.liaisons) {
    const p = r.si[a], q = r.si[b];
    g.append(svg("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: "#4d5562", "stroke-width": 0.07 }));
  }
  for (const [a, b] of r.liaisons) {
    const p = r.si[a], q = r.si[b];
    g.append(svg("circle", { cx: (p.x + q.x) / 2, cy: (p.y + q.y) / 2, r: 0.2, fill: "#f2b8ae", stroke: "#8f2d1f", "stroke-width": 0.05 }));
  }
  for (const p of r.si) g.append(svg("circle", { cx: p.x, cy: p.y, r: 0.13, fill: "#16181d" }));
  return svg("svg", { viewBox: `${X0} ${Y0} ${L} ${H}`, role: "img", "aria-label": titre, class: "m3-reseau" },
    svg("defs", {}, svg("clipPath", { id: clip }, svg("rect", { x: X0, y: Y0, width: L, height: H }))),
    svg("rect", { x: X0, y: Y0, width: L, height: H, fill: "#ffffff" }), g);
}

export function montrerAmorphe(parent: HTMLElement): void {
  const titreC = "Cristal de quartz (schéma plan) : anneaux réguliers de 6 Si";
  const titreV = "Verre de silice (schéma plan) : anneaux irréguliers de 5, 6 ou 7 Si";
  const cadreC = h("div", { class: "m3-fig-svg" }, dessin(nidAbeilles(COLS, ROWS), titreC));
  const cadreV = h("div", { class: "m3-fig-svg" });
  const tirer = () => cadreV.replaceChildren(dessin(verre(COLS, ROWS, createRng(randomSeed())), titreV));
  tirer();
  const png = (cadre: HTMLElement, nom: string) => () => downloadSVGAsPNG(cadre.querySelector("svg")!, nom);

  const legende = h("p", { class: "m3-legende" },
    h("span", null, h("span", { class: "m3-pastille m3-si", "aria-hidden": "true" }), " Si : petit disque noir"),
    h("span", null, h("span", { class: "m3-pastille m3-o", "aria-hidden": "true" }), " O : grand disque clair cerclé (un O relie deux Si)"));

  parent.append(
    legende,
    h("div", { class: "m3-figs" },
      h("figure", { class: "panel m3-fig" }, h("h3", null, "Cristal : quartz"), cadreC,
        h("figcaption", null, "Le même motif se répète à l'identique dans tout le solide : il y a un ", h("strong", null, "ordre à grande distance"), ". On peut le décrire par une maille."),
        buttonRow(button("PNG", png(cadreC, "quartz-schema"), "small"))),
      h("figure", { class: "panel m3-fig" }, h("h3", null, "Solide amorphe : verre de silice"), cadreV,
        h("figcaption", null, "Chaque Si reste lié à 3 O (", h("strong", null, "ordre local"), " conservé), mais les anneaux comptent 5, 6 ou 7 Si : ", h("strong", null, "aucun ordre à grande distance"), ", pas de maille."),
        buttonRow(button("Nouveau tirage", tirer, "small"), button("PNG", png(cadreV, "verre-silice-schema"), "small")))),
    note("Modèle", "Schéma plan de Zachariasen (1932) : dans la réalité, chaque Si est au centre d'un tétraèdre SiO<sub>4</sub> et le réseau est en trois dimensions. Le verre est obtenu en refroidissant rapidement de la silice fondue : les atomes n'ont pas le temps de s'ordonner."),
  );
}

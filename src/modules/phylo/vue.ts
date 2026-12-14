// Dessin d'un cladogramme (SVG) avec les innovations sur les branches.
import { svg } from "../../core/dom";
import { isProjection } from "../../core/projection";
import { cle, placerCaracteres, type Arbre, type Matrice } from "./model";

const INK = "#1b1b1b", BLUE = "#0b5cad", RED = "#c0392b", GREEN = "#1e7a3c";

/** Légende en HTML sous l'arbre : dans le SVG, elle était coupée à droite (et illisible en projection). */
export const LEGENDE_ARBRE = "Nombres verts : caractères acquis sur la branche (innovations) ; −n en rouge : retour à l'état ancestral.";

export function cladogramme(m: Matrice, ingroupe: Arbre, opts: { surligne?: Arbre | null; fossile?: number | null } = {}): SVGSVGElement {
  const fs = isProjection() ? 17 : 13;
  const places = placerCaracteres(m, ingroupe);
  const ordre: number[] = [m.externe];
  const parcours = (a: Arbre) => { if (typeof a === "number") ordre.push(a); else { parcours(a[0]); parcours(a[1]); } };
  parcours(ingroupe);
  const nomAffiche = (i: number) => m.taxons[i] + (i === m.externe ? " (groupe externe)" : i === opts.fossile ? " (fossile placé)" : "");
  const rowH = fs * 2.6, largeurNom = Math.max(...m.taxons.map((_, i) => nomAffiche(i).length)) * fs * 0.58 + 20;
  const profondeur = (a: Arbre): number => (typeof a === "number" ? 0 : 1 + Math.max(profondeur(a[0]), profondeur(a[1])));
  const P = profondeur(ingroupe) + 1;
  const W = Math.max(640, largeurNom + 30 + P * 48), pasX = (W - largeurNom - 30) / P, H = ordre.length * rowH + 30;
  const yFeuille = (i: number) => 20 + ordre.indexOf(i) * rowH + rowH / 2;
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "phylo-svg", "aria-label": `Arbre phylogénétique : ${texteArbre(m, ingroupe)}` });
  const xFeuilles = 20 + P * pasX;
  const etiquette = (x: number, y: number, a: Arbre) => {
    const ch = places.get(cle(a))?.changements ?? [];
    if (!ch.length) return;
    const t = ch.map((c) => (c.vers === 1 ? `${c.caractere + 1}` : `−${c.caractere + 1}`)).join(" ");
    el.append(svg("text", { x, y: y - 5, "font-size": fs - 1, fill: ch.some((c) => c.vers === 0) ? RED : GREEN, "text-anchor": "end", "font-weight": 700, stroke: "#fff", "stroke-width": 3, "paint-order": "stroke" }, t));
  };
  // renvoie la position (x, y) du nœud ; trace les branches vers ses enfants
  const dessine = (a: Arbre, xNoeud: number): [number, number] => {
    if (typeof a === "number") return [xFeuilles, yFeuille(a)];
    const xEnfant = xNoeud + pasX;
    const [xg, yg] = dessine(a[0], xEnfant), [xd, yd] = dessine(a[1], xEnfant);
    const y = (yg + yd) / 2;
    el.append(svg("path", { d: `M${xNoeud} ${yg} V${yd}`, stroke: INK, "stroke-width": 2, fill: "none" }));
    for (const [enfant, xe, ye] of [[a[0], xg, yg], [a[1], xd, yd]] as const) {
      el.append(svg("path", { d: `M${xNoeud} ${ye} H${xe}`, stroke: INK, "stroke-width": 2, fill: "none" }));
      etiquette(xe - 4, ye, enfant);
    }
    if (opts.surligne && cle(opts.surligne) === cle(a)) el.append(svg("circle", { cx: xNoeud, cy: y, r: 7, fill: BLUE }));
    return [xNoeud, y];
  };
  const [, yIn] = dessine(ingroupe, 20 + pasX);
  const yEx = yFeuille(m.externe);
  el.append(svg("path", { d: `M20 ${yEx} V${yIn} M20 ${yEx} H${xFeuilles} M20 ${yIn} H${20 + pasX}`, stroke: INK, "stroke-width": 2, fill: "none" }));
  etiquette(xFeuilles - 4, yEx, m.externe);
  etiquette(20 + pasX - 4, yIn, ingroupe);
  for (const i of ordre) {
    el.append(svg("text", { x: xFeuilles + 8, y: yFeuille(i) + fs / 3, "font-size": fs, fill: i === opts.fossile ? BLUE : INK, "font-style": i === m.externe ? "italic" : "normal", "font-weight": i === opts.fossile ? 700 : 400 },
      nomAffiche(i)));
  }
  return el;
}

/** Notation parenthésée lisible, pour les lecteurs d'écran et l'export. */
export function texteArbre(m: Matrice, a: Arbre): string {
  const r = (t: Arbre): string => (typeof t === "number" ? m.taxons[t] : `(${r(t[0])}, ${r(t[1])})`);
  return `(${m.taxons[m.externe]}, ${r(a)})`;
}

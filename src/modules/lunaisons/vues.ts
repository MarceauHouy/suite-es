// Dessins SVG du module : vue de dessus, aspect de la Lune, trajectoires selon le référentiel, Vénus.
import { svg } from "../../core/dom";
import { isProjection } from "../../core/projection";
import { partieEclairee, positions, venus, VENUS_A, D_PTOLEMEE, type Pt } from "./model";

const INK = "#1b1b1b", SUN = "#e69f00", EARTH = "#0072b2", LIT = "#f3e7b5", DARK = "#3a3f4b", SKY = "#10141c";

const fs = (n = 13) => (isProjection() ? Math.round(n * 1.3) : n);
const text = (x: number, y: number, s: string, a: Record<string, string | number> = {}) => svg("text", { x, y, "font-size": fs(), fill: INK, ...a }, s);
const disque = (cx: number, cy: number, r: number, fill: string, stroke = INK) => svg("circle", { cx, cy, r, fill, stroke, "stroke-width": 1 });
/** Astre vu de dessus, moitié tournée vers la direction `a` (rad, repère SVG) éclairée. */
function astre(cx: number, cy: number, r: number, a: number) {
  const g = svg("g", { transform: `translate(${cx} ${cy}) rotate(${(a * 180) / Math.PI})` });
  g.append(disque(0, 0, r, DARK), svg("path", { d: `M0 ${-r} A${r} ${r} 0 0 1 0 ${r} Z`, fill: LIT }), svg("circle", { r, fill: "none", stroke: INK }));
  return g;
}

/** Vue de dessus (depuis le nord) : Soleil à droite, Terre au centre, Lune sur son orbite à l'élongation θ. */
export function vueDessus(theta: number): SVGSVGElement {
  const W = 420, H = 410, cx = 190, cy = 185, r = 130;
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "lun-svg", "aria-label": "Vue de dessus du système Terre-Lune, Soleil à droite, hors échelle." });
  for (let k = -4; k <= 4; k++) {
    const y = cy + k * 40;
    el.append(svg("line", { x1: W - 6, y1: y, x2: W - 50, y2: y, stroke: SUN, "stroke-width": 1.5 }), svg("path", { d: `M${W - 50} ${y} l7 -4 v8 z`, fill: SUN }));
  }
  el.append(text(W - 8, 18, "lumière du Soleil →", { "text-anchor": "end", fill: "#8a5a00" }));
  el.append(svg("circle", { cx, cy, r, fill: "none", stroke: INK, "stroke-dasharray": "3 4" }));
  const labels: [number, number, string, string][] = [
    [cx + r + 8, cy - 20, "nouvelle", "start"], [cx, cy - r - 16, "premier quartier", "middle"],
    [cx - r - 8, cy - 20, "pleine", "end"], [cx, cy + r + 26, "dernier quartier", "middle"],
  ];
  for (const [x, y, s, anchor] of labels) el.append(text(x, y, s, { "text-anchor": anchor, "font-size": fs(12) }));
  const mx = cx + r * Math.cos(theta), my = cy - r * Math.sin(theta);
  el.append(svg("line", { x1: cx, y1: cy, x2: mx, y2: my, stroke: INK, "stroke-dasharray": "5 4" }));
  el.append(astre(cx, cy, 26, 0), text(cx, cy + 46, "Terre", { "text-anchor": "middle" }));
  el.append(astre(mx, my, 13, 0));
  el.append(text(8, H - 26, "Vue depuis le nord, hors échelle :", { "font-size": fs(11) }), text(8, H - 10, "sens de rotation inverse des aiguilles d'une montre.", { "font-size": fs(11) }));
  return el;
}

/** La Lune telle qu'on la voit depuis l'hémisphère Nord. */
export function aspect(theta: number, taille = 200, label = true): SVGSVGElement {
  const r = taille * 0.42;
  const el = svg("svg", { viewBox: `${-taille / 2} ${-taille / 2} ${taille} ${taille}`, width: taille, height: taille, role: "img",
    "aria-label": "Aspect de la Lune vue depuis l'hémisphère Nord" });
  el.append(svg("rect", { x: -taille / 2, y: -taille / 2, width: taille, height: taille, rx: 8, fill: SKY }), disque(0, 0, r, "#2b303a", "#555"),
    svg("path", { d: partieEclairee(theta, r), fill: LIT }));
  if (!label) el.setAttribute("aria-hidden", "true");
  return el;
}

/** Trajectoires sur `duree` jours dans le référentiel choisi, positions au jour t. Orbite lunaire agrandie. */
export function vueReferentiel(t: number, ref: "helio" | "geo", duree: number): SVGSVGElement {
  const W = 420, H = 420, c = W / 2;
  const R = 170, r = ref === "helio" ? 11 : 60; // héliocentrique : r < R·T_sid/T_an pour garder une trajectoire sans boucle, comme en réalité
  const Rgeo = 170;
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "lun-svg",
    "aria-label": ref === "helio" ? "Trajectoires de la Terre et de la Lune autour du Soleil (référentiel héliocentrique)" : "Trajectoires du Soleil et de la Lune autour de la Terre (référentiel géocentrique)" });
  const P = (p: Pt) => [c + p.x, c - p.y] as const;
  const scale = (p: Pt, k: number) => ({ x: p.x * k, y: p.y * k });
  const n = Math.max(2, Math.round(duree * 6));
  const pathOf = (pick: (s: ReturnType<typeof positions>) => Pt) => {
    let d = "";
    for (let i = 0; i <= n; i++) {
      const s = positions((duree * i) / n, ref, R, r);
      const [x, y] = P(pick(s)); d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };
  const now = positions(t, ref, R, r);
  if (ref === "helio") {
    el.append(svg("path", { d: pathOf((s) => s.terre), fill: "none", stroke: EARTH, "stroke-width": 2 }));
    el.append(svg("path", { d: pathOf((s) => s.lune), fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    const [sx, sy] = P(now.soleil), [tx, ty] = P(now.terre), [lx, ly] = P(now.lune);
    el.append(disque(sx, sy, 16, SUN), text(sx, sy + 34, "Soleil (fixe)", { "text-anchor": "middle" }));
    el.append(disque(tx, ty, 7, EARTH), disque(lx, ly, 3.5, "#999"));
  } else {
    // géocentrique : Soleil ramené à la distance Rgeo pour tenir dans le cadre
    const k = Rgeo / R;
    el.append(svg("path", { d: pathOf((s) => scale(s.soleil, k)), fill: "none", stroke: SUN, "stroke-width": 2 }));
    el.append(svg("path", { d: pathOf((s) => s.lune), fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    const [sx, sy] = P(scale(now.soleil, k)), [lx, ly] = P(now.lune);
    el.append(disque(c, c, 10, EARTH), text(c, c + 28, "Terre (fixe)", { "text-anchor": "middle" }));
    el.append(disque(sx, sy, 14, SUN), disque(lx, ly, 5, "#999"));
  }
  el.append(text(8, H - 10, `Trajectoires sur ${Math.round(duree)} jours. Hors échelle.`, { "font-size": fs(11) }));
  return el;
}

/** Vénus selon Copernic (héliocentrique) ou Ptolémée (géocentrique, épicycle), au jour t depuis la conjonction inférieure. */
export function vueVenus(t: number, modele: "copernic" | "ptolemee"): SVGSVGElement {
  const W = 320, H = 320, c = W / 2, u = 120; // 1 ua (ou distance Terre-Soleil chez Ptolémée) en unités de dessin
  const v = venus(t, modele);
  const P = (p: Pt) => [c + u * p.x, c - u * p.y] as const;
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "lun-svg",
    "aria-label": modele === "copernic" ? "Modèle de Copernic : Vénus et la Terre tournent autour du Soleil" : "Modèle de Ptolémée : Vénus sur un épicycle dont le centre reste aligné avec la Terre et le Soleil" });
  const [sx, sy] = P(v.soleil), [vx, vy] = P(v.venus), [ex, ey] = P(v.terre);
  if (modele === "copernic") {
    el.append(svg("circle", { cx: sx, cy: sy, r: u, fill: "none", stroke: EARTH, "stroke-dasharray": "3 3" }),
      svg("circle", { cx: sx, cy: sy, r: u * VENUS_A, fill: "none", stroke: INK, "stroke-dasharray": "3 3" }));
  } else {
    const d = Math.hypot(v.soleil.x, v.soleil.y);
    const cE = { x: (v.soleil.x / d) * D_PTOLEMEE, y: (v.soleil.y / d) * D_PTOLEMEE }; // centre de l'épicycle
    const [qx, qy] = P(cE);
    el.append(svg("circle", { cx: c, cy: c, r: u, fill: "none", stroke: SUN, "stroke-dasharray": "3 3" }),
      svg("circle", { cx: c, cy: c, r: u * D_PTOLEMEE, fill: "none", stroke: INK, "stroke-dasharray": "1 4" }),
      svg("circle", { cx: qx, cy: qy, r: u * D_PTOLEMEE * VENUS_A, fill: "none", stroke: INK, "stroke-dasharray": "3 3" }),
      svg("line", { x1: ex, y1: ey, x2: sx, y2: sy, stroke: SUN, "stroke-width": 0.8 }), svg("circle", { cx: qx, cy: qy, r: 2, fill: INK }));
  }
  el.append(svg("line", { x1: ex, y1: ey, x2: vx, y2: vy, stroke: INK, "stroke-dasharray": "5 3" }));
  el.append(disque(sx, sy, 12, SUN), astre(ex, ey, 7, Math.atan2(sy - ey, sx - ex)), astre(vx, vy, 6, Math.atan2(sy - vy, sx - vx)));
  el.append(text(sx, sy - 16, "Soleil", { "text-anchor": "middle" }), text(ex, ey + 22, "Terre", { "text-anchor": "middle" }), text(vx + 9, vy - 8, "Vénus"));
  return el;
}


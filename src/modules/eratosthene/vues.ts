// Figures SVG : expérience d'Ératosthène, horizon, carte du monde, triangle.
import { svg } from "../../core/dom";
import { fmt } from "../../core/format";
import { degToRad } from "../../core/math";
import { isProjection } from "../../core/projection";
import { TERRES } from "./data/terres";
import { projeter, grandCercle, MERCATOR_MAX, type LatLon, type Projection, type Ville } from "./model";

const INK = "#1b1b1b", SUN = "#b26b00", BLUE = "#0b5cad", LAND = "#d9e4c8", SEA = "#eef5fb", GROUND = "#e6dcc8";
const fs = (n = 13) => (isProjection() ? Math.round(n * 1.3) : n);
const text = (x: number, y: number, s: string, a: Record<string, string | number> = {}) => svg("text", { x, y, "font-size": fs(), fill: INK, stroke: "#fff", "stroke-width": 3, "paint-order": "stroke", ...a }, s);
const line = (x1: number, y1: number, x2: number, y2: number, a: Record<string, string | number> = {}) => svg("line", { x1, y1, x2, y2, stroke: INK, ...a });
function fleche(x1: number, y1: number, x2: number, y2: number, color: string) {
  const a = Math.atan2(y2 - y1, x2 - x1), s = 7;
  return [line(x1, y1, x2, y2, { stroke: color, "stroke-width": 1.5 }),
    svg("path", { d: `M${x2} ${y2} L${x2 - s * Math.cos(a - 0.4)} ${y2 - s * Math.sin(a - 0.4)} L${x2 - s * Math.cos(a + 0.4)} ${y2 - s * Math.sin(a + 0.4)} Z`, fill: color })];
}
const arcAngle = (cx: number, cy: number, r: number, a1: number, a2: number) => {
  const p = (a: number) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  return svg("path", { d: `M${p(a1)} A${r} ${r} 0 0 ${a2 > a1 ? 1 : 0} ${p(a2)}`, fill: "none", stroke: BLUE, "stroke-width": 2 });
};

/** Syène (Soleil au zénith, puits) et Alexandrie (gnomon), rayons parallèles ; angle au centre = angle de l'ombre. */
export function figureEratosthene(alpha: number): SVGSVGElement {
  const W = 460, H = 310, cx = 230, cy = 470, R = 400;
  const k = 3; // exagération de l'angle pour la lisibilité
  const aS = -Math.PI / 2, aA = -Math.PI / 2 - degToRad(alpha * k); // Syène au sommet, Alexandrie au nord (à gauche)
  const P = (a: number, r = R) => [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "era-svg",
    "aria-label": `Rayons du Soleil parallèles ; à Syène le Soleil est au zénith, à Alexandrie l'ombre du gnomon fait un angle de ${fmt(alpha, 3)} degrés, égal à l'angle au centre de la Terre.` });
  el.append(svg("path", { d: `M0 ${H} L0 ${cy - Math.sqrt(R * R - cx * cx)} A${R} ${R} 0 0 1 ${W} ${cy - Math.sqrt(R * R - (W - cx) ** 2)} L${W} ${H} Z`, fill: GROUND, stroke: INK }));
  for (const x of [40, 110, 180, 250, 320, 390]) el.append(...fleche(x, 34, x, 70, SUN));
  el.append(text(W - 8, 24, "rayons du Soleil (parallèles)", { "text-anchor": "end", fill: SUN }));
  // rayons jusqu'aux deux villes
  const [sx, sy] = P(aS), [ax, ay] = P(aA);
  el.append(line(sx, 70, sx, sy, { stroke: SUN, "stroke-width": 1.5 }));
  // rayons terrestres (pointillés) vers le centre, hors cadre en bas
  const [sx2, sy2] = P(aS, R - 150), [ax2, ay2] = P(aA, R - 150);
  el.append(line(sx, sy, sx2, sy2, { "stroke-dasharray": "4 4" }), line(ax, ay, ax2, ay2, { "stroke-dasharray": "4 4" }));
  // puits à Syène, gnomon à Alexandrie (dans le prolongement du rayon terrestre)
  el.append(svg("rect", { x: sx - 6, y: sy, width: 12, height: 26, fill: "#fff", stroke: INK }), text(sx, sy + 48, "Syène : puits", { "text-anchor": "middle" }), text(sx, sy + 48 + fs(), "éclairé jusqu'au fond", { "text-anchor": "middle" }));
  const [gx, gy] = P(aA, R + 60);
  const yg = cy - Math.sqrt(R * R - (gx - cx) ** 2); // le rayon passant par la pointe touche le sol ici
  el.append(line(gx, 70, gx, yg, { stroke: SUN, "stroke-width": 1.5 }), line(ax, ay, gx, yg, { stroke: "#555", "stroke-width": 5 }), text(gx + 6, yg + 16, "ombre", { "font-size": fs(11) }));
  el.append(line(ax, ay, gx, gy, { "stroke-width": 4 }), text(16, 200, "Alexandrie : gnomon"));
  el.append(arcAngle(gx, gy, 26, Math.PI / 2, aA + Math.PI), text(gx + 8, gy + 34, `α = ${fmt(alpha, 3)}°`, { fill: BLUE, "font-weight": 700 }));
  const lignes = ["Au centre de la Terre, les rayons terrestres", "font aussi l'angle α (angles alternes-internes).", `Angle exagéré ${k} fois ; Alexandrie est au nord de Syène.`];
  lignes.forEach((l, i) => el.append(text(cx, H - 10 - (lignes.length - 1 - i) * (fs(11) + 4), l, { "text-anchor": "middle", "font-size": fs(11) })));
  return el;
}

/** Observateur à la hauteur h au-dessus d'une Terre de rayon R ; ligne de visée tangente (schéma exagéré). */
export function figureHorizon(h: number, d: number): SVGSVGElement {
  const W = 460, H = 300, cx = 230, cy = 640, R = 520;
  const hp = 20 + 22 * Math.log10(1 + h); // hauteur dessinée (échelle compressée)
  const O = [cx, cy - R - hp];
  const dist = R + hp, t = Math.acos(R / dist); // angle au centre du point de tangence
  const T = [cx - R * Math.sin(t), cy - R * Math.cos(t)];
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "era-svg",
    "aria-label": `Ligne de visée tangente à la Terre ; distance à l'horizon ${fmt(d, 3)} kilomètres.` });
  el.append(svg("circle", { cx, cy, r: R, fill: GROUND, stroke: INK }));
  el.append(line(cx, cy - R, O[0], O[1], { "stroke-width": 4 }), svg("circle", { cx: O[0], cy: O[1], r: 5, fill: BLUE }), text(O[0] + 10, O[1] + 4, `observateur, h = ${fmt(h, 3)} m`));
  el.append(line(O[0], O[1], T[0], T[1], { stroke: BLUE, "stroke-width": 2 }), svg("circle", { cx: T[0], cy: T[1], r: 4, fill: BLUE }));
  el.append(text((O[0] + T[0]) / 2 - 10, (O[1] + T[1]) / 2 - 10, `d ≈ ${fmt(d, 3)} km`, { fill: BLUE, "font-weight": 700, "text-anchor": "end" }));
  el.append(text(T[0] - 6, T[1] + 22, "horizon", { "text-anchor": "end" }));
  el.append(line(T[0], T[1], T[0] + (cx - T[0]) * 0.25, T[1] + (cy - T[1]) * 0.25, { "stroke-dasharray": "4 4" }), text(cx - 70, H - 10, "vers le centre (R = 6 371 km)", { "font-size": fs(11) }));
  el.append(text(8, 18, "Schéma très exagéré : h est minuscule devant R.", { "font-size": fs(11) }));
  return el;
}

const TERRES_ANNEAUX: LatLon[][] = TERRES.split(";").map((r) => r.split(" ").map((p) => { const [lon, lat] = p.split(",").map(Number); return { lat, lon }; }));

/** Carte du monde (équirectangulaire ou Mercator) avec le grand cercle et la ligne droite entre deux villes. */
export function carte(a: Ville, b: Ville, villes: Ville[], proj: Projection): SVGSVGElement {
  const W = 720, yMax = proj === "equirect" ? 90 : projeter({ lat: MERCATOR_MAX, lon: 0 }, "mercator").y;
  const H = Math.round((W * 2 * yMax) / 360);
  const X = (x: number) => ((x + 180) / 360) * W, Y = (y: number) => ((yMax - y) / (2 * yMax)) * H;
  const pt = (p: LatLon) => { const q = projeter({ lat: Math.max(-MERCATOR_MAX - 5, Math.min(MERCATOR_MAX + 5, p.lat)), lon: p.lon }, proj); return [X(q.x), Y(q.y)] as const; };
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "era-carte",
    "aria-label": `Carte ${proj === "equirect" ? "équirectangulaire" : "de Mercator"} : plus court chemin de ${a.nom} à ${b.nom} (trait plein) et ligne droite sur la carte (pointillés).` });
  el.append(svg("rect", { x: 0, y: 0, width: W, height: H, fill: SEA, stroke: INK }));
  for (const ring of TERRES_ANNEAUX) el.append(svg("path", { d: "M" + ring.map((p) => pt(p).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z", fill: LAND, stroke: "#8fa37a", "stroke-width": 0.6 }));
  for (let lon = -150; lon <= 150; lon += 30) el.append(line(X(lon), 0, X(lon), H, { stroke: "#9aa7b5", "stroke-width": 0.5 }));
  for (let lat = -60; lat <= 60; lat += 30) { const y = pt({ lat, lon: 0 })[1]; el.append(line(0, y, W, y, { stroke: lat === 0 ? "#6f7d8c" : "#9aa7b5", "stroke-width": lat === 0 ? 1 : 0.5 })); }
  // grand cercle, coupé à l'antiméridien
  const gc = grandCercle(a, b, 300).map(pt);
  let d = "";
  gc.forEach(([x, y], i) => { d += `${i && Math.abs(x - gc[i - 1][0]) < W / 2 ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; });
  el.append(svg("path", { d, fill: "none", stroke: BLUE, "stroke-width": 3 }));
  const [ax, ay] = pt(a), [bx, by] = pt(b);
  el.append(line(ax, ay, bx, by, { stroke: "#c0392b", "stroke-width": 2.5, "stroke-dasharray": "8 5" }));
  for (const v of villes) { const [x, y] = pt(v); el.append(svg("circle", { cx: x, cy: y, r: v === a || v === b ? 5 : 2.5, fill: INK })); }
  for (const v of [a, b]) {
    const [x, y] = pt(v), right = x < W - 120;
    el.append(text(x + (right ? 8 : -8), y - 8, v.nom, { "text-anchor": right ? "start" : "end", "font-weight": 700, stroke: "#fff", "stroke-width": 3, "paint-order": "stroke" }));
  }
  return el;
}

/** Triangle ABC : base c mesurée, angles α en A et β en B. */
export function figureTriangle(c: number, alpha: number, beta: number, a: number, b: number): SVGSVGElement {
  const W = 460, H = 300, pad = 50;
  const ca = Math.cos(degToRad(alpha)), sa = Math.sin(degToRad(alpha));
  const Cx = b * ca, Cy = b * sa; // repère : A = (0, 0), B = (c, 0)
  const minX = Math.min(0, Cx), maxX = Math.max(c, Cx), maxY = Cy;
  const s = Math.min((W - 2 * pad) / (maxX - minX), (H - 2 * pad) / maxY);
  const P = (x: number, y: number) => [pad + (x - minX) * s, H - pad - y * s] as const;
  const [Ax, Ay] = P(0, 0), [Bx, By] = P(c, 0), [Px, Py] = P(Cx, Cy);
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "era-svg",
    "aria-label": `Triangle : base ${fmt(c, 4)} mètres, angles ${fmt(alpha, 3)} et ${fmt(beta, 3)} degrés.` });
  el.append(svg("polygon", { points: `${Ax},${Ay} ${Bx},${By} ${Px},${Py}`, fill: "#eef5fb", stroke: INK, "stroke-width": 1.5 }));
  el.append(line(Ax, Ay, Bx, By, { stroke: BLUE, "stroke-width": 4 }));
  el.append(text(Ax - 6, Ay + 20, "A", { "font-weight": 700 }), text(Bx, By + 20, "B", { "font-weight": 700 }), text(Px - 4, Py - 10, "C", { "font-weight": 700 }));
  el.append(text((Ax + Bx) / 2, Ay + 20, `base c = ${fmt(c, 5)} m (mesurée)`, { "text-anchor": "middle", fill: BLUE }));
  el.append(text(Ax + 30, Ay - 8, `α = ${fmt(alpha, 3)}°`), text(Bx - 30, By - 8, `β = ${fmt(beta, 3)}°`, { "text-anchor": "end" }));
  el.append(text((Ax + Px) / 2 - 8, (Ay + Py) / 2, `b = ${fmt(b, 5)} m`, { "text-anchor": "end" }), text((Bx + Px) / 2 + 8, (By + Py) / 2, `a = ${fmt(a, 5)} m`));
  return el;
}

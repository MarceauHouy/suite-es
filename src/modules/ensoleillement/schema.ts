// Schémas SVG : globe vu de profil (rayons parallèles, terminateur, axe incliné) et « même faisceau, plus grande surface ».
import { svg } from "../../core/dom";
import { fmt } from "../../core/format";
import { degToRad } from "../../core/math";
import { isProjection } from "../../core/projection";

const W = 420, H = 330;
const INK = "#1b1b1b", NIGHT = "#5b6577", DAY = "#fff6cf", RAY = "#b26b00", LAT = "#0b5cad";

function arrow(x1: number, y1: number, x2: number, y2: number, color: string, width = 1.5) {
  const a = Math.atan2(y2 - y1, x2 - x1), s = 7;
  return [
    svg("line", { x1, y1, x2, y2, stroke: color, "stroke-width": width }),
    svg("path", { d: `M${x2} ${y2} L${x2 - s * Math.cos(a - 0.4)} ${y2 - s * Math.sin(a - 0.4)} L${x2 - s * Math.cos(a + 0.4)} ${y2 - s * Math.sin(a + 0.4)} Z`, fill: color }),
  ];
}

const text = (x: number, y: number, s: string, attrs: Record<string, string | number> = {}) =>
  svg("text", { x, y, "font-size": isProjection() ? 17 : 13, fill: INK, ...attrs }, s);

/**
 * Terre vue de profil, Soleil à gauche, au moment où le méridien du lieu fait face au Soleil (midi).
 * Le pôle Nord penche vers le Soleil de l'angle δ ; la latitude φ est vue par la tranche (un segment),
 * en trait plein dans la partie éclairée et en pointillés dans la nuit.
 */
export function globe(lat: number, decl: number): SVGSVGElement {
  const cx = 250, cy = 165, R = 115;
  const d = degToRad(decl), p = degToRad(lat);
  // repère mathématique (y vers le haut) → SVG
  const P = (x: number, y: number) => [cx + R * x, cy - R * y] as const;
  const N = [-Math.sin(d), Math.cos(d)], E = [-Math.cos(d), -Math.sin(d)]; // pôle Nord ; équateur côté Soleil
  const A = [Math.cos(p) * E[0] + Math.sin(p) * N[0], Math.cos(p) * E[1] + Math.sin(p) * N[1]]; // latitude φ à midi
  const B = [-Math.cos(p) * E[0] + Math.sin(p) * N[0], -Math.cos(p) * E[1] + Math.sin(p) * N[1]]; // latitude φ à minuit

  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "ens-svg",
    "aria-label": `Terre vue de profil : axe incliné, déclinaison ${fmt(decl, 3)} degrés ; latitude ${fmt(lat, 3)} degrés.` });

  for (let k = -3; k <= 3; k++) el.append(...arrow(8, cy + k * 38, 112, cy + k * 38, RAY));
  el.append(text(8, cy - 3 * 38 - 14, "Rayons du Soleil", { fill: RAY }));

  // demi-disque éclairé (côté Soleil) et demi-disque nocturne
  el.append(
    svg("path", { d: `M${cx} ${cy - R} A${R} ${R} 0 0 0 ${cx} ${cy + R} Z`, fill: DAY, stroke: INK }),
    svg("path", { d: `M${cx} ${cy - R} A${R} ${R} 0 0 1 ${cx} ${cy + R} Z`, fill: NIGHT, stroke: INK }),
    text(cx + 30, cy + R - 18, "nuit", { fill: "#fff" }),
    text(cx - 70, cy + R - 18, "jour"),
  );

  // équateur (par la tranche) et axe des pôles
  const [ex1, ey1] = P(E[0], E[1]), [ex2, ey2] = P(-E[0], -E[1]);
  el.append(svg("line", { x1: ex1, y1: ey1, x2: ex2, y2: ey2, stroke: INK, "stroke-width": 1, "stroke-dasharray": "2 3" }));
  const [nx, ny] = P(1.25 * N[0], 1.25 * N[1]), [sx, sy] = P(-1.25 * N[0], -1.25 * N[1]);
  el.append(svg("line", { x1: sx, y1: sy, x2: nx, y2: ny, stroke: INK, "stroke-width": 2 }), text(nx - 5, ny - 6, "N"), text(sx - 5, sy + 16, "S"));

  // latitude φ : partie éclairée en trait plein, partie nocturne en pointillés
  const [ax, ay] = P(A[0], A[1]), [bx, by] = P(B[0], B[1]);
  const t0 = A[0] < 0 && B[0] > 0 ? A[0] / (A[0] - B[0]) : A[0] >= 0 ? 0 : 1; // part éclairée du segment
  const mx = ax + (bx - ax) * t0, my = ay + (by - ay) * t0;
  if (t0 > 0) el.append(svg("line", { x1: ax, y1: ay, x2: mx, y2: my, stroke: LAT, "stroke-width": 4 }));
  if (t0 < 1) el.append(svg("line", { x1: mx, y1: my, x2: bx, y2: by, stroke: LAT, "stroke-width": 4, "stroke-dasharray": "6 4" }));
  el.append(svg("circle", { cx: ax, cy: ay, r: 5, fill: LAT }));
  // légende sous le globe (pas d'étiquette flottante qui chevaucherait les rayons)
  const ly = H - 10;
  el.append(svg("line", { x1: 8, y1: ly - 5, x2: 30, y2: ly - 5, stroke: LAT, "stroke-width": 4 }),
    text(36, ly, `latitude ${fmt(lat, 3)}° : jour (trait plein), nuit (pointillés)`, { fill: LAT }));
  return el;
}

/** Un faisceau de largeur fixe, incliné de la hauteur h, éclaire au sol une longueur 1/sin h fois plus grande. */
export function faisceau(h: number): SVGSVGElement {
  const el = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", role: "img", class: "ens-svg",
    "aria-label": h > 0 ? `Faisceau incliné de ${fmt(h, 3)} degrés : surface éclairée multipliée par ${fmt(1 / Math.sin(degToRad(h)), 3)}.` : "Soleil sous l'horizon." });
  const gy = 250, x0 = 150, w = 50; // sol ; début de la zone éclairée ; largeur du faisceau
  el.append(svg("rect", { x: 0, y: gy, width: W, height: H - gy, fill: "#e6dcc8" }), svg("line", { x1: 0, y1: gy, x2: W, y2: gy, stroke: INK, "stroke-width": 2 }));
  if (h <= 0) {
    el.append(text(W / 2, 120, "Soleil sous l'horizon : rien n'est reçu.", { "text-anchor": "middle" }));
    return el;
  }
  const a = degToRad(h), L = w / Math.sin(a), Ld = Math.min(L, W - x0 - 10);
  const ux = Math.cos(a), uy = Math.sin(a), len = 165; // direction vers le Soleil
  const pts = [[x0, gy], [x0 + L, gy], [x0 + L - len * ux, gy - len * uy], [x0 - len * ux, gy - len * uy]];
  el.append(svg("polygon", { points: pts.map((q) => q.join(",")).join(" "), fill: "rgba(230,159,0,.25)", stroke: RAY }));
  for (const f of [0.2, 0.5, 0.8]) {
    const sx = x0 + f * L;
    el.append(...arrow(sx - len * ux, gy - len * uy, sx, gy - 2, RAY));
  }
  el.append(
    svg("line", { x1: x0, y1: gy + 12, x2: x0 + Ld, y2: gy + 12, stroke: LAT, "stroke-width": 4 }),
    text(x0, gy + 34, `surface éclairée × ${fmt(1 / Math.sin(a), 3)}${L > Ld ? " (sort du cadre)" : ""}`, { fill: LAT }),
    text(10, 24, `Hauteur du Soleil h = ${fmt(h, 3)}°`),
    text(10, 44, "Même puissance, répartie sur une surface 1/sin h fois plus grande :", { "font-size": isProjection() ? 14 : 11 }),
    text(10, 60, `puissance par m² = S × sin h (× ${fmt(Math.sin(a), 3)}).`, { "font-size": isProjection() ? 14 : 11 }),
  );
  return el;
}

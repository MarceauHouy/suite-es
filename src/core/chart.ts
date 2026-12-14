// Graphique canvas léger : courbes, nuages de points, histogrammes, bandes d'incertitude,
// axes titrés avec unités, légende accessible (couleur + tracé + marqueur), lecture au survol,
// export PNG et CSV. Suit automatiquement le mode projection (taille du texte, épaisseur des traits).
import { h, svg } from "./dom";
import { fmt } from "./format";
import { downloadCanvasPNG, downloadCSV } from "./files";
import { columnsToRows, type Cell } from "./csv";
import { onProjectionChange, isProjection } from "./projection";

export interface Axis {
  /** Titre de l'axe, ex. "Temps". */
  label: string;
  /** Unité affichée entre parenthèses, ex. "s". */
  unit?: string;
  /** Bornes fixes ; si absentes, ajustées aux données. */
  min?: number;
  max?: number;
  /** Échelle logarithmique (base 10). */
  log?: boolean;
  /** Format des graduations (par défaut : format français à 3 chiffres significatifs). */
  format?: (v: number) => string;
  /** Inclure 0 dans l'ajustement automatique (défaut : true pour y, false pour x). */
  includeZero?: boolean;
}

export type Marker = "circle" | "square" | "triangle" | "diamond" | "cross" | "none";

export interface Series {
  label: string;
  /** line (défaut), scatter, bars (histogramme), step (en escalier), area (aire sous la courbe), band (entre y et y2). */
  type?: "line" | "scatter" | "bars" | "step" | "area" | "band";
  x: ArrayLike<number>;
  y: ArrayLike<number>;
  /** Borne haute pour type "band". */
  y2?: ArrayLike<number>;
  color?: string;
  /** Pointillés, ex. [6, 4]. Par défaut, chaque série reçoit un tracé différent (pas d'information par la couleur seule). */
  dash?: number[];
  width?: number;
  marker?: Marker;
  markerSize?: number;
  /** Opacité (0–1), utile pour superposer de nombreux tirages. */
  opacity?: number;
  /** false : n'apparaît pas dans la légende (ni dans l'export CSV si exportable === false). */
  legend?: boolean;
  exportable?: boolean;
  /** Largeur des barres en unités de x (défaut : écart entre deux x consécutifs × 0,9). */
  barWidth?: number;
}

export interface Annotations {
  vlines?: { x: number; label?: string; color?: string; dash?: number[] }[];
  hlines?: { y: number; label?: string; color?: string; dash?: number[] }[];
  /** Bandes verticales colorées, ex. domaine du visible. */
  xbands?: { from: number; to: number; color: string; label?: string }[];
  points?: { x: number; y: number; label?: string; color?: string }[];
}

export interface Scales {
  x: (v: number) => number;
  y: (v: number) => number;
  invX: (px: number) => number;
  invY: (px: number) => number;
  plot: { left: number; top: number; width: number; height: number };
  /** Taille de police courante (px CSS). */
  font: number;
  xDomain: [number, number];
  yDomain: [number, number];
}

export interface ChartOptions {
  x: Axis;
  y: Axis;
  title?: string;
  /** Hauteur fixe en px ; sinon 60 % de la largeur (bornée). */
  height?: number;
  legend?: boolean;
  /** Nom de base des fichiers exportés. */
  exportName?: string;
  /** Afficher les boutons PNG / CSV (défaut : true). */
  toolbar?: boolean;
  /** Dessins personnalisés avant / après les séries, en coordonnées canvas (px CSS). */
  drawBefore?: (ctx: CanvasRenderingContext2D, s: Scales) => void;
  drawAfter?: (ctx: CanvasRenderingContext2D, s: Scales) => void;
  /** Description pour les lecteurs d'écran. */
  ariaLabel?: string;
  /** Lecture des valeurs au survol (défaut : true). */
  hover?: boolean;
  /** Clic dans la zone de tracé, en coordonnées des données. */
  onClick?: (x: number, y: number) => void;
}

/** Palette Okabe-Ito (lisible par les personnes daltoniennes). */
export const PALETTE = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00", "#56B4E9", "#555555", "#8B4513"];
export const DASHES: number[][] = [[], [8, 4], [2, 3], [10, 3, 2, 3], [4, 4], [12, 6]];
export const MARKERS: Marker[] = ["circle", "square", "triangle", "diamond", "cross"];

function niceStep(range: number, target: number): number {
  const raw = range / Math.max(1, target);
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}

export function linearTicks(lo: number, hi: number, target = 6): number[] {
  if (!(hi > lo)) return [lo];
  const step = niceStep(hi - lo, target);
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

function logTicks(lo: number, hi: number): number[] {
  const a = Math.floor(Math.log10(lo)), b = Math.ceil(Math.log10(hi));
  const out: number[] = [];
  const mult = b - a <= 2 ? [1, 2, 5] : [1];
  const every = Math.max(1, Math.ceil((b - a) / 8));
  for (let e = a; e <= b; e += every) for (const m of mult) { const v = m * 10 ** e; if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v); }
  return out;
}

export class Chart {
  readonly el: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private legendEl: HTMLElement;
  private tip: HTMLElement;
  private series: Series[] = [];
  private ann: Annotations = {};
  private opts: ChartOptions;
  private scales: Scales | null = null;
  private ro: ResizeObserver;
  private unsub: () => void;
  private raf = 0;
  private hoverPx: { x: number; y: number } | null = null;

  constructor(parent: HTMLElement, opts: ChartOptions) {
    this.opts = { legend: true, toolbar: true, hover: true, ...opts };
    this.canvas = h("canvas", { role: "img", "aria-label": opts.ariaLabel ?? `Graphique : ${opts.y.label} en fonction de ${opts.x.label}` });
    this.ctx = this.canvas.getContext("2d")!;
    this.legendEl = h("div", { class: "chart-legend" });
    this.tip = h("div", { class: "chart-tip", role: "status", "aria-live": "polite" });
    const tools = this.opts.toolbar
      ? h("div", { class: "chart-tools" },
          h("button", { class: "btn btn-small", type: "button", title: "Enregistrer l'image du graphique", onclick: () => this.toPNG() }, "PNG"),
          h("button", { class: "btn btn-small", type: "button", title: "Enregistrer les données du graphique (tableur)", onclick: () => this.toCSV() }, "CSV"))
      : null;
    const head = opts.title || tools ? h("div", { class: "chart-head" }, opts.title ? h("div", { class: "chart-title" }, opts.title) : h("span"), tools) : null;
    const wrap = h("div", { class: "chart-canvas" }, this.canvas, this.tip);
    this.el = h("figure", { class: "chart" }, head, wrap, this.legendEl);
    parent.append(this.el);
    this.ro = new ResizeObserver(() => this.render());
    this.ro.observe(wrap);
    this.unsub = onProjectionChange(() => this.render());
    if (this.opts.hover) {
      this.canvas.addEventListener("pointermove", (e) => { const r = this.canvas.getBoundingClientRect(); this.hoverPx = { x: e.clientX - r.left, y: e.clientY - r.top }; this.render(); });
      this.canvas.addEventListener("pointerleave", () => { this.hoverPx = null; this.tip.style.display = "none"; this.render(); });
    }
    if (opts.onClick) this.canvas.addEventListener("click", (e) => {
      const s = this.scales; if (!s) return;
      const r = this.canvas.getBoundingClientRect();
      opts.onClick!(s.invX(e.clientX - r.left), s.invY(e.clientY - r.top));
    });
  }

  /** Remplace toutes les séries et redessine. */
  setSeries(series: Series[]): this { this.series = series; this.updateLegend(); this.render(); return this; }
  setAnnotations(a: Annotations): this { this.ann = a; this.render(); return this; }
  /** Modifie les axes (ex. bornes, échelle log) et redessine. */
  setAxes(a: { x?: Partial<Axis>; y?: Partial<Axis> }): this {
    if (a.x) this.opts.x = { ...this.opts.x, ...a.x };
    if (a.y) this.opts.y = { ...this.opts.y, ...a.y };
    this.render(); return this;
  }
  setTitle(t: string): void { const el = this.el.querySelector(".chart-title"); if (el) el.textContent = t; }
  getScales(): Scales | null { return this.scales; }

  /** Redessine au prochain rafraîchissement d'écran. */
  render(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  }

  /** Dessin immédiat (utile avant un export). */
  drawNow(): void { cancelAnimationFrame(this.raf); this.raf = 0; this.draw(); }

  destroy(): void { this.ro.disconnect(); this.unsub(); cancelAnimationFrame(this.raf); this.el.remove(); }

  private style(i: number, s: Series) {
    return {
      color: s.color ?? PALETTE[i % PALETTE.length],
      dash: s.dash ?? DASHES[i % DASHES.length],
      marker: s.marker ?? (s.type === "scatter" ? MARKERS[i % MARKERS.length] : "none"),
    };
  }

  private updateLegend(): void {
    this.legendEl.replaceChildren();
    if (!this.opts.legend) return;
    this.series.forEach((s, i) => {
      if (s.legend === false) return;
      const st = this.style(i, s);
      const sw = svg("svg", { width: 34, height: 14, viewBox: "0 0 34 14", "aria-hidden": "true" });
      if (s.type === "bars" || s.type === "area" || s.type === "band") sw.append(svg("rect", { x: 2, y: 2, width: 30, height: 10, fill: st.color, "fill-opacity": s.type === "bars" ? 0.75 : 0.3, stroke: st.color }));
      else if (s.type !== "scatter") sw.append(svg("line", { x1: 1, y1: 7, x2: 33, y2: 7, stroke: st.color, "stroke-width": 2.5, "stroke-dasharray": st.dash.join(" ") }));
      if (st.marker !== "none") sw.append(markerSVG(st.marker, 17, 7, 4.5, st.color));
      this.legendEl.append(h("span", { class: "chart-legend-item" }, sw, s.label));
    });
  }

  private domain(axis: Axis, key: "x" | "y"): [number, number] {
    let lo = axis.min, hi = axis.max;
    if (lo === undefined || hi === undefined) {
      let dlo = Infinity, dhi = -Infinity;
      const consider = (v: number) => { if (Number.isFinite(v) && (!axis.log || v > 0)) { if (v < dlo) dlo = v; if (v > dhi) dhi = v; } };
      for (const s of this.series) {
        const arr = s[key];
        for (let i = 0; i < arr.length; i++) consider(arr[i]);
        if (key === "y" && s.y2) for (let i = 0; i < s.y2.length; i++) consider(s.y2[i]);
        if (key === "x" && s.type === "bars" && arr.length) { const w = barWidth(s) / 2; consider(arr[0] - w); consider(arr[arr.length - 1] + w); }
      }
      for (const v of this.ann.vlines ?? []) if (key === "x") consider(v.x);
      for (const v of this.ann.hlines ?? []) if (key === "y") consider(v.y);
      for (const p of this.ann.points ?? []) consider(p[key]);
      if (!Number.isFinite(dlo)) { dlo = axis.log ? 1 : 0; dhi = axis.log ? 10 : 1; }
      const incZero = axis.includeZero ?? key === "y";
      if (incZero && !axis.log) { dlo = Math.min(dlo, 0); dhi = Math.max(dhi, 0); }
      if (dhi === dlo) { const d = Math.abs(dlo) * 0.1 || 1; dlo -= d; dhi += d; }
      if (!axis.log && key === "y" && axis.max === undefined) dhi += (dhi - dlo) * 0.05;
      lo = lo ?? dlo; hi = hi ?? dhi;
    }
    return [lo, hi];
  }

  private draw(): void {
    // Graphique retiré de la page (module quitté ou réinitialisé) : on se détache tout seul.
    if (!this.el.isConnected) { this.destroy(); return; }
    const wrap = this.canvas.parentElement!;
    const W = wrap.clientWidth;
    if (W === 0) return;
    const proj = isProjection();
    const Hh = this.opts.height ?? Math.round(Math.min(560, Math.max(240, W * 0.58)));
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(Hh * dpr);
    this.canvas.style.width = `${W}px`; this.canvas.style.height = `${Hh}px`;
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(this.el);
    const fg = css.getPropertyValue("--fg").trim() || "#111";
    const grid = css.getPropertyValue("--grid").trim() || "#ddd";
    const font = Math.round(parseFloat(css.fontSize) * 0.85);
    const lw = proj ? 1.6 : 1;
    ctx.clearRect(0, 0, W, Hh);
    ctx.font = `${font}px system-ui, sans-serif`;

    const { x: ax, y: ay } = this.opts;
    const [x0, x1] = this.domain(ax, "x");
    const [y0, y1] = this.domain(ay, "y");
    const xt = ax.log ? logTicks(x0, x1) : linearTicks(x0, x1, Math.max(3, Math.floor(W / (font * 7))));
    const yt = ay.log ? logTicks(y0, y1) : linearTicks(y0, y1, Math.max(3, Math.floor(Hh / (font * 3))));
    const fx = ax.format ?? ((v: number) => fmt(v, 4));
    const fy = ay.format ?? ((v: number) => fmt(v, 4));
    const yLabW = Math.max(...yt.map((v) => ctx.measureText(fy(v)).width), 10);
    // marge droite : la moitié de la dernière graduation de x doit tenir
    const lastX = xt.length ? ctx.measureText(fx(xt[xt.length - 1])).width / 2 : 0;
    const left = Math.ceil(yLabW + font * 2.6), right = Math.ceil(Math.max(font * 1.2, lastX + 4)), top = Math.ceil(font * 0.9), bottom = Math.ceil(font * 3.3);
    const pw = Math.max(10, W - left - right), ph = Math.max(10, Hh - top - bottom);
    const tx = (v: number) => (ax.log ? Math.log10(v) : v), ty = (v: number) => (ay.log ? Math.log10(v) : v);
    const X0 = tx(x0), X1 = tx(x1), Y0 = ty(y0), Y1 = ty(y1);
    const sx = (v: number) => left + ((tx(v) - X0) / (X1 - X0)) * pw;
    const sy = (v: number) => top + ph - ((ty(v) - Y0) / (Y1 - Y0)) * ph;
    const invX = (p: number) => { const t = X0 + ((p - left) / pw) * (X1 - X0); return ax.log ? 10 ** t : t; };
    const invY = (p: number) => { const t = Y0 + ((top + ph - p) / ph) * (Y1 - Y0); return ay.log ? 10 ** t : t; };
    const scales: Scales = { x: sx, y: sy, invX, invY, plot: { left, top, width: pw, height: ph }, font, xDomain: [x0, x1], yDomain: [y0, y1] };
    this.scales = scales;

    // grille et graduations
    ctx.lineWidth = 1; ctx.strokeStyle = grid; ctx.fillStyle = fg; ctx.setLineDash([]);
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (const v of xt) { const p = sx(v); ctx.beginPath(); ctx.moveTo(p, top); ctx.lineTo(p, top + ph); ctx.stroke(); ctx.fillText(fx(v), p, top + ph + font * 0.35); }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (const v of yt) { const p = sy(v); ctx.beginPath(); ctx.moveTo(left, p); ctx.lineTo(left + pw, p); ctx.stroke(); ctx.fillText(fy(v), left - font * 0.4, p); }
    // titres d'axes
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.fillText(ax.unit ? `${ax.label} (${ax.unit})` : ax.label, left + pw / 2, Hh - font * 0.25);
    ctx.save(); ctx.translate(font * 1.05, top + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textBaseline = "middle";
    ctx.fillText(ay.unit ? `${ay.label} (${ay.unit})` : ay.label, 0, 0); ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(left, top, pw, ph); ctx.clip();
    for (const b of this.ann.xbands ?? []) {
      ctx.fillStyle = b.color; ctx.fillRect(sx(b.from), top, sx(b.to) - sx(b.from), ph);
      if (b.label) {
        ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "top";
        const half = ctx.measureText(b.label).width / 2 + 4; // garder l'étiquette dans la zone tracée (graphique étroit sur téléphone)
        ctx.fillText(b.label, Math.max(left + half, Math.min(left + pw - half, (sx(b.from) + sx(b.to)) / 2)), top + 4);
      }
    }
    this.opts.drawBefore?.(ctx, scales);

    this.series.forEach((s, i) => drawSeries(ctx, s, this.style(i, s), sx, sy, lw, top + ph));

    for (const l of this.ann.hlines ?? []) {
      ctx.strokeStyle = l.color ?? fg; ctx.lineWidth = 1.5 * lw; ctx.setLineDash(l.dash ?? [6, 4]);
      ctx.beginPath(); ctx.moveTo(left, sy(l.y)); ctx.lineTo(left + pw, sy(l.y)); ctx.stroke();
      if (l.label) { ctx.setLineDash([]); ctx.fillStyle = l.color ?? fg; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(l.label, left + pw - 4, sy(l.y) - 2); }
    }
    // étiquettes des droites verticales : rangée suivante si elles se chevaucheraient
    const rowsEnd: number[] = [];
    for (const l of [...(this.ann.vlines ?? [])].sort((a, b) => a.x - b.x)) {
      ctx.strokeStyle = l.color ?? fg; ctx.lineWidth = 1.5 * lw; ctx.setLineDash(l.dash ?? [6, 4]);
      ctx.beginPath(); ctx.moveTo(sx(l.x), top); ctx.lineTo(sx(l.x), top + ph); ctx.stroke();
      if (l.label) {
        ctx.setLineDash([]); ctx.fillStyle = l.color ?? fg; ctx.textBaseline = "top";
        const w = ctx.measureText(l.label).width, right = sx(l.x) > left + pw * 0.75;
        ctx.textAlign = right ? "right" : "left";
        const x0 = right ? sx(l.x) - 4 - w : sx(l.x) + 4;
        let row = rowsEnd.findIndex((end) => end < x0);
        if (row < 0) { row = rowsEnd.length; rowsEnd.push(0); }
        rowsEnd[row] = x0 + w + 6;
        ctx.fillText(l.label, right ? sx(l.x) - 4 : sx(l.x) + 4, top + 4 + row * font * 1.25);
      }
    }
    for (const p of this.ann.points ?? []) {
      ctx.setLineDash([]); ctx.fillStyle = p.color ?? fg;
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 4.5 * lw, 0, 2 * Math.PI); ctx.fill();
      if (p.label) { ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillText(p.label, sx(p.x) + 7, sy(p.y) - 4); }
    }
    this.opts.drawAfter?.(ctx, scales);
    ctx.restore();
    ctx.strokeStyle = fg; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.strokeRect(left + 0.5, top + 0.5, pw, ph);
    this.drawHover(ctx, scales, fx, fy);
  }

  private drawHover(ctx: CanvasRenderingContext2D, s: Scales, fx: (v: number) => string, fy: (v: number) => string): void {
    const hp = this.hoverPx;
    if (!hp || hp.x < s.plot.left || hp.x > s.plot.left + s.plot.width || hp.y < s.plot.top || hp.y > s.plot.top + s.plot.height) { this.tip.style.display = "none"; return; }
    let best: { d: number; px: number; py: number; x: number; y: number; label: string } | null = null;
    for (const se of this.series) {
      if (se.legend === false && se.type !== "scatter") continue;
      for (let i = 0; i < se.x.length; i++) {
        const px = s.x(se.x[i]), py = s.y(se.y[i]);
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        const d = (px - hp.x) ** 2 + (py - hp.y) ** 2;
        if (!best || d < best.d) best = { d, px, py, x: se.x[i], y: se.y[i], label: se.label };
      }
    }
    if (!best || best.d > 60 ** 2) { this.tip.style.display = "none"; return; }
    ctx.setLineDash([]); ctx.strokeStyle = getComputedStyle(this.el).getPropertyValue("--fg"); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(best.px, best.py, 6, 0, 2 * Math.PI); ctx.stroke();
    const { x: ax, y: ay } = this.opts;
    this.tip.textContent = `${best.label} — ${ax.label} : ${fx(best.x)}${ax.unit ? " " + ax.unit : ""} ; ${ay.label} : ${fy(best.y)}${ay.unit ? " " + ay.unit : ""}`;
    this.tip.style.display = "block";
    const w = this.canvas.clientWidth;
    this.tip.style.left = `${Math.min(best.px + 12, w - this.tip.offsetWidth - 4)}px`;
    this.tip.style.top = `${Math.max(0, best.py - this.tip.offsetHeight - 10)}px`;
  }

  /** Télécharge l'image du graphique (avec titre et légende dessinés). */
  toPNG(name = this.opts.exportName ?? "graphique"): void {
    this.drawNow();
    const legend = this.series.map((s, i) => ({ s, st: this.style(i, s) })).filter(({ s }) => s.legend !== false);
    const dpr = window.devicePixelRatio || 1;
    const font = (this.scales?.font ?? 14) * dpr;
    const extraTop = this.opts.title ? font * 2 : 0;
    const lineH = font * 1.6;
    const out = document.createElement("canvas");
    out.width = this.canvas.width;
    // légende sur plusieurs lignes si besoin
    const ctx0 = out.getContext("2d")!; ctx0.font = `${font}px system-ui, sans-serif`;
    const rows: { s: Series; st: ReturnType<Chart["style"]>; x: number; row: number }[] = [];
    let x = font, row = 0;
    for (const l of legend) { const w = font * 3 + ctx0.measureText(l.s.label).width + font; if (x + w > out.width && x > font) { x = font; row++; } rows.push({ ...l, x, row }); x += w; }
    const extraBottom = legend.length ? (row + 1) * lineH + font * 0.5 : 0;
    out.height = this.canvas.height + extraTop + extraBottom;
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, out.width, out.height);
    ctx.font = `${font}px system-ui, sans-serif`; ctx.fillStyle = "#111"; ctx.textBaseline = "middle";
    if (this.opts.title) { ctx.font = `bold ${font * 1.1}px system-ui, sans-serif`; ctx.fillText(this.opts.title, font, extraTop / 2); ctx.font = `${font}px system-ui, sans-serif`; }
    ctx.drawImage(this.canvas, 0, extraTop);
    for (const r of rows) {
      const y = this.canvas.height + extraTop + r.row * lineH + lineH / 2;
      ctx.strokeStyle = r.st.color; ctx.fillStyle = r.st.color; ctx.lineWidth = 2.5 * dpr; ctx.setLineDash(r.st.dash.map((d) => d * dpr));
      if (r.s.type === "bars" || r.s.type === "band" || r.s.type === "area") { ctx.globalAlpha = 0.5; ctx.fillRect(r.x, y - font / 3, font * 2.2, font * 0.66); ctx.globalAlpha = 1; }
      else if (r.s.type !== "scatter") { ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + font * 2.2, y); ctx.stroke(); }
      ctx.setLineDash([]);
      if (r.st.marker !== "none") drawMarker(ctx, r.st.marker, r.x + font * 1.1, y, font * 0.3);
      ctx.fillStyle = "#111"; ctx.fillText(r.s.label, r.x + font * 3, y);
    }
    downloadCanvasPNG(out, name);
  }

  /** Données des séries, une colonne par grandeur. */
  getCSV(): { headers: string[]; rows: Cell[][] } {
    const ser = this.series.filter((s) => s.exportable !== false);
    const { x: ax, y: ay } = this.opts;
    const xl = ax.unit ? `${ax.label} (${ax.unit})` : ax.label;
    const yl = (s: Series) => (ay.unit ? `${s.label} — ${ay.label} (${ay.unit})` : `${s.label} — ${ay.label}`);
    const sameX = ser.length > 0 && ser.every((s) => s.x.length === ser[0].x.length && Array.from(s.x).every((v, i) => v === ser[0].x[i]));
    const headers: string[] = [], cols: Cell[][] = [];
    if (sameX) { headers.push(xl); cols.push(Array.from(ser[0].x)); }
    for (const s of ser) {
      if (!sameX) { headers.push(`${s.label} — ${xl}`); cols.push(Array.from(s.x)); }
      if (s.type === "band" && s.y2) { headers.push(`${yl(s)} min`, `${yl(s)} max`); cols.push(Array.from(s.y), Array.from(s.y2)); }
      else { headers.push(yl(s)); cols.push(Array.from(s.y)); }
    }
    return { headers, rows: columnsToRows(cols) };
  }

  toCSV(name = this.opts.exportName ?? "donnees"): void { const { headers, rows } = this.getCSV(); downloadCSV(name, headers, rows); }
}

function barWidth(s: Series): number {
  if (s.barWidth) return s.barWidth;
  return s.x.length > 1 ? Math.abs(s.x[1] - s.x[0]) * 0.9 : 1;
}

function drawSeries(ctx: CanvasRenderingContext2D, s: Series, st: { color: string; dash: number[]; marker: Marker }, sx: (v: number) => number, sy: (v: number) => number, lw: number, baseY: number) {
  const type = s.type ?? "line";
  const n = Math.min(s.x.length, s.y.length);
  ctx.globalAlpha = s.opacity ?? 1;
  ctx.strokeStyle = st.color; ctx.fillStyle = st.color;
  ctx.lineWidth = (s.width ?? 2) * lw; ctx.setLineDash(st.dash); ctx.lineJoin = "round";
  if (type === "bars") {
    const w = barWidth(s);
    ctx.setLineDash([]);
    for (let i = 0; i < n; i++) {
      const a = sx(s.x[i] - w / 2), b = sx(s.x[i] + w / 2), y = sy(s.y[i]);
      const zero = Math.min(baseY, sy(Math.max(0, Number.MIN_VALUE)));
      ctx.globalAlpha = (s.opacity ?? 1) * 0.75; ctx.fillRect(a, y, b - a, zero - y);
      ctx.globalAlpha = s.opacity ?? 1; ctx.lineWidth = 1; ctx.strokeRect(a, y, b - a, zero - y);
    }
  } else if (type === "band" && s.y2) {
    ctx.globalAlpha = (s.opacity ?? 1) * 0.25;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { if (i) ctx.lineTo(sx(s.x[i]), sy(s.y2[i])); else ctx.moveTo(sx(s.x[i]), sy(s.y2[i])); }
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(sx(s.x[i]), sy(s.y[i]));
    ctx.closePath(); ctx.fill();
  } else if (type !== "scatter") {
    ctx.beginPath();
    let pen = false, prevY = 0;
    for (let i = 0; i < n; i++) {
      const px = sx(s.x[i]), py = sy(s.y[i]);
      if (!Number.isFinite(px) || !Number.isFinite(py)) { pen = false; continue; }
      if (!pen) { ctx.moveTo(px, py); pen = true; }
      else if (type === "step") { ctx.lineTo(px, prevY); ctx.lineTo(px, py); }
      else ctx.lineTo(px, py);
      prevY = py;
    }
    ctx.stroke();
    if (type === "area" && n > 1) {
      ctx.lineTo(sx(s.x[n - 1]), baseY); ctx.lineTo(sx(s.x[0]), baseY); ctx.closePath();
      ctx.globalAlpha = (s.opacity ?? 1) * 0.25; ctx.fill();
    }
  }
  if (st.marker !== "none") {
    ctx.setLineDash([]); ctx.globalAlpha = s.opacity ?? 1; ctx.lineWidth = 1.5 * lw;
    const r = (s.markerSize ?? 4) * lw;
    for (let i = 0; i < n; i++) { const px = sx(s.x[i]), py = sy(s.y[i]); if (Number.isFinite(px) && Number.isFinite(py)) drawMarker(ctx, st.marker, px, py, r); }
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]);
}

function drawMarker(ctx: CanvasRenderingContext2D, m: Marker, x: number, y: number, r: number) {
  ctx.beginPath();
  if (m === "circle") ctx.arc(x, y, r, 0, 2 * Math.PI);
  else if (m === "square") ctx.rect(x - r, y - r, 2 * r, 2 * r);
  else if (m === "triangle") { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.1, y + r * 0.8); ctx.lineTo(x - r * 1.1, y + r * 0.8); ctx.closePath(); }
  else if (m === "diamond") { ctx.moveTo(x, y - r * 1.3); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.3); ctx.lineTo(x - r, y); ctx.closePath(); }
  else if (m === "cross") { ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); return; }
  ctx.fill();
}

function markerSVG(m: Marker, x: number, y: number, r: number, color: string): SVGElement {
  if (m === "circle") return svg("circle", { cx: x, cy: y, r, fill: color });
  if (m === "square") return svg("rect", { x: x - r, y: y - r, width: 2 * r, height: 2 * r, fill: color });
  if (m === "triangle") return svg("path", { d: `M${x} ${y - r * 1.2}L${x + r * 1.1} ${y + r * 0.8}L${x - r * 1.1} ${y + r * 0.8}Z`, fill: color });
  if (m === "diamond") return svg("path", { d: `M${x} ${y - r * 1.3}L${x + r} ${y}L${x} ${y + r * 1.3}L${x - r} ${y}Z`, fill: color });
  return svg("path", { d: `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`, stroke: color, "stroke-width": 2 });
}

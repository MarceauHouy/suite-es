// Grille de noyaux (petits N) : un noyau intact est un disque plein bleu, un noyau désintégré un carré
// orange évidé ; ceux qui viennent de se désintégrer au dernier pas sont cerclés. Forme et couleur diffèrent.
import { h, svg } from "../../core/dom";
import { isProjection, onProjectionChange } from "../../core/projection";

const INTACT = "#0072B2", DECAYED = "#D55E00";

export class NucleusGrid {
  readonly el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private decayStep: Int32Array | null = null;
  private k = 0;
  private ro: ResizeObserver;
  private unsub: () => void;

  constructor(parent: HTMLElement) {
    this.canvas = h("canvas", { role: "img", "aria-label": "Grille des noyaux" });
    const swatch = (shape: "disc" | "square" | "ring") => {
      const s = svg("svg", { width: 18, height: 18, viewBox: "0 0 18 18", "aria-hidden": "true" });
      if (shape === "disc") s.append(svg("circle", { cx: 9, cy: 9, r: 6.5, fill: INTACT }));
      else s.append(svg("rect", { x: 4, y: 4, width: 10, height: 10, fill: "#fbe3d4", stroke: DECAYED, "stroke-width": 2 }));
      if (shape === "ring") s.append(svg("circle", { cx: 9, cy: 9, r: 8, fill: "none", stroke: "#16181d", "stroke-width": 1.5 }));
      return s;
    };
    const item = (shape: "disc" | "square" | "ring", text: string) => h("span", { class: "dv-legend-item" }, swatch(shape), text);
    this.el = h("figure", { class: "panel dv-grid" },
      h("figcaption", { class: "chart-title" }, "Les noyaux un par un"),
      h("div", { class: "dv-grid-canvas" }, this.canvas),
      h("div", { class: "dv-legend" }, item("disc", "intact"), item("square", "désintégré"), item("ring", "au dernier pas")));
    parent.append(this.el);
    this.ro = new ResizeObserver(() => this.draw());
    this.ro.observe(this.el);
    this.unsub = onProjectionChange(() => this.draw());
  }

  set(decayStep: Int32Array | null, k: number): void {
    this.decayStep = decayStep; this.k = k;
    this.el.hidden = !decayStep;
    this.draw();
  }

  destroy(): void { this.ro.disconnect(); this.unsub(); }

  private draw(): void {
    const ds = this.decayStep;
    const W = this.canvas.parentElement!.clientWidth;
    if (!ds || W === 0) return;
    const N = ds.length;
    const cols = Math.ceil(Math.sqrt(N * 1.25));
    const rows = Math.ceil(N / cols);
    const cell = Math.min(W / cols, 56, (isProjection() ? 420 : 320) / rows);
    const Hh = Math.ceil(rows * cell);
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(cols * cell * dpr); this.canvas.height = Math.round(Hh * dpr);
    this.canvas.style.width = `${cols * cell}px`; this.canvas.style.height = `${Hh}px`;
    const ctx = this.canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cols * cell, Hh);
    const lw = Math.max(1, cell * 0.08) * (isProjection() ? 1.4 : 1);
    let alive = 0;
    for (let i = 0; i < N; i++) {
      const cx = (i % cols + 0.5) * cell, cy = (Math.floor(i / cols) + 0.5) * cell;
      const s = ds[i];
      if (s < 0 || s > this.k) {
        alive++;
        ctx.fillStyle = INTACT; ctx.beginPath(); ctx.arc(cx, cy, cell * 0.38, 0, 2 * Math.PI); ctx.fill();
        continue;
      }
      const a = cell * 0.26;
      ctx.fillStyle = "#fbe3d4"; ctx.strokeStyle = DECAYED; ctx.lineWidth = lw;
      ctx.fillRect(cx - a, cy - a, 2 * a, 2 * a); ctx.strokeRect(cx - a, cy - a, 2 * a, 2 * a);
      if (s === this.k && this.k > 0) {
        ctx.strokeStyle = "#16181d"; ctx.lineWidth = lw * 0.9;
        ctx.beginPath(); ctx.arc(cx, cy, cell * 0.46, 0, 2 * Math.PI); ctx.stroke();
      }
    }
    this.canvas.setAttribute("aria-label", `Grille de ${N} noyaux : ${alive} intacts, ${N - alive} désintégrés`);
  }
}

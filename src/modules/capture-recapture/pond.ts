// Étang animé : les poissons nagent au hasard ; un filet balaie l'étang et entoure les individus tirés.
import { h } from "../../core/dom";
import { isProjection, onProjectionChange } from "../../core/projection";

export interface Fish {
  /** Position normalisée dans l'étang, entre 0 et 1. */
  x: number;
  y: number;
  /** Cap de nage (rad). */
  a: number;
  /** Marque visible (symbole ⊕). */
  marked: boolean;
  /** Capturé lors de la première capture (marque visible ou perdue). */
  handled: boolean;
  /** Dans le filet en ce moment (entouré). */
  captured: boolean;
  /** Apparition progressive (0 → 1) des nouveaux arrivants. */
  fade: number;
}

const BODY = "#1f4f46", WATER_TOP = "#dceef6", WATER_BOTTOM = "#b9dbea", SHORE = "#6b5a3a";

/** Dessine un poisson, tête vers +x, centré en (x, y) ; longueur L en px. */
export function drawFish(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, L: number, f: { marked: boolean; captured: boolean }, lw: number): void {
  const c = Math.cos(a), s = Math.sin(a);
  ctx.save();
  ctx.transform(c, s, -s, c, x, y);
  ctx.fillStyle = BODY;
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.38 * L, 0.17 * L, 0, 0, 2 * Math.PI);
  ctx.moveTo(-0.3 * L, 0); ctx.lineTo(-0.56 * L, -0.17 * L); ctx.lineTo(-0.56 * L, 0.17 * L); ctx.closePath();
  ctx.fill();
  if (f.marked) {
    // marque = disque blanc cerclé de noir avec une croix : repérable sans la couleur
    const r = Math.max(5, 0.2 * L);
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#000000"; ctx.lineWidth = Math.max(1, lw * 0.6);
    ctx.beginPath(); ctx.arc(0.04 * L, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.04 * L - r * 0.7, 0); ctx.lineTo(0.04 * L + r * 0.7, 0); ctx.moveTo(0.04 * L, -r * 0.7); ctx.lineTo(0.04 * L, r * 0.7); ctx.stroke();
  }
  ctx.restore();
  if (f.captured) {
    ctx.strokeStyle = "#000000"; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(x, y, 0.62 * L, 0, 2 * Math.PI); ctx.stroke();
  }
}

export class Pond {
  readonly canvas: HTMLCanvasElement;
  fish: Fish[] = [];
  /** Pendant une capture, les individus hors du filet sont estompés. */
  focus = false;
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private w = 0;
  private hgt = 0;
  private ro: ResizeObserver;
  private unsub: () => void;
  private sweep: { t0: number; dur: number; pending: Set<number>; done: () => void } | null = null;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(parent: HTMLElement) {
    this.canvas = h("canvas", { role: "img", "aria-label": "Étang simulé vu de dessus", style: { display: "block", width: "100%", borderRadius: "var(--radius)" } });
    parent.append(this.canvas);
    this.ctx = this.canvas.getContext("2d")!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(parent);
    this.unsub = onProjectionChange(() => this.resize());
    this.resize();
    this.raf = requestAnimationFrame(this.frame);
  }

  setPopulation(n: number): void {
    this.fish = Array.from({ length: n }, () => this.newFish(1));
    this.sweep = null;
    this.focus = false;
  }

  /** Arrivée de nouveaux individus (non marqués). */
  add(n: number): void { for (let i = 0; i < n; i++) this.fish.push(this.newFish(0)); }

  /** Lance le filet ; les individus `indices` sont entourés quand il passe sur eux, puis `done` est appelé. */
  capture(indices: number[], done: () => void): void {
    this.focus = true;
    this.sweep = { t0: performance.now(), dur: this.reduced ? 300 : 1600, pending: new Set(indices), done };
  }

  release(): void { for (const f of this.fish) f.captured = false; this.focus = false; }

  destroy(): void { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.unsub(); }

  private newFish(fade: number): Fish {
    return { x: Math.random(), y: Math.random(), a: Math.random() * 2 * Math.PI, marked: false, handled: false, captured: false, fade };
  }

  private resize(): void {
    const w = this.canvas.parentElement?.clientWidth ?? 0;
    if (!w) return;
    const dpr = window.devicePixelRatio || 1;
    this.w = w;
    this.hgt = Math.round(Math.min(isProjection() ? 520 : 460, Math.max(260, w * 0.5)));
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(this.hgt * dpr);
    this.canvas.style.height = `${this.hgt}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private fishLength(): number {
    const L = Math.min(30, Math.max(10, 0.9 * Math.sqrt((this.w * this.hgt) / Math.max(1, this.fish.length))));
    return isProjection() ? L * 1.25 : L;
  }

  private frame = (t: number) => {
    const dt = Math.min(0.05, (t - (this.last || t)) / 1000);
    this.last = t;
    this.update(dt, t);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number, t: number): void {
    const v = (this.reduced ? 8 : 28) * dt;
    const w = this.w || 1, hh = this.hgt || 1;
    for (const f of this.fish) {
      f.fade = Math.min(1, f.fade + dt * 1.5);
      if (f.captured) continue;
      f.a += (Math.random() - 0.5) * 3 * dt;
      f.x += (Math.cos(f.a) * v) / w;
      f.y += (Math.sin(f.a) * v) / hh;
      if (f.x < 0 || f.x > 1) { f.x = Math.min(1, Math.max(0, f.x)); f.a = Math.PI - f.a; }
      if (f.y < 0 || f.y > 1) { f.y = Math.min(1, Math.max(0, f.y)); f.a = -f.a; }
    }
    const sw = this.sweep;
    if (!sw) return;
    const p = (t - sw.t0) / sw.dur;
    for (const i of sw.pending) if (this.fish[i].x <= p * 1.1 - 0.05 || p >= 1) { this.fish[i].captured = true; sw.pending.delete(i); }
    if (p >= 1) { this.sweep = null; sw.done(); }
  }

  private draw(): void {
    const { ctx, w, hgt } = this;
    if (!w) return;
    const lw = isProjection() ? 3 : 2, L = this.fishLength(), pad = L * 0.6 + 6;
    ctx.clearRect(0, 0, w, hgt);
    const g = ctx.createLinearGradient(0, 0, 0, hgt);
    g.addColorStop(0, WATER_TOP); g.addColorStop(1, WATER_BOTTOM);
    ctx.fillStyle = g; ctx.strokeStyle = SHORE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(2, 2, w - 4, hgt - 4, 28); ctx.fill(); ctx.stroke();
    const px = (f: Fish) => pad + f.x * (w - 2 * pad), py = (f: Fish) => pad + f.y * (hgt - 2 * pad);
    for (const pass of [false, true]) {
      for (const f of this.fish) {
        if (f.captured !== pass) continue;
        ctx.globalAlpha = f.fade * (this.focus && !f.captured ? 0.22 : 1);
        drawFish(ctx, px(f), py(f), f.a, L, f, lw);
      }
    }
    ctx.globalAlpha = 1;
    if (this.sweep) this.drawNet((performance.now() - this.sweep.t0) / this.sweep.dur, pad, lw);
  }

  private drawNet(p: number, pad: number, lw: number): void {
    const { ctx, w, hgt } = this;
    const x = pad + (p * 1.1 - 0.05) * (w - 2 * pad), bw = 28;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - bw / 2, 4, bw, hgt - 8); ctx.clip();
    ctx.fillStyle = "rgba(20, 20, 20, 0.12)"; ctx.fillRect(x - bw / 2, 0, bw, hgt);
    ctx.strokeStyle = "rgba(20, 20, 20, 0.6)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = -bw; y < hgt + bw; y += 8) { ctx.moveTo(x - bw / 2, y); ctx.lineTo(x + bw / 2, y + bw); ctx.moveTo(x + bw / 2, y); ctx.lineTo(x - bw / 2, y + bw); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#000000"; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x - bw / 2, 4); ctx.lineTo(x - bw / 2, hgt - 4); ctx.moveTo(x + bw / 2, 4); ctx.lineTo(x + bw / 2, hgt - 4); ctx.stroke();
  }
}

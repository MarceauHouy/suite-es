// Réseaux 2D de silice (schéma de Zachariasen, 1932) : chaque Si est lié à 3 O, chaque O relie 2 Si.
// Cristal : réseau en nid d'abeilles (anneaux de 6 Si). Verre : mêmes liaisons locales, mais des
// transformations de Stone-Wales créent des anneaux de 5 et 7 Si, puis le réseau est relaxé.
import type { Rng } from "../../core/math";

export interface Reseau { si: { x: number; y: number }[]; liaisons: [number, number][] }

/** Nid d'abeilles « en mur de briques » : nœud (i, j), liaison verticale vers j + 1 quand i + j est pair. */
export function nidAbeilles(cols: number, rows: number): Reseau {
  const si: Reseau["si"] = [], liaisons: Reseau["liaisons"] = [];
  const id = (i: number, j: number) => j * cols + i;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    si.push({ x: (i * Math.sqrt(3)) / 2, y: 1.5 * j + ((i + j) % 2 === 0 ? 0.5 : 0) });
    if (i + 1 < cols) liaisons.push([id(i, j), id(i + 1, j)]);
    if ((i + j) % 2 === 0 && j + 1 < rows) liaisons.push([id(i, j), id(i, j + 1)]);
  }
  return { si, liaisons };
}

const voisins = (r: Reseau) => {
  const v: number[][] = r.si.map(() => []);
  for (const [a, b] of r.liaisons) { v[a].push(b); v[b].push(a); }
  return v;
};

/** Plus court chemin de a à b sans passer par les nœuds interdits (Infinity au-delà de max pas). */
function distance(v: number[][], a: number, b: number, interdits: number[], max = 6): number {
  const vu = new Set([a, ...interdits]);
  let front = [a];
  for (let d = 1; d <= max; d++) {
    const suiv: number[] = [];
    for (const n of front) for (const m of v[n]) {
      if (m === b) return d;
      if (!vu.has(m)) { vu.add(m); suiv.push(m); }
    }
    front = suiv;
  }
  return Infinity;
}

/** Relaxation : liaisons de longueur 1 et angles de 120° (voisins d'un même Si à distance √3). */
function relaxer(r: Reseau, iterations = 400) {
  const v = voisins(r);
  const ressorts: [number, number, number][] = r.liaisons.map(([a, b]) => [a, b, 1]);
  v.forEach((ns) => { for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) ressorts.push([ns[i], ns[j], Math.sqrt(3)]); });
  for (let it = 0; it < iterations; it++) for (const [a, b, l0] of ressorts) {
    const p = r.si[a], q = r.si[b];
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1e-9;
    const f = (0.1 * (d - l0)) / d;
    p.x += f * dx; p.y += f * dy; q.x -= f * dx; q.y -= f * dy;
  }
}

/**
 * Applique des transformations de Stone-Wales (rotation d'une liaison de 90°) : quatre anneaux de 6
 * deviennent 5-7-5-7. On refuse celles qui créeraient un anneau de moins de 5 ou de plus de 7 Si.
 * Le nombre de liaisons et la coordinence (3) de chaque Si sont conservés. Renvoie le nombre appliqué.
 */
export function stoneWales(r: Reseau, rng: Rng, tours = 3, parTour = 12): number {
  let total = 0;
  for (let t = 0; t < tours; t++) {
    const v = voisins(r), pris = new Set<number>();
    let n = 0;
    for (const k of rng.shuffle(r.liaisons.map((_, i) => i))) {
      if (n >= parTour) break;
      const [u, w] = r.liaisons[k];
      if (v[u].length !== 3 || v[w].length !== 3) continue;
      const P = r.si[u], dx = r.si[w].x - P.x, dy = r.si[w].y - P.y;
      const cote = (a: number, o: { x: number; y: number }) => dx * (r.si[a].y - o.y) - dy * (r.si[a].x - o.x) > 0;
      const gaucheDabord = (ns: number[], o: { x: number; y: number }) => (cote(ns[0], o) ? ns : [ns[1], ns[0]]);
      const [a1, a2] = gaucheDabord(v[u].filter((x) => x !== w), P);
      const [b1, b2] = gaucheDabord(v[w].filter((x) => x !== u), r.si[w]);
      const groupe = [u, w, a1, a2, b1, b2];
      if (groupe.some((x) => pris.has(x)) || !cote(a1, P) || cote(a2, P) || !cote(b1, r.si[w]) || cote(b2, r.si[w])) continue;
      // tailles des anneaux après rotation : gauche et droite perdent 1 Si, ceux des extrémités en gagnent 1
      const gauche = distance(v, a1, b1, [u, w]) + 2, droite = distance(v, a2, b2, [u, w]) + 2;
      const finU = distance(v, a1, a2, [u]) + 3, finW = distance(v, b1, b2, [w]) + 3;
      if (gauche < 5 || droite < 5 || finU > 7 || finW > 7) continue;
      r.liaisons = r.liaisons.map(([x, y]) => {
        const e = (p: number, q: number) => (x === p && y === q) || (x === q && y === p);
        return e(u, a1) ? [w, a1] : e(w, b2) ? [u, b2] : [x, y];
      });
      v[u] = [w, a2, b2]; v[w] = [u, a1, b1];
      v[a1] = v[a1].map((x) => (x === u ? w : x)); v[b2] = v[b2].map((x) => (x === w ? u : x));
      const mx = P.x + dx / 2, my = P.y + dy / 2;
      r.si[u] = { x: mx + dy / 2, y: my - dx / 2 }; // u passe à droite, w à gauche (rotation de 90°)
      r.si[w] = { x: mx - dy / 2, y: my + dx / 2 };
      for (const x of groupe) pris.add(x);
      n++;
    }
    relaxer(r);
    total += n;
  }
  return total;
}

export function verre(cols: number, rows: number, rng: Rng): Reseau {
  const r = nidAbeilles(cols, rows);
  stoneWales(r, rng);
  return r;
}

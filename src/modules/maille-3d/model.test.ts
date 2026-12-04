import { describe, it, expect } from "vitest";
import { cristal, entitesParMaille, etapesComptage, masseVolumique, compacite, positionsBloc, sitePositions, masseMaille, volumeMaille } from "./model";
import { nidAbeilles, verre, type Reseau } from "./reseau";
import { createRng } from "../../core/math";
import { NA } from "../../core/constants";

const cs = cristal("cs"), cfc = cristal("cfc"), nacl = cristal("nacl");

describe("positions des sites", () => {
  it("8 sommets, 12 arêtes, 6 faces, 1 centre", () => {
    expect(["sommet", "arete", "face", "centre"].map((s) => sitePositions(s as never).length)).toEqual([8, 12, 6, 1]);
  });
  it("bloc 2×2×2 : 27 nœuds en CS, 63 en CFC", () => {
    expect(positionsBloc("sommet", 2)).toHaveLength(27);
    expect(positionsBloc("sommet", 2).length + positionsBloc("face", 2).length).toBe(63);
  });
});

describe("comptage par maille", () => {
  it("Z = 1 (CS), 4 (CFC), 4 Na⁺ et 4 Cl⁻ (NaCl)", () => {
    expect(entitesParMaille(cs.especes[0])).toBe(1);
    expect(entitesParMaille(cfc.especes[0])).toBe(4);
    expect(nacl.especes.map(entitesParMaille)).toEqual([4, 4]);
  });
  it("étapes : sommets 8 × 1/8, faces 6 × 1/2, arêtes 12 × 1/4, centre 1", () => {
    expect(etapesComptage(nacl).map((e) => [e.n, e.contribution])).toEqual([[8, 1], [6, 3], [12, 3], [1, 1]]);
  });
});

describe("masse volumique ρ = Z·M/(N_A·a³)", () => {
  it("polonium α ≈ 9,2–9,3 g/cm³", () => { const r = masseVolumique(cs); expect(r).toBeGreaterThan(9.2); expect(r).toBeLessThan(9.3); });
  it("cuivre ≈ 8,93–8,96 g/cm³", () => { const r = masseVolumique(cfc); expect(r).toBeGreaterThan(8.93); expect(r).toBeLessThan(8.96); });
  it("NaCl ≈ 2,16–2,17 g/cm³", () => { const r = masseVolumique(nacl); expect(r).toBeGreaterThan(2.16); expect(r).toBeLessThan(2.17); });
  it("décomposition m/V cohérente", () => {
    expect(masseMaille(cfc)).toBeCloseTo((4 * 63.55) / NA, 30);
    expect(volumeMaille(cfc)).toBeCloseTo(4.724e-23, 25);
  });
});

describe("compacité", () => {
  it("CS : π/6 ≈ 0,524", () => { expect(compacite(cs)).toBeCloseTo(Math.PI / 6, 12); expect(compacite(cs)).toBeCloseTo(0.524, 3); });
  it("CFC : π/(3√2) ≈ 0,740", () => { expect(compacite(cfc)).toBeCloseTo(Math.PI / (3 * Math.SQRT2), 12); expect(compacite(cfc)).toBeCloseTo(0.740, 3); });
  it("NaCl : ions tangents sur l'arête", () => {
    const [cl, na] = nacl.especes;
    expect(2 * (cl.rayon(nacl.a) + na.rayon(nacl.a))).toBeCloseTo(nacl.a, 9);
  });
});

/** Taille du plus petit anneau contenant la liaison a–b. */
function plusPetitAnneau(r: Reseau, a: number, b: number): number {
  const v: number[][] = r.si.map(() => []);
  for (const [x, y] of r.liaisons) if (!((x === a && y === b) || (x === b && y === a))) { v[x].push(y); v[y].push(x); }
  const d = new Map([[a, 0]]); let front = [a];
  while (front.length) {
    const s: number[] = [];
    for (const n of front) for (const m of v[n]) if (!d.has(m)) { d.set(m, d.get(n)! + 1); s.push(m); }
    front = s;
  }
  return (d.get(b) ?? Infinity) + 1;
}

describe("réseaux 2D de silice", () => {
  const degres = (r: Reseau) => { const g = r.si.map(() => 0); for (const [a, b] of r.liaisons) { g[a]++; g[b]++; } return g; };
  it("cristal : chaque Si intérieur a 3 voisins, anneaux de 6", () => {
    const r = nidAbeilles(10, 8);
    expect(Math.max(...degres(r))).toBe(3);
    for (const [a, b] of r.liaisons) expect(plusPetitAnneau(r, a, b)).toBeGreaterThanOrEqual(6);
    for (const [a, b] of r.liaisons) expect(Math.hypot(r.si[a].x - r.si[b].x, r.si[a].y - r.si[b].y)).toBeCloseTo(1, 9);
  });
  it("verre : mêmes liaisons et coordinences, anneaux de 5 à 7 Si", () => {
    const c = nidAbeilles(16, 12), r = verre(16, 12, createRng(3));
    expect(r.liaisons).toHaveLength(c.liaisons.length);
    expect(degres(r).sort()).toEqual(degres(c).sort());
    const g = degres(r);
    const tailles = r.liaisons.filter(([a, b]) => g[a] === 3 && g[b] === 3).map(([a, b]) => plusPetitAnneau(r, a, b));
    expect(Math.min(...tailles)).toBe(5);
    expect(tailles.every((t) => t <= 7)).toBe(true);
  });
});

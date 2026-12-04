import { describe, it, expect } from "vitest";
import { score, tousLesArbres, nombreArbres, parcimonie, cle, clades, placerCaracteres, ancetreCommun, placements, retirer, feuilles, type Matrice, type Arbre } from "./model";
import { JEUX } from "./jeux";

const jeu = (id: string) => JEUX.find((j) => j.id === id)!.matrice;
const T = (m: Matrice, ...noms: string[]) => noms.map((n) => m.taxons.indexOf(n)).sort((a, b) => a - b).join(",");

describe("dénombrement", () => {
  it("(2n − 5)!! : 4 → 3, 5 → 15, 6 → 105, 8 → 10 395 ; l'énumération donne le même nombre", () => {
    expect([4, 5, 6, 8].map(nombreArbres)).toEqual([3, 15, 105, 10395]);
    for (const n of [4, 5, 6, 7]) { let c = 0; tousLesArbres([...Array(n - 1).keys()].map((i) => i + 1), () => c++); expect(c).toBe(nombreArbres(n)); }
  });
});

describe("Fitch", () => {
  // 4 taxons, groupe externe O ; caractère 1 : A,B dérivés ; caractère 2 : B,C dérivés
  const m: Matrice = { taxons: ["O", "A", "B", "C"], caracteres: ["c1", "c2"], etats: [[0, 0], [1, 0], [1, 1], [0, 1]], externe: 0 };
  it("score calculé à la main", () => {
    expect(score(m, [[1, 2], 3])).toBe(3); // c1 : 1 changement, c2 : 2
    expect(score(m, [[2, 3], 1])).toBe(3);
    expect(score(m, [[1, 3], 2])).toBe(4);
  });
  it("inconnu (?) ne coûte rien", () => {
    const m2: Matrice = { ...m, etats: [[0, 0], [1, null], [1, 1], [0, 1]] };
    expect(score(m2, [[1, 2], 3])).toBe(2);
  });
  it("placement des innovations sur les branches", () => {
    const p = placerCaracteres(m, [[1, 2], 3]);
    expect(p.get(cle([1, 2]))!.changements).toEqual([{ caractere: 0, vers: 1 }]);
  });
});

describe("jeux de données", () => {
  it("vertébrés : arbre attendu, unique, score = nombre de caractères (aucune homoplasie)", () => {
    const m = jeu("vertebres"), r = parcimonie(m);
    expect(r.exhaustif).toBe(true);
    expect(r.meilleurs.length).toBe(1);
    expect(r.score).toBe(m.caracteres.length);
    const c = clades(r.meilleurs[0]);
    expect(c.has(T(m, "Crocodile", "Poulet"))).toBe(true);
    expect(c.has(T(m, "Lézard", "Crocodile", "Poulet"))).toBe(true);
    expect(c.has(T(m, "Lézard", "Crocodile", "Poulet", "Souris"))).toBe(true);
    expect(c.has(T(m, "Perche", "Grenouille", "Lézard", "Crocodile", "Poulet", "Souris"))).toBe(true);
  });
  it("hominoïdes : le chimpanzé est plus proche de l'Homme que du gorille", () => {
    const m = jeu("hominoides"), r = parcimonie(m);
    expect(r.meilleurs.every((a) => clades(a).has(T(m, "Chimpanzé", "Homme")))).toBe(true);
  });
  it("lignée humaine : 9 taxons traités exhaustivement (135 135 arbres), genre Homo monophylétique", () => {
    const m = jeu("lignee"), r = parcimonie(m);
    expect(r.examines).toBe(135135);
    expect(r.meilleurs.every((a) => clades(a).has(T(m, "Homo habilis", "Homo erectus", "Homo neanderthalensis", "Homo sapiens")))).toBe(true);
  });
  it("ancêtre commun et placement d'un fossile", () => {
    const m = jeu("vertebres"), best = parcimonie(m).meilleurs[0];
    const mrca = ancetreCommun(best, m.taxons.indexOf("Poulet"), m.taxons.indexOf("Souris"))!;
    expect(feuilles(mrca).length).toBe(4); // amniotes
    const k = m.taxons.indexOf("Crocodile");
    const base = retirer(best, k) as Arbre;
    const p = placements(m, base, k).sort((a, b) => a.score - b.score);
    expect(p[0].score).toBe(m.caracteres.length);
    expect(p[0].sous.map((i) => m.taxons[i])).toEqual(["Poulet"]); // greffé à côté du poulet
    expect(p[1].score).toBeGreaterThan(p[0].score);
  });
  it("heuristique au-delà de 9 taxons : trouve l'arbre optimal sur un jeu sans homoplasie", () => {
    const n = 11, m: Matrice = { taxons: [...Array(n)].map((_, i) => `T${i}`), caracteres: [...Array(n - 2)].map((_, j) => `c${j}`),
      etats: [...Array(n)].map((_, i) => [...Array(n - 2)].map((_, j) => (i > j + 1 ? 1 : 0) as 0 | 1)), externe: 0 };
    const r = parcimonie(m);
    expect(r.exhaustif).toBe(false);
    expect(r.score).toBe(n - 2);
  });
});

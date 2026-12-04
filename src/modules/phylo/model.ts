// Parcimonie de Fitch sur des caractères binaires (0 ancestral, 1 dérivé, ? inconnu), arbres enracinés sur un groupe externe.

/** Arbre enraciné binaire : feuille = indice du taxon, nœud = paire de sous-arbres. */
export type Arbre = number | [Arbre, Arbre];
export type Etat = 0 | 1 | null; // null = inconnu (?)

export interface Matrice { taxons: string[]; caracteres: string[]; etats: Etat[][]; externe: number }

/** Masques de bits (un bit par caractère, 32 caractères au plus) : états possibles 0 et 1 de chaque taxon. */
function masques(m: Matrice) {
  return m.etats.map((ligne) => {
    let p0 = 0, p1 = 0;
    ligne.forEach((e, j) => { if (e !== 1) p0 |= 1 << j; if (e !== 0) p1 |= 1 << j; });
    return [p0, p1] as const;
  });
}
const popcount = (x: number) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export const MAX_CARACTERES = 32;

/** Nombre minimal de changements d'état (score de parcimonie) de l'arbre, groupe externe à la racine. */
export function score(m: Matrice, ingroupe: Arbre, mk = masques(m)): number {
  let cout = 0;
  const desc = (a: Arbre): readonly [number, number] => {
    if (typeof a === "number") return mk[a];
    const [g0, g1] = desc(a[0]), [d0, d1] = desc(a[1]);
    const i0 = g0 & d0, i1 = g1 & d1, vide = ~(i0 | i1);
    cout += popcount(vide & (g0 | g1 | d0 | d1));
    return [i0 | (vide & (g0 | d0)), i1 | (vide & (g1 | d1))];
  };
  const [a0, a1] = desc(ingroupe), [e0, e1] = mk[m.externe];
  const i0 = a0 & e0, i1 = a1 & e1;
  cout += popcount(~(i0 | i1) & (a0 | a1 | e0 | e1));
  return cout;
}

/** Tous les arbres obtenus en greffant la feuille k sur chaque branche de t (y compris au-dessus de sa racine). */
export function greffes(t: Arbre, k: number): Arbre[] {
  const out: Arbre[] = [[t, k]];
  if (typeof t !== "number") {
    for (const g of greffes(t[0], k)) out.push([g, t[1]]);
    for (const d of greffes(t[1], k)) out.push([t[0], d]);
  }
  return out;
}

/** Énumère tous les arbres enracinés des taxons donnés : (2m − 3)!! arbres pour m taxons. */
export function tousLesArbres(taxons: number[], visite: (a: Arbre) => void): void {
  if (taxons.length === 1) { visite(taxons[0]); return; }
  const rec = (t: Arbre, i: number) => {
    if (i === taxons.length) { visite(t); return; }
    for (const g of greffes(t, taxons[i])) rec(g, i + 1);
  };
  rec(taxons[0], 1);
}

/** (2n − 5)!! : nombre d'arbres non enracinés à n taxons (= arbres enracinés de l'ingroupe sur un groupe externe). */
export function nombreArbres(n: number): number {
  let r = 1;
  for (let k = 3; k <= 2 * n - 5; k += 2) r *= k;
  return r;
}

export const MAX_EXHAUSTIF = 9;
export interface Resultat { meilleurs: Arbre[]; score: number; exhaustif: boolean; examines: number }

/** Arbres les plus parcimonieux (au plus `max` ex aequo gardés). Exhaustif jusqu'à 9 taxons, heuristique au-delà. */
export function parcimonie(m: Matrice, max = 50): Resultat {
  const ing = m.taxons.map((_, i) => i).filter((i) => i !== m.externe);
  const mk = masques(m);
  let best = Infinity, meilleurs: Arbre[] = [], examines = 0;
  const garder = (a: Arbre) => {
    examines++;
    const s = score(m, a, mk);
    if (s < best) { best = s; meilleurs = [a]; } else if (s === best && meilleurs.length < max) meilleurs.push(a);
  };
  if (m.taxons.length <= MAX_EXHAUSTIF) { tousLesArbres(ing, garder); return { meilleurs, score: best, exhaustif: true, examines }; }
  // Heuristique : addition pas à pas (meilleure greffe à chaque étape), répétée avec plusieurs ordres d'addition.
  let graine = 1;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  for (let essai = 0; essai < 20; essai++) {
    const ordre = essai === 0 ? [...ing] : [...ing].sort(() => alea() - 0.5);
    let t: Arbre = ordre[0];
    for (let i = 1; i < ordre.length; i++) {
      let bs = Infinity, bt: Arbre = t;
      for (const g of greffes(t, ordre[i])) { const s = score(m, g, mk); if (s < bs) { bs = s; bt = g; } }
      t = bt;
    }
    // Amélioration locale : on retire chaque taxon et on le regreffe au meilleur endroit.
    let ameliore = true;
    while (ameliore) {
      ameliore = false;
      for (const k of ing) {
        const sans = retirer(t, k);
        if (sans === null) continue;
        for (const g of greffes(sans, k)) { examines++; if (score(m, g, mk) < score(m, t, mk)) { t = g; ameliore = true; } }
      }
    }
    if (!meilleurs.some((a) => memeArbre(a, t))) garder(t);
  }
  return { meilleurs, score: best, exhaustif: false, examines };
}

export function feuilles(a: Arbre): number[] { return typeof a === "number" ? [a] : [...feuilles(a[0]), ...feuilles(a[1])]; }
export function retirer(a: Arbre, k: number): Arbre | null {
  if (typeof a === "number") return a === k ? null : a;
  const g = retirer(a[0], k), d = retirer(a[1], k);
  if (g === null) return d;
  if (d === null) return g;
  return [g, d];
}
/** Égalité de topologie (ordre des enfants indifférent). */
export function memeArbre(a: Arbre, b: Arbre): boolean { return cle(a) === cle(b); }
export function cle(a: Arbre): string {
  if (typeof a === "number") return String(a);
  const [x, y] = [cle(a[0]), cle(a[1])].sort();
  return `(${x},${y})`;
}

/** Clades (ensembles de taxons) de l'arbre, sous forme de clés triées. */
export function clades(a: Arbre): Set<string> {
  const s = new Set<string>();
  const rec = (t: Arbre): number[] => {
    if (typeof t === "number") return [t];
    const f = [...rec(t[0]), ...rec(t[1])].sort((x, y) => x - y);
    s.add(f.join(","));
    return f;
  };
  rec(a);
  return s;
}

export interface Changement { caractere: number; vers: 0 | 1 }
export interface NoeudPlace { arbre: Arbre; etats: (0 | 1)[]; changements: Changement[] }

/**
 * Reconstruit un état à chaque nœud (Fitch descendant puis montant ; à la racine on préfère 0, l'état ancestral)
 * et liste les changements sur la branche qui mène à chaque nœud. Renvoie une table indexée par la clé du sous-arbre.
 */
export function placerCaracteres(m: Matrice, ingroupe: Arbre): Map<string, NoeudPlace> {
  const nc = m.caracteres.length;
  const ens = new Map<Arbre, Set<0 | 1>[]>();
  const feuille = (i: number) => m.etats[i].map((e) => new Set<0 | 1>(e === null ? [0, 1] : [e]));
  const desc = (a: Arbre): Set<0 | 1>[] => {
    const r = typeof a === "number" ? feuille(a) : (() => {
      const g = desc(a[0]), d = desc(a[1]);
      return g.map((sg, j) => { const i = new Set([...sg].filter((x) => d[j].has(x))); return i.size ? i : new Set([...sg, ...d[j]]); });
    })();
    ens.set(a, r);
    return r;
  };
  const sIn = desc(ingroupe), sEx = feuille(m.externe);
  const racine = sIn.map((s, j) => { const i = new Set([...s].filter((x) => sEx[j].has(x))); return i.size ? i : new Set([...s, ...sEx[j]]); });
  const etatRacine = racine.map((s) => (s.has(0) ? 0 : 1) as 0 | 1);
  const out = new Map<string, NoeudPlace>();
  const monte = (a: Arbre, parent: (0 | 1)[]) => {
    const s = ens.get(a)!;
    const etats = parent.map((p, j) => (s[j].has(p) ? p : ([...s[j]][0] as 0 | 1)));
    const changements: Changement[] = [];
    for (let j = 0; j < nc; j++) if (etats[j] !== parent[j]) changements.push({ caractere: j, vers: etats[j] });
    out.set(cle(a), { arbre: a, etats, changements });
    if (typeof a !== "number") { monte(a[0], etats); monte(a[1], etats); }
  };
  monte(ingroupe, etatRacine);
  const ext = etatRacine.map((p, j) => (sEx[j].has(p) ? p : ([...sEx[j]][0] as 0 | 1)));
  out.set(cle(m.externe), { arbre: m.externe, etats: ext, changements: ext.flatMap((e, j) => (e !== etatRacine[j] ? [{ caractere: j, vers: e }] : [])) });
  return out;
}

/** Plus petit sous-arbre contenant les deux taxons (leur plus proche ancêtre commun dans l'ingroupe). */
export function ancetreCommun(a: Arbre, x: number, y: number): Arbre | null {
  const f = feuilles(a);
  if (!f.includes(x) || !f.includes(y)) return null;
  if (typeof a === "number") return a;
  return ancetreCommun(a[0], x, y) ?? ancetreCommun(a[1], x, y) ?? a;
}

/** Scores de toutes les positions possibles d'un taxon (fossile) greffé sur un arbre des autres taxons. */
export function placements(m: Matrice, base: Arbre, k: number): { arbre: Arbre; score: number; sous: number[] }[] {
  const mk = masques(m);
  const out: { arbre: Arbre; score: number; sous: number[] }[] = [];
  const rec = (t: Arbre, remonte: (x: Arbre) => Arbre) => {
    const a = remonte([t, k]);
    out.push({ arbre: a, score: score(m, a, mk), sous: feuilles(t) });
    if (typeof t !== "number") { rec(t[0], (x) => remonte([x, t[1]])); rec(t[1], (x) => remonte([t[0], x])); }
  };
  rec(base, (x) => x);
  return out;
}

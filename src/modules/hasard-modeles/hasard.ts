// Modèle des onglets « Simulations aléatoires » et « Fluctuation d'échantillonnage » (sans DOM).
import { createRng, ciProportion95, type Rng } from "../../core/math";

export interface Experience {
  issues: string[];
  probas: number[];
  /** Issue suivie par défaut pour la courbe des fréquences. */
  suivie: number;
}

export type IdExperience = "piece" | "de" | "de-truque" | "urne" | "naissance" | "croix-pile" | "trois-des" | "perso";

export interface ReglagesExperience {
  /** Nombres de boules rouges, vertes, bleues dans l'urne. */
  urne: [number, number, number];
  /** Probabilité du succès pour l'expérience personnalisée. */
  p: number;
  /** Modèle des naissances : équiprobable ou rapport de 105 garçons pour 100 filles. */
  naissance: "egal" | "reel";
}

/** Probabilité qu'une naissance soit celle d'une fille avec 105 garçons pour 100 filles. */
export const P_FILLE_REEL = 100 / 205;

/** Loi exacte de la somme de trois dés équilibrés (sommes 3 à 18), par dénombrement des 216 issues. */
export function loiTroisDes(): number[] {
  const c = new Array<number>(16).fill(0);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let d = 1; d <= 6; d++) c[a + b + d - 3]++;
  return c.map((k) => k / 216);
}

export function construireExperience(id: IdExperience, r: ReglagesExperience): Experience {
  switch (id) {
    case "piece": return { issues: ["Pile", "Face"], probas: [0.5, 0.5], suivie: 0 };
    case "de": return { issues: ["1", "2", "3", "4", "5", "6"], probas: new Array(6).fill(1 / 6), suivie: 5 };
    // dé truqué : le 6 sort avec la probabilité 0,3 et les autres faces avec 0,14
    case "de-truque": return { issues: ["1", "2", "3", "4", "5", "6"], probas: [0.14, 0.14, 0.14, 0.14, 0.14, 0.3], suivie: 5 };
    case "urne": {
      const u = r.urne[0] + r.urne[1] + r.urne[2] > 0 ? r.urne : [1, 0, 0]; // urne vide : on garde au moins une boule
      const tot = u[0] + u[1] + u[2];
      return { issues: ["Rouge", "Verte", "Bleue"], probas: u.map((k) => k / tot), suivie: 0 };
    }
    case "naissance": {
      const pf = r.naissance === "egal" ? 0.5 : P_FILLE_REEL;
      return { issues: ["Fille", "Garçon"], probas: [pf, 1 - pf], suivie: 0 };
    }
    // d'Alembert : « croix ou pile » en deux lancers ; au moins un pile a la probabilité 3/4 (et non 2/3)
    case "croix-pile": return { issues: ["Au moins un pile", "Aucun pile"], probas: [0.75, 0.25], suivie: 0 };
    case "trois-des": return { issues: Array.from({ length: 16 }, (_, i) => String(i + 3)), probas: loiTroisDes(), suivie: 7 };
    case "perso": return { issues: ["Succès", "Échec"], probas: [r.p, 1 - r.p], suivie: 0 };
  }
}

/** Tirage d'une issue selon une loi discrète. */
export function tirer(rng: Rng, probas: number[]): number {
  let u = rng.next();
  for (let i = 0; i < probas.length; i++) { u -= probas[i]; if (u < 0) return i; }
  // arrondis flottants : on renvoie la dernière issue de probabilité non nulle
  for (let i = probas.length - 1; i >= 0; i--) if (probas[i] > 0) return i;
  return 0;
}

/** Une série de répétitions indépendantes d'une même expérience (résultats conservés). */
export class Serie {
  private rng: Rng;
  private res = new Uint8Array(1024);
  n = 0;
  constructor(seed: number, private probas: number[]) { this.rng = createRng(seed); }

  lancer(k: number): void {
    if (this.n + k > this.res.length) {
      const r = new Uint8Array(Math.max(this.n + k, this.res.length * 2)); r.set(this.res); this.res = r;
    }
    for (let i = 0; i < k; i++) this.res[this.n++] = tirer(this.rng, this.probas);
  }

  /** Effectif de chaque issue. */
  comptes(nbIssues: number): number[] {
    const c = new Array<number>(nbIssues).fill(0);
    for (let i = 0; i < this.n; i++) c[this.res[i]]++;
    return c;
  }

  /** Les `k` derniers résultats (indices d'issues). */
  derniers(k: number): number[] { return Array.from(this.res.subarray(Math.max(0, this.n - k), this.n)); }

  /** Fréquence de l'issue après chaque répétition, sous-échantillonnée (~maxPoints points). */
  courbe(issue: number, maxPoints = 2000): { x: number[]; y: number[] } {
    const x: number[] = [], y: number[] = [];
    const pas = Math.max(1, Math.ceil(this.n / maxPoints));
    let c = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.res[i] === issue) c++;
      const rang = i + 1;
      if (rang <= 200 || rang % pas === 0 || rang === this.n) { x.push(rang); y.push(c / rang); }
    }
    return { x, y };
  }
}

// ---------- Fluctuation d'échantillonnage ----------

/** Demi-largeur de l'intervalle de fluctuation du programme de seconde : 1/√n. */
export const demiLargeurSeconde = (n: number) => 1 / Math.sqrt(n);

/** Demi-largeur de l'intervalle de fluctuation à 95 % (approximation normale) : 1,96·√(p(1−p)/n). */
export const demiLargeur95 = (p: number, n: number) => 1.96 * Math.sqrt((p * (1 - p)) / n);

/** Fréquences observées dans N échantillons de taille n d'une population de proportion p. */
export function frequencesEchantillons(p: number, n: number, N: number, seed: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: N }, () => rng.binomial(n, p) / n);
}

/** Proportion des valeurs dans [lo ; hi] (bornes incluses, tolérance aux arrondis flottants). */
export function proportionDans(v: ArrayLike<number>, lo: number, hi: number): number {
  let k = 0;
  for (let i = 0; i < v.length; i++) if (v[i] >= lo - 1e-12 && v[i] <= hi + 1e-12) k++;
  return v.length ? k / v.length : NaN;
}

export interface Decision {
  f: number;
  seconde: { lo: number; hi: number; compatible: boolean };
  ic95: { lo: number; hi: number; compatible: boolean };
  /** Fourchette de confiance à 95 % pour la proportion inconnue (Wilson). */
  confiance: { low: number; high: number };
  /** Conditions usuelles d'utilisation : n ≥ 30, np ≥ 5, n(1 − p) ≥ 5. */
  conditionsOk: boolean;
}

/** Prise de décision : la fréquence k/n est-elle compatible avec l'hypothèse « proportion = p0 » ? */
export function decider(p0: number, n: number, k: number): Decision {
  const f = k / n;
  const h1 = demiLargeurSeconde(n), h2 = demiLargeur95(p0, n);
  const dans = (lo: number, hi: number) => f >= lo - 1e-12 && f <= hi + 1e-12;
  const ci = ciProportion95(k, n);
  return {
    f,
    seconde: { lo: p0 - h1, hi: p0 + h1, compatible: dans(p0 - h1, p0 + h1) },
    ic95: { lo: p0 - h2, hi: p0 + h2, compatible: dans(p0 - h2, p0 + h2) },
    confiance: { low: ci.low, high: ci.high },
    conditionsOk: n >= 30 && n * p0 >= 5 && n * (1 - p0) >= 5,
  };
}

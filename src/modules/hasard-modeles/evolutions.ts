// Information chiffrée (pourcentages, taux d'évolution) et générateur d'exercices d'automatismes (sans DOM).
import { createRng, type Rng } from "../../core/math";
import { fmt, fixed, parseNumber } from "../../core/format";

/** Taux d'évolution de V_D à V_A : t = (V_A − V_D) / V_D. */
export const tauxEvolution = (vd: number, va: number) => (va - vd) / vd;
/** Coefficient multiplicateur associé au taux t : CM = 1 + t. */
export const coefMultiplicateur = (t: number) => 1 + t;
/** Coefficient multiplicateur global d'évolutions successives : produit des CM. */
export const cmGlobal = (...taux: number[]) => taux.reduce((p, t) => p * (1 + t), 1);
/** Taux global d'évolutions successives. */
export const tauxGlobal = (...taux: number[]) => cmGlobal(...taux) - 1;
/** Taux réciproque : CM' = 1 / CM, donc t' = 1/(1 + t) − 1. */
export const tauxReciproque = (t: number) => 1 / (1 + t) - 1;
/** Indice base 100 de v par rapport à v0. */
export const indiceBase100 = (v0: number, v: number) => (100 * v) / v0;
/** Taux moyen de n évolutions de taux global T : (1 + T)^(1/n) − 1. */
export const tauxMoyen = (tGlobal: number, n: number) => (1 + tGlobal) ** (1 / n) - 1;

/** Lit une réponse d'élève : virgule ou point, espaces, signe « − » et symbole « % » tolérés. NaN si illisible. */
export function lireReponse(s: string): number {
  return parseNumber(s.replace(/%/g, "").replace(/^\+/, ""));
}

/** Compare une saisie à la réponse attendue, à la tolérance près. */
export function verifier(saisie: string, attendu: number, tolerance: number): "juste" | "faux" | "illisible" {
  const v = lireReponse(saisie);
  if (!Number.isFinite(v)) return "illisible";
  return Math.abs(v - attendu) <= tolerance + 1e-9 ? "juste" : "faux";
}

export type TypeExercice =
  | "pourcentage" | "proportion" | "taux" | "cm" | "finale" | "initiale" | "successives" | "reciproque" | "indice" | "moyen";

export const TYPES_EXERCICES: { id: TypeExercice; label: string }[] = [
  { id: "pourcentage", label: "Pourcentage d'une quantité" },
  { id: "proportion", label: "Proportion" },
  { id: "taux", label: "Taux d'évolution" },
  { id: "cm", label: "Coefficient multiplicateur" },
  { id: "finale", label: "Valeur finale" },
  { id: "initiale", label: "Valeur initiale" },
  { id: "successives", label: "Évolutions successives" },
  { id: "reciproque", label: "Évolution réciproque" },
  { id: "indice", label: "Indice base 100" },
  { id: "moyen", label: "Taux moyen" },
];

export interface Exercice {
  type: TypeExercice;
  /** Énoncé (HTML de confiance). */
  enonce: string;
  reponse: number;
  /** Unité de la réponse affichée après le champ (« % », « € »…), vide sinon. */
  unite: string;
  /** Nombre de décimales demandé ; la tolérance est d'une demi-unité de ce rang (0 si la valeur exacte est attendue). */
  decimales: number;
  tolerance: number;
  /** Consigne d'arrondi lisible. */
  arrondi: string;
  /** Correction détaillée (HTML de confiance). */
  correction: string;
}

const pick = <T>(rng: Rng, a: readonly T[]): T => a[rng.int(a.length)];
/** Nombre en écriture française sans artefact flottant. */
const nb = (x: number) => fmt(Math.round(x * 1e8) / 1e8, 10);
/** Taux en % avec signe explicite : +20 %, −4 %. */
const pc = (t: number) => `${t > 0 ? "+" : ""}${nb(t * 100)} %`;
const evol = (t: number) => (t >= 0 ? `une hausse de ${nb(t * 100)} %` : `une baisse de ${nb(-t * 100)} %`);

function finaliser(e: Omit<Exercice, "tolerance" | "arrondi">): Exercice {
  const exact = Math.abs(Math.round(e.reponse * 10 ** e.decimales) - e.reponse * 10 ** e.decimales) < 1e-6;
  const unite = e.decimales === 0 ? "à l'unité" : `à ${fixed(10 ** -e.decimales, e.decimales)} près`;
  return {
    ...e,
    tolerance: exact ? 0 : 0.5 * 10 ** -e.decimales,
    arrondi: exact ? `Valeur exacte attendue${e.unite ? ` (en ${e.unite})` : ""}.` : `Arrondir ${unite}${e.unite ? ` (en ${e.unite})` : ""}.`,
  };
}

const HAUSSES = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6];
const BAISSES = [-0.05, -0.1, -0.15, -0.2, -0.25, -0.3, -0.4, -0.5];

/** Un exercice du type demandé, tiré avec le générateur fourni. */
export function genererExercice(type: TypeExercice, rng: Rng): Exercice {
  switch (type) {
    case "pourcentage": {
      const p = pick(rng, [5, 10, 12, 15, 20, 25, 30, 40, 60, 75]);
      const q = 20 * (2 + rng.int(39));
      const ctx = pick(rng, [`des ${q} élèves d'un lycée sont externes`, `d'un budget de ${q} € est consacré au logement`, `des ${q} arbres d'une parcelle sont des chênes`]);
      const r = (p * q) / 100;
      return finaliser({
        type, enonce: `${p} % ${ctx}. Combien cela représente-t-il ?`, reponse: r, unite: ctx.includes("€") ? "€" : "", decimales: 1,
        correction: `Prendre ${p} % d'une quantité, c'est la multiplier par ${nb(p / 100)} :<br>${nb(p / 100)} × ${q} = <strong>${nb(r)}</strong>.`,
      });
    }
    case "proportion": {
      const tot = pick(rng, [20, 25, 32, 40, 50, 80, 120, 200, 250]);
      const part = 1 + rng.int(tot - 1);
      const r = (100 * part) / tot;
      return finaliser({
        type, enonce: `Dans un club de ${tot} adhérents, ${part} pratiquent la natation. Quelle est la proportion de nageurs, en pourcentage ?`,
        reponse: r, unite: "%", decimales: 1,
        correction: `Proportion = effectif de la sous-population ÷ effectif total = ${part} ÷ ${tot} ≈ ${nb(Math.round((part / tot) * 1e4) / 1e4)}, soit <strong>${nb(Math.round(r * 10) / 10)} %</strong>.`,
      });
    }
    case "taux": {
      const t = pick(rng, [...HAUSSES, ...BAISSES]);
      const vd = 20 * (1 + rng.int(25));
      const va = Math.round(vd * (1 + t) * 100) / 100;
      return finaliser({
        type, enonce: `Un article passe de ${nb(vd)} € à ${nb(va)} €. Quel est le taux d'évolution, en pourcentage ?`,
        reponse: tauxEvolution(vd, va) * 100, unite: "%", decimales: 1,
        correction: `t = (V<sub>A</sub> − V<sub>D</sub>) ÷ V<sub>D</sub> = (${nb(va)} − ${nb(vd)}) ÷ ${nb(vd)} = ${nb(tauxEvolution(vd, va))}, soit <strong>${pc(tauxEvolution(vd, va))}</strong>.`,
      });
    }
    case "cm": {
      const t = (rng.int(2) ? 1 : -1) * (1 + rng.int(60)) / 100;
      if (rng.int(2)) {
        return finaliser({
          type, enonce: `Quel est le coefficient multiplicateur associé à ${evol(t)} ?`, reponse: 1 + t, unite: "", decimales: 2,
          correction: `CM = 1 + t = 1 ${t >= 0 ? "+" : "−"} ${nb(Math.abs(t))} = <strong>${nb(1 + t)}</strong>.`,
        });
      }
      return finaliser({
        type, enonce: `Une grandeur est multipliée par ${nb(1 + t)}. Quel est le taux d'évolution correspondant, en pourcentage ?`,
        reponse: t * 100, unite: "%", decimales: 0,
        correction: `t = CM − 1 = ${nb(1 + t)} − 1 = ${nb(t)}, soit <strong>${pc(t)}</strong>.`,
      });
    }
    case "finale": {
      const t = pick(rng, [...HAUSSES, ...BAISSES, 0.02, 0.03, -0.03, 0.12]);
      const vd = 10 * (2 + rng.int(60));
      const r = vd * (1 + t);
      return finaliser({
        type, enonce: `Un loyer de ${nb(vd)} € subit ${evol(t)}. Quel est son nouveau montant ?`, reponse: r, unite: "€", decimales: 2,
        correction: `V<sub>A</sub> = V<sub>D</sub> × CM = ${nb(vd)} × ${nb(1 + t)} = <strong>${nb(r)} €</strong>.`,
      });
    }
    case "initiale": {
      const t = pick(rng, [...HAUSSES, ...BAISSES]);
      const vd = 20 * (1 + rng.int(30));
      const va = vd * (1 + t);
      return finaliser({
        type, enonce: `Après ${evol(t)}, un prix vaut ${nb(va)} €. Quel était le prix initial ?`, reponse: vd, unite: "€", decimales: 2,
        correction: `V<sub>A</sub> = V<sub>D</sub> × CM, donc V<sub>D</sub> = V<sub>A</sub> ÷ CM = ${nb(va)} ÷ ${nb(1 + t)} = <strong>${nb(vd)} €</strong>.`,
      });
    }
    case "successives": {
      const t1 = pick(rng, [...HAUSSES, ...BAISSES]), t2 = pick(rng, [...HAUSSES, ...BAISSES]);
      const cm = cmGlobal(t1, t2);
      return finaliser({
        type, enonce: `Un prix subit ${evol(t1)}, puis ${evol(t2)}. Quel est le taux d'évolution global, en pourcentage ?`,
        reponse: (cm - 1) * 100, unite: "%", decimales: 2,
        correction: `Les coefficients multiplicateurs se multiplient : CM = ${nb(1 + t1)} × ${nb(1 + t2)} = ${nb(cm)}.<br>t = CM − 1 = ${nb(cm - 1)}, soit <strong>${pc(cm - 1)}</strong> (et non ${pc(t1 + t2)} : les taux ne s'additionnent pas).`,
      });
    }
    case "reciproque": {
      const t = pick(rng, [0.25, -0.2, 1, -0.5, 0.1, 0.2, -0.1, 0.6, 0.5, -0.25, 0.04]);
      const r = tauxReciproque(t);
      return finaliser({
        type, enonce: `Après ${evol(t)}, quelle évolution, en pourcentage, permet de revenir à la valeur de départ ?`,
        reponse: r * 100, unite: "%", decimales: 2,
        correction: `CM' = 1 ÷ CM = 1 ÷ ${nb(1 + t)} ≈ ${nb(Math.round((1 + r) * 1e4) / 1e4)}.<br>t' = CM' − 1, soit <strong>${pc(Math.round(r * 1e4) / 1e4)}</strong> (et non ${pc(-t)}).`,
      });
    }
    case "indice": {
      const v0 = 20 * (5 + rng.int(46));
      const t = (rng.int(2) ? 1 : -1) * (1 + rng.int(40)) / 100;
      const v = v0 * (1 + t);
      if (rng.int(2)) {
        return finaliser({
          type, enonce: `Le prix moyen d'un panier passe de ${nb(v0)} € en 2020 (base 100) à ${nb(v)} € en 2025. Quel est l'indice en 2025 ?`,
          reponse: indiceBase100(v0, v), unite: "", decimales: 1,
          correction: `I = 100 × V ÷ V<sub>0</sub> = 100 × ${nb(v)} ÷ ${nb(v0)} = <strong>${nb(indiceBase100(v0, v))}</strong>.`,
        });
      }
      const i = 100 * (1 + t);
      return finaliser({
        type, enonce: `L'indice d'une production vaut ${nb(i)} en 2025 (base 100 en 2020). Quel est le taux d'évolution entre 2020 et 2025, en pourcentage ?`,
        reponse: i - 100, unite: "%", decimales: 0,
        correction: `t = (I − 100) ÷ 100 = (${nb(i)} − 100) ÷ 100, soit <strong>${pc(t)}</strong>.`,
      });
    }
    case "moyen": {
      const n = pick(rng, [2, 3, 4, 5]);
      const tm = (2 + rng.int(9)) / 100;
      const tg = Math.round(((1 + tm) ** n - 1) * 1000) / 1000; // taux global affiché à 0,1 % près
      const r = tauxMoyen(tg, n);
      return finaliser({
        type, enonce: `Une population a augmenté de ${nb(tg * 100)} % en ${n} ans. Quel est le taux d'évolution annuel moyen, en pourcentage ?`,
        reponse: r * 100, unite: "%", decimales: 1,
        correction: `On cherche t tel que (1 + t)<sup>${n}</sup> = ${nb(1 + tg)}, donc t = ${nb(1 + tg)}<sup>1/${n}</sup> − 1 ≈ ${nb(Math.round(r * 1e4) / 1e4)}, soit <strong>${nb(Math.round(r * 1000) / 10)} %</strong> par an.`,
      });
    }
  }
}

/** Série reproductible : même graine et mêmes types → mêmes exercices. */
export function genererSerie(types: TypeExercice[], nombre: number, seed: number): Exercice[] {
  const rng = createRng(seed);
  // types parcourus dans un ordre mélangé pour varier les questions sans répétition rapprochée
  const ordre = rng.shuffle([...(types.length ? types : TYPES_EXERCICES.map((t) => t.id))]);
  return Array.from({ length: nombre }, (_, i) => genererExercice(ordre[i % ordre.length], rng));
}

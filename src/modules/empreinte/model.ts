// Chaînes énergétiques, intensité carbone, empreinte et conversions d'unités d'énergie.

/** Rendement global d'une chaîne : produit des rendements. */
export const rendementGlobal = (etas: number[]) => etas.reduce((p, e) => p * e, 1);

/** Énergie à l'entrée de chaque étape, énergie utile et pertes (même unité que l'énergie initiale). */
export function bilanChaine(entree: number, etas: number[]) {
  let e = entree;
  return etas.map((eta) => { const utile = e * eta, r = { entree: e, utile, pertes: e - utile }; e = utile; return r; });
}

/** Intensité carbone d'un mix (gCO₂éq/kWh) : moyenne des intensités pondérée par les parts. */
export function intensiteMix(parts: { g: number; part: number }[]): number {
  const tot = parts.reduce((s, p) => s + p.part, 0);
  return tot > 0 ? parts.reduce((s, p) => s + p.g * p.part, 0) / tot : 0;
}

/** Empreinte annuelle (t CO₂éq) : Σ quantité × facteur annuel (kg). */
export const empreinte = (lignes: { quantite: number; kgAn: number }[]) => lignes.reduce((s, l) => s + l.quantite * l.kgAn, 0) / 1000;

/** Unités d'énergie, valeur en joules. 1 tep = 41,868 GJ (convention AIE) ; 1 cal = 4,184 J (calorie thermochimique). */
export const UNITES = { J: 1, kJ: 1e3, MJ: 1e6, GJ: 1e9, Wh: 3600, kWh: 3.6e6, MWh: 3.6e9, TWh: 3.6e15, tep: 41.868e9, cal: 4.184, kcal: 4184 } as const;
export type Unite = keyof typeof UNITES;
export const convertir = (v: number, de: Unite, vers: Unite) => (v * UNITES[de]) / UNITES[vers];

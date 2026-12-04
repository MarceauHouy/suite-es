// Niveaux sonores : décibels, addition, distance, exposition et dose.

/** Intensité de référence I₀ = 10⁻¹² W·m⁻² (seuil d'audibilité conventionnel à 1 kHz). */
export const I0 = 1e-12;

/** Niveau d'intensité sonore L = 10·log₁₀(I/I₀) en dB. */
export const niveau = (I: number) => 10 * Math.log10(I / I0);
/** Intensité correspondant à un niveau L : I = I₀·10^(L/10). */
export const intensite = (L: number) => I0 * 10 ** (L / 10);

/** Niveau de plusieurs sources incohérentes : les intensités s'ajoutent, L = 10·log₁₀ Σ 10^(Lᵢ/10). */
export const somme = (niveaux: number[]) => 10 * Math.log10(niveaux.reduce((s, L) => s + 10 ** (L / 10), 0));

/** Source ponctuelle en champ libre : I ∝ 1/d², d'où L(d) = L(d₀) − 20·log₁₀(d/d₀) (−6 dB par doublement). */
export const niveauDistance = (L0: number, d0: number, d: number) => L0 - 20 * Math.log10(d / d0);

/** Règle d'égale énergie : 8 h à 80 dB(A), durée divisée par 2 à chaque +3 dB. Durée admissible en heures. */
export const VALEUR_REF = 80;
export const dureeAdmissible = (L: number) => 8 / 2 ** ((L - VALEUR_REF) / 3);

/** Dose journalière (1 = 100 %) : Σ durée / durée admissible, durées en heures. */
export const dose = (expos: { L: number; h: number }[]) => expos.reduce((s, e) => s + e.h / dureeAdmissible(e.L), 0);
/** Niveau d'exposition équivalent rapporté à 8 h : L_EX,8h = 10·log₁₀( Σ tᵢ·10^(Lᵢ/10) / 8 h ). */
export const lex8h = (expos: { L: number; h: number }[]) => 10 * Math.log10(expos.reduce((s, e) => s + e.h * 10 ** (e.L / 10), 0) / 8);

/** Niveau perçu derrière une protection d'affaiblissement SNR (estimation simple : L − SNR). */
export const avecProtection = (L: number, snr: number) => L - snr;

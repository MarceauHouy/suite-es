// Mise en forme des nombres à la française (virgule décimale, espace fine insécable pour les milliers).
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

const FROM_SUP: Record<string, string> = Object.fromEntries(Object.entries(SUP).map(([k, v]) => [v, k]));

/** Exposant en caractères Unicode : sup(-3) → "⁻³". */
export const sup = (n: number | string) => String(n).replace(/[-0-9]/g, (c) => SUP[c]);

/** Nombre avec `digits` chiffres significatifs (par défaut 3), notation scientifique si très grand ou très petit. */
export function fmt(x: number, digits = 3): string {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? "—" : x > 0 ? "+∞" : "−∞";
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) return fmtSci(x, digits);
  return new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: digits, useGrouping: true }).format(x).replace("-", "−");
}

/** Nombre avec un nombre fixe de décimales : fixed(3.14159, 2) → "3,14". */
export function fixed(x: number, decimals = 1): string {
  if (!Number.isFinite(x)) return fmt(x);
  return new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(x).replace("-", "−");
}

/** Notation scientifique : fmtSci(0.002898, 4) → "2,898 × 10⁻³". */
export function fmtSci(x: number, digits = 3): string {
  if (!Number.isFinite(x)) return fmt(x);
  if (x === 0) return "0";
  let e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / 10 ** e;
  const r = Number(m.toPrecision(digits));
  if (Math.abs(r) >= 10) { e += 1; m = x / 10 ** e; }
  const ms = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: digits }).format(Number(m.toPrecision(digits))).replace("-", "−");
  return e === 0 ? ms : `${ms} × 10${sup(e)}`;
}

/** Valeur + unité séparées par une espace insécable : withUnit(500, "nm") → "500 nm". */
export const withUnit = (x: number, unit = "", digits = 3) => (unit ? `${fmt(x, digits)} ${unit}` : fmt(x, digits));

/** Pourcentage : pct(0.123) → "12,3 %". */
export const pct = (x: number, digits = 3) => `${fmt(x * 100, digits)} %`;

/** Lit un nombre saisi à la française ou à l'anglaise ("3,5" ou "3.5", espaces tolérées). NaN si illisible. */
export function parseNumber(s: string): number {
  let t = s.trim().replace(/[\s  ]/g, "").replace(/−/g, "-").replace(",", ".");
  // notation affichée par fmtSci : « 1.2×10⁶ » (ou « 1.2x10^6 »)
  t = t.replace(/[×x*]10\^?([⁻⁰¹²³⁴⁵⁶⁷⁸⁹0-9-]+)$/, (_, e: string) => "e" + e.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => FROM_SUP[c]));
  if (t === "") return NaN;
  return Number(t);
}

// Export / import CSV. Export au format français (séparateur « ; », virgule décimale) pour LibreOffice et Excel.
// Import tolérant : séparateur « ; », « , » ou tabulation, virgule ou point décimal.

export type Cell = string | number | null | undefined;

const enc = (c: Cell): string => {
  if (c === null || c === undefined || (typeof c === "number" && Number.isNaN(c))) return "";
  if (typeof c === "number") return String(c).replace(".", ",");
  return /[;"\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c;
};

/** Construit le texte CSV (BOM UTF-8 inclus pour Excel). */
export function toCSV(headers: string[], rows: Cell[][]): string {
  return "﻿" + [headers, ...rows].map((r) => r.map(enc).join(";")).join("\r\n") + "\r\n";
}

/** Colonnes (une par série) → lignes, en complétant les colonnes plus courtes par des cases vides. */
export function columnsToRows(cols: Cell[][]): Cell[][] {
  const n = Math.max(0, ...cols.map((c) => c.length));
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
}

export interface ParsedCSV {
  headers: string[];
  /** Cellules converties en nombre quand c'est possible, sinon gardées en texte. */
  rows: (number | string)[][];
}

/** Analyse un texte CSV. La première ligne est l'en-tête si elle n'est pas entièrement numérique. */
export function parseCSV(text: string): ParsedCSV {
  text = text.replace(/^﻿/, "");
  const firstLine = text.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
  const count = (ch: string) => firstLine.split(ch).length - 1;
  const sep = count("\t") > 0 ? "\t" : count(";") > 0 ? ";" : ",";
  const records: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c.trim() !== "")) records.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) records.push(row);
  // Avec le séparateur « , » la virgule ne peut pas être décimale.
  const toNum = (s: string): number | string => {
    const t = s.trim().replace(/[\s  ]/g, "");
    if (t === "") return "";
    const d = (sep === "," ? t : t.replace(",", ".")).replace(/−/g, "-");
    // décimal seulement : Number() accepterait aussi 0x1A, 0b101, Infinity…
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(d)) return s.trim();
    return Number(d);
  };
  const conv = records.map((r) => r.map(toNum));
  const headerIsText = conv.length > 0 && conv[0].some((c) => typeof c === "string" && c !== "");
  const headers = headerIsText ? records[0].map((s) => s.trim()) : (conv[0] ?? []).map((_, i) => `Colonne ${i + 1}`);
  return { headers, rows: headerIsText ? conv.slice(1) : conv };
}

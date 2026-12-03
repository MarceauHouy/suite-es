// Tableau de données éditable : saisie au clavier, ajout/suppression de lignes, import et export CSV.
import { h } from "./dom";
import { fmt, parseNumber } from "./format";
import { downloadCSV, importCSV } from "./files";

export interface Column {
  key: string;
  label: string;
  unit?: string;
  /** Cellules modifiables (défaut : true). */
  editable?: boolean;
  /** Type de contenu (défaut : number). */
  type?: "number" | "text";
  digits?: number;
}

export type Row = Record<string, number | string>;

export interface DataTableOptions {
  columns: Column[];
  rows?: Row[];
  /** Appelé après chaque modification (saisie, ajout, suppression, import). */
  onChange?: (rows: Row[]) => void;
  /** Boutons ajouter / supprimer une ligne (défaut : true). */
  editableRows?: boolean;
  /** Bouton d'import CSV (défaut : true). */
  importable?: boolean;
  exportName?: string;
  caption?: string;
  /** Hauteur max avant défilement (px). */
  maxHeight?: number;
}

export class DataTable {
  readonly el: HTMLElement;
  private body: HTMLTableSectionElement;
  private rows: Row[];
  private o: DataTableOptions;

  constructor(parent: HTMLElement, o: DataTableOptions) {
    this.o = { editableRows: true, importable: true, ...o };
    this.rows = (o.rows ?? []).map((r) => ({ ...r }));
    this.body = h("tbody");
    const head = h("thead", null, h("tr", null, ...o.columns.map((c) => h("th", { scope: "col" }, c.unit ? `${c.label} (${c.unit})` : c.label)), this.o.editableRows ? h("th", null, h("span", { class: "sr-only" }, "Actions")) : null));
    const table = h("table", { class: "data-table" }, o.caption ? h("caption", null, o.caption) : null, head, this.body);
    const tools = h("div", { class: "btn-row" },
      this.o.editableRows ? h("button", { type: "button", class: "btn btn-small", onclick: () => this.addRow() }, "+ Ligne") : null,
      this.o.importable ? h("button", { type: "button", class: "btn btn-small", onclick: () => this.importCSV(), title: "Importer un fichier CSV (séparateur ; , ou tabulation)" }, "Importer CSV") : null,
      h("button", { type: "button", class: "btn btn-small", onclick: () => this.exportCSV() }, "Exporter CSV"));
    this.el = h("div", { class: "table-wrap" }, h("div", { class: "table-scroll", style: o.maxHeight ? { maxHeight: `${o.maxHeight}px` } : undefined }, table), tools);
    parent.append(this.el);
    this.renderBody();
  }

  getRows(): Row[] { return this.rows.map((r) => ({ ...r })); }
  /** Lignes valides d'une colonne numérique (cases vides ignorées). */
  column(key: string): number[] { return this.rows.map((r) => r[key]).filter((v): v is number => typeof v === "number" && Number.isFinite(v)); }
  /** Paires (x, y) où les deux cases sont des nombres. */
  pairs(xKey: string, yKey: string): { x: number[]; y: number[] } {
    const x: number[] = [], y: number[] = [];
    for (const r of this.rows) { const a = r[xKey], b = r[yKey]; if (typeof a === "number" && typeof b === "number" && Number.isFinite(a) && Number.isFinite(b)) { x.push(a); y.push(b); } }
    return { x, y };
  }
  setRows(rows: Row[], notify = false): void { this.rows = rows.map((r) => ({ ...r })); this.renderBody(); if (notify) this.o.onChange?.(this.getRows()); }

  addRow(row: Row = {}): void {
    this.rows.push(row); this.renderBody(); this.o.onChange?.(this.getRows());
    const last = this.body.lastElementChild?.querySelector("input"); (last as HTMLInputElement | null)?.focus();
  }

  private renderBody(): void {
    this.body.replaceChildren(...this.rows.map((r, i) => h("tr", null,
      ...this.o.columns.map((c) => {
        const v = r[c.key];
        const txt = v === undefined || v === "" ? "" : typeof v === "number" ? fmt(v, c.digits ?? 6) : String(v);
        if (c.editable === false) return h("td", null, txt);
        const inp = h("input", { type: "text", inputmode: c.type === "text" ? "text" : "decimal", value: txt, "aria-label": `${c.label}, ligne ${i + 1}` });
        inp.addEventListener("change", () => {
          if (c.type === "text") r[c.key] = inp.value;
          else { const n = parseNumber(inp.value); r[c.key] = Number.isFinite(n) ? n : ""; inp.value = Number.isFinite(n) ? fmt(n, c.digits ?? 6) : ""; }
          this.o.onChange?.(this.getRows());
        });
        // Entrée : passe à la ligne suivante (saisie rapide de mesures)
        inp.addEventListener("keydown", (e) => {
          if (e.key !== "Enter") return;
          e.preventDefault(); inp.dispatchEvent(new Event("change"));
          const col = this.o.columns.indexOf(c);
          const next = this.body.children[i + 1]?.querySelectorAll("input")[col] as HTMLInputElement | undefined;
          if (next) next.focus(); else if (this.o.editableRows) { this.addRow(); (this.body.lastElementChild?.querySelectorAll("input")[col] as HTMLInputElement | undefined)?.focus(); }
        });
        return h("td", null, inp);
      }),
      this.o.editableRows ? h("td", null, h("button", { type: "button", class: "btn btn-small btn-icon", "aria-label": `Supprimer la ligne ${i + 1}`, title: "Supprimer la ligne", onclick: () => { this.rows.splice(i, 1); this.renderBody(); this.o.onChange?.(this.getRows()); } }, "×")) : null)));
  }

  exportCSV(): void {
    const cols = this.o.columns;
    downloadCSV(this.o.exportName ?? "tableau", cols.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)), this.rows.map((r) => cols.map((c) => r[c.key])));
  }

  /** Importe un CSV : les colonnes sont prises dans l'ordre du fichier. */
  async importCSV(): Promise<void> {
    const p = await importCSV();
    if (!p) return;
    const cols = this.o.columns;
    this.rows = p.rows.map((r) => Object.fromEntries(cols.map((c, j) => [c.key, r[j] ?? ""])));
    this.renderBody();
    this.o.onChange?.(this.getRows());
  }
}

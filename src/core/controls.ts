// Contrôles de formulaire homogènes et accessibles (label relié, clavier, tactile).
import { h, newId, typo } from "./dom";
import { fmt, parseNumber } from "./format";

export interface SliderOptions {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  unit?: string;
  /** Affichage de la valeur (par défaut fmt à 4 chiffres significatifs). */
  format?: (v: number) => string;
  /** Curseur logarithmique : la position varie comme log10(valeur). min doit être > 0. */
  log?: boolean;
  /** Appelé en continu pendant le déplacement. */
  onInput?: (v: number) => void;
  /** Appelé au relâchement. */
  onChange?: (v: number) => void;
  /** Aide affichée sous le curseur. */
  help?: string;
}

export interface Control<T> {
  el: HTMLElement;
  get value(): T;
  /** Change la valeur sans déclencher les rappels (sauf `notify = true`). */
  set(v: T, notify?: boolean): void;
  setDisabled(d: boolean): void;
}

/** Valeur saisie au clavier ramenée dans [min, max], et à l'entier si le pas est entier : sans cela, « 2,5 » dans
 *  un champ entier arrive tel quel au modèle (Array(2.5) lève une exception). On ne force pas la grille du curseur
 *  (pas de 5 ou 10) : un élève doit pouvoir saisir M = 73 ou 285 DU. */
export function clampToStep(v: number, o: Pick<SliderOptions, "min" | "max" | "step">): number {
  if (o.step !== undefined && Number.isInteger(o.step)) v = Math.round(v);
  return Math.min(o.max, Math.max(o.min, v));
}

/** Curseur avec étiquette, valeur et unité. La valeur est aussi saisissable au clavier. */
export function slider(o: SliderOptions): Control<number> {
  const id = newId("sl");
  const step = o.step ?? (o.max - o.min) / 100;
  const toPos = (v: number) => (o.log ? Math.log10(v) : v);
  const fromPos = (p: number) => { if (!o.log) return p; const v = 10 ** p; const mag = 10 ** Math.floor(Math.log10(v) - 1); return Math.round(v / mag) * mag; };
  const fmtV = o.format ?? ((v: number) => fmt(v, 4));
  let value = o.value;
  const range = h("input", { type: "range", id, min: toPos(o.min), max: toPos(o.max), step: o.log ? (Math.log10(o.max) - Math.log10(o.min)) / 200 : step, value: toPos(value) });
  const num = h("input", { type: "text", inputmode: "decimal", class: "slider-num", "aria-label": `${o.label}${o.unit ? " en " + o.unit : ""}`, value: fmtV(value) });
  const emit = (final: boolean) => { o.onInput?.(value); if (final) o.onChange?.(value); };
  range.addEventListener("input", () => { value = fromPos(Number(range.value)); num.value = fmtV(value); range.setAttribute("aria-valuetext", `${fmtV(value)} ${o.unit ?? ""}`); emit(false); });
  range.addEventListener("change", () => emit(true));
  num.addEventListener("change", () => {
    const v = parseNumber(num.value);
    if (Number.isFinite(v)) { value = clampToStep(v, o); range.value = String(toPos(value)); emit(true); }
    num.value = fmtV(value);
  });
  range.setAttribute("aria-valuetext", `${fmtV(value)} ${o.unit ?? ""}`);
  const el = h("div", { class: "control slider" },
    h("div", { class: "control-row" }, h("label", { for: id }, o.label), h("span", { class: "slider-value" }, num, o.unit ? h("span", { class: "unit" }, o.unit) : null)),
    range,
    o.help ? h("div", { class: "help" }, o.help) : null);
  return {
    el,
    get value() { return value; },
    set(v, notify = false) {
      value = Math.min(o.max, Math.max(o.min, v)); // la valeur ne doit jamais diverger de ce qu'affiche le curseur
      range.value = String(toPos(value)); num.value = fmtV(value); range.setAttribute("aria-valuetext", `${fmtV(value)} ${o.unit ?? ""}`);
      if (notify) emit(true);
    },
    setDisabled(d) { range.disabled = d; num.disabled = d; el.classList.toggle("disabled", d); },
  };
}

export interface SelectOptions<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange?: (v: T) => void;
  help?: string;
}

/** Liste déroulante. */
export function select<T extends string>(o: SelectOptions<T>): Control<T> {
  const id = newId("sel");
  const s = h("select", { id }, ...o.options.map((op) => h("option", { value: op.value, selected: op.value === o.value }, op.label)));
  s.addEventListener("change", () => o.onChange?.(s.value as T));
  const el = h("div", { class: "control" }, h("label", { for: id }, o.label), s, o.help ? h("div", { class: "help" }, o.help) : null);
  return { el, get value() { return s.value as T; }, set(v, notify = false) { s.value = v; if (notify) o.onChange?.(v); }, setDisabled(d) { s.disabled = d; } };
}

/** Groupe de boutons exclusifs (choix visibles d'un coup, pratique au tableau). */
export function segmented<T extends string>(o: SelectOptions<T>): Control<T> {
  let value = o.value;
  const name = newId("seg");
  const buttons = o.options.map((op) => {
    const b = h("button", { type: "button", class: "seg", role: "radio", "aria-checked": String(op.value === value), onclick: () => { set(op.value, true); } }, op.label);
    b.dataset.value = op.value;
    return b;
  });
  const set = (v: T, notify = false) => {
    value = v;
    for (const b of buttons) b.setAttribute("aria-checked", String(b.dataset.value === v));
    if (notify) o.onChange?.(v);
  };
  const group = h("div", { class: "segmented", role: "radiogroup", "aria-labelledby": name }, ...buttons);
  // flèches gauche/droite pour changer de choix
  group.addEventListener("keydown", (e) => {
    const i = o.options.findIndex((op) => op.value === value);
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const j = (i + d + o.options.length) % o.options.length;
    set(o.options[j].value, true); buttons[j].focus();
  });
  const el = h("div", { class: "control" }, h("div", { class: "control-label", id: name }, o.label), group, o.help ? h("div", { class: "help" }, o.help) : null);
  return { el, get value() { return value; }, set, setDisabled(d) { for (const b of buttons) b.disabled = d; } };
}

/** Case à cocher. */
export function toggle(o: { label: string; value: boolean; onChange?: (v: boolean) => void; help?: string }): Control<boolean> {
  const id = newId("tg");
  const c = h("input", { type: "checkbox", id, checked: o.value });
  c.addEventListener("change", () => o.onChange?.(c.checked));
  const el = h("div", { class: "control toggle" }, h("label", { for: id }, c, " ", o.label), o.help ? h("div", { class: "help" }, o.help) : null);
  return { el, get value() { return c.checked; }, set(v, notify = false) { c.checked = v; if (notify) o.onChange?.(v); }, setDisabled(d) { c.disabled = d; } };
}

/** Champ numérique (saisie libre, virgule acceptée). */
export function numberInput(o: { label: string; value: number; min?: number; max?: number; unit?: string; onChange?: (v: number) => void; help?: string; digits?: number }): Control<number> {
  const id = newId("num");
  let value = o.value;
  const f = (v: number) => fmt(v, o.digits ?? 6);
  const inp = h("input", { type: "text", inputmode: "decimal", id, value: f(value), "aria-label": o.unit ? `${o.label} en ${o.unit}` : undefined });
  inp.addEventListener("change", () => {
    const v = parseNumber(inp.value);
    if (Number.isFinite(v)) { value = Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, v)); o.onChange?.(value); }
    inp.value = f(value);
  });
  const el = h("div", { class: "control" }, h("label", { for: id }, o.label), h("div", { class: "input-unit" }, inp, o.unit ? h("span", { class: "unit" }, o.unit) : null), o.help ? h("div", { class: "help" }, o.help) : null);
  return { el, get value() { return value; }, set(v, notify = false) { value = v; inp.value = f(v); if (notify) o.onChange?.(v); }, setDisabled(d) { inp.disabled = d; } };
}

/** Bouton. variant "primary" pour l'action principale. */
export function button(label: string, onClick: () => void, variant: "primary" | "secondary" | "small" = "secondary", title?: string): HTMLButtonElement {
  return h("button", { type: "button", class: `btn ${variant === "primary" ? "btn-primary" : variant === "small" ? "btn-small" : ""}`, onclick: onClick, title }, label);
}

/** Rangée de boutons. */
export const buttonRow = (...btns: HTMLElement[]) => h("div", { class: "btn-row" }, ...btns);

/** Groupe de contrôles avec titre (fieldset). */
export function group(title: string, ...children: (HTMLElement | null)[]): HTMLFieldSetElement {
  return h("fieldset", { class: "group" }, h("legend", null, title), ...children);
}

export interface Readout { el: HTMLElement; set(value: string | number, note?: string): void }

/** Valeur calculée mise en avant (gros chiffres), ex. « λmax = 500 nm ». */
export function readout(label: string, unit = "", digits = 4): Readout {
  const v = h("span", { class: "readout-value" }, "—");
  const n = h("span", { class: "readout-note" });
  const el = h("div", { class: "readout", role: "status", "aria-live": "polite" }, h("span", { class: "readout-label" }, label), h("span", null, v, unit ? h("span", { class: "unit" }, " " + unit) : null), n);
  return { el, set(value, note) { v.textContent = typeof value === "number" ? fmt(value, digits) : typo(value); n.textContent = typo(note ?? ""); } };
}

/** Sur téléphone, les réglages sont au-dessus des résultats : après « ▶ », amène à l'écran ce qui s'anime. */
export function voirSurMobile(el: Element, block: ScrollLogicalPosition = "center"): void {
  if (!matchMedia("(max-width: 900px)").matches) return; // même seuil que la mise en page une colonne (theme.css)
  el.scrollIntoView({ block, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/** Encart pédagogique (définition, mise en garde…). « explication » : replié, car il répond à une question
 *  du mode d'emploi ; l'élève l'ouvre après avoir cherché. */
export function note(title: string, html: string, kind: "info" | "warning" | "explication" = "info"): HTMLElement {
  if (kind === "explication") return h("details", { class: "note note-info note-explication" }, h("summary", null, h("strong", null, title), h("span", { class: "help" }, " — à ouvrir après avoir cherché")), h("div", { html }));
  return h("aside", { class: `note note-${kind}` }, h("strong", null, title), h("div", { html }));
}

/** Onglets accessibles ; renvoie les panneaux dans l'ordre. */
export function tabs(parent: HTMLElement, labels: string[], onChange?: (i: number) => void): HTMLElement[] {
  const base = newId("tab");
  const list = h("div", { class: "tabs", role: "tablist" });
  const panels = labels.map((_, i) => h("div", { class: "tab-panel", role: "tabpanel", id: `${base}-p${i}`, "aria-labelledby": `${base}-t${i}`, hidden: i !== 0 }));
  const btns = labels.map((l, i) => h("button", { type: "button", role: "tab", id: `${base}-t${i}`, "aria-controls": `${base}-p${i}`, "aria-selected": String(i === 0), tabindex: i === 0 ? "0" : "-1", onclick: () => show(i) }, l));
  const show = (i: number) => {
    btns.forEach((b, j) => { b.setAttribute("aria-selected", String(i === j)); b.tabIndex = i === j ? 0 : -1; });
    panels.forEach((p, j) => (p.hidden = i !== j));
    onChange?.(i);
  };
  list.addEventListener("keydown", (e) => {
    const i = btns.findIndex((b) => b.getAttribute("aria-selected") === "true");
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const j = (i + d + btns.length) % btns.length; show(j); btns[j].focus();
  });
  list.append(...btns);
  parent.append(list, ...panels);
  return panels;
}

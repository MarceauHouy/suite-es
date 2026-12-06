// Petit utilitaire de création d'éléments : pas de framework, du DOM simple.
type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, unknown> & {
  class?: string;
  style?: Partial<CSSStyleDeclaration> | string;
  dataset?: Record<string, string>;
};

/**
 * h("button", { class: "btn", onclick: () => … }, "Texte")
 * - les clés "on…" posent des écouteurs ; "html" pose innerHTML (contenu de confiance uniquement) ;
 * - les autres clés deviennent des attributs (false/null/undefined = absent, true = présent).
 */
/** Typographie française : espace insécable avant « : ; ? ! % » et après « (pas de coupure de ligne au mauvais endroit). */
export const typo = (s: string) => s.replace(/ ([:;?!%»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k === "dataset") Object.assign(el.dataset, v);
      else if (k === "html") el.innerHTML = typo(String(v));
      else if (k === "value" && "value" in el) (el as HTMLInputElement).value = String(v);
      else if (k === "checked" && "checked" in el) (el as HTMLInputElement).checked = Boolean(v);
      else el.setAttribute(k === "className" ? "class" : k, v === true ? "" : String(v));
    }
  }
  append(el, ...children);
  return el;
}

export function append(parent: Element, ...children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    parent.append(typeof c === "number" ? String(c) : typeof c === "string" ? typo(c) : c);
  }
}

/** Élément SVG (namespace correct). */
export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...children: (SVGElement | string)[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of children) el.append(c);
  return el;
}

/** Icône 24×24 à partir d'un tracé SVG (attribut d). */
export function icon(path: string, size = 24): SVGSVGElement {
  const s = svg("svg", { viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  s.append(svg("path", { d: path }));
  return s;
}

let uid = 0;
/** Identifiant unique pour relier label et champ. */
export const newId = (prefix = "id") => `${prefix}-${++uid}`;

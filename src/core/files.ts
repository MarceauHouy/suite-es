// Téléchargement et ouverture de fichiers locaux (aucun réseau).
import { toCSV, type Cell, parseCSV, type ParsedCSV } from "./csv";

/** Propose le téléchargement d'un Blob. Fonctionne aussi en file://. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.style.display = "none";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadCSV(filename: string, headers: string[], rows: Cell[][]): void {
  downloadBlob(new Blob([toCSV(headers, rows)], { type: "text/csv;charset=utf-8" }), filename.endsWith(".csv") ? filename : `${filename}.csv`);
}

/** Exporte un canvas en PNG, sur fond blanc (lisible une fois imprimé ou collé dans un document). */
export function downloadCanvasPNG(canvas: HTMLCanvasElement, filename: string, background = "#ffffff"): void {
  const out = document.createElement("canvas");
  out.width = canvas.width; out.height = canvas.height;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = background; ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  out.toBlob((b) => b && downloadBlob(b, filename.endsWith(".png") ? filename : `${filename}.png`), "image/png");
}

/** Exporte un élément SVG en PNG (rendu à `scale` × sa taille affichée). */
export function downloadSVGAsPNG(el: SVGSVGElement, filename: string, scale = 2): void {
  const r = el.getBoundingClientRect();
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(r.width)); clone.setAttribute("height", String(r.height));
  const cs = getComputedStyle(el);
  clone.setAttribute("style", `font-family:${cs.fontFamily};color:${cs.color}`);
  const data = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = r.width * scale; c.height = r.height * scale;
    const ctx = c.getContext("2d")!; ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
    downloadCanvasPNG(c, filename);
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data);
}

/** Ouvre un sélecteur de fichier et renvoie le fichier choisi (null si annulé). */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = accept; input.style.display = "none";
    input.addEventListener("change", () => { resolve(input.files?.[0] ?? null); input.remove(); });
    input.addEventListener("cancel", () => { resolve(null); input.remove(); });
    document.body.append(input); input.click();
  });
}

/** Demande un fichier CSV à l'utilisateur et l'analyse. */
export async function importCSV(): Promise<ParsedCSV | null> {
  const f = await pickFile(".csv,.txt,.tsv,text/csv,text/plain");
  return f ? parseCSV(await f.text()) : null;
}

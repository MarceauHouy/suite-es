// Mode projection (vidéoprojecteur) : texte agrandi, contraste renforcé, traits épaissis. Mémorisé.
const KEY = "suite-es:projection";
const listeners = new Set<(on: boolean) => void>();

function read(): boolean { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } }

export const isProjection = () => document.documentElement.classList.contains("projection");

export function setProjection(on: boolean): void {
  document.documentElement.classList.toggle("projection", on);
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* stockage indisponible (file://, navigation privée) */ }
  for (const l of listeners) l(on);
}

export const toggleProjection = () => setProjection(!isProjection());

/** S'abonner aux changements ; renvoie la fonction de désabonnement. */
export function onProjectionChange(cb: (on: boolean) => void): () => void { listeners.add(cb); return () => listeners.delete(cb); }

export function initProjection(): void { document.documentElement.classList.toggle("projection", read()); }

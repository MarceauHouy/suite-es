import "./core/theme.css";
import { getModule } from "./core/registry";
import { openModule } from "./core/shell";
import { initProjection } from "./core/projection";
import { renderLauncher } from "./launcher/launcher";

initProjection();
const app = document.getElementById("app")!;
let leave: (() => void) | undefined;
let seq = 0;

async function route() {
  const my = ++seq;
  leave?.(); leave = undefined;
  document.querySelectorAll("dialog").forEach((d) => d.close());
  const brut = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  let id = "";
  try { id = decodeURIComponent(brut); } catch { /* hash mal formé (#/%) : retour à l'accueil */ }
  const meta = id ? getModule(id) : undefined;
  window.scrollTo(0, 0);
  if (!meta) { renderLauncher(app, id ? `Module « ${id} » introuvable.` : undefined); return; }
  const l = await openModule(app, meta);
  if (my === seq) leave = l; else l();
}

window.addEventListener("hashchange", () => void route());
void route();

// PWA : le service worker n'existe que sur la version en ligne (pas en file://).
if (import.meta.env.PROD && !__OFFLINE__ && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch((e) => console.warn("Service worker non enregistré :", e)));
}

// Vérification de bout en bout (Playwright, navigateurs sans interface) des deux distributions :
//  - site en ligne (dist/, servi en local) : launcher, chaque module ouvert depuis le launcher, mode d'emploi, fiche prof,
//    zéro erreur console, zéro requête externe, service worker enregistré ;
//  - fichier unique (dist-offline/suite-es-hors-ligne.html) ouvert en file:// : même parcours.
// Options : --browsers chromium,firefox  --captures (écrit docs/captures/)  --only id1,id2  --evolab (démarre EvoLab)
import { chromium, firefox } from "@playwright/test";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const browsers = opt("browsers", "chromium,firefox").split(",");
const captures = args.includes("--captures");
const only = opt("only", "")?.split(",").filter(Boolean) ?? [];
const testEvolab = args.includes("--evolab");

const offlineFile = resolve("dist-offline/suite-es-hors-ligne.html");
if (!existsSync("dist/index.html") || !existsSync(offlineFile)) { console.error("Lancer d'abord : npm run build"); process.exit(2); }

// --- petit serveur statique pour dist/ ---
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm", ".zip": "application/zip", ".whl": "application/octet-stream", ".ico": "image/x-icon" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = join("dist", p);
  if (!f.startsWith("dist") || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end("introuvable"); return; }
  res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
  res.end(req.method === "HEAD" ? undefined : readFileSync(f));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const pagesURL = `http://127.0.0.1:${port}/`;

const failures = [];
const fail = (where, msg) => { failures.push(`[${where}] ${msg}`); console.log(`  ✗ ${msg}`); };
if (captures) mkdirSync("docs/captures", { recursive: true });

async function run(browserName, target) {
  const where = `${browserName} · ${target}`;
  console.log(`\n=== ${where} ===`);
  const engine = browserName === "firefox" ? firefox : chromium;
  const browser = await engine.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [], external = [];
  // machine sans GPU (CI) : three.js journalise l'échec de WebGL, le module affiche alors « 3D indisponible » (repli prévu)
  page.on("console", (m) => { if (m.type() === "error" && !/WebGL/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(`exception : ${e.message}`));
  context.on("request", (r) => {
    const u = r.url();
    const local = u.startsWith(pagesURL) || u.startsWith("data:") || u.startsWith("blob:") || u.startsWith("file:") || u.startsWith("about:");
    if (!local) external.push(u);
  });
  const base = target === "pages" ? pagesURL : pathToFileURL(offlineFile).href;
  const check = (label) => {
    if (errors.length) fail(where, `${label} : erreurs console : ${errors.splice(0).join(" | ")}`);
    if (external.length) fail(where, `${label} : requêtes externes : ${external.splice(0).join(" | ")}`);
  };

  await page.goto(base);
  await page.waitForSelector(".card");
  const ids = await page.$$eval(".card", (cs) => cs.map((c) => c.dataset.id));
  console.log(`  launcher : ${ids.length} modules`);
  if (captures && target === "pages" && browserName === "chromium") await page.screenshot({ path: "docs/captures/launcher.png", fullPage: true });
  check("launcher");

  if (target === "pages") {
    const sw = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then((r) => !!r.active), new Promise((r) => setTimeout(() => r(false), 10000))]));
    if (sw) console.log("  ✓ service worker actif"); else fail(where, "service worker non enregistré");
  }

  // filtres et recherche
  await page.fill("#recherche", "demi");
  const nSearch = await page.$$eval(".card", (cs) => cs.length);
  await page.fill("#recherche", "");
  if (ids.includes("demi-vie") && nSearch < 1) fail(where, "la recherche « demi » ne trouve rien");

  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    // fiche prof depuis le launcher
    await page.click(`.card[data-id="${id}"] .card-fiche`);
    await page.waitForSelector("dialog[open] .fiche, dialog[open] p");
    const nq = await page.$$eval("dialog[open] .fiche-questions > li", (l) => l.length);
    if (nq < 3) fail(where, `${id} : fiche prof avec ${nq} question(s)`);
    await page.click("dialog[open] .btn-primary");
    // ouverture depuis le launcher
    await page.click(`.card[data-id="${id}"] .card-link`);
    await page.waitForSelector(`.module[data-module="${id}"]`);
    await page.waitForTimeout(1200);
    const alert = await page.$(".module-view [role=alert]");
    if (alert) fail(where, `${id} : le module n'a pas démarré : ${await alert.innerText()}`);
    // mode d'emploi : ouvert à la première visite, repliable
    const ne = await page.$$eval(".guide:not([hidden]) .guide-etapes > li", (l) => l.length);
    if (ne < 3) fail(where, `${id} : mode d'emploi absent ou fermé (${ne} étape(s))`);
    else await page.click(".guide-head button:has-text('Replier')");
    if (captures && target === "pages" && browserName === "chromium") await page.screenshot({ path: `docs/captures/${id}.png`, fullPage: false });
    // mode projection puis retour
    await page.click(".module-actions button:has-text('Projection')");
    await page.waitForTimeout(400);
    if (captures && target === "pages" && browserName === "chromium" && ["corps-noir", "demi-vie", "spectro"].includes(id)) await page.screenshot({ path: `docs/captures/projection-${id}.png` });
    await page.click(".module-actions button:has-text('Projection')");
    // réinitialiser
    await page.click(".module-actions button:has-text('Réinitialiser')");
    await page.waitForTimeout(300);
    check(id);
    if (testEvolab && id === "evolab" && target === "pages") {
      await page.click("text=Démarrer EvoLab");
      const frame = page.frameLocator(".evolab-frame iframe");
      await frame.locator("body").waitFor();
      await page.waitForTimeout(20000);
      check("evolab démarré");
      if (captures && browserName === "chromium") await page.screenshot({ path: "docs/captures/evolab-demarre.png" });
    }
    await page.click(".btn-home");
    await page.waitForSelector(".card");
    console.log(`  ✓ ${id}`);
  }

  // largeur 1024 px : pas de débordement horizontal
  await page.setViewportSize({ width: 1024, height: 768 });
  for (const id of ids) {
    if (only.length && !only.includes(id)) continue;
    await page.goto(`${base}#/${id}`);
    await page.waitForSelector(`.module[data-module="${id}"]`);
    await page.waitForTimeout(700);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 2) fail(where, `${id} : débordement horizontal de ${over} px à 1024 px`);
    if (captures && target === "pages" && browserName === "chromium" && id === ids[0]) await page.screenshot({ path: `docs/captures/largeur-1024-${id}.png` });
    check(`${id} (1024 px)`);
  }
  await browser.close();
}

for (const b of browsers) for (const t of ["pages", "offline"]) await run(b, t);
server.close();
console.log(failures.length ? `\n${failures.length} échec(s) :\n${failures.join("\n")}` : "\nTout est vert.");
process.exit(failures.length ? 1 : 0);

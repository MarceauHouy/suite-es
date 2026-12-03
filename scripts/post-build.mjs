// Après `vite build` (site en ligne) : ajoute le manifeste PWA et génère le service worker
// avec la liste de tous les fichiers du site à mettre en cache (sauf EvoLab, mis en cache à la première ouverture).
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { createHash } from "node:crypto";

const dist = "dist";
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist).map((p) => relative(dist, p).split("\\").join("/")).filter((f) => !f.startsWith("evolab/") && f !== "sw.js");

const indexPath = join(dist, "index.html");
writeFileSync(indexPath, readFileSync(indexPath, "utf8").replace("<!--pwa-->", '<link rel="manifest" href="manifest.webmanifest" />\n    <link rel="apple-touch-icon" href="icon-192.png" />'));

const hash = createHash("sha256");
for (const f of files.sort()) hash.update(f).update(readFileSync(join(dist, f)));
const version = hash.digest("hex").slice(0, 12);
const precache = ["./", ...files.map((f) => `./${f}`)];

writeFileSync(join(dist, "sw.js"), `// Généré par scripts/post-build.mjs — ne pas modifier à la main.
const CACHE = "suite-es-${version}";
const RUNTIME = "suite-es-evolab";
const PRECACHE = ${JSON.stringify(precache)};

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // EvoLab (≈ 36 Mo) : mis en cache à la première utilisation seulement.
  if (url.pathname.includes("/evolab/")) {
    e.respondWith(caches.open(RUNTIME).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() => caches.match("./"))));
});
`);
console.log(`post-build : manifeste ajouté, service worker ${version} (${precache.length} fichiers précachés)`);

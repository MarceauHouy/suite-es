// Capture d'écran d'un module + erreurs console, pour vérifier un module pendant le développement.
// Usage : node scripts/shot.mjs <id> [--base http://localhost:5180/] [--out fichier.png] [--width 1280] [--projection] [--wait 1500]
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const id = args[0] && !args[0].startsWith("--") ? args[0] : "";
const base = opt("base", "http://localhost:5180/");
const out = opt("out", `/tmp/shot-${id || "launcher"}.png`);
const width = Number(opt("width", "1280"));
const wait = Number(opt("wait", "1500"));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height: 900 } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
page.on("pageerror", (e) => errors.push(`exception: ${e.message}`));
if (args.includes("--projection")) await page.addInitScript(() => localStorage.setItem("suite-es:projection", "1"));
await page.goto(`${base}#/${id}`);
await page.waitForTimeout(wait);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`capture : ${out}`);
console.log(errors.length ? `ERREURS (${errors.length}) :\n${errors.join("\n")}` : "aucune erreur console");
process.exit(errors.length ? 1 : 0);

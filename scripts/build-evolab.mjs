// Copie le build web d'EvoLab (sous-module evolab/) dans public/evolab/ pour le site en ligne.
// En CI (ou avec --build), construit EvoLab s'il n'est pas déjà construit. Sans EvoLab, le site se construit quand même :
// le module « EvoLab — laboratoire complet » affiche alors qu'il n'est pas inclus.
import { cpSync, existsSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";

const app = "evolab/app";
const dist = `${app}/dist`;
const out = "public/evolab";
const build = process.env.EVOLAB_BUILD === "1" || process.argv.includes("--build");

if (!existsSync(`${app}/package.json`)) {
  console.warn("EvoLab absent (sous-module non initialisé : git submodule update --init) — non inclus.");
  process.exit(0);
}
if (!existsSync(`${dist}/index.html`) && build) {
  const run = (cmd) => { console.log(`> ${cmd}`); execSync(cmd, { cwd: app, stdio: "inherit" }); };
  run("npm ci");
  run("npm run setup");
  run("npm run build");
}
if (!existsSync(`${dist}/index.html`)) {
  console.warn("EvoLab n'est pas construit (npm run build:evolab -- --build) — non inclus.");
  process.exit(0);
}
rmSync(out, { recursive: true, force: true });
cpSync(dist, out, { recursive: true });
console.log(`EvoLab copié dans ${out}`);

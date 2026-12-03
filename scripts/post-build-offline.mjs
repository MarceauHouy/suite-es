// Renomme le fichier unique et vérifie qu'il ne référence aucune ressource externe.
import { readFileSync, renameSync, rmSync, readdirSync } from "node:fs";
const src = "dist-offline/index.html", dst = "dist-offline/suite-es-hors-ligne.html";
rmSync(dst, { force: true });
renameSync(src, dst);
const html = readFileSync(dst, "utf8");
// Aucune balise ne doit charger un fichier : tout doit être inliné.
const ext = html.match(/<(script|link|img)[^>]+(src|href)=["'](?!data:|#)[^"']+["']/gi) ?? [];
const others = readdirSync("dist-offline").filter((f) => f !== "suite-es-hors-ligne.html");
if (ext.length || others.length) { console.error("Fichier hors ligne non autonome :", ext, others); process.exit(1); }
console.log(`${dst} : ${(html.length / 1024).toFixed(0)} Kio, autonome`);

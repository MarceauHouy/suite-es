// Vérifie le registre des modules et tient à jour docs/correspondance-programme.md
// (UPDATE_DOCS=1 npx vitest run src/registry.test.ts pour régénérer le tableau).
import { describe, expect, it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import type { ModuleMeta } from "./core/registry";
import type { Fiche } from "./core/fiche";
import type { Guide } from "./core/guide";

const metas = import.meta.glob<{ default: ModuleMeta }>("./modules/*/meta.ts", { eager: true });
const fiches = import.meta.glob<{ default: Fiche }>("./modules/*/fiche.ts", { eager: true });
const guides = import.meta.glob<{ default: Guide }>("./modules/*/guide.ts", { eager: true });
const mounts = import.meta.glob("./modules/*/index.ts");
const dir = (p: string) => p.split("/").at(-2)!;
const all = Object.entries(metas).map(([p, m]) => ({ dir: dir(p), m: m.default }));

describe("registre des modules", () => {
  it.each(all.map((x) => [x.dir, x]))("%s : méta-données complètes", (_, { dir, m }) => {
    expect(m.id).toBe(dir);
    expect(m.id).toMatch(/^[a-z0-9-]+$/);
    expect(m.nom.length).toBeGreaterThan(2);
    expect(m.resume.length).toBeGreaterThan(10);
    expect(m.question).toMatch(/\?$/);
    expect(["premiere", "terminale"]).toContain(m.niveau);
    expect(m.disciplines.length).toBeGreaterThan(0);
    expect(m.disciplines.every((d) => ["SVT", "PC", "Maths"].includes(d))).toBe(true);
    expect(m.bo.length).toBeGreaterThan(0);
    expect(m.icone.length).toBeGreaterThan(5);
    expect(mounts[`./modules/${dir}/index.ts`]).toBeDefined();
  });
  it.each(all.map((x) => [x.dir, x]))("%s : fiche prof (3 à 5 questions, déroulé)", (_, { dir }) => {
    const f = fiches[`./modules/${dir}/fiche.ts`]?.default;
    expect(f).toBeDefined();
    expect(f.notions.length).toBeGreaterThan(0);
    expect(f.deroule.length).toBeGreaterThan(1);
    expect(f.questions.length).toBeGreaterThanOrEqual(3);
    expect(f.questions.length).toBeLessThanOrEqual(5);
    expect(f.questions.every((q) => q.q && q.r)).toBe(true);
  });
  it.each(all.map((x) => [x.dir, x]))("%s : mode d'emploi élève (objectif, 3 à 6 étapes)", (_, { dir }) => {
    const g = guides[`./modules/${dir}/guide.ts`]?.default;
    expect(g).toBeDefined();
    expect(g.objectif.length).toBeGreaterThan(20);
    expect(g.etapes.length).toBeGreaterThanOrEqual(3);
    expect(g.etapes.length).toBeLessThanOrEqual(6);
  });
  it("le module 21 (IA-Lab) est volontairement absent", () => {
    expect(all.some((x) => x.m.numero === 21)).toBe(false);
  });
});

function table(): string {
  const sorted = [...all].sort((a, b) => (a.m.niveau === b.m.niveau ? a.m.ordreTheme - b.m.ordreTheme || a.m.numero - b.m.numero : a.m.niveau === "premiere" ? -1 : 1));
  const rows = sorted.map(({ m }) => `| ${m.numero} | [${m.nom}](../src/modules/${m.id}/) | ${m.niveau === "premiere" ? "Première" : "Terminale"} | ${m.theme} | ${m.bo.join(", ")} | ${m.disciplines.join(", ")} | ${m.motsCles.slice(0, 6).join(", ")} |`);
  return [
    "# Correspondance avec le programme",
    "",
    "Tableau généré à partir des fiches d'identité des modules (`src/modules/*/meta.ts`) par `src/registry.test.ts` :",
    "ne pas le modifier à la main (`UPDATE_DOCS=1 npx vitest run src/registry.test.ts`).",
    "",
    "Références : programme d'enseignement scientifique de Première (BO spécial n° 1 du 22 janvier 2019, modifié par l'arrêté du",
    "30 mai 2023) et de Terminale (BO spécial n° 8 du 25 juillet 2019) ; programme de mathématiques intégré à l'enseignement",
    "scientifique de Première (BO n° 14 du 2 avril 2026, rentrée 2026). Numéros de sous-thèmes : voir `RAPPORT.md` (à faire vérifier).",
    "",
    "| N° | Module | Niveau | Thème | Sous-thèmes du BO | Disciplines | Notions clés |",
    "|---|---|---|---|---|---|---|",
    ...rows,
    "",
  ].join("\n");
}

it("docs/correspondance-programme.md est à jour", () => {
  const path = "docs/correspondance-programme.md";
  const want = table();
  if (process.env.UPDATE_DOCS) writeFileSync(path, want);
  let have = "";
  try { have = readFileSync(path, "utf8"); } catch { /* absent */ }
  expect(have).toBe(want);
});

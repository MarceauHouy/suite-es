// Registre des modules. Chaque module déclare sa fiche d'identité dans src/modules/<id>/meta.ts ;
// le registre les rassemble automatiquement : ajouter un module = ajouter un dossier avec meta.ts, index.ts, fiche.ts et guide.ts.
import type { Fiche } from "./fiche";
import type { Guide } from "./guide";

export type Niveau = "premiere" | "terminale";
export type Discipline = "SVT" | "PC" | "Maths";

export interface ModuleMeta {
  /** Identifiant = nom du dossier = route (#/id). Minuscules et tirets. */
  id: string;
  /** Numéro dans la liste d'origine (1–22). */
  numero: number;
  nom: string;
  /** Une phrase : ce que fait le module. */
  resume: string;
  /** Question d'accroche pour l'élève, dans ses mots (carte de l'accueil, mode d'emploi). */
  question: string;
  niveau: Niveau;
  /** Intitulé du thème du programme, ex. "Thème 2 · Le Soleil, notre source d'énergie". */
  theme: string;
  /** Ordre du thème dans le niveau (tri du launcher). */
  ordreTheme: number;
  disciplines: Discipline[];
  /** Sous-thèmes du BO, ex. ["2.1", "2.2"]. */
  bo: string[];
  /** Notions clés (recherche du launcher). */
  motsCles: string[];
  /** Icône : tracé SVG (attribut d) dans une boîte 24×24, dessiné au trait. */
  icone: string;
}

export interface ModuleContext {
  /** Panneau des paramètres (colonne de gauche). */
  params: HTMLElement;
  /** Zone de visualisation (principale). */
  view: HTMLElement;
  meta: ModuleMeta;
  /** Enregistre une fonction de nettoyage (timers, audio, animations) appelée à la sortie et à la réinitialisation. */
  onCleanup(fn: () => void): void;
  /** Vrai dans le fichier hors ligne (file://) : certaines API (micro, Web Serial) peuvent y être indisponibles. */
  offline: boolean;
}

/** Point d'entrée d'un module (export par défaut de index.ts). Peut renvoyer une fonction de nettoyage. */
export type ModuleMount = (ctx: ModuleContext) => void | (() => void) | Promise<void | (() => void)>;

const metas = import.meta.glob<{ default: ModuleMeta }>("../modules/*/meta.ts", { eager: true });
const mounts = import.meta.glob<{ default: ModuleMount }>("../modules/*/index.ts");
const fiches = import.meta.glob<{ default: Fiche }>("../modules/*/fiche.ts");
const guides = import.meta.glob<{ default: Guide }>("../modules/*/guide.ts");

const dirOf = (path: string) => path.split("/").at(-2)!;

export const modules: ModuleMeta[] = Object.entries(metas)
  .map(([p, m]) => {
    if (m.default.id !== dirOf(p)) console.warn(`Module ${dirOf(p)} : id "${m.default.id}" différent du nom du dossier`);
    return m.default;
  })
  .sort((a, b) => (a.niveau === b.niveau ? a.ordreTheme - b.ordreTheme || a.numero - b.numero : a.niveau === "premiere" ? -1 : 1));

export const getModule = (id: string) => modules.find((m) => m.id === id);

export async function loadMount(id: string): Promise<ModuleMount> {
  const loader = mounts[`../modules/${id}/index.ts`];
  if (!loader) throw new Error(`Module introuvable : ${id}`);
  return (await loader()).default;
}

export async function loadFiche(id: string): Promise<Fiche | null> {
  const loader = fiches[`../modules/${id}/fiche.ts`];
  return loader ? (await loader()).default : null;
}

export async function loadGuide(id: string): Promise<Guide | null> {
  const loader = guides[`../modules/${id}/guide.ts`];
  return loader ? (await loader()).default : null;
}

export const NIVEAUX: Record<Niveau, string> = { premiere: "Première", terminale: "Terminale" };
export const DISCIPLINES: Record<Discipline, string> = { SVT: "SVT", PC: "Physique-chimie", Maths: "Mathématiques" };

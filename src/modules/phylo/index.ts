import type { ModuleMount } from "../../core/registry";
import { select, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { h } from "../../core/dom";
import { downloadSVGAsPNG } from "../../core/files";
import { onProjectionChange } from "../../core/projection";
import { parcimonie, nombreArbres, ancetreCommun, placements, retirer, feuilles, placerCaracteres, cle, MAX_EXHAUSTIF, MAX_CARACTERES, type Matrice, type Arbre, type Resultat } from "./model";
import { JEUX } from "./jeux";
import { cladogramme, LEGENDE_ARBRE, texteArbre } from "./vue";
import "./phylo.css";

const copie = (m: Matrice): Matrice => ({ taxons: [...m.taxons], caracteres: [...m.caracteres], etats: m.etats.map((l) => [...l]), externe: m.externe });
const SYMB = (e: 0 | 1 | null) => (e === null ? "?" : String(e));

/** Les noms sont saisis librement et note() rend du HTML. */
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  let m = copie(JEUX[0].matrice);
  let res: Resultat = parcimonie(m);
  let numArbre = 0;

  const JEU = select<string>({ label: "Jeu de données", value: JEUX[0].id, options: [...JEUX.map((j) => ({ value: j.id, label: j.nom })), { value: "vide", label: "Matrice vierge (4 taxons)" }], onChange: () => {
    const j = JEUX.find((x) => x.id === JEU.value);
    m = j ? copie(j.matrice) : { taxons: ["Groupe externe", "A", "B", "C"], caracteres: ["Caractère 1", "Caractère 2"], etats: [[0, 0], [0, 0], [0, 0], [0, 0]], externe: 0 };
    noteJeu.replaceChildren(...(j?.note ? [note("À propos de ce jeu", j.note, "warning")] : []));
    oublierChoix(); toutRecalculer();
  } });
  const noteJeu = h("div");
  const EXT = select<string>({ label: "Groupe externe", value: "0", options: [], onChange: () => { m.externe = Number(EXT.value); toutRecalculer(); } });
  const TA = select<string>({ label: "Taxon A", value: "1", options: [], onChange: majArbre });
  const TB = select<string>({ label: "Taxon B", value: "2", options: [], onChange: majArbre });
  const FOS = select<string>({ label: "Taxon à placer comme fossile", value: "", options: [], onChange: majFossile });
  params.append(group("Données", JEU.el, noteJeu, EXT.el), group("Plus proche ancêtre commun", TA.el, TB.el), group("Placement d'un fossile", FOS.el));

  let onglet = 0;
  const [tMat, tArbre, tFos] = tabs(view, ["Matrice", "Arbre le plus parcimonieux", "Placer un fossile"], (i) => { onglet = i; majVue(); });

  // ---------- matrice ----------
  const zoneMat = h("div", { class: "table-wrap" });
  let plusCar: HTMLButtonElement;
  const outils = buttonRow(
    button("+ Taxon", () => { m.taxons.push(`Taxon ${m.taxons.length + 1}`); m.etats.push(m.caracteres.map(() => 0)); toutRecalculer(); }, "small"),
    plusCar = button("+ Caractère", () => { if (m.caracteres.length >= MAX_CARACTERES) return; m.caracteres.push(`Caractère ${m.caracteres.length + 1}`); m.etats.forEach((l) => l.push(0)); toutRecalculer(); }, "small"));
  tMat.append(note("Coder la matrice", "Pour chaque taxon et chaque caractère : 0 = état ancestral (celui du groupe externe), 1 = état dérivé (innovation), ? = inconnu (fossile incomplet, caractère discuté). Cliquer sur une case (ou Entrée / Espace) pour changer son état. Les noms sont modifiables."),
    zoneMat, outils, h("p", { class: "help", id: "phylo-taille" }));

  function dessinerMatrice() {
    const ligneTete = h("tr", null, h("th", { scope: "col" }, "Taxon"),
      ...m.caracteres.map((c, j) => {
        const inp = h("input", { type: "text", value: c, "aria-label": `Nom du caractère ${j + 1}`, class: "phylo-nom" }) as HTMLInputElement;
        inp.addEventListener("change", () => { m.caracteres[j] = inp.value.trim() || `Caractère ${j + 1}`; setTimeout(majVue); }); // après le déplacement du focus (Tab)
        const sup = h("button", { type: "button", class: "btn btn-small", title: `Supprimer le caractère ${j + 1}`, "aria-label": `Supprimer le caractère ${j + 1}`, onclick: () => { if (m.caracteres.length <= 1) return; m.caracteres.splice(j, 1); m.etats.forEach((l) => l.splice(j, 1)); toutRecalculer(); } }, "×");
        return h("th", { scope: "col" }, h("span", { class: "phylo-num" }, String(j + 1)), inp, sup);
      }), h("th", null, h("span", { class: "sr-only" }, "Actions")));
    const lignes = m.taxons.map((t, i) => {
      const inp = h("input", { type: "text", value: t, "aria-label": `Nom du taxon ${i + 1}`, class: "phylo-nom" }) as HTMLInputElement;
      inp.addEventListener("change", () => { m.taxons[i] = inp.value.trim() || `Taxon ${i + 1}`; setTimeout(toutRecalculer); });
      return h("tr", { class: i === m.externe ? "phylo-externe" : "" }, h("th", { scope: "row" }, inp),
        ...m.etats[i].map((e, j) => h("td", null, h("button", { type: "button", class: `phylo-cell etat-${SYMB(e)}`, "aria-label": `${m.taxons[i]}, ${m.caracteres[j]} : ${e === null ? "inconnu" : e === 1 ? "dérivé" : "ancestral"}`,
          onclick: () => { m.etats[i][j] = e === 0 ? 1 : e === 1 ? null : 0; toutRecalculer(); requestAnimationFrame(() => (zoneMat.querySelector(`[data-c="${i}-${j}"]`) as HTMLElement | null)?.focus()); }, "data-c": `${i}-${j}` }, SYMB(e)))),
        h("td", null, h("button", { type: "button", class: "btn btn-small", "aria-label": `Supprimer le taxon ${t}`, onclick: () => {
          if (m.taxons.length <= 4) return;
          m.taxons.splice(i, 1); m.etats.splice(i, 1);
          if (m.externe === i) m.externe = 0; else if (m.externe > i) m.externe--;
          oublierChoix(); toutRecalculer();
        } }, "×")));
    });
    // garder le focus clavier : la matrice est reconstruite, l'élément focalisé est retrouvé par son libellé
    const act = document.activeElement as HTMLElement | null, lab = act && zoneMat.contains(act) ? act.getAttribute("aria-label") : null;
    zoneMat.replaceChildren(h("div", { class: "table-scroll" }, h("table", { class: "data-table phylo-matrice" }, h("thead", null, ligneTete), h("tbody", null, ...lignes))));
    const dc = act?.dataset.c;
    if (dc) zoneMat.querySelector<HTMLElement>(`[data-c="${dc}"]`)?.focus();
    else if (lab) zoneMat.querySelector<HTMLElement>(`[aria-label="${CSS.escape(lab)}"]`)?.focus();
    const n = m.taxons.length;
    document.getElementById("phylo-taille")!.textContent = `${n} taxons : ${nombreArbres(n).toLocaleString("fr-FR")} arbres possibles. ${n <= MAX_EXHAUSTIF ? "Ils sont tous examinés." : `Au-delà de ${MAX_EXHAUSTIF} taxons, recherche heuristique (l'arbre optimal n'est pas garanti).`} Il faut au moins 4 taxons.`;
    plusCar.disabled = m.caracteres.length >= MAX_CARACTERES; plusCar.title = plusCar.disabled ? `${MAX_CARACTERES} caractères au plus` : "";
  }

  // ---------- arbre ----------
  const rScore = readout("Score de parcimonie (nombre de changements)"), rNb = readout("Arbres les plus parcimonieux"), rRech = readout("Recherche");
  const zoneArbre = h("div", { class: "panel" });
  const navArbre = buttonRow(button("◀ Arbre précédent", () => { numArbre = (numArbre - 1 + res.meilleurs.length) % res.meilleurs.length; majArbre(); }, "small"),
    button("Arbre suivant ▶", () => { numArbre = (numArbre + 1) % res.meilleurs.length; majArbre(); }, "small"),
    button("Exporter en PNG", () => { const s = zoneArbre.querySelector("svg"); if (s) downloadSVGAsPNG(s as SVGSVGElement, "arbre-phylogenetique.png"); }, "small"));
  const legende = h("ol", { class: "phylo-legende" });
  const infoMrca = h("div");
  tArbre.append(h("div", { class: "readouts" }, rScore.el, rNb.el, rRech.el), navArbre, zoneArbre, infoMrca, h("h3", null, "Caractères"), legende,
    note("Principe de parcimonie", "Parmi tous les arbres possibles, on retient celui (ou ceux) qui demande le moins de changements d'état des caractères : l'hypothèse la plus économe. Chaque innovation partagée par un groupe définit un groupe monophylétique (un ancêtre et tous ses descendants). Quand plusieurs arbres sont aussi parcimonieux, les données ne permettent pas de trancher."),
    note("Lire l'arbre", "L'arbre indique des degrés de parenté, pas une généalogie : les nœuds sont des ancêtres communs hypothétiques. Les espèces actuelles, en bout de branche, sont toutes aussi « évoluées » les unes que les autres. Faire pivoter deux branches autour d'un nœud ne change pas l'arbre."));

  // ---------- fossile ----------
  const rFos = readout("Meilleur placement"), rFosS = readout("Score");
  const zoneFos = h("div", { class: "panel" }), tableFos = h("div", { class: "table-wrap" });
  let placementChoisi = 0, listePlacements: ReturnType<typeof placements> = [], cachePlacements = "";
  tFos.append(h("div", { class: "readouts" }, rFos.el, rFosS.el), zoneFos, tableFos,
    note("Un fossile n'est pas un ancêtre direct", "Un fossile se place toujours au bout d'une branche, comme une espèce actuelle : il possède ses propres caractères et ne peut pas être identifié à l'ancêtre commun (le nœud). On dit qu'il est plus ou moins proche d'une lignée. Avec des caractères inconnus (?), plusieurs placements sont souvent aussi bons.", "warning"));

  const nomClade = (s: number[]) => {
    if (s.length === 1) return m.taxons[s[0]];
    if (s.length === m.taxons.length - 2) return "tout l'ingroupe (à la base de l'arbre)";
    const noms = s.map((i) => m.taxons[i]);
    return `groupe ${noms.slice(0, 3).join(", ")}${noms.length > 3 ? ` + ${noms.length - 3} autre${noms.length > 4 ? "s" : ""}` : ""}`;
  };

  function majFossile() {
    if (onglet !== 2) return;
    const k = FOS.value === "" ? null : Number(FOS.value);
    if (k === null || k === m.externe) { rFos.set("—", "choisir un taxon"); rFosS.set("—"); zoneFos.replaceChildren(); tableFos.replaceChildren(); return; }
    // arbre de référence : le plus parcimonieux des autres taxons (fossile codé entièrement « ? », puis retiré)
    // recherche coûteuse (exhaustive jusqu'à 9 taxons) : refaite seulement si la matrice ou le fossile change
    const cleCache = JSON.stringify([m.etats, m.externe, k]);
    if (cleCache !== cachePlacements) {
      const mSans: Matrice = { ...m, etats: m.etats.map((l, i) => (i === k ? l.map(() => null) : l)) };
      const base = retirer(parcimonie(mSans).meilleurs[0], k) as Arbre;
      listePlacements = placements(m, base, k).sort((a, b) => a.score - b.score);
      cachePlacements = cleCache;
    }
    if (placementChoisi >= listePlacements.length) placementChoisi = 0;
    const best = listePlacements[0].score, nbBest = listePlacements.filter((p) => p.score === best).length;
    rFos.set(`à côté de : ${nomClade(listePlacements[0].sous)}`, nbBest > 1 ? `${nbBest} placements ex aequo` : undefined);
    rFosS.set(String(listePlacements[placementChoisi].score), `meilleur : ${best}`);
    zoneFos.replaceChildren(cladogramme(m, listePlacements[placementChoisi].arbre, { fossile: k }), h("p", { class: "help" }, LEGENDE_ARBRE));
    tableFos.replaceChildren(h("div", { class: "table-scroll" }, h("table", { class: "data-table" },
      h("caption", null, `Placements possibles de ${m.taxons[k]} (cliquer pour afficher)`),
      h("thead", null, h("tr", null, h("th", { scope: "col" }, "Score"), h("th", { scope: "col", class: "phylo-gauche" }, "Greffé sur la branche menant à"))),
      h("tbody", null, ...listePlacements.map((p, i) => h("tr", { class: i === placementChoisi ? "phylo-choisi" : "" },
        h("td", null, `${p.score}${p.score === best ? " (meilleur)" : ""}`),
        h("td", { class: "phylo-gauche" }, h("button", { type: "button", class: "btn btn-small", title: p.sous.map((j) => m.taxons[j]).join(", "), "aria-pressed": String(i === placementChoisi), onclick: () => { placementChoisi = i; majFossile(); } }, nomClade(p.sous)))))))));
  }

  function majArbre() {
    if (onglet !== 1 || !res.meilleurs.length) return;
    const a = res.meilleurs[numArbre];
    const x = Number(TA.value), y = Number(TB.value);
    const mrca = x !== m.externe && y !== m.externe && x !== y ? ancetreCommun(a, x, y) : null;
    rScore.set(String(res.score)); rNb.set(res.meilleurs.length >= 50 ? "50 ou plus" : String(res.meilleurs.length), res.meilleurs.length > 1 ? `arbre ${numArbre + 1} affiché` : undefined);
    rRech.set(res.exhaustif ? "exhaustive" : "heuristique", `${res.examines.toLocaleString("fr-FR")} arbres examinés`);
    navArbre.hidden = false;
    (navArbre.children[0] as HTMLButtonElement).disabled = (navArbre.children[1] as HTMLButtonElement).disabled = res.meilleurs.length < 2;
    zoneArbre.replaceChildren(cladogramme(m, a, { surligne: mrca }), h("p", { class: "help" }, LEGENDE_ARBRE), h("p", { class: "sr-only" }, texteArbre(m, a)));
    legende.replaceChildren(...m.caracteres.map((c) => h("li", null, c)));
    if (x === m.externe || y === m.externe) infoMrca.replaceChildren(note("Plus proche ancêtre commun", "Le groupe externe partage avec tous les autres l'ancêtre de la racine : choisir deux taxons de l'ingroupe.", "info"));
    else if (mrca) {
      const etats = placerCaracteres(m, a).get(cle(mrca))!.etats;
      const derives = m.caracteres.filter((_, j) => etats[j] === 1);
      infoMrca.replaceChildren(note(`Plus proche ancêtre commun de ${m.taxons[x]} et ${m.taxons[y]} (point bleu)`,
        `Il est l'ancêtre du groupe : ${esc(feuilles(mrca).map((i) => m.taxons[i]).join(", "))}. Caractères dérivés qu'il possédait (reconstruits) : ${derives.length ? esc(derives.join(" ; ")) : "aucun"}.`));
    } else infoMrca.replaceChildren();
  }

  function majVue() { if (onglet === 0) dessinerMatrice(); else if (onglet === 1) majArbre(); else majFossile(); }

  /** Les listes de taxons stockent un indice : après un changement de jeu ou une suppression, il désignerait un autre taxon. */
  function oublierChoix() { TA.set("-1"); TB.set("-1"); FOS.set(""); }

  function toutRecalculer() {
    const opts = m.taxons.map((t, i) => ({ value: String(i), label: t }));
    const remplir = (s: typeof EXT, v: string, avecVide = false) => {
      const sel = s.el.querySelector("select")!;
      sel.replaceChildren(...(avecVide ? [h("option", { value: "" }, "— aucun —")] : []), ...opts.map((o) => h("option", { value: o.value }, o.label)));
      sel.value = opts.some((o) => o.value === v) || (avecVide && v === "") ? v : avecVide ? "" : "0";
      s.set(sel.value);
    };
    if (m.externe >= m.taxons.length) m.externe = 0;
    remplir(EXT, String(m.externe));
    const ing = opts.filter((o) => Number(o.value) !== m.externe);
    remplir(TA, ing.some((o) => o.value === TA.value) ? TA.value : ing[ing.length - 1].value);
    remplir(TB, ing.some((o) => o.value === TB.value) && TB.value !== TA.value ? TB.value : ing[ing.length - 2].value);
    remplir(FOS, FOS.value, true);
    res = m.taxons.length >= 4 ? parcimonie(m) : { meilleurs: [], score: NaN, exhaustif: true, examines: 0 };
    numArbre = 0; placementChoisi = 0;
    majVue();
  }

  onCleanup(onProjectionChange(majVue));
  toutRecalculer();
};
export default mount;

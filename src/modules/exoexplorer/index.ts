import type { ModuleMount } from "../../core/registry";
import { slider, select, toggle, group, readout, note, tabs } from "../../core/controls";
import { Chart, PALETTE, type Marker, type Series } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { linspace } from "../../core/math";
import { TOTAL_ARCHIVE, TOTAL_PAR_METHODE } from "./data/planetes";
import {
  lirePlanetes, fluxPlanete, luminosite, dansLaZone, zoneDistance, seff, SYSTEME_SOLAIRE, METHODES_FR, methodeGroupe,
  TEFF_MIN, TEFF_MAX, type Planete,
} from "./model";
import "./exoexplorer.css";

type Grandeur = "periode" | "a" | "rayon" | "masse" | "flux" | "teq" | "teff" | "distance" | "annee";
const GRANDEURS: Record<Grandeur, { label: string; unit?: string; log: boolean; get: (p: Planete) => number | null }> = {
  periode: { label: "Période orbitale", unit: "j", log: true, get: (p) => p.periode },
  a: { label: "Demi-grand axe", unit: "ua", log: true, get: (p) => p.a },
  rayon: { label: "Rayon (Terre = 1)", log: true, get: (p) => p.rayon },
  masse: { label: "Masse (Terre = 1)", log: true, get: (p) => p.masse },
  flux: { label: "Flux reçu (Terre = 1)", log: true, get: fluxPlanete },
  teq: { label: "Température d'équilibre", unit: "K", log: false, get: (p) => p.teq },
  teff: { label: "Température de l'étoile", unit: "K", log: false, get: (p) => p.teff },
  distance: { label: "Distance au Soleil", unit: "pc", log: true, get: (p) => p.distance },
  annee: { label: "Année de découverte", log: false, get: (p) => p.annee },
};
const GROUPES: { id: string; marker: Marker; color: string }[] = [
  { id: "Transit", marker: "circle", color: PALETTE[0] },
  { id: "Radial Velocity", marker: "square", color: PALETTE[1] },
  { id: "Microlensing", marker: "triangle", color: PALETTE[2] },
  { id: "Imaging", marker: "diamond", color: PALETTE[3] },
  { id: "Autres", marker: "cross", color: PALETTE[6] },
  { id: "Système solaire", marker: "circle", color: "#000" },
];
const nomGroupe = (g: string) => (g === "Autres" ? "Autres méthodes" : METHODES_FR[g]);

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const toutes = lirePlanetes();
  const parNom = new Map([...toutes, ...SYSTEME_SOLAIRE].map((p) => [p.nom, p]));
  let choisie: Planete = parNom.get("TRAPPIST-1 e")!;

  // ---------- réglages ----------
  const grandeurOpts = (Object.keys(GRANDEURS) as Grandeur[]).map((k) => ({ value: k, label: GRANDEURS[k].label }));
  const X = select<Grandeur>({ label: "Axe horizontal", value: "periode", options: grandeurOpts, onChange: majNuage });
  const Y = select<Grandeur>({ label: "Axe vertical", value: "rayon", options: grandeurOpts, onChange: majNuage });
  const LOGX = toggle({ label: "Échelle logarithmique (horizontal)", value: true, onChange: majNuage });
  const LOGY = toggle({ label: "Échelle logarithmique (vertical)", value: true, onChange: majNuage });
  const methodes = ["toutes", ...Object.keys(TOTAL_PAR_METHODE)];
  const METH = select<string>({ label: "Méthode de détection", value: "toutes", options: methodes.map((m) => ({ value: m, label: m === "toutes" ? "Toutes" : METHODES_FR[m] })), onChange: tout });
  const ANNEE = slider({ label: "Découvertes jusqu'en", min: 1992, max: 2026, step: 1, value: 2026, format: (v) => String(v), onInput: tout });
  const MESURE = toggle({ label: "Seulement les rayons mesurés (pas calculés à partir de la masse)", value: false, onChange: tout });
  const SS = toggle({ label: "Afficher les planètes du Système solaire", value: true, onChange: tout });
  const liste = h("datalist", { id: "exo-noms" }, ...[...parNom.keys()].sort().map((n) => h("option", { value: n })));
  const recherche = h("input", { type: "search", list: "exo-noms", class: "input", placeholder: "ex. TRAPPIST-1 e, 51 Peg b", "aria-label": "Rechercher une planète par son nom" }) as HTMLInputElement;
  recherche.addEventListener("change", () => { const p = parNom.get(recherche.value.trim()); if (p) { choisie = p; tout(); } });
  params.append(
    group("Axes du nuage de points", X.el, LOGX.el, Y.el, LOGY.el),
    group("Filtres", METH.el, ANNEE.el, MESURE.el, SS.el),
    group("Chercher une planète", h("label", { class: "exo-search" }, h("span", null, "Nom de la planète"), recherche), liste,
      h("p", { class: "help" }, "On peut aussi cliquer sur un point du graphique.")),
  );

  let onglet = 0;
  const [tNuage, tZone, tBiais] = tabs(view, ["Nuage de points", "Zone d'habitabilité", "Biais de détection"], (i) => { onglet = i; tout(); });

  // ---------- fiche planète (commune) ----------
  const fiche = () => {
    const p = choisie, S = fluxPlanete(p), L = luminosite(p), z = dansLaZone(p);
    const li = (k: string, v: string | null) => (v === null ? null : h("li", null, h("strong", null, `${k} : `), v));
    const v = (x: number | null, unit = "", d = 3) => (x === null ? null : `${fmt(x, d)}${unit ? " " + unit : ""}`);
    return h("aside", { class: "panel exo-fiche", "aria-live": "polite" },
      h("h3", null, p.nom),
      h("ul", null,
        li("Étoile", p.etoile), li("Méthode de détection", METHODES_FR[p.methode] ?? p.methode), li("Année de découverte", p.annee === null ? null : String(p.annee)),
        li("Période", v(p.periode, "j", 4)), li("Demi-grand axe", v(p.a, "ua")),
        li("Rayon", p.rayon === null ? null : `${fmt(p.rayon, 3)} rayon terrestre${p.rayonCalcule ? " (calculé à partir de la masse, non mesuré)" : ""}`),
        li("Masse", p.masse === null ? null : `${fmt(p.masse, 3)} masse terrestre${p.origineMasse === "s" ? " (masse minimale M sin i)" : p.origineMasse === "r" ? " (estimée à partir du rayon)" : ""}`),
        li("Température d'équilibre", v(p.teq, "K")), li("Température de l'étoile", v(p.teff, "K", 4)),
        li("Luminosité de l'étoile", v(L, "L☉")), li("Distance", p.distance === null ? null : `${fmt(p.distance, 3)} pc (${fmt(p.distance * 3.2616, 3)} années-lumière)`),
        li("Flux reçu", S === null ? null : `${fmt(S, 3)} fois celui de la Terre`),
        li("Zone d'habitabilité", z === null ? "non calculable (données manquantes)" : `${z ? "dans la zone (prudente)" : "hors de la zone"}${p.teff !== null && (p.teff < TEFF_MIN || p.teff > TEFF_MAX) ? ` (T_eff hors du domaine de validité ${TEFF_MIN}–${TEFF_MAX} K : bornes extrapolées)` : ""}`)),
      z ? h("p", { class: "help" }, "Dans la zone ne veut pas dire habitable : il faudrait aussi une surface rocheuse, une atmosphère, de l'eau…") : null);
  };

  const filtrees = () => {
    const out = toutes.filter((p) => (METH.value === "toutes" || p.methode === METH.value) && (p.annee ?? 0) <= ANNEE.value && (!MESURE.value || (p.rayon !== null && !p.rayonCalcule)));
    return SS.value ? [...out, ...SYSTEME_SOLAIRE] : out;
  };

  // ---------- 1. Nuage ----------
  let pointsAffiches: { p: Planete; x: number; y: number }[] = [];
  const nuage = new Chart(h("div"), {
    x: { label: "Période orbitale", unit: "j", log: true }, y: { label: "Rayon (Terre = 1)", log: true },
    exportName: "exoplanetes", height: 440, onClick: (x, y) => choisirPres(x, y, nuage, pointsAffiches, X.value, Y.value),
  });
  const compte = h("p", { class: "help" });
  const ficheNuage = h("div");
  tNuage.append(h("div", { class: "exo-grid" }, h("div", null, nuage.el, compte), ficheNuage),
    note("Lire le nuage", "Chaque point est une planète ; la forme indique la méthode qui l'a détectée. Les planètes du Système solaire (points noirs) servent de repère. Avec l'échelle logarithmique, chaque graduation multiplie la valeur par 10 : indispensable quand les valeurs s'étalent sur plusieurs ordres de grandeur."),
    note("D'où viennent les données ?", `Extrait de la NASA Exoplanet Archive (table PSCompPars, 4 décembre 2026) : ${toutes.length} planètes sur les ${fmt(TOTAL_ARCHIVE, 4)} confirmées, tirées au hasard de façon reproductible (les proportions des méthodes sont conservées), plus quelques planètes célèbres. Certaines valeurs sont calculées par l'archive et non mesurées : elles sont signalées dans la fiche de la planète.`));

  function choisirPres(x: number, y: number, _c: Chart, pts: { p: Planete; x: number; y: number }[], gx: Grandeur, gy: Grandeur) {
    const tx = (v: number) => (GRANDEURS[gx].log && LOGX.value ? Math.log10(v) : v), ty = (v: number) => (GRANDEURS[gy].log && LOGY.value ? Math.log10(v) : v);
    const xs = pts.map((q) => tx(q.x)), ys = pts.map((q) => ty(q.y));
    const sx = Math.max(...xs) - Math.min(...xs) || 1, sy = Math.max(...ys) - Math.min(...ys) || 1;
    let best: Planete | null = null, bd = Infinity;
    pts.forEach((q, i) => { const d = ((xs[i] - tx(x)) / sx) ** 2 + ((ys[i] - ty(y)) / sy) ** 2; if (d < bd) { bd = d; best = q.p; } });
    if (best && bd < 0.0025) { choisie = best; tout(); }
  }

  function majNuage() {
    const gx = GRANDEURS[X.value], gy = GRANDEURS[Y.value];
    const lx = gx.log && LOGX.value, ly = gy.log && LOGY.value;
    LOGX.el.hidden = !gx.log; LOGY.el.hidden = !gy.log;
    pointsAffiches = [];
    for (const p of filtrees()) {
      const x = gx.get(p), y = gy.get(p);
      if (x === null || y === null || (lx && x <= 0) || (ly && y <= 0)) continue;
      pointsAffiches.push({ p, x, y });
    }
    const series: Series[] = GROUPES.map((g) => {
      const pts = pointsAffiches.filter((q) => (q.p.systemeSolaire ? "Système solaire" : methodeGroupe(q.p.methode)) === g.id);
      return { label: `${nomGroupe(g.id)} (${pts.length})`, type: "scatter" as const, x: pts.map((q) => q.x), y: pts.map((q) => q.y), marker: g.marker, color: g.color, markerSize: g.id === "Système solaire" ? 5 : 3, opacity: g.id === "Système solaire" ? 1 : 0.7 };
    }).filter((s) => s.x.length > 0);
    nuage.setAxes({ x: { label: gx.label, unit: gx.unit, log: lx, min: undefined, max: undefined }, y: { label: gy.label, unit: gy.unit, log: ly, min: undefined, max: undefined } });
    nuage.setSeries(series);
    const c = pointsAffiches.find((q) => q.p === choisie);
    const ann = pointsAffiches.filter((q) => q.p.systemeSolaire && ["Terre", "Jupiter"].includes(q.p.nom)).map((q) => ({ x: q.x, y: q.y, label: q.p.nom, color: "#000" }));
    nuage.setAnnotations({ points: c ? [...ann, { x: c.x, y: c.y, label: c.p.nom, color: "#c0392b" }] : ann });
    const exclues = filtrees().length - pointsAffiches.length;
    compte.textContent = `${pointsAffiches.length} planètes affichées${exclues ? ` (${exclues} sans valeur pour l'un des deux axes)` : ""}.`;
    ficheNuage.replaceChildren(fiche());
  }

  // ---------- 2. Zone d'habitabilité ----------
  let pointsZone: { p: Planete; x: number; y: number }[] = [];
  const zone = new Chart(h("div"), {
    x: { label: "Flux reçu (Terre = 1)", log: true, min: 0.05, max: 20 }, y: { label: "Température de l'étoile", unit: "K", min: 2400, max: 7400 },
    title: "Zone d'habitabilité : flux reçu et température de l'étoile", exportName: "zone-habitabilite", height: 440,
    onClick: (x, y) => choisirZone(x, y),
  });
  const rZoneIn = readout("Bord interne", "ua"), rZoneOut = readout("Bord externe", "ua"), rZoneN = readout("Planètes de l'extrait dans la zone");
  const ficheZone = h("div");
  const tableZone = h("div", { class: "table-wrap" });
  tZone.append(h("div", { class: "readouts" }, rZoneIn.el, rZoneOut.el, rZoneN.el),
    h("div", { class: "exo-grid" }, zone.el, ficheZone),
    note("Comment est calculée la zone ?",
      "Le flux reçu par une planète vaut S/S<sub>Terre</sub> = (L/L☉) / (a/ua)², L étant la luminosité de l'étoile et a la distance moyenne à l'étoile. La zone d'habitabilité est l'intervalle de flux où une planète comme la Terre pourrait garder de l'eau liquide en surface. " +
      "Bornes de Kopparapu et al. (2014) : bord interne « effet de serre emballé », bord externe « effet de serre maximal » (zone prudente) ; en pointillés, les bornes optimistes « Vénus récente » et « Mars primitive ». Elles dépendent de la température de l'étoile et ne sont établies que de 2 600 à 7 200 K : au-delà, le module utilise la valeur à la borne la plus proche (signalé) ; si la température est inconnue, il utilise les bornes de Kasting et al. (1993), 0,95 – 1,37 ua pour le Soleil."),
    note("Dans la zone ≠ habitable", "La zone ne tient compte que du flux reçu. Une planète dans la zone peut être gazeuse (sans surface), sans atmosphère, en rotation synchrone, soumise aux éruptions de son étoile… Et une lune de planète géante hors de la zone pourrait abriter un océan sous sa glace (Europe, Encelade).", "warning"),
    h("h3", null, "Planètes de l'extrait dans la zone prudente"), tableZone);

  function choisirZone(x: number, y: number) {
    let best: Planete | null = null, bd = Infinity;
    for (const q of pointsZone) { const d = ((Math.log10(q.x) - Math.log10(x)) / 2.6) ** 2 + ((q.y - y) / 5000) ** 2; if (d < bd) { bd = d; best = q.p; } }
    if (best && bd < 0.0025) { choisie = best; tout(); }
  }

  function majZone() {
    const ts = linspace(TEFF_MIN, TEFF_MAX, 47);
    const courbe = (lim: Parameters<typeof seff>[0]) => ts.map((t) => seff(lim, t));
    pointsZone = [];
    for (const p of filtrees()) { const S = fluxPlanete(p); if (S !== null && p.teff !== null && S > 0) pointsZone.push({ p, x: S, y: p.teff }); }
    const dans = pointsZone.filter((q) => !q.p.systemeSolaire && dansLaZone(q.p));
    const hors = pointsZone.filter((q) => !q.p.systemeSolaire && !dansLaZone(q.p));
    const ss = pointsZone.filter((q) => q.p.systemeSolaire);
    zone.setSeries([
      { label: "Effet de serre emballé (bord interne)", x: courbe("effetSerreEmballe"), y: ts, color: "#2e8b57", width: 2.5, dash: [] },
      { label: "Effet de serre maximal (bord externe)", x: courbe("effetSerreMaximal"), y: ts, color: "#2e8b57", width: 2.5, dash: [8, 4] },
      { label: "Vénus récente (optimiste)", x: courbe("venusRecente"), y: ts, color: "#7aa889", width: 1, dash: [2, 3] },
      { label: "Mars primitive (optimiste)", x: courbe("marsPrimitive"), y: ts, color: "#7aa889", width: 1, dash: [2, 3] },
      { label: `Hors zone (${hors.length})`, type: "scatter", x: hors.map((q) => q.x), y: hors.map((q) => q.y), marker: "circle", color: PALETTE[6], markerSize: 2.5, opacity: 0.5 },
      { label: `Dans la zone prudente (${dans.length})`, type: "scatter", x: dans.map((q) => q.x), y: dans.map((q) => q.y), marker: "diamond", color: PALETTE[0], markerSize: 4 },
      { label: "Système solaire", type: "scatter", x: ss.map((q) => q.x), y: ss.map((q) => q.y), marker: "circle", color: "#000", markerSize: 5 },
    ]);
    const c = pointsZone.find((q) => q.p === choisie);
    const terre = ss.find((q) => q.p.nom === "Terre");
    zone.setAnnotations({ points: [...(terre ? [{ x: 1, y: 5772, label: "Terre", color: "#000" }] : []), ...(c && c.p.nom !== "Terre" ? [{ x: c.x, y: c.y, label: c.p.nom, color: "#c0392b" }] : [])] });
    const L = luminosite(choisie);
    if (L === null) { rZoneIn.set("—", `étoile de ${choisie.nom} : luminosité inconnue`); rZoneOut.set("—"); }
    else {
      const z = zoneDistance(L, choisie.teff);
      const src = z.source === "kopparapu" ? "Kopparapu et al. 2014" : z.source === "borne" ? `Kopparapu et al. 2014, T_eff ramenée à ${choisie.teff! < TEFF_MIN ? TEFF_MIN : TEFF_MAX} K` : "Kasting et al. 1993 (T_eff inconnue)";
      rZoneIn.set(fmt(z.interne, 3), `étoile ${choisie.etoile} · ${src}`); rZoneOut.set(fmt(z.externe, 3), choisie.a !== null ? `planète à ${fmt(choisie.a, 3)} ua` : undefined);
    }
    rZoneN.set(String(dans.length), `sur ${pointsZone.filter((q) => !q.p.systemeSolaire).length} planètes dont le flux est calculable`);
    ficheZone.replaceChildren(fiche());
    const rows = dans.map((q) => q.p).sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9));
    tableZone.replaceChildren(h("div", { class: "table-scroll exo-table" }, h("table", { class: "data-table" },
      h("thead", null, h("tr", null, ...["Planète", "Méthode", "Flux (Terre = 1)", "Rayon (Terre = 1)", "Masse (Terre = 1)", "Distance (al)"].map((t) => h("th", { scope: "col" }, t)))),
      h("tbody", null, ...rows.map((p) => h("tr", null,
        h("td", null, h("button", { class: "btn btn-small", type: "button", onclick: () => { choisie = p; tout(); } }, p.nom)),
        h("td", null, METHODES_FR[p.methode] ?? p.methode), h("td", null, fmt(fluxPlanete(p)!, 3)),
        h("td", null, p.rayon === null ? "—" : `${fmt(p.rayon, 3)}${p.rayonCalcule ? " *" : ""}`),
        h("td", null, p.masse === null ? "—" : `${fmt(p.masse, 3)}${p.origineMasse === "s" ? " (min.)" : ""}`),
        h("td", null, p.distance === null ? "—" : fmt(p.distance * 3.2616, 3))))))),
      h("p", { class: "help" }, "* rayon calculé à partir de la masse ; (min.) : masse minimale M sin i. Triées de la plus proche à la plus lointaine."));
  }

  // ---------- 3. Biais de détection ----------
  const biais = new Chart(h("div"), {
    x: { label: "Période orbitale", unit: "j", log: true }, y: { label: "Masse (Terre = 1)", log: true },
    title: "Masse et période : chaque méthode voit une partie différente des planètes", exportName: "biais-detection", height: 400,
  });
  const cumul = new Chart(h("div"), {
    x: { label: "Année" }, y: { label: "Planètes découvertes (cumul, extrait)", min: 0 },
    title: "Découvertes au fil du temps selon la méthode", exportName: "decouvertes", height: 320,
  });
  const tableMeth = h("div", { class: "table-wrap" }, h("div", { class: "table-scroll" }, h("table", { class: "data-table" },
    h("thead", null, h("tr", null, h("th", { scope: "col" }, "Méthode"), h("th", { scope: "col" }, "Planètes confirmées (archive complète)"), h("th", { scope: "col" }, "Part"))),
    h("tbody", null, ...Object.entries(TOTAL_PAR_METHODE).map(([m, n]) => h("tr", null, h("td", null, METHODES_FR[m]), h("td", null, fmt(n, 4)), h("td", null, `${fixed((100 * n) / TOTAL_ARCHIVE, 1)} %`)))))));
  tBiais.append(biais.el, cumul.el,
    note("Pourquoi ces nuages séparés ?",
      "Méthode des transits : on mesure la petite baisse de luminosité quand la planète passe devant son étoile. Elle favorise les grosses planètes proches de leur étoile (période courte : transits fréquents et plus probables). " +
      "Vitesses radiales : l'étoile oscille sous l'attraction de la planète ; favorise les planètes massives et proches. Imagerie directe : seulement des planètes géantes, jeunes (chaudes) et très éloignées de leur étoile. " +
      "Les planètes semblables à la Terre autour d'étoiles comme le Soleil (masse de la Terre, période de 365 j) sont à la limite de ce que l'on sait détecter : leur rareté apparente dans le catalogue est un biais d'observation, pas une preuve qu'elles sont rares."),
    h("h3", null, "Répartition par méthode (archive complète)"), tableMeth);

  function majBiais() {
    const pts = filtrees();
    biais.setSeries(GROUPES.map((g) => {
      const q = pts.filter((p) => (p.systemeSolaire ? "Système solaire" : methodeGroupe(p.methode)) === g.id && p.periode !== null && p.masse !== null && p.periode > 0 && p.masse > 0);
      return { label: nomGroupe(g.id), type: "scatter" as const, x: q.map((p) => p.periode!), y: q.map((p) => p.masse!), marker: g.marker, color: g.color, markerSize: g.id === "Système solaire" ? 5 : 3, opacity: g.id === "Système solaire" ? 1 : 0.7 };
    }).filter((s) => s.x.length > 0));
    biais.setAnnotations({ points: SS.value ? [{ x: 365.2, y: 1, label: "Terre", color: "#000" }, { x: 4331, y: 317.8, label: "Jupiter", color: "#000" }] : [] });
    const annees = linspace(1992, ANNEE.value, ANNEE.value - 1991);
    cumul.setSeries(GROUPES.filter((g) => g.id !== "Système solaire").map((g) => {
      const ys = toutes.filter((p) => methodeGroupe(p.methode) === g.id && p.annee !== null).map((p) => p.annee!);
      return { label: nomGroupe(g.id), type: "step" as const, x: annees, y: annees.map((a) => ys.filter((y) => y <= a).length), color: g.color };
    }));
  }

  function tout() {
    if (onglet === 0) majNuage(); else if (onglet === 1) majZone(); else majBiais();
    recherche.value = choisie.nom;
  }
  onCleanup(() => { nuage.destroy(); zone.destroy(); biais.destroy(); cumul.destroy(); });
  tout();
};
export default mount;

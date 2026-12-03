// Onglet « Ajusteur de modèles » : nuage de points, ajustements, R², résidus, prévision.
import { select, segmented, toggle, numberInput, group, note } from "../../core/controls";
import { Chart, type Series } from "../../core/chart";
import { DataTable } from "../../core/table";
import { h } from "../../core/dom";
import { fmt } from "../../core/format";
import { linspace, type Fit } from "../../core/math";
import { JEUX, ajuster, residus, pointMoyen, estExtrapolation, type JeuDonnees, type TypeModele } from "./ajustement";

const MODELES: TypeModele[] = ["linéaire", "quadratique", "exponentiel"];
const FORME: Record<TypeModele, string> = { "linéaire": "y = a·x + b", "quadratique": "y = a·x² + b·x + c", "exponentiel": "y = A·e<sup>k·x</sup>" };

export function montageAjustement(params: HTMLElement, view: HTMLElement): void {
  let jeu: JeuDonnees = JEUX[0];
  const jeuSel = select({ label: "Jeu de données", options: JEUX.map((j) => ({ value: j.id, label: j.nom })), value: jeu.id, onChange: (v) => charger(v) });
  const affiche = MODELES.map((m) => toggle({ label: `Modèle ${m}`, value: true, onChange: () => dessiner() }));
  const choisi = segmented({ label: "Modèle étudié (résidus, prévision)", value: "linéaire" as TypeModele, options: MODELES.map((m) => ({ value: m, label: m[0].toUpperCase() + m.slice(1) })), onChange: () => dessiner() });
  const logY = toggle({ label: "Échelle logarithmique en ordonnée", value: false, onChange: () => dessiner() });
  const xPrev = numberInput({ label: "Abscisse de la prévision", value: 600, onChange: () => dessiner() });
  params.append(
    group("Données", jeuSel.el),
    group("Modèles", ...affiche.map((a) => a.el), choisi.el, logY.el),
    group("Prévision", xPrev.el),
  );

  const contexte = h("p", { class: "help" });
  view.append(contexte);
  const chart = new Chart(view, { x: { label: "x" }, y: { label: "y" }, title: "Données et modèles ajustés", exportName: "ajustement-modeles" });
  const tableModeles = h("div", { class: "panel hm-modeles", "aria-live": "polite" });
  const prevision = h("div", { "aria-live": "polite" });
  view.append(tableModeles, prevision);
  const chartRes = new Chart(view, { x: { label: "x" }, y: { label: "Résidu y − f(x)", includeZero: true }, title: "Résidus du modèle étudié", exportName: "residus", height: 240 });
  view.append(note("Lire les résidus", "Un bon modèle laisse des résidus petits et répartis au hasard autour de 0. Des résidus qui dessinent une courbe (en U, en vague…) signalent un modèle mal choisi, même si R² est proche de 1."));
  const zoneTable = h("div");
  view.append(h("h3", null, "Tableau des mesures (modifiable, import CSV possible)"), zoneTable);
  let table: DataTable;

  function charger(id: string): void {
    jeu = JEUX.find((j) => j.id === id) ?? JEUX[0];
    contexte.innerHTML = `${jeu.contexte}${jeu.id === "libre" ? "" : " <strong>Données d'exemple fictives</strong> (modèle + petit bruit de mesure), non issues d'une expérience réelle."}`;
    zoneTable.replaceChildren();
    table = new DataTable(zoneTable, {
      columns: [{ key: "x", label: jeu.x.label, unit: jeu.x.unit || undefined }, { key: "y", label: jeu.y.label, unit: jeu.y.unit || undefined }],
      rows: jeu.points, onChange: () => dessiner(), exportName: `donnees-${jeu.id}`, maxHeight: 320,
    });
    const xs = jeu.points.map((p) => p.x);
    if (xs.length) xPrev.set(Math.max(...xs) + (Math.max(...xs) - Math.min(...xs)) * 0.2);
    choisi.set(jeu.attendu ?? "linéaire");
    logY.set(jeu.id === "bacteries");
    dessiner();
  }

  function dessiner(): void {
    const { x, y } = table.pairs("x", "y");
    const ax = { label: jeu.x.label, unit: jeu.x.unit || undefined }, ay = { label: jeu.y.label, unit: jeu.y.unit || undefined };
    const positif = y.length > 0 && y.every((v) => v > 0);
    const log = logY.value && positif;
    chart.setAxes({ x: ax, y: { ...ay, log } });

    const fits = MODELES.map((m) => ajuster(m, x, y));
    const xp = xPrev.value;
    const lo = Math.min(...x, xp), hi = Math.max(...x, xp);
    const xc = x.length ? linspace(lo, hi, 200) : [];
    const series: Series[] = [{ label: "Mesures", type: "scatter", x, y, marker: "circle", markerSize: 6 }];
    fits.forEach((f, i) => {
      if (!f || !affiche[i].value) return;
      // en échelle log, les portions négatives ou nulles deviennent NaN : le tracé s'y interrompt
      series.push({ label: `Modèle ${MODELES[i]}`, x: xc, y: xc.map((v) => { const yv = f.f(v); return log && yv <= 0 ? NaN : yv; }), width: 2 });
    });
    chart.setSeries(series);
    const g = x.length ? pointMoyen(x, y) : null;
    chart.setAnnotations({ points: g ? [{ x: g.x, y: g.y, label: "G (point moyen)" }] : [], vlines: xc.length ? [{ x: xp, label: "prévision", dash: [4, 4] }] : [] });

    tableModeles.innerHTML = `<table class="data-table"><caption>Ajustements par la méthode des moindres carrés (${x.length} points)</caption>
      <thead><tr><th scope="col">Modèle</th><th scope="col">Forme</th><th scope="col">Équation ajustée</th><th scope="col">R²</th></tr></thead><tbody>${
      MODELES.map((m, i) => `<tr${m === choisi.value ? ' class="hm-choisi"' : ""}><th scope="row">${m}${m === choisi.value ? " (étudié)" : ""}</th><td>${FORME[m]}</td><td>${fits[i]?.equation ?? "données insuffisantes"}</td><td>${fits[i] ? fmt(fits[i]!.r2, 5) : "—"}</td></tr>`).join("")
    }</tbody></table>${g ? `<p class="help">Point moyen G(${fmt(g.x, 4)} ; ${fmt(g.y, 4)}) : la droite des moindres carrés passe par G.${y.some((v) => v <= 0) ? " Les points d'ordonnée négative ou nulle sont ignorés par l'ajustement exponentiel." : ""}${logY.value && !positif ? " Échelle logarithmique impossible : certaines ordonnées sont négatives ou nulles." : ""}</p>` : ""}`;

    const fit: Fit | null = fits[MODELES.indexOf(choisi.value)];
    if (fit && x.length) {
      const r = residus(fit, x, y);
      // bornes explicites et symétriques : 0 au centre, aucun point rogné sur les bords
      const rmax = Math.max(...r.map(Math.abs)) * 1.15 || 1, dx = (Math.max(...x) - Math.min(...x)) * 0.04 || 1;
      chartRes.setAxes({ x: { ...ax, min: Math.min(...x) - dx, max: Math.max(...x) + dx }, y: { label: "Résidu y − f(x)", unit: ay.unit, min: -rmax, max: rmax } });
      chartRes.setSeries([{ label: `Résidus (modèle ${fit.kind})`, type: "scatter", x, y: r, marker: "square", markerSize: 6 }]);
      chartRes.setAnnotations({ hlines: [{ y: 0 }] });
      const extra = estExtrapolation(xp, x);
      const u = (s: string) => (s ? ` ${s}` : "");
      prevision.replaceChildren(
        h("div", { class: "readouts" }, ...fits.map((f, i) => f ? h("div", { class: "readout" + (MODELES[i] === choisi.value ? " hm-choisi" : "") },
          h("span", { class: "readout-label" }, `Prévision (modèle ${MODELES[i]}) pour x = ${fmt(xp, 4)}${u(jeu.x.unit)}`),
          h("span", { class: "readout-value" }, `${fmt(f.f(xp), 4)}${u(jeu.y.unit)}`)) : "")),
        extra
          ? note("Extrapolation : prudence", "L'abscisse choisie est en dehors des mesures. Rien ne garantit que le modèle reste valable au-delà : les modèles peuvent alors donner des prévisions très différentes.", "warning")
          : note("Interpolation", "L'abscisse choisie est à l'intérieur du domaine des mesures : la prévision est en général fiable si le modèle est adapté."),
      );
    } else {
      chartRes.setSeries([]);
      prevision.replaceChildren(note("Données insuffisantes", "Il faut au moins 2 points d'abscisses distinctes (3 pour le modèle quadratique, et des ordonnées strictement positives pour le modèle exponentiel).", "warning"));
    }
  }

  charger(jeu.id);
}

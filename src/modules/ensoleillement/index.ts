import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, toggle, group, readout, note, tabs } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { linspace } from "../../core/math";
import { SOLAR_CONSTANT as S } from "../../core/constants";
import { onProjectionChange } from "../../core/projection";
import {
  declinaison, facteurDistance, hauteur, puissance, dureeJour, qJour, moyennePeriode, moyenneGlobale, dateDuJour,
  JOURS, OBLIQUITE, CERCLE_POLAIRE,
} from "./model";
import { globe, faisceau } from "./schema";
import "./ensoleillement.css";

const VILLES = [
  { nom: "Pôle Nord", lat: 90 },
  { nom: "Tromsø (Norvège)", lat: 69.65 },
  { nom: "Cercle polaire arctique", lat: CERCLE_POLAIRE },
  { nom: "Lille", lat: 50.63 },
  { nom: "Paris", lat: 48.85 },
  { nom: "Marseille", lat: 43.3 },
  { nom: "Tropique du Cancer", lat: OBLIQUITE },
  { nom: "Pointe-à-Pitre (Guadeloupe)", lat: 16.24 },
  { nom: "Équateur", lat: 0 },
  { nom: "Saint-Denis (La Réunion)", lat: -20.88 },
  { nom: "Nouméa (Nouvelle-Calédonie)", lat: -22.27 },
  { nom: "Pôle Sud", lat: -90 },
];
const REPERES = [
  { value: String(JOURS.equinoxeMars), label: "20 mars" },
  { value: String(JOURS.solsticeJuin), label: "21 juin" },
  { value: String(JOURS.equinoxeSept), label: "22 sept." },
  { value: String(JOURS.solsticeDec), label: "21 déc." },
];
const LATITUDES_ANNEE = [
  { nom: "Équateur (0°)", lat: 0 },
  { nom: "Paris (48,85° N)", lat: 48.85 },
  { nom: `Cercle polaire (${fixed(CERCLE_POLAIRE, 2)}° N)`, lat: CERCLE_POLAIRE },
  { nom: "Pôle Nord (90° N)", lat: 90 },
];
// trimestres météorologiques (année non bissextile)
const SAISONS = [
  { nom: "Décembre à février", debut: 335, fin: 59 },
  { nom: "Mars à mai", debut: 60, fin: 151 },
  { nom: "Juin à août", debut: 152, fin: 243 },
  { nom: "Septembre à novembre", debut: 244, fin: 334 },
  { nom: "Année entière", debut: 1, fin: 365 },
];

const latTexte = (lat: number) => (lat === 0 ? "0°" : `${fmt(Math.abs(lat), 4)}° ${lat > 0 ? "N" : "S"}`);
const heureTexte = (t: number) => { const tot = Math.round(t * 60), hh = Math.floor(tot / 60), mm = tot % 60; return `${hh} h ${String(mm).padStart(2, "0")}`; };

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  // ---------- réglages ----------
  const ville = select<string>({
    label: "Lieu", value: "4",
    options: [...VILLES.map((v, i) => ({ value: String(i), label: `${v.nom} — ${latTexte(v.lat)}` })), { value: "autre", label: "Autre latitude (curseur)" }],
    onChange: (v) => { if (v !== "autre") LAT.set(VILLES[Number(v)].lat); update(); },
  });
  const LAT = slider({ label: "Latitude φ", min: -90, max: 90, step: 0.01, value: 48.85, unit: "°", format: (v) => fixed(v, 2),
    help: "Positive au nord, négative au sud.", onInput: () => { ville.set(VILLES.findIndex((v) => v.lat === LAT.value) >= 0 ? String(VILLES.findIndex((v) => v.lat === LAT.value)) : "autre"); update(); } });
  const JOUR = slider({ label: "Jour de l'année", min: 1, max: 365, step: 1, value: JOURS.solsticeJuin, format: (v) => String(v),
    onInput: () => { repere.set(String(JOUR.value)); update(); } });
  const repere = segmented<string>({ label: "Dates repères", value: String(JOURS.solsticeJuin), options: REPERES, onChange: (v) => { JOUR.set(Number(v)); update(); } });
  const dateTxt = h("p", { class: "help", role: "status" });
  const HEURE = slider({ label: "Heure solaire", min: 0, max: 24, step: 0.25, value: 12, unit: "h", format: (v) => fixed(v, 2),
    help: "Heure solaire : 12 h quand le Soleil est au plus haut (en France, environ 13 h 50 à Paris l'été en heure légale).", onInput: update });
  const DIST = toggle({ label: "Tenir compte de la distance Terre-Soleil (orbite légèrement elliptique, ± 3,4 %)", value: false, onChange: update });

  params.append(
    group("Lieu", ville.el, LAT.el),
    group("Date et heure", JOUR.el, dateTxt, repere.el, HEURE.el),
    group("Modèle", DIST.el, h("p", { class: "help", html: `Constante solaire S = ${fmt(S, 4)} W·m<sup>−2</sup> : puissance reçue au sommet de l'atmosphère par une surface perpendiculaire aux rayons, à la distance moyenne Terre-Soleil.` })),
  );

  // ---------- vue ----------
  const rDecl = readout("Déclinaison δ", "°");
  const rH = readout("Hauteur du Soleil h", "°");
  const rP = readout("Puissance reçue P", "W·m⁻²");
  const rDuree = readout("Durée du jour");
  const rQ = readout("Moyenne sur 24 h Q", "W·m⁻²");
  view.append(h("div", { class: "readouts" }, rDecl.el, rH.el, rP.el, rDuree.el, rQ.el));

  const [tGlobe, tJour, tAnnee] = tabs(view, ["Globe et faisceau", "Au fil de la journée", "Au fil de l'année"]);

  const boxGlobe = h("div", { class: "panel" }), boxFaisceau = h("div", { class: "panel" });
  tGlobe.append(
    h("div", { class: "ens-grid" }, h("div", null, h("h3", null, "La Terre vue de profil, à midi solaire"), boxGlobe, h("p", { class: "help" }, "Schéma hors échelle. Point : le lieu à midi solaire.")), h("div", null, h("h3", null, "Même faisceau, plus grande surface"), boxFaisceau)),
    note("Pourquoi les pôles reçoivent-ils moins ?",
      "Les rayons du Soleil arrivent parallèles. Plus le Soleil est bas sur l'horizon, plus le même faisceau s'étale sur une grande surface : la puissance reçue par mètre carré vaut S × sin h. " +
      "Aux hautes latitudes, le Soleil est toujours bas. L'axe de rotation de la Terre étant incliné de 23,44° sur le plan de son orbite, la hauteur du Soleil et la durée du jour changent au fil de l'année : ce sont les saisons."),
  );

  const chartJour = new Chart(tJour, {
    x: { label: "Heure solaire", unit: "h", min: 0, max: 24 }, y: { label: "Puissance reçue par m² de sol horizontal", unit: "W·m⁻²", min: 0 },
    title: "Puissance solaire reçue au sommet de l'atmosphère au cours d'une journée", exportName: "ensoleillement-journee", height: 340,
    ariaLabel: "Puissance reçue en fonction de l'heure solaire pour le jour choisi et pour les dates repères",
  });
  const rEnergie = readout("Énergie reçue dans la journée", "kWh·m⁻²");
  tJour.append(h("div", { class: "readouts" }, rEnergie.el), note("Lecture",
    "L'aire sous la courbe est l'énergie reçue en une journée par mètre carré. La moyenne sur 24 h Q est la hauteur d'un rectangle de même aire sur toute la journée (nuit comprise). " +
    "Les courbes en pointillés donnent, au même lieu, les solstices et l'équinoxe de mars pour comparer les saisons."));

  const chartAnnee = new Chart(tAnnee, {
    x: { label: "Jour de l'année", unit: "jour", min: 1, max: 365 }, y: { label: "Moyenne journalière Q", unit: "W·m⁻²", min: 0 },
    title: "Moyenne sur 24 h de la puissance reçue au cours de l'année", exportName: "ensoleillement-annee", height: 360,
    ariaLabel: "Moyenne journalière de la puissance reçue en fonction du jour de l'année, pour plusieurs latitudes",
  });
  const tbody = h("tbody");
  const tableTitre = h("caption");
  const rGlobal = readout("Moyenne annuelle sur toute la Terre", "W·m⁻²");
  tAnnee.append(
    h("div", { class: "table-wrap" }, h("div", { class: "table-scroll" }, h("table", { class: "data-table" }, tableTitre,
      h("thead", null, h("tr", null, h("th", { scope: "col" }, "Période"), h("th", { scope: "col" }, "Q moyenne (W·m⁻²)"), h("th", { scope: "col" }, "Énergie par jour (kWh·m⁻²)"))), tbody))),
    h("div", { class: "readouts" }, rGlobal.el),
    note("Moyenne globale et S/4",
      "Moyennée sur toute la surface de la Terre (chaque latitude pondérée par l'aire de sa bande, ∝ cos φ) et sur l'année, la puissance reçue vaut S/4 ≈ 340 W·m<sup>−2</sup> : " +
      "la Terre intercepte le flux sur un disque d'aire πR², mais sa surface vaut 4πR². C'est la valeur utilisée dans le bilan radiatif (module Bilan Terre)."),
    note("Remarque", "Les trimestres de l'hémisphère Sud sont inversés : de décembre à février, c'est l'été austral.", "info"),
  );

  // moyenne globale : calcul unique (≈ 130 000 évaluations), recalculé seulement si l'option de distance change
  const globale = new Map<boolean, number>();
  const moyenneG = (d: boolean) => { if (!globale.has(d)) globale.set(d, moyenneGlobale(S, d, 1)); return globale.get(d)!; };

  function update() {
    const lat = LAT.value, j = JOUR.value, t = HEURE.value, dist = DIST.value;
    const d = declinaison(j), f = dist ? facteurDistance(j) : 1;
    const hSol = hauteur(lat, d, t), P = puissance(S, hSol, f), Q = qJour(S, lat, j, dist), duree = dureeJour(lat, d);

    dateTxt.textContent = `Jour ${j} : ${dateDuJour(j)}${dist ? ` — facteur de distance (d̄/d)² = ${fixed(f, 4)}` : ""}`;
    rDecl.set(fmt(d, 3), d !== 0 ? `à midi, Soleil au zénith à la latitude ${fmt(Math.abs(d), 3)}° ${d > 0 ? "N" : "S"}` : undefined);
    rH.set(fmt(hSol, 3), hSol <= 0 ? "Soleil sous l'horizon" : undefined);
    rP.set(fmt(P, 4));
    rDuree.set(heureTexte(duree), duree === 0 ? "nuit polaire" : duree === 24 ? "jour polaire" : undefined);
    rQ.set(fmt(Q, 4));

    boxGlobe.replaceChildren(globe(lat, d));
    boxFaisceau.replaceChildren(faisceau(hSol));

    // journée : jour choisi + dates repères au même lieu
    const hs = linspace(0, 24, 289);
    const courbe = (jj: number) => { const dd = declinaison(jj), ff = dist ? facteurDistance(jj) : 1; return hs.map((x) => puissance(S, hauteur(lat, dd, x), ff)); };
    chartJour.setSeries([
      { label: `${dateDuJour(j)} (jour choisi)`, x: hs, y: courbe(j), width: 3 },
      { label: "21 juin", x: hs, y: courbe(JOURS.solsticeJuin), dash: [7, 4] },
      { label: "20 mars", x: hs, y: courbe(JOURS.equinoxeMars), dash: [2, 3] },
      { label: "21 déc.", x: hs, y: courbe(JOURS.solsticeDec), dash: [10, 3, 2, 3] },
    ]);
    chartJour.setAxes({ y: { min: 0, max: S * 1.05 } });
    chartJour.setAnnotations({ vlines: [{ x: t, label: heureTexte(t) }], points: [{ x: t, y: P, label: `${fmt(P, 3)} W·m⁻²` }] });
    rEnergie.set(fmt((Q * 24) / 1000, 3), `${latTexte(lat)}, ${dateDuJour(j)}`);

    // année : latitudes repères (+ latitude choisie si différente)
    const js = linspace(1, 365, 365);
    const lats = [...LATITUDES_ANNEE];
    if (!lats.some((l) => l.lat === lat)) lats.push({ nom: `Latitude choisie (${latTexte(lat)})`, lat });
    const dashes = [undefined, [7, 4], [2, 3], [10, 3, 2, 3], undefined];
    chartAnnee.setSeries(lats.map((l, i) => ({ label: l.nom, x: js, y: js.map((jj) => qJour(S, l.lat, jj, dist)), dash: dashes[i], width: l.lat === lat ? 3 : 1.8 })));
    chartAnnee.setAnnotations({ vlines: [...REPERES.map((r) => ({ x: Number(r.value), label: r.label })), { x: j, label: "jour choisi" }] });

    tableTitre.textContent = `Moyennes saisonnières à la latitude ${latTexte(lat)}`;
    tbody.replaceChildren(...SAISONS.map((s) => {
      const q = moyennePeriode(S, lat, s.debut, s.fin, dist);
      return h("tr", null, h("th", { scope: "row" }, s.nom), h("td", null, fmt(q, 4)), h("td", null, fmt((q * 24) / 1000, 3)));
    }));
    const g = moyenneG(dist);
    rGlobal.set(fmt(g, 4), `S/4 = ${fmt(S / 4, 4)} W·m⁻²`);
  }

  onCleanup(onProjectionChange(update));
  onCleanup(() => { chartJour.destroy(); chartAnnee.destroy(); });
  update();
};
export default mount;

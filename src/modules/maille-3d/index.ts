import type { ModuleMount } from "../../core/registry";
import { segmented, toggle, group, button, buttonRow, readout, note, tabs } from "../../core/controls";
import { h } from "../../core/dom";
import { fmt, fmtSci, fixed, pct } from "../../core/format";
import { NA } from "../../core/constants";
import { CRISTAUX, SITES, cristal, etapesComptage, entitesParMaille, masseMaille, volumeMaille, masseVolumique, compacite, type Cristal } from "./model";
import { creerVue3D } from "./scene";
import { montrerAmorphe } from "./amorphe";
import "./maille-3d.css";

const NOMS_COURTS: Record<Cristal["id"], string> = { cs: "Cubique simple (Po)", cfc: "CFC (Cu)", nacl: "NaCl" };

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const reglages = h("div", { class: "m3-stack" });
  const [p3d, pAm] = tabs(view, ["Maille 3D", "Cristal ou amorphe ?"], (i) => { reglages.hidden = i !== 0; });
  params.append(reglages);
  montrerAmorphe(pAm);

  let c = cristal("cfc");
  let etape = 0; // 0 : vue d'ensemble ; 1…N : catégorie N° etape ; N + 1 : total

  const choixCristal = segmented({ label: "Structure", value: c.id, options: CRISTAUX.map((x) => ({ value: x.id, label: NOMS_COURTS[x.id] })),
    onChange: (v) => { c = cristal(v); etape = 0; maj(); } });
  const infoCristal = h("p", { class: "help" });
  const choixBloc = segmented({ label: "Mailles affichées", value: "1", options: [{ value: "1", label: "1 maille" }, { value: "2", label: "2 × 2 × 2" }],
    onChange: (v) => { if (v === "2") etape = 0; maj(); } });
  const choixSpheres = segmented({ label: "Sphères", value: "tangentes", options: [{ value: "tangentes", label: "Tangentes" }, { value: "reduites", label: "Réduites" }], onChange: () => maj() });
  const couper = toggle({ label: "Couper les atomes aux faces (part de chaque atome dans la maille)", value: false, onChange: () => maj() });
  const texteEtape = h("p", { class: "m3-etape", "aria-live": "polite" });
  const prec = button("◀ Précédent", () => { etape--; maj(); });
  const suiv = button("Suivant ▶", () => { etape++; maj(); }, "primary");
  reglages.append(
    group("Cristal", choixCristal.el, infoCristal),
    group("Affichage", choixBloc.el, choixSpheres.el, couper.el),
    group("Comptage guidé", texteEtape, buttonRow(prec, suiv, button("Recommencer", () => { etape = 0; maj(); }))),
  );

  // ---- vue 3D ou repli ----
  const legende = h("p", { class: "m3-legende" });
  const scene = h("div", { class: "m3-scene", tabindex: "0", role: "group", "aria-label": "Vue 3D de la maille. Flèches : tourner ; + et − : zoomer." });
  p3d.append(legende, scene);
  const vue = creerVue3D(scene);
  if (vue) {
    onCleanup(() => vue.detruire());
    const pas = Math.PI / 12;
    scene.addEventListener("keydown", (e) => {
      const action: Record<string, () => void> = {
        ArrowLeft: () => vue.tourner(-pas, 0), ArrowRight: () => vue.tourner(pas, 0),
        ArrowUp: () => vue.tourner(0, -pas), ArrowDown: () => vue.tourner(0, pas),
        "+": () => vue.zoomer(0.85), "=": () => vue.zoomer(0.85), "-": () => vue.zoomer(1 / 0.85),
      };
      if (action[e.key]) { e.preventDefault(); action[e.key](); }
    });
    const b = (txt: string, aria: string, f: () => void) => { const x = button(txt, f, "small"); x.setAttribute("aria-label", aria); return x; };
    p3d.append(h("div", { class: "btn-row m3-nav" },
      b("⟲", "Tourner vers la gauche", () => vue.tourner(-pas, 0)), b("⟳", "Tourner vers la droite", () => vue.tourner(pas, 0)),
      b("↑", "Incliner vers le haut", () => vue.tourner(0, -pas)), b("↓", "Incliner vers le bas", () => vue.tourner(0, pas)),
      b("+", "Zoomer", () => vue.zoomer(0.85)), b("−", "Dézoomer", () => vue.zoomer(1 / 0.85)),
      button("Vue initiale", () => vue.vueInitiale(), "small"),
      h("span", { class: "help" }, "Souris ou doigt : tourner ; molette ou pincement : zoomer.")));
  } else {
    scene.replaceWith(note("3D indisponible", "Ce navigateur ou cet appareil ne permet pas l'affichage 3D (WebGL). Le comptage et les calculs restent disponibles ci-dessous.", "warning"));
  }

  // ---- calculs ----
  const rRho = readout("Masse volumique ρ", "g/cm³");
  const rC = readout("Compacité C");
  const tableau = h("table", { class: "data-table m3-table" });
  const calculRho = h("ol", { class: "m3-calc" });
  const calculC = h("ol", { class: "m3-calc" });
  p3d.append(
    h("div", { class: "readouts" }, rRho.el, rC.el),
    h("div", { class: "m3-grille" },
      h("section", { class: "panel m3-large" }, h("h3", null, "Comptage des entités par maille"), h("div", { class: "table-scroll" }, tableau)),
      h("section", { class: "panel" }, h("h3", null, "Masse volumique pas à pas"), calculRho),
      h("section", { class: "panel" }, h("h3", null, "Compacité pas à pas"), calculC)),
    note("Modèle", "Les atomes (ou ions) sont modélisés par des sphères dures ; « tangentes » : elles se touchent, comme dans le calcul de la compacité. Les paramètres de maille a sont des valeurs mesurées par diffraction des rayons X."),
  );

  function maj() {
    const etapes = etapesComptage(c);
    const N = etapes.length;
    etape = Math.max(0, Math.min(N + 1, etape));
    if (etape >= 1 && etape <= N && choixBloc.value === "2") choixBloc.set("1");
    const bloc = choixBloc.value === "2" ? 2 : 1;
    const courante = etape >= 1 && etape <= N ? etapes[etape - 1] : null;

    infoCristal.innerHTML = `Exemple : ${c.exemple} ; a = ${fmt(c.a, 4)} pm.`;
    legende.innerHTML = c.especes.length > 1
      ? `<span><span class="m3-pastille" style="background:${c.especes[0].couleur}" aria-hidden="true"></span> Cl⁻ : grosses sphères vertes</span><span><span class="m3-pastille m3-petite" style="background:${c.especes[1].couleur}" aria-hidden="true"></span> Na⁺ : petites sphères violettes</span>`
      : `<span><span class="m3-pastille" style="background:${c.especes[0].couleur}" aria-hidden="true"></span> ${c.especes[0].symbole} : ${c.especes[0].nom}</span><span>${c.nom} — ${bloc === 2 ? "8 mailles (2 × 2 × 2)" : "une maille"}</span>`;
    vue?.afficher({ cristal: c, bloc, reduites: choixSpheres.value === "reduites", couper: couper.value, etape: courante });

    // comptage guidé : les lignes se révèlent étape par étape
    texteEtape.textContent = etape === 0
      ? `Cliquez sur « Suivant » pour compter, position par position, les ${c.entite} appartenant à la maille.`
      : courante
        ? `Étape ${etape}/${N} : ${courante.espece.symbole} aux ${SITES[courante.site].nom}. ${courante.n} × ${SITES[courante.site].partTxt} = ${fmt(courante.contribution)}.`
        : `Total : ${c.especes.map((e) => `${fmt(entitesParMaille(e))} ${e.symbole}`).join(" et ")} par maille.`;
    prec.disabled = etape === 0;
    suiv.disabled = etape === N + 1;
    const cache = (i: number) => etape < i + 1;
    tableau.replaceChildren(
      h("thead", null, h("tr", null, ...["Entité", "Position", "Nombre", "Part par maille", "Apport"].map((t) => h("th", { scope: "col" }, t)))),
      h("tbody", null, ...etapes.map((e, i) => h("tr", { class: i === etape - 1 ? "m3-courante" : "", "aria-current": i === etape - 1 ? "step" : null },
        h("td", null, i === etape - 1 ? `▶ ${e.espece.symbole}` : e.espece.symbole), h("td", null, SITES[e.site].nom),
        h("td", null, cache(i) ? "?" : String(e.n)), h("td", null, cache(i) ? "?" : SITES[e.site].partTxt), h("td", null, cache(i) ? "?" : fmt(e.contribution))))),
      h("tfoot", null, ...c.especes.map((e) => h("tr", null, h("th", { scope: "row", colspan: "4" }, `Z(${e.symbole}) =`), h("td", null, etape > N ? fmt(entitesParMaille(e)) : "?")))),
    );

    // masse volumique
    const Mtxt = c.especes.map((e) => `${fmt(entitesParMaille(e))} × ${fmt(e.M, 4)}`).join(" + ");
    const m = masseMaille(c), V = volumeMaille(c), rho = masseVolumique(c);
    calculRho.innerHTML = [
      `Entités par maille : ${c.especes.map((e) => `Z(${e.symbole}) = ${fmt(entitesParMaille(e))}`).join(" ; ")} (comptage).`,
      `Masse d'une maille : m = ${c.especes.length > 1 ? "Σ Z·M" : "Z·M"} / N<sub>A</sub> = (${Mtxt}) g/mol ÷ ${fmtSci(NA, 4)} mol⁻¹ = <strong>${fmtSci(m, 4)} g</strong>.`,
      `Volume de la maille : V = a³ = (${fmtSci(c.a * 1e-10, 4)} cm)³ = <strong>${fmtSci(V, 4)} cm³</strong> (1 pm = 10⁻¹⁰ cm).`,
      `ρ = m / V = <strong>${fmt(rho, 4)} g/cm³</strong>, soit ${fmt(rho * 1000, 4)} kg/m³.`,
    ].map((t) => `<li>${t}</li>`).join("");
    rRho.set(rho);

    // compacité
    const C = compacite(c);
    const rayons = c.especes.map((e) => `r(${e.symbole}) = ${fmt(e.rayon(c.a), 4)} pm`).join(" ; ");
    const vSph = c.especes.map((e) => `${fmt(entitesParMaille(e))} × 4/3·π·(${fmt(e.rayon(c.a), 4)} pm)³`).join(" + ");
    const exact = c.id === "cs" ? " = π/6" : c.id === "cfc" ? " = π/(3√2)" : "";
    calculC.innerHTML = [
      `${c.tangence} ${c.id === "nacl" ? `On prend r(Cl⁻) = 181 pm (rayon ionique tabulé), d'où ` : "D'où "}${rayons}.`,
      `Volume des sphères de la maille : V<sub>sph</sub> = ${vSph} = ${fmtSci(C * c.a ** 3, 4)} pm³.`,
      `C = V<sub>sph</sub> / a³ = ${fmtSci(C * c.a ** 3, 4)} / ${fmtSci(c.a ** 3, 4)}${exact} ≈ <strong>${fixed(C, 3)}</strong> (${pct(C)} du volume occupé).`,
    ].map((t) => `<li>${t}</li>`).join("");
    rC.set(fixed(C, 3), c.id === "nacl" ? "hors programme pour NaCl" : `${pct(C)} du volume`);
  }
  maj();
};
export default mount;

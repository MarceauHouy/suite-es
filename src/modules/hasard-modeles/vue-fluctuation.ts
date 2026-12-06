// Onglet « Fluctuation d'échantillonnage » : histogramme des fréquences, intervalles, prise de décision.
import { slider, segmented, numberInput, select, button, buttonRow, group, readout, note } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed, pct } from "../../core/format";
import { histogram, mean, randomSeed, linspace } from "../../core/math";
import { frequencesEchantillons, proportionDans, demiLargeurSeconde, demiLargeur95, decider } from "./hasard";

// Situations FICTIVES pour l'activité de prise de décision.
const SITUATIONS = [
  { value: "piece-a", label: "Pièce A : 58 piles sur 100 lancers", p0: 0.5, n: 100, k: 58, q: "La pièce A est-elle truquée ?" },
  { value: "piece-b", label: "Pièce B : 640 piles sur 1 000 lancers", p0: 0.5, n: 1000, k: 640, q: "La pièce B est-elle truquée ?" },
  { value: "parite", label: "Parité : 12 femmes parmi 40 membres d'un conseil", p0: 0.5, n: 40, k: 12, q: "La composition du conseil est-elle compatible avec un tirage au sort dans une population paritaire ?" },
  { value: "test", label: "Dépistage : 178 tests positifs sur 200 malades", p0: 0.95, n: 200, k: 178, q: "Le fabricant annonce que le test est positif chez 95 % des malades (sensibilité). Les résultats sont-ils compatibles avec cette annonce ?" },
  { value: "naissances", label: "Naissances : 5 120 garçons sur 10 000", p0: 0.5, n: 10000, k: 5120, q: "Le modèle « fille ou garçon avec la probabilité 1/2 » est-il compatible avec ces observations ?" },
  { value: "perso", label: "Situation personnalisée", p0: 0.5, n: 100, k: 50, q: "Saisir la proportion supposée p₀, la taille n de l'échantillon et l'effectif k observé." },
];

export function montageFluctuation(params: HTMLElement, view: HTMLElement): void {
  const p = slider({ label: "Proportion p dans la population", min: 0.01, max: 0.99, step: 0.01, value: 0.5, format: (v) => fixed(v, 2), onChange: () => calculer() });
  const n = slider({ label: "Taille n de chaque échantillon", min: 10, max: 10000, value: 100, log: true, format: (v) => fmt(v, 6), onChange: () => calculer() });
  const N = slider({ label: "Nombre N d'échantillons", min: 10, max: 5000, value: 1000, log: true, format: (v) => fmt(v, 6), onChange: () => calculer() });
  const graine = numberInput({ label: "Graine", value: 1, min: 0, max: 2 ** 31 - 1, digits: 10, onChange: () => calculer() });
  const intervalle = segmented({
    label: "Intervalle affiché", value: "deux",
    options: [{ value: "seconde", label: "p ± 1/√n" }, { value: "95", label: "p ± 1,96√(p(1−p)/n)" }, { value: "deux", label: "Les deux" }],
    onChange: () => calculer(),
  });
  params.append(
    group("Population et échantillons", p.el, n.el, N.el),
    group("Affichage", intervalle.el, graine.el, buttonRow(button("Nouveaux échantillons", () => { graine.set(randomSeed()); calculer(); }, "primary"))),
  );

  const r1 = readout("Échantillons dans p ± 1/√n"), r2 = readout("Échantillons dans p ± 1,96√(p(1−p)/n)"), rm = readout("Moyenne des fréquences", "", 4);
  view.append(h("div", { class: "readouts" }, r1.el, r2.el, rm.el));
  const histo = new Chart(view, {
    x: { label: "Fréquence observée dans l'échantillon", min: 0, max: 1 }, y: { label: "Nombre d'échantillons", min: 0 },
    title: "Fluctuation d'échantillonnage (simulation)", exportName: "fluctuation-echantillonnage",
    // étiquettes des bornes sur des rangées distinctes : les deux intervalles sont souvent presque confondus
    drawAfter: (ctx, s) => {
      ctx.fillStyle = getComputedStyle(view).color; ctx.textBaseline = "top";
      for (const m of marques) {
        const px = s.x(m.x), droite = px > s.plot.left + s.plot.width / 2;
        ctx.textAlign = m.centre ? "center" : droite ? "left" : "right";
        ctx.fillText(m.label, px + (m.centre ? 0 : droite ? 4 : -4), s.plot.top + 4 + m.rang * s.font * 1.3);
      }
    },
  });
  let marques: { x: number; label: string; rang: number; centre?: boolean }[] = [];
  const largeur = new Chart(view, {
    x: { label: "Taille n de l'échantillon", log: true, min: 10, max: 10000 }, y: { label: "Demi-largeur de l'intervalle", min: 0 },
    title: "Effet de la taille de l'échantillon", exportName: "effet-taille-echantillon", height: 300,
  });
  view.append(note("Ce qu'il faut retenir", "Les fréquences observées varient d'un échantillon à l'autre : c'est la <em>fluctuation d'échantillonnage</em>. Pour n assez grand, environ 95 % des échantillons (au moins 95 % avec 1/√n) ont une fréquence dans l'intervalle centré sur p. Quand n est multiplié par 4, la demi-largeur est divisée par 2 (elle varie comme 1/√n). Ici σ = √(p(1−p)/n)."));

  function calculer(): void {
    const pv = p.value, nv = Math.round(n.value), Nv = Math.round(N.value);
    const f = frequencesEchantillons(pv, nv, Nv, graine.value);
    const h1 = demiLargeurSeconde(nv), h2 = demiLargeur95(pv, nv);
    const montre1 = intervalle.value !== "95", montre2 = intervalle.value !== "seconde";
    const d1 = proportionDans(f, pv - h1, pv + h1), d2 = proportionDans(f, pv - h2, pv + h2);
    r1.set(montre1 ? pct(d1, 3) : "—", `[${fixed(pv - h1, 3)} ; ${fixed(pv + h1, 3)}]`);
    r2.set(montre2 ? pct(d2, 3) : "—", `[${fixed(pv - h2, 3)} ; ${fixed(pv + h2, 3)}]`);
    rm.set(mean(f), `p = ${fixed(pv, 2)}`);

    const etendue = Math.max(h1, 4 * Math.sqrt((pv * (1 - pv)) / nv)) * 1.3;
    const lo = Math.max(0, pv - etendue), hi = Math.min(1, pv + etendue);
    // classes de largeur m/n centrées sur les valeurs possibles k/n (sinon motif de repliement)
    const kLo = Math.floor(lo * nv), kHi = Math.ceil(hi * nv), m = Math.max(1, Math.ceil((kHi - kLo + 1) / 35));
    const nb = Math.ceil((kHi - kLo + 1) / m), bas = (kLo - 0.5) / nv;
    const hg = histogram(f, nb, bas, bas + (nb * m) / nv);
    histo.setAxes({ x: { min: Math.max(-0.02, bas), max: Math.min(1.02, bas + (nb * m) / nv) } });
    histo.setSeries([{ label: `${fmt(Nv, 6)} échantillons de taille ${fmt(nv, 6)}`, type: "bars", x: hg.centers, y: hg.counts, barWidth: hg.width }]);
    marques = [{ x: pv, label: "p", rang: 0, centre: true }];
    const vl = [{ x: pv, dash: [] as number[] }];
    if (montre1) {
      vl.push({ x: pv - h1, dash: [8, 4] }, { x: pv + h1, dash: [8, 4] });
      marques.push({ x: pv - h1, label: "p − 1/√n", rang: 1 }, { x: pv + h1, label: "p + 1/√n", rang: 1 });
    }
    if (montre2) {
      vl.push({ x: pv - h2, dash: [2, 3] }, { x: pv + h2, dash: [2, 3] });
      marques.push({ x: pv - h2, label: "p − 1,96σ", rang: 2 }, { x: pv + h2, label: "p + 1,96σ", rang: 2 });
    }
    histo.setAnnotations({ vlines: vl });

    const ns = linspace(1, 4, 61).map((e) => 10 ** e);
    largeur.setSeries([
      { label: "1/√n", x: ns, y: ns.map(demiLargeurSeconde) },
      { label: `1,96√(p(1−p)/n) pour p = ${fixed(pv, 2)}`, x: ns, y: ns.map((v) => demiLargeur95(pv, v)) },
    ]);
    largeur.setAnnotations({ vlines: [{ x: nv, label: `n = ${fmt(nv, 6)}` }], points: [{ x: nv, y: h1 }, { x: nv, y: h2 }] });
  }

  // ---------- Prise de décision ----------
  const sit = select({ label: "Situation (exemples fictifs)", options: SITUATIONS.map((s) => ({ value: s.value, label: s.label })), value: "piece-a", onChange: (v) => charger(v) });
  const p0 = numberInput({ label: "Proportion supposée p₀", value: 0.5, min: 0.001, max: 0.999, onChange: () => decision() });
  const nd = numberInput({ label: "Taille n de l'échantillon", value: 100, min: 1, max: 1e7, digits: 8, onChange: () => decision() });
  const kd = numberInput({ label: "Effectif k observé", value: 58, min: 0, max: 1e7, digits: 8, onChange: () => decision() });
  const question = h("p");
  const resultat = h("div", { "aria-live": "polite" });
  view.append(h("section", { class: "panel hm-decision" },
    h("h3", null, "Prise de décision : l'écart observé est-il dû au hasard ?"),
    h("div", { class: "hm-grille" }, sit.el, p0.el, nd.el, kd.el), question, resultat));

  function charger(v: string): void {
    const s = SITUATIONS.find((x) => x.value === v) ?? SITUATIONS[0];
    question.textContent = s.q;
    if (v !== "perso") { p0.set(s.p0); nd.set(s.n); kd.set(s.k); }
    decision();
  }

  function decision(): void {
    const nv = Math.round(nd.value), kv = Math.min(Math.round(kd.value), nv);
    const d = decider(p0.value, nv, kv);
    const ligne = (nom: string, lo: number, hi: number, ok: boolean) =>
      `<li>${nom} : [${fixed(lo, 3)} ; ${fixed(hi, 3)}] → f ${ok ? "<strong>appartient</strong> à l'intervalle" : "<strong>n'appartient pas</strong> à l'intervalle"}.</li>`;
    const ok = d.ic95.compatible;
    resultat.replaceChildren(
      h("p", { html: `Fréquence observée : f = ${fmt(kv, 8)} ÷ ${fmt(nv, 8)} ≈ <strong>${fixed(d.f, 3)}</strong>.` }),
      h("ul", { html: ligne("Intervalle p₀ ± 1/√n (seconde)", Math.max(0, d.seconde.lo), Math.min(1, d.seconde.hi), d.seconde.compatible) + ligne("Intervalle p₀ ± 1,96√(p₀(1−p₀)/n)", d.ic95.lo, d.ic95.hi, ok) }),
      note(ok ? "Conclusion : écart compatible avec le hasard" : "Conclusion : hypothèse rejetée au seuil de 5 %",
        ok
          ? "La fréquence est dans l'intervalle : l'écart peut s'expliquer par la fluctuation d'échantillonnage. On ne rejette pas l'hypothèse p = p₀, <em>ce qui ne prouve pas qu'elle est vraie</em>."
          : "La fréquence est hors de l'intervalle : un tel écart n'arrive que dans environ 5 % des échantillons si p = p₀. On rejette l'hypothèse, avec un risque d'environ 5 % de se tromper.",
        ok ? "info" : "warning"),
      h("p", { class: "help", html: `Pour aller plus loin : fourchette de confiance à 95 % de la proportion inconnue, estimée à partir de f (méthode de Wilson) : [${fixed(d.confiance.low, 3)} ; ${fixed(d.confiance.high, 3)}].` }),
      d.seconde.compatible !== ok ? note("Les deux intervalles ne concluent pas pareil", `L'intervalle de seconde (p₀ ± 1/√n) est plus large et n'est prévu que pour 0,2 ≤ p₀ ≤ 0,8${p0.value < 0.2 || p0.value > 0.8 ? " (ce n'est pas le cas ici)" : ""}. La conclusion ci-dessus repose sur l'intervalle à 95 %.`, "warning") : "",
      d.conditionsOk ? "" : note("Conditions non remplies", "Ces intervalles supposent n ≥ 30, n·p₀ ≥ 5 et n·(1 − p₀) ≥ 5 : la conclusion est ici peu fiable.", "warning"),
    );
  }

  calculer();
  charger("piece-a");
}

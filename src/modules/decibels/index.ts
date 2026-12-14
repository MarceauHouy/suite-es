import type { ModuleMount } from "../../core/registry";
import { slider, select, segmented, button, buttonRow, group, readout, note, tabs } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed, fmtSci } from "../../core/format";
import { linspace } from "../../core/math";
import { intensite, somme, niveauDistance, dureeAdmissible, dose, lex8h, avecProtection } from "./model";
import { seuilISO226, seuilAvecAge } from "./audition";
import { CODE_TRAVAIL, LIEUX_MUSICAUX, PROTECTIONS, EXEMPLES } from "./data";
import "./decibels.css";

const duree = (h: number) => (h > 24 ? "plus de 24 h" : h >= 1 ? `${fmt(h, 3)} h` : h * 60 >= 1 ? `${fmt(h * 60, 3)} min` : `${fmt(h * 3600, 3)} s`);

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  // ---------- 1. échelle ----------
  const L = slider({ label: "Niveau sonore L", min: 0, max: 140, step: 1, value: 60, unit: "dB", format: (v) => fixed(v, 0), onInput: update });
  const N = slider({ label: "Nombre de sources identiques", min: 1, max: 100, step: 1, value: 1, format: (v) => fixed(v, 0), onInput: update });
  const L1 = slider({ label: "Source 1", min: 0, max: 120, step: 1, value: 80, unit: "dB", format: (v) => fixed(v, 0), onInput: update });
  const L2 = slider({ label: "Source 2", min: 0, max: 120, step: 1, value: 0, unit: "dB", format: (v) => fixed(v, 0), onInput: update });
  const L3 = slider({ label: "Source 3", min: 0, max: 120, step: 1, value: 0, unit: "dB", format: (v) => fixed(v, 0), onInput: update, help: "0 dB : source éteinte (ignorée)." });
  const gEch = group("Échelle et addition", L.el, N.el, L1.el, L2.el, L3.el);
  const LD = slider({ label: "Niveau à 1 m de la source", min: 60, max: 130, step: 1, value: 100, unit: "dB", format: (v) => fixed(v, 0), onInput: update });
  const DIST = slider({ label: "Distance", min: 1, max: 100, log: true, value: 1, unit: "m", format: (v) => fmt(v, 3), onInput: update });
  const gDist = group("Distance à la source", LD.el, DIST.el);

  // ---------- 2. risques ----------
  const expos = [
    { L: slider({ label: "Activité 1 : niveau", min: 60, max: 120, step: 1, value: 95, unit: "dB(A)", format: (v) => fixed(v, 0), onInput: update }), h: slider({ label: "Activité 1 : durée", min: 0, max: 8, step: 0.25, value: 2, unit: "h", format: (v) => fixed(v, 2), onInput: update }) },
    { L: slider({ label: "Activité 2 : niveau", min: 60, max: 120, step: 1, value: 80, unit: "dB(A)", format: (v) => fixed(v, 0), onInput: update }), h: slider({ label: "Activité 2 : durée", min: 0, max: 8, step: 0.25, value: 1, unit: "h", format: (v) => fixed(v, 2), onInput: update }) },
    { L: slider({ label: "Activité 3 : niveau", min: 60, max: 120, step: 1, value: 70, unit: "dB(A)", format: (v) => fixed(v, 0), onInput: update }), h: slider({ label: "Activité 3 : durée", min: 0, max: 8, step: 0.25, value: 0, unit: "h", format: (v) => fixed(v, 2), onInput: update }) },
  ];
  const presets: [string, number, number][] = [["Baladeur fort (95 dB, 2 h)", 95, 2], ["Concert (105 dB, 3 h)", 105, 3], ["Cantine (85 dB, 1 h)", 85, 1]];
  const gRisk = group("Ma journée sonore", ...expos.flatMap((e) => [e.L.el, e.h.el]),
    buttonRow(...presets.map(([n, l, d]) => button(n, () => { expos[0].L.set(l); expos[0].h.set(d); update(); }, "small"))));

  // ---------- 3. protections ----------
  const LP = slider({ label: "Niveau ambiant", min: 70, max: 130, step: 1, value: 105, unit: "dB(A)", format: (v) => fixed(v, 0), onInput: update });
  const PROT = select<string>({ label: "Protection", value: "0", options: PROTECTIONS.map((p, i) => ({ value: String(i), label: `${p.nom} (${p.min} – ${p.max} dB)` })), onChange: update });
  const gProt = group("Protections auditives", LP.el, PROT.el);

  // ---------- 4. audiogramme ----------
  const AGE = slider({ label: "Âge", min: 18, max: 70, step: 1, value: 18, unit: "ans", format: (v) => fixed(v, 0), onInput: update });
  const SEXE = segmented<"hommes" | "femmes">({ label: "Valeurs médianes pour", value: "femmes", options: [{ value: "femmes", label: "Femmes" }, { value: "hommes", label: "Hommes" }], onChange: update });
  const FREQ = slider({ label: "Fréquence du son test", min: 20, max: 20000, log: true, value: 1000, unit: "Hz", format: (v) => fmt(v, 3), onInput: majSon });
  const VOL = slider({ label: "Volume", min: 0, max: 100, step: 1, value: 10, unit: "%", format: (v) => fixed(v, 0), onInput: majSon });
  const btnSon = button("▶ Jouer le son", () => (osc ? stop() : play()), "primary");
  const gAud = group("Audiogramme", AGE.el, SEXE.el,
    h("h4", null, "Son test"), FREQ.el, VOL.el, btnSon,
    h("p", { class: "help" }, "Commencer avec un volume faible. Le niveau réel dépend du casque et du réglage de l'ordinateur : ce n'est pas un audiogramme médical."));

  params.append(gEch, gDist, gRisk, gProt, gAud);
  const groupes = [[gEch, gDist], [gRisk], [gProt], [gAud]];
  let onglet = 0;
  const montrer = () => groupes.forEach((gs, i) => gs.forEach((g) => { g.hidden = i !== onglet; }));
  const [t1, t2, t3, t4] = tabs(view, ["Échelle des décibels", "Durée d'exposition", "Protections", "Audiogramme"], (i) => { onglet = i; montrer(); if (i !== 3) stop(); update(); });

  // vue 1
  const rI = readout("Intensité sonore I = I₀·10^(L/10)", "W·m⁻²"), rX = readout("Par rapport au seuil (I/I₀)");
  const rN = readout("N sources identiques", "dB"), rS = readout("Sources 1 + 2 + 3", "dB"), rD = readout("Niveau à cette distance", "dB");
  const echelle = h("ol", { class: "db-echelle", "aria-label": "Échelle des niveaux sonores" });
  const cDist = new Chart(h("div"), { x: { label: "Distance", unit: "m", log: true }, y: { label: "Niveau", unit: "dB" }, title: "Décroissance avec la distance (source ponctuelle, champ libre)", exportName: "niveau-distance", height: 260 });
  t1.append(h("div", { class: "readouts" }, rI.el, rX.el), h("div", { class: "db-grid" }, echelle, h("div", null,
    note("Une échelle logarithmique", "L = 10·log(I/I₀) avec I₀ = 10<sup>−12</sup> W·m<sup>−2</sup>. Quand l'intensité est multipliée par 10, le niveau augmente de 10 dB ; quand elle est multipliée par 2, il augmente de 3 dB. Cette échelle correspond mieux à notre perception, qui s'étend de 10<sup>−12</sup> à 1 W·m<sup>−2</sup>.", "explication"),
    h("div", { class: "readouts" }, rN.el, rS.el),
    note("Les décibels ne s'additionnent pas", "Ce sont les intensités qui s'ajoutent : L = 10·log(10<sup>L₁/10</sup> + 10<sup>L₂/10</sup> + …). Deux sources de 80 dB donnent 83 dB, pas 160 dB ; dix sources de 70 dB donnent 80 dB.", "explication"))),
    h("h3", null, "Distance"), h("div", { class: "readouts" }, rD.el), cDist.el,
    note("Doubler la distance", "Pour une source ponctuelle sans obstacle, l'intensité varie comme 1/d² : doubler la distance divise l'intensité par 4, soit −6 dB. En salle, les réflexions sur les murs rendent la décroissance plus faible.", "explication"));

  // vue 2
  const rDose = readout("Dose journalière"), rLex = readout("Niveau équivalent sur 8 h L_EX,8h", "dB(A)"), rAdm = readout("Durée admissible au niveau de l'activité 1");
  const alerte = h("div");
  const cDur = new Chart(h("div"), { x: { label: "Niveau", unit: "dB(A)", min: 60, max: 120 }, y: { label: "Durée admissible par jour", unit: "h", log: true, min: 0.0005, max: 24 }, title: "Règle d'égale énergie : 8 h à 80 dB(A), durée divisée par 2 tous les 3 dB", exportName: "duree-admissible", height: 300 });
  t2.append(h("div", { class: "readouts" }, rDose.el, rLex.el, rAdm.el), alerte, cDur.el,
    note("Code du travail (art. R4431-2)", `Valeurs d'exposition sur une journée de 8 h : ${CODE_TRAVAIL.inferieure.lex} dB(A), valeur inférieure déclenchant l'action (protections mises à disposition, information) ; ${CODE_TRAVAIL.superieure.lex} dB(A), valeur supérieure (port des protections obligatoire) ; ${CODE_TRAVAIL.limite.lex} dB(A), valeur limite à ne jamais dépasser, protections comprises. Niveaux de crête : ${CODE_TRAVAIL.inferieure.crete}, ${CODE_TRAVAIL.superieure.crete} et ${CODE_TRAVAIL.limite.crete} dB(C).`),
    note("Concerts et discothèques", `Le code de la santé publique (art. R1336-1, décret de 2017) limite le niveau dans les lieux diffusant des sons amplifiés à ${LIEUX_MUSICAUX.dBA} dB(A) et ${LIEUX_MUSICAUX.dBC} dB(C) en moyenne sur 15 minutes (${LIEUX_MUSICAUX.enfantsDBA} dB(A) et ${LIEUX_MUSICAUX.enfantsDBC} dB(C) pour les spectacles destinés aux enfants de moins de 6 ans). À 102 dB(A), la dose journalière est atteinte en moins de 3 minutes : d'où les zones de repos auditif et les bouchons distribués.`, "warning"));

  // vue 3
  const rProt = readout("Niveau perçu (estimation)", "dB(A)"), rProtD = readout("Durée admissible avec la protection");
  const tabProt = h("div", { class: "table-wrap" });
  t3.append(h("div", { class: "readouts" }, rProt.el, rProtD.el), tabProt,
    note("Lire l'affaiblissement", "Le SNR (Single Number Rating) indique de combien de décibels une protection réduit le niveau, en moyenne, si elle est bien mise. Le niveau perçu est estimé ici par L − SNR. Un bouchon mal inséré protège beaucoup moins ; trop protéger isole et gêne la communication."),
    note("Bouchons moulés et musiciens", "Les bouchons moulés sur mesure (empreinte de l'oreille) peuvent recevoir des filtres qui atténuent presque autant toutes les fréquences : la musique reste naturelle, seulement moins forte. Les bouchons en mousse atténuent davantage les aigus que les graves."));

  // vue 4
  const cAud = new Chart(h("div"), { x: { label: "Fréquence", unit: "Hz", log: true, min: 20, max: 20000 }, y: { label: "Seuil d'audition", unit: "dB", min: -10, max: 110 }, title: "Seuil d'audition en fonction de la fréquence", exportName: "audiogramme", height: 340 });
  const rSeuil = readout("Seuil à la fréquence du son test", "dB"), rPerte = readout("Perte liée à l'âge à 4 000 Hz (médiane)", "dB");
  t4.append(h("div", { class: "readouts" }, rSeuil.el, rPerte.el), cAud.el,
    note("Domaine audible", "L'oreille humaine perçoit les sons d'environ 20 Hz à 20 kHz. Elle est la plus sensible entre 2 et 5 kHz (le seuil y est même négatif : l'oreille entend des intensités inférieures à I₀). Aux basses fréquences, il faut une intensité bien plus grande pour entendre le son."),
    note("Presbyacousie", "Avec l'âge, le seuil d'audition s'élève, surtout dans les aigus : c'est la presbyacousie. Les valeurs tracées sont des médianes d'une population sans exposition particulière au bruit (norme ISO 7029:2000, établie de 18 à 70 ans) ; l'exposition au bruit peut provoquer une perte comparable bien plus tôt, avec une encoche caractéristique vers 4 kHz.", "warning"));

  // ---------- son test ----------
  let ctx: AudioContext | null = null, osc: OscillatorNode | null = null, gain: GainNode | null = null;
  function play() {
    ctx ??= new AudioContext();
    osc = ctx.createOscillator(); gain = ctx.createGain();
    osc.frequency.value = FREQ.value; gain.gain.value = 0;
    osc.connect(gain).connect(ctx.destination); osc.start();
    majSon(); btnSon.textContent = "■ Arrêter";
  }
  function stop() {
    if (!osc || !ctx || !gain) return;
    const o = osc; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(() => o.stop(), 150);
    osc = null; btnSon.textContent = "▶ Jouer le son";
  }
  function majSon() {
    if (osc && gain && ctx) { osc.frequency.setTargetAtTime(FREQ.value, ctx.currentTime, 0.02); gain.gain.setTargetAtTime(0.3 * (VOL.value / 100) ** 2, ctx.currentTime, 0.02); }
    if (onglet === 3) update();
  }
  onCleanup(() => { stop(); void ctx?.close(); cDist.destroy(); cDur.destroy(); cAud.destroy(); });

  function update() {
    if (onglet === 0) {
      const I = intensite(L.value);
      rI.set(fmtSci(I, 3)); rX.set(fmtSci(I / 1e-12, 3));
      echelle.replaceChildren(...EXEMPLES.map(([l, t]) => h("li", { class: Math.abs(l - L.value) <= 5 ? "proche" : "", style: `--l:${l}` }, h("span", { class: "db-val" }, `${l} dB`), h("span", null, t))));
      rN.set(fixed(somme(Array(N.value).fill(L1.value)), 1), `${N.value} × ${L1.value} dB (niveau de la source 1)`);
      const actives = [L1.value, L2.value, L3.value].filter((v) => v > 0);
      rS.set(actives.length ? fixed(somme(actives), 1) : "—", actives.join(" dB + ") + (actives.length ? " dB" : ""));
      rD.set(fixed(niveauDistance(LD.value, 1, DIST.value), 1), `${fixed(LD.value - niveauDistance(LD.value, 1, DIST.value), 1)} dB de moins qu'à 1 m`);
      const ds = linspace(0, 2, 81).map((e) => 10 ** e);
      cDist.setSeries([{ label: "L(d) = L(1 m) − 20·log(d)", x: ds, y: ds.map((d) => niveauDistance(LD.value, 1, d)) }]);
      cDist.setAnnotations({ points: [1, 2, 4, 8, 16, 32, 64].map((d) => ({ x: d, y: niveauDistance(LD.value, 1, d), label: `${d} m` })), vlines: [{ x: DIST.value }] });
    } else if (onglet === 1) {
      const e = expos.map((x) => ({ L: x.L.value, h: x.h.value })).filter((x) => x.h > 0);
      const D = dose(e), lex = e.length ? lex8h(e) : -Infinity;
      rDose.set(`${fixed(100 * D, 0)} %`, D > 1 ? "dose dépassée" : "dose non dépassée");
      rLex.set(e.length ? fixed(lex, 1) : "—");
      rAdm.set(duree(dureeAdmissible(expos[0].L.value)), `à ${expos[0].L.value} dB(A)`);
      const niv = lex >= CODE_TRAVAIL.limite.lex ? ["warning", `Au-delà de la valeur limite (${CODE_TRAVAIL.limite.lex} dB(A)) : exposition interdite au travail, même avec protections.`]
        : lex >= CODE_TRAVAIL.superieure.lex ? ["warning", `Au-delà de la valeur supérieure (${CODE_TRAVAIL.superieure.lex} dB(A)) : au travail, port des protections obligatoire.`]
        : lex >= CODE_TRAVAIL.inferieure.lex ? ["warning", `Au-delà de la valeur inférieure (${CODE_TRAVAIL.inferieure.lex} dB(A)) : risque pour l'audition, protections conseillées.`]
        : ["info", "Exposition en dessous de 80 dB(A) sur 8 h."];
      alerte.replaceChildren(note("Bilan de la journée", niv[1], niv[0] as "info" | "warning"));
      const ls = linspace(75, 120, 91);
      cDur.setSeries([{ label: "Durée admissible", x: ls, y: ls.map(dureeAdmissible) }]);
      cDur.setAnnotations({
        vlines: [{ x: CODE_TRAVAIL.inferieure.lex, label: "80" }, { x: CODE_TRAVAIL.superieure.lex, label: "85" }, { x: CODE_TRAVAIL.limite.lex, label: "87" }, { x: LIEUX_MUSICAUX.dBA, label: "concert 102", dash: [2, 3] }],
        points: e.map((x, i) => ({ x: x.L, y: dureeAdmissible(x.L), label: `activité ${i + 1}` })),
      });
    } else if (onglet === 2) {
      const p = PROTECTIONS[Number(PROT.value)];
      const lo = avecProtection(LP.value, p.max), hi = avecProtection(LP.value, p.min);
      rProt.set(`${fixed(lo, 0)} – ${fixed(hi, 0)}`, `${LP.value} dB(A) − ${p.min} à ${p.max} dB`);
      rProtD.set(`${duree(dureeAdmissible(hi))} à ${duree(dureeAdmissible(lo))}`, `sans protection : ${duree(dureeAdmissible(LP.value))}`);
      tabProt.replaceChildren(h("div", { class: "table-scroll" }, h("table", { class: "data-table" },
        h("thead", null, h("tr", null, ...["Protection", "Affaiblissement (SNR)", "Niveau perçu", "Durée admissible"].map((t) => h("th", { scope: "col" }, t)))),
        h("tbody", null,
          h("tr", null, h("td", null, "Aucune"), h("td", null, "—"), h("td", null, `${LP.value} dB(A)`), h("td", null, duree(dureeAdmissible(LP.value)))),
          ...PROTECTIONS.map((q) => h("tr", null, h("td", null, q.nom), h("td", null, `${q.min} – ${q.max} dB`),
            h("td", null, `${fixed(LP.value - q.max, 0)} – ${fixed(LP.value - q.min, 0)} dB(A)`),
            h("td", null, `${duree(dureeAdmissible(LP.value - q.min))} – ${duree(dureeAdmissible(LP.value - q.max))}`)))))));
    } else {
      const fs = linspace(Math.log10(20), Math.log10(20000), 200).map((e) => 10 ** e);
      const jeune = fs.map((f) => seuilISO226(f));
      const series = [{ label: "Seuil d'audition, 18 ans (ISO 226:2003)", x: fs, y: jeune }];
      if (AGE.value > 18) series.push({ label: `${AGE.value} ans, ${SEXE.value} (médiane ISO 7029)`, x: fs, y: fs.map((f) => seuilAvecAge(f, AGE.value, SEXE.value)) });
      cAud.setSeries(series);
      const f = FREQ.value, s = seuilAvecAge(f, AGE.value, SEXE.value);
      cAud.setAnnotations({ vlines: [{ x: f, label: `${fmt(f, 3)} Hz` }], points: Number.isFinite(s) ? [{ x: f, y: s }] : [] });
      rSeuil.set(Number.isFinite(s) ? fixed(s, 1) : "—", f > 12500 ? "au-delà de 12,5 kHz : hors du tableau de la norme" : undefined);
      rPerte.set(fixed(seuilAvecAge(4000, AGE.value, SEXE.value) - seuilISO226(4000), 1), `à ${AGE.value} ans`);
    }
  }

  montrer();
  update();
};
export default mount;

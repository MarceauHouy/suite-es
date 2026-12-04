// Onglet « Gammes » : octave, gamme tempérée et gamme pythagoricienne comparées (fréquences, écoute, cents).
import { button, buttonRow, readout, note } from "../../core/controls";
import { Chart } from "../../core/chart";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import type { AudioEngine } from "./audio";
import { GAMME, COMMA, cents, midiToFreq } from "./music";

export function mountGammes(panel: HTMLElement, engine: AudioEngine): void {
  const DO3 = midiToFreq(60);
  // 13 lignes : do3 … si3 puis do4 (octave : rapport 2 dans les deux gammes)
  const rows = [...GAMME.map((n) => ({ ...n, oct: 3 })), { ...GAMME[0], oct: 4, tempere: 2, pytha: { num: 2, den: 1, value: 2 } }];
  const fifth = cents(1.5, 2 ** (7 / 12));

  const r = [
    readout("Demi-ton tempéré 2^(1/12)"), readout("Quinte tempérée 2^(7/12)"),
    readout("Quinte pure"), readout("Écart des quintes", "cent"), readout("Comma pythagoricien", "cents"),
  ];
  r[0].set(fixed(2 ** (1 / 12), 5)); r[1].set(fixed(2 ** (7 / 12), 5)); r[2].set("3/2 = 1,5");
  r[3].set(fixed(fifth, 2), "par quinte"); r[4].set(fixed(cents(COMMA), 2), `(3/2)¹² / 2⁷ ≈ ${fixed(COMMA, 5)}`);

  const play = (f: number) => engine.tone(f, 0, 0.9);
  const scale = (pick: (row: (typeof rows)[number]) => number) => rows.forEach((row, i) => engine.tone(DO3 * pick(row), i * 0.45, 0.42));
  const chord = (a: number, b: number, at: number) => { engine.tone(DO3 * a, at, 1.6); engine.tone(DO3 * b, at, 1.6); };

  const body = h("tbody", null, ...rows.map((row) => {
    const name = `${row.nom}${row.oct}`;
    const ft = DO3 * row.tempere, fp = DO3 * row.pytha.value, d = cents(fp, ft);
    return h("tr", null,
      h("th", { scope: "row" }, name),
      h("td", null, fixed(row.tempere, 5)), h("td", null, fixed(ft, 2)),
      h("td", null, `${row.pytha.num}/${row.pytha.den}`), h("td", null, fixed(fp, 2)),
      h("td", null, `${d > 0.005 ? "+" : d < -0.005 ? "−" : ""}${fixed(Math.abs(d), 2)}`),
      h("td", { class: "spectro-play" },
        button("T", () => play(ft), "small", `Écouter ${name} tempéré (${fixed(ft, 2)} Hz)`),
        button("P", () => play(fp), "small", `Écouter ${name} pythagoricien (${fixed(fp, 2)} Hz)`)));
  }));
  for (const b of body.querySelectorAll("button")) b.setAttribute("aria-label", b.title);

  const table = h("div", { class: "table-wrap spectro-table" }, h("div", { class: "table-scroll" }, h("table", { class: "data-table" },
    h("caption", null, `Fréquences d'une octave à partir de do3 = ${fixed(DO3, 2)} Hz (la3 = 440 Hz)`),
    h("thead", null, h("tr", null,
      h("th", { scope: "col" }, "Note"), h("th", { scope: "col" }, "Rapport tempéré"), h("th", { scope: "col" }, "f tempérée (Hz)"),
      h("th", { scope: "col" }, "Rapport pythagoricien"), h("th", { scope: "col" }, "f pythagoricienne (Hz)"),
      h("th", { scope: "col" }, "Écart (cents)"), h("th", { scope: "col" }, "Écouter"))),
    body)));

  panel.append(
    note("Octave et gammes", "Deux notes à l'<strong>octave</strong> ont des fréquences dans le rapport 2. "
      + "La <strong>gamme tempérée</strong> partage l'octave en 12 demi-tons égaux de rapport 2<sup>1/12</sup>. "
      + "La <strong>gamme pythagoricienne</strong> empile des quintes pures (rapport 3/2) et divise par 2 autant de fois que nécessaire pour revenir dans l'octave [1 ; 2[ (fa : une quinte descendante). "
      + "1 cent = 1/100 de demi-ton tempéré : écart = 1200 × log₂(f₁/f₂)."),
    h("div", { class: "readouts" }, ...r.map((x) => x.el)),
    buttonRow(
      button("Jouer la gamme tempérée", () => scale((row) => row.tempere)),
      button("Jouer la gamme pythagoricienne", () => scale((row) => row.pytha.value)),
      button("Quinte do–sol : tempérée puis pure", () => { chord(1, 2 ** (7 / 12), 0); chord(1, 1.5, 1.9); }),
      button("Tierce do–mi : tempérée puis pythagoricienne", () => { chord(1, 2 ** (4 / 12), 0); chord(1, 81 / 64, 1.9); })),
    table);

  const chart = new Chart(panel, {
    title: "Écart pythagoricien − tempéré selon le nombre de quintes empilées",
    x: { label: "Nombre de quintes q depuis do", min: -1.5, max: 10.5, format: (v) => fmt(v) }, y: { label: "Écart", unit: "cents" },
    exportName: "spectro-gammes-ecarts", height: 300,
  });
  const q = GAMME.map((n) => n.q);
  chart.setSeries([
    { label: "Notes de la gamme pythagoricienne", type: "scatter", x: q, y: GAMME.map((n) => cents(n.pytha.value, n.tempere)) },
    { label: `Droite q × ${fixed(fifth, 3)} cent`, x: [-1.5, 10.5], y: [-1.5 * fifth, 10.5 * fifth], dash: [6, 4], exportable: false },
  ]);
  chart.setAnnotations({ points: GAMME.map((n) => ({ x: n.q, y: cents(n.pytha.value, n.tempere), label: n.nom })) });
  panel.append(note("À retenir", `Chaque quinte pure dépasse la quinte tempérée de ${fixed(fifth, 2)} cent : l'écart est proportionnel au nombre de quintes empilées. Après 12 quintes, on dépasse 7 octaves du comma pythagoricien (≈ ${fixed(cents(COMMA), 1)} cents) : la spirale des quintes ne se referme pas, d'où le tempérament égal qui répartit ce comma sur les 12 quintes.`));
}

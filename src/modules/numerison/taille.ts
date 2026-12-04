// Onglet « Taille et compression » : taille d'un fichier non compressé, débit, comparaison des formats.
import { slider, segmented, group, readout, note } from "../../core/controls";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { rawBitrate, rawSizeBits, sizeUnits, compressionRatio, songsFitting, CD_BITRATE, FORMATS } from "./model";

const SONG_SECONDS = 180;
const GO = 1e9;
const nb = (x: number) => fixed(x, 0);

export function buildSizeTab(parent: HTMLElement) {
  let fe = 44_100, bits = 16;

  const voies = segmented<"1" | "2">({
    label: "Voies", value: "2",
    options: [{ value: "1", label: "Mono (1 voie)" }, { value: "2", label: "Stéréo (2 voies)" }],
    onChange: render,
  });
  const duree = slider({ label: "Durée du son", min: 0.1, max: 10, step: 0.1, value: 1, unit: "min", format: (v) => fixed(v, 1), onInput: render });

  const rDebit = readout("Débit binaire", "kbit/s");
  const rBits = readout("Taille", "bits");
  const rMo = readout("Taille", "Mo");
  const rMio = readout("Taille", "Mio");
  const calcul = h("p", { class: "help" });
  const tbody = h("tbody");

  parent.append(
    h("div", { class: "panel" },
      h("p", null, "La fréquence d'échantillonnage fe et le nombre de bits n sont ceux réglés dans la colonne de gauche."),
      group("Son numérisé", voies.el, duree.el),
    ),
    h("div", { class: "readouts" }, rDebit.el, rBits.el, rMo.el, rMio.el),
    calcul,
    note("Unités",
      "1 octet (o) = 8 bits. Préfixes décimaux du SI : 1 ko = 1&nbsp;000 o, 1 Mo = 10<sup>6</sup> o, 1 Go = 10<sup>9</sup> o. " +
      "Préfixes binaires : 1 Kio = 1&nbsp;024 o, 1 Mio = 1&nbsp;024<sup>2</sup> o. Les systèmes d'exploitation affichent souvent des Mio sous le nom « Mo »."),
    h("h3", null, "Comparer les formats (son stéréo, morceau de 3 min)"),
    h("div", { class: "table-wrap" }, h("div", { class: "table-scroll" },
      h("table", { class: "data-table" },
        h("caption", null, "Débit, taux de compression par rapport au CD, taille d'un morceau de 3 min et nombre de morceaux dans 1 Go"),
        h("thead", null, h("tr", null,
          h("th", { scope: "col" }, "Format"), h("th", { scope: "col" }, "Compression"),
          h("th", { scope: "col" }, "Débit (kbit/s)"), h("th", { scope: "col" }, "Taux de compression"),
          h("th", { scope: "col" }, "Morceau de 3 min (Mo)"), h("th", { scope: "col" }, "Morceaux dans 1 Go"),
        )),
        tbody,
      ),
    )),
    note("Taux de compression",
      "Taux de compression = taille du fichier compressé / taille du fichier d'origine (ou, ce qui revient au même, rapport des débits). " +
      "Plus il est petit, plus le fichier est compressé. <strong>Sans perte</strong> (FLAC) : on retrouve exactement les échantillons d'origine. " +
      "<strong>Avec perte</strong> (MP3) : on supprime les sons que l'oreille perçoit mal (modèle psychoacoustique) ; ils sont perdus définitivement."),
  );

  for (const f of FORMATS) {
    const size = sizeUnits(f.debit * SONG_SECONDS);
    tbody.append(h("tr", null,
      h("th", { scope: "row" }, f.nom),
      h("td", null, f.perte ? "avec perte" : "sans perte", h("br"), h("span", { class: "help" }, f.detail)),
      h("td", null, fmt(f.debit / 1000, 4)),
      h("td", null, `${fixed(100 * compressionRatio(f.debit, CD_BITRATE), 1)} %`),
      h("td", null, fixed(size.Mo, 1)),
      h("td", null, nb(songsFitting(GO, f.debit, SONG_SECONDS))),
    ));
  }

  function render() {
    const c = Number(voies.value), s = duree.value * 60;
    const total = rawSizeBits(fe, bits, c, s), u = sizeUnits(total);
    rDebit.set(fmt(rawBitrate(fe, bits, c) / 1000, 4));
    rBits.set(fmt(total, 4));
    rMo.set(fmt(u.Mo, 4));
    rMio.set(fmt(u.Mio, 4));
    calcul.innerHTML = `Taille = fe × n × voies × durée = ${nb(fe)} Hz × ${bits} bits × ${c} × ${fixed(s, 0)} s = ${fmt(total, 4)} bits = ${fmt(u.o, 4)} octets.`;
  }

  return {
    update(newFe: number, newBits: number) { fe = newFe; bits = newBits; render(); },
  };
}

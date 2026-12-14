import type { ModuleMount } from "../../core/registry";
import { slider, segmented, toggle, button, buttonRow, group, readout, note, tabs, voirSurMobile } from "../../core/controls";
import { h } from "../../core/dom";
import { fmt, fixed } from "../../core/format";
import { onProjectionChange } from "../../core/projection";
import { T_SYN, T_SID, T_AN, T_SYN_VENUS, elongation, fractionEclairee, nomPhase, horairesLune, venus, venusApparent } from "./model";
import { vueDessus, aspect, vueReferentiel, vueVenus } from "./vues";
import "./lunaisons.css";

const PHASES = ["nouvelle lune", "premier croissant", "premier quartier", "gibbeuse croissante", "pleine lune", "gibbeuse décroissante", "dernier quartier", "dernier croissant"];
const heure = (x: number) => { const hh = Math.floor(x + 1 / 120) % 24, mm = Math.round((x - Math.floor(x)) * 60) % 60; return `${hh} h ${String(mm).padStart(2, "0")}`; };

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  let onglet = 0, raf = 0, last = 0;

  // ---------- réglages ----------
  const T = slider({ label: "Jours écoulés depuis une nouvelle lune", min: 0, max: 365, step: 0.1, value: 4, unit: "j", format: (v) => fixed(v, 1), onInput: update });
  const repere = segmented<string>({
    label: "Aller à", value: "",
    options: [{ value: "0", label: "Nouvelle lune" }, { value: "1", label: "Premier quartier" }, { value: "2", label: "Pleine lune" }, { value: "3", label: "Dernier quartier" }],
    onChange: (v) => { stop(); T.set(Math.floor(T.value / T_SYN + 1e-9) * T_SYN + (Number(v) * T_SYN) / 4); update(); },
  });
  const playBtn = button("▶ Animer", () => { if (raf) stop(); else { start(); voirSurMobile(view, "start"); } }, "primary");
  const vitesse = segmented<string>({ label: "Vitesse de l'animation", value: "2", options: [{ value: "1", label: "1 j/s" }, { value: "2", label: "2 j/s" }, { value: "10", label: "10 j/s" }] });
  const horaires = toggle({ label: "Afficher le lever et le coucher de la Lune", value: false, onChange: update });
  const ref = segmented<"geo" | "helio">({ label: "Référentiel", value: "helio", options: [{ value: "helio", label: "Héliocentrique (Soleil fixe)" }, { value: "geo", label: "Géocentrique (Terre fixe)" }], onChange: update });
  const duree = segmented<string>({ label: "Trajectoires tracées sur", value: "365", options: [{ value: String(T_SYN), label: "1 lunaison" }, { value: "365", label: "1 an" }], onChange: update });

  params.append(
    group("Temps", T.el, repere.el, buttonRow(playBtn), vitesse.el, horaires.el),
    group("Onglet « Référentiels »", ref.el, duree.el),
  );

  // ---------- vue ----------
  const rAge = readout("Âge de la Lune", "j");
  const rPhase = readout("Phase");
  const rK = readout("Fraction éclairée", "%");
  const rTheta = readout("Élongation (angle Soleil-Terre-Lune)", "°");
  const rHoraires = readout("Lever · passage au méridien · coucher");
  view.append(h("div", { class: "readouts" }, rAge.el, rPhase.el, rK.el, rTheta.el, rHoraires.el));

  const [tPhases, tRef, tVenus] = tabs(view, ["Phases", "Référentiels", "Vénus : Ptolémée ou Copernic ?"], (i) => { onglet = i; update(); });

  // Phases
  const boxDessus = h("div", { class: "panel" });
  const boxAspect = h("div", { class: "lun-aspect" });
  const strip = h("ul", { class: "lun-strip", "aria-label": "Les huit phases de la Lune" });
  const items = PHASES.map((nom, i) => {
    const li = h("li", { tabindex: "0", role: "button" }, aspect((2 * Math.PI * i) / 8, 64, false), h("span", null, nom));
    const go = () => { stop(); T.set(Math.floor(T.value / T_SYN + 1e-9) * T_SYN + (i * T_SYN) / 8); update(); };
    li.addEventListener("click", go);
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    return li;
  });
  strip.append(...items);
  tPhases.append(
    h("div", { class: "lun-grid" },
      h("div", null, h("h3", null, "Vue de dessus"), boxDessus),
      h("div", null, h("h3", null, "Vue depuis la Terre (hémisphère Nord)"), h("div", { class: "panel" }, boxAspect))),
    h("h3", null, "Les huit phases (cliquer pour y aller)"), strip,
    note("Pourquoi la Lune a-t-elle des phases ?",
      "La Lune ne produit pas de lumière : le Soleil en éclaire toujours une moitié. Selon sa position sur son orbite, on voit depuis la Terre une part plus ou moins grande de cette moitié éclairée. " +
      "La fraction du disque vue éclairée vaut k = (1 − cos θ)/2, θ étant l'angle Soleil-Terre-Lune. Ce n'est pas l'ombre de la Terre (celle-ci ne cause que les éclipses de Lune, à la pleine lune)."),
    note("Mois synodique et mois sidéral",
      `La Lune fait un tour complet par rapport aux étoiles en ${fmt(T_SID, 4)} j (mois sidéral). Mais pendant ce temps la Terre a avancé sur son orbite : il faut environ 2 jours de plus pour que la Lune se retrouve entre la Terre et le Soleil. ` +
      `La lunaison (mois synodique, d'une nouvelle lune à la suivante) dure donc ${fmt(T_SYN, 4)} j : 1/T<sub>syn</sub> = 1/T<sub>sid</sub> − 1/T<sub>an</sub>, avec T<sub>an</sub> = ${fmt(T_AN, 6)} j.`),
  );

  // Référentiels
  const boxRef = h("div", { class: "panel" });
  tRef.append(
    h("div", { class: "lun-grid" }, boxRef, h("div", null,
      note("Le mouvement dépend du référentiel",
        "Dans le référentiel <strong>géocentrique</strong> (Terre fixe), la Lune décrit un cercle autour de la Terre et le Soleil fait le tour de la Terre en un an. " +
        "Dans le référentiel <strong>héliocentrique</strong> (Soleil fixe), la Terre tourne autour du Soleil et la Lune décrit une courbe ondulée autour de l'orbite terrestre. " +
        "Les deux descriptions sont justes ; la seconde est bien plus simple pour décrire l'ensemble des planètes."),
      note("Échelle", "Dans la vue héliocentrique, l'orbite de la Lune est agrandie environ 25 fois (en réalité son rayon est 390 fois plus petit que celui de l'orbite terrestre). L'agrandissement a été choisi pour que la trajectoire reste, comme en réalité, sans boucle : la Lune ne recule jamais par rapport au Soleil.", "warning"),
    )),
  );

  // Vénus
  const VT = slider({ label: "Jours depuis la conjonction inférieure (Vénus entre la Terre et le Soleil)", min: 0, max: Math.round(T_SYN_VENUS), step: 1, value: 120, unit: "j", format: (v) => fixed(v, 0), onInput: update });
  const boxCop = h("div", { class: "panel" }), boxPto = h("div", { class: "panel" });
  const aspCop = h("div", { class: "lun-aspect" }), aspPto = h("div", { class: "lun-aspect" });
  tVenus.append(
    VT.el,
    h("div", { class: "lun-grid" },
      h("div", null, h("h3", null, "Copernic (1543) : héliocentrisme"), boxCop, aspCop),
      h("div", null, h("h3", null, "Ptolémée (IIᵉ siècle) : géocentrisme, épicycle"), boxPto, aspPto)),
    note("Le test de Galilée (1610)",
      "Avec sa lunette, Galilée observe que Vénus présente toutes les phases, du fin croissant presque à la phase pleine, et que son diamètre apparent varie beaucoup (elle est petite quand elle est presque pleine). " +
      "Dans le modèle de Ptolémée, Vénus reste toujours entre la Terre et le Soleil : on ne pourrait jamais la voir plus qu'à moitié éclairée. Les deux modèles prévoient les mêmes positions de Vénus dans le ciel, mais seuls les modèles où Vénus tourne autour du Soleil expliquent ses phases."),
    note("Nuance historique", "Le système de Tycho Brahe (1588), où le Soleil tourne autour de la Terre et les planètes autour du Soleil, explique lui aussi les phases de Vénus : l'observation de Galilée réfute Ptolémée, elle ne suffit pas à elle seule à prouver l'héliocentrisme.", "info"),
  );

  // ---------- mise à jour ----------
  function update() {
    const t = T.value, age = t % T_SYN, th = elongation(age), nom = nomPhase(age);
    rAge.set(fixed(age, 1));
    rPhase.set(nom);
    rK.set(fixed(100 * fractionEclairee(th), 0));
    rTheta.set(fixed((th * 180) / Math.PI, 0));
    const hl = horairesLune(age);
    rHoraires.el.hidden = !horaires.value;
    rHoraires.set(`${heure(hl.lever)} · ${heure(hl.meridien)} · ${heure(hl.coucher)}`, "heures solaires approchées (équinoxe, latitudes moyennes)");
    if (!raf) repere.set([0, 1, 2, 3].map(String).find((k) => Math.abs(age - (Number(k) * T_SYN) / 4) < 0.05) ?? "");

    if (onglet === 0) {
      boxDessus.replaceChildren(vueDessus(th));
      boxAspect.replaceChildren(aspect(th, 220), h("div", { class: "lun-phase", role: "status" }, nom), h("div", { class: "help" }, `${fixed(100 * fractionEclairee(th), 0)} % du disque éclairé`));
      items.forEach((li, i) => li.setAttribute("aria-current", String(PHASES[i] === nom)));
    } else if (onglet === 1) {
      boxRef.replaceChildren(vueReferentiel(t, ref.value, Number(duree.value)));
    } else {
      const vt = VT.value;
      const { dist, diam } = venusApparent(vt);
      const taille = Math.max(30, Math.min(200, (diam / 64) * 200)); // taille ∝ diamètre apparent (≈ 64″ au plus)
      for (const [box, asp, m] of [[boxCop, aspCop, "copernic"], [boxPto, aspPto, "ptolemee"]] as const) {
        const v = venus(vt, m);
        box.replaceChildren(vueVenus(vt, m));
        asp.replaceChildren(aspect(v.theta, taille), h("div", { role: "status" }, `Fraction éclairée : ${fixed(100 * v.k, 0)} %${m === "ptolemee" ? " (jamais plus de 50 %)" : ""}`),
          h("div", { class: "help" }, m === "copernic" ? `Distance Terre-Vénus ${fmt(dist, 3)} ua ; diamètre apparent ${fmt(diam, 3)}″ (taille du dessin proportionnelle).` : "Mêmes positions dans le ciel que chez Copernic ; tailles relatives identiques (distances toutes réduites dans le même rapport)."));
      }
    }
  }

  function frame(now: number) {
    const dt = last ? (now - last) / 1000 : 0; last = now;
    T.set((T.value + Number(vitesse.value) * dt) % 365);
    update();
    raf = requestAnimationFrame(frame);
  }
  function start() { last = 0; raf = requestAnimationFrame(frame); playBtn.textContent = "❚❚ Pause"; }
  function stop() { cancelAnimationFrame(raf); raf = 0; playBtn.textContent = "▶ Animer"; }

  onCleanup(stop);
  onCleanup(onProjectionChange(update));
  update();
};
export default mount;

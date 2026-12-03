import type { ModuleMount } from "../../core/registry";
import { tabs } from "../../core/controls";
import { h } from "../../core/dom";
import { montageSimulation } from "./vue-simulation";
import { montageFluctuation } from "./vue-fluctuation";
import { montageAjustement } from "./vue-ajustement";
import { montageAutomatismes } from "./vue-automatismes";
import "./style.css";

const mount: ModuleMount = ({ params, view }) => {
  // chaque onglet a ses propres réglages : on n'affiche que ceux de l'onglet actif
  const reglages = [0, 1, 2, 3].map((i) => h("div", { class: "hm", hidden: i !== 0 }));
  params.append(...reglages);
  const panneaux = tabs(view, ["Simulations aléatoires", "Fluctuation d'échantillonnage", "Ajusteur de modèles", "Automatismes"],
    (i) => reglages.forEach((r, j) => (r.hidden = i !== j)));
  panneaux.forEach((p) => p.classList.add("hm"));
  montageSimulation(reglages[0], panneaux[0]);
  montageFluctuation(reglages[1], panneaux[1]);
  montageAjustement(reglages[2], panneaux[2]);
  montageAutomatismes(reglages[3], panneaux[3]);
};
export default mount;

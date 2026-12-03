import type { ModuleMount } from "../../core/registry";
import { segmented } from "../../core/controls";
import { h } from "../../core/dom";
import { mountSimulation } from "./simulation";
import { mountDatation } from "./datation";
import "./demi-vie.css";

const mount: ModuleMount = ({ params, view, onCleanup }) => {
  const [simParams, simView, datParams, datView] = [0, 1, 2, 3].map(() => h("div", { class: "dv-stack" }));
  const mode = segmented({ label: "Mode", value: "sim", onChange: (v) => show(v),
    options: [{ value: "sim", label: "Simulation" }, { value: "dat", label: "Datation" }] });
  params.append(mode.el, simParams, datParams);
  view.append(simView, datView);

  const sim = mountSimulation(simParams, simView, onCleanup);
  mountDatation(datParams, datView, onCleanup);

  function show(v: string) {
    const isSim = v === "sim";
    if (!isSim) sim.pause();
    simParams.hidden = simView.hidden = !isSim;
    datParams.hidden = datView.hidden = isSim;
  }
  show("sim");
};
export default mount;

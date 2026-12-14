import type { ModuleMeta } from "../../core/registry";
export default {
  id: "ensoleillement",
  numero: 5,
  nom: "Ensoleillement",
  resume: "Puissance solaire reçue au sommet de l'atmosphère selon la latitude, l'heure et le jour de l'année : saisons et inégale répartition.",
  question: "Pourquoi fait-il plus chaud en été qu'en hiver ?",
  niveau: "premiere",
  theme: "Thème 2 · Le Soleil, notre source d'énergie",
  ordreTheme: 2,
  disciplines: ["PC", "SVT"],
  bo: ["2.1"],
  motsCles: ["puissance solaire", "rayonnement reçu", "latitude", "saisons", "inclinaison", "déclinaison", "hauteur du Soleil", "constante solaire", "nuit polaire", "durée du jour", "insolation"],
  icone: "M12 5 a7 7 0 1 0 0.01 0 M8.5 6 L15.5 18 M5 12 L19 12 M1 8 L4 8 M1 12 L4 12 M1 16 L4 16",
} satisfies ModuleMeta;

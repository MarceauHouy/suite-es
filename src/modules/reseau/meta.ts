import type { ModuleMeta } from "../../core/registry";
export default {
  id: "reseau",
  numero: 15,
  nom: "Réseau",
  resume: "Transporter l'électricité (haute tension et pertes par effet Joule), équilibrer production et consommation heure par heure, comprendre l'alternateur.",
  question: "Pourquoi transporte-t-on l'électricité sous très haute tension ?",
  niveau: "terminale",
  theme: "Thème 2 · Le futur des énergies",
  ordreTheme: 2,
  disciplines: ["PC"],
  bo: ["2.1", "2.2", "2.3"],
  motsCles: ["réseau électrique", "effet Joule", "haute tension", "transformateur", "pertes", "résistance", "résistivité", "alternateur", "fréquence 50 Hz", "équilibre offre-demande", "stockage", "STEP", "énergies renouvelables", "éCO2mix", "RTE"],
  icone: "M12 2 L8 22 M12 2 L16 22 M9 8 H15 M8 13 H16 M3 8 H21 M10 2 H14",
} satisfies ModuleMeta;

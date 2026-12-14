import type { ModuleMeta } from "../../core/registry";

export default {
  id: "demi-vie",
  numero: 1,
  nom: "Demi-Vie",
  resume: "Désintégrations aléatoires d'une population de noyaux, décroissance radioactive, demi-vie et datation au carbone 14 et au potassium-argon.",
  question: "Peut-on prévoir quand un noyau radioactif va se désintégrer ?",
  niveau: "premiere",
  theme: "Thème 1 · Une longue histoire de la matière",
  ordreTheme: 1,
  disciplines: ["PC", "SVT"],
  bo: ["1.1", "3.2"],
  motsCles: ["radioactivité", "désintégration", "demi-vie", "aléatoire", "décroissance exponentielle", "noyau", "datation", "carbone 14", "potassium-argon", "potassium 40", "argon 40", "âge des roches", "roches volcaniques"],
  icone: "M4 3v17h17M6 5c2 7 6 11 14 12M16 6.5a2 2 0 1 0 .01 0",
} satisfies ModuleMeta;

import type { ModuleMeta } from "../../core/registry";
export default {
  id: "labcapteur",
  numero: 12,
  nom: "LabCapteur",
  resume: "Acquérir des mesures (micro, carte Arduino ou micro:bit, saisie, fichier CSV), les représenter, les modéliser et estimer leur incertitude.",
  question: "Comment faire de vraies mesures et en tirer un résultat fiable ?",
  niveau: "premiere",
  theme: "Projet expérimental et numérique",
  ordreTheme: 5,
  disciplines: ["PC", "SVT", "Maths"],
  bo: ["Projet"],
  motsCles: ["capteur", "acquisition", "Arduino", "micro:bit", "port série", "microphone", "tableur", "CSV", "régression", "modélisation", "incertitude-type", "moyenne", "écart-type", "projet expérimental"],
  icone: "M4 18 h16 M6 18 v-6 M10 18 v-10 M14 18 v-4 M18 18 v-8 M3 4 l5 3 l4 -2 l5 4 l4 -2",
} satisfies ModuleMeta;

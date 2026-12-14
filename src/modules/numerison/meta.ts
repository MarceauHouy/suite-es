import type { ModuleMeta } from "../../core/registry";

export default {
  id: "numerison",
  numero: 10,
  nom: "Numérison",
  resume: "Échantillonner et quantifier un son, l'écouter, calculer la taille du fichier et comparer les compressions.",
  question: "Comment un son devient-il un fichier de nombres ?",
  niveau: "premiere",
  theme: "Thème 4 · Son et musique, porteurs d'information",
  ordreTheme: 4,
  disciplines: ["PC", "Maths"],
  bo: ["4.3"],
  motsCles: [
    "numérisation", "échantillonnage", "quantification", "fréquence d'échantillonnage", "bits",
    "taille de fichier", "compression", "débit binaire", "MP3", "FLAC", "repliement", "Shannon",
    "Nyquist", "CD audio", "octet",
  ],
  icone: "M2 12 C5 3 8 3 11 12 S17 21 22 12 M4 15 V9 H8 V5 H12 V12 H16 V19 H20 V13",
} satisfies ModuleMeta;

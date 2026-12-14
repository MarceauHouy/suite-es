import type { ModuleMeta } from "../../core/registry";
export default {
  id: "maille-3d",
  numero: 2,
  nom: "Maille 3D",
  resume: "Mailles cubiques en 3D : comptage des atomes, masse volumique, compacité, cristal ou solide amorphe.",
  question: "Comment les atomes sont-ils rangés dans un cristal ?",
  niveau: "premiere",
  theme: "Thème 1 · Une longue histoire de la matière",
  ordreTheme: 1,
  disciplines: ["PC", "SVT"],
  bo: ["1.2"],
  motsCles: ["cristal", "maille", "cubique", "cubique simple", "cubique faces centrées", "chlorure de sodium", "compacité", "masse volumique", "amorphe", "verre", "quartz", "réseau cristallin"],
  icone: "M12 3 L20 7.5 L20 16.5 L12 21 L4 16.5 L4 7.5 Z M4 7.5 L12 12 L20 7.5 M12 12 L12 21",
} satisfies ModuleMeta;

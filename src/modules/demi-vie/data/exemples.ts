// Exemples de datation. Les âges sont des valeurs publiées (arrondies) ; le module en déduit, avec son
// modèle simplifié, le rapport isotopique correspondant. Ce ne sont pas des mesures brutes.
//
// Sources :
// - Ötzi : mort vers 3300 av. J.-C. (radiocarbone, 3350–3100 av. J.-C.) — Bonani et al., Radiocarbon 36 (1994) 247.
// - Manuscrits de la mer Morte : IIᵉ s. av. J.-C. – Iᵉʳ s. apr. J.-C. — Bonani et al., Radiocarbon 34 (1992) 843 ;
//   Jull et al., Radiocarbon 37 (1995) 11.
// - Grotte Chauvet : dessins au charbon datés d'environ 36 000 ans (37 000–33 500 ans cal BP) —
//   Quiles et al., PNAS 113 (2016) 4670.
// - Îles d'Hawaï : âges K-Ar des laves les plus anciennes de chaque volcan — Clague & Dalrymple, USGS Professional
//   Paper 1350 (1987) ; tableau repris par SOEST, université d'Hawaï (Kauai 5,1 Ma ; Waianae, Oahu 3,7 Ma ;
//   Maui-Ouest 1,32 Ma ; Haleakala 0,75 Ma).
// - Gorges d'Olduvai (Tanzanie), tuf du Bed I au-dessus des fossiles d'hominines : 1,75 Ma — Leakey, Evernden &
//   Curtis, Nature 191 (1961) 478 ; confirmé par ⁴⁰Ar/³⁹Ar (Walter et al., Nature 354, 1991, 145 : 1,80–1,75 Ma).

export interface Exemple { nom: string; age: number; detail: string }

export const EXEMPLES_C14: Exemple[] = [
  { nom: "Manuscrit de la mer Morte", age: 2_100, detail: "Parchemin écrit entre le IIᵉ siècle av. J.-C. et le Iᵉʳ siècle apr. J.-C." },
  { nom: "Ötzi, l'homme des glaces", age: 5_300, detail: "Tissus d'un homme mort vers 3300 av. J.-C. dans les Alpes (Similaun)." },
  { nom: "Grotte Chauvet", age: 36_000, detail: "Charbon de bois des dessins, parmi les plus anciens connus (Ardèche)." },
];

export const EXEMPLES_KAR: Exemple[] = [
  { nom: "Haleakala (Maui)", age: 0.75e6, detail: "Basalte d'un volcan d'Hawaï encore proche du point chaud." },
  { nom: "Maui-Ouest", age: 1.32e6, detail: "Basalte, plus ancien que Haleakala : la plaque se déplace vers le nord-ouest." },
  { nom: "Olduvai (Tanzanie)", age: 1.75e6, detail: "Tuf (cendres volcaniques) recouvrant des fossiles d'hominines." },
  { nom: "Waianae (Oahu)", age: 3.7e6, detail: "Basalte d'une île plus éloignée du point chaud, donc plus ancienne." },
  { nom: "Kauai", age: 5.1e6, detail: "Basalte de la plus ancienne des grandes îles d'Hawaï." },
];

import type { Guide } from "../../core/guide";

export default {
  objectif: "calculer les pertes dans les câbles (effet Joule), comprendre l'intérêt de la haute tension et le défi d'équilibrer à chaque instant production et consommation.",
  etapes: [
    "Onglet <strong>Transport et pertes</strong> : avec 100 MW sur 100 km, comparez les pertes à 63 kV, 225 kV et 400 kV. Par combien les pertes sont-elles divisées quand la tension double ?",
    "Onglet <strong>Équilibrer le réseau</strong>, journée d'hiver : réglez nucléaire, hydraulique, gaz et stockage pour suivre la consommation, puis <strong>Valider l'heure ▶</strong>. Tenez toute la journée !",
    "Rejouez une journée d'été avec le parc éolien et solaire × 3 : que faire du surplus de midi ?",
    "Onglet <strong>Alternateur</strong> : comment obtenir exactement 50 Hz ?",
  ],
  lexique: [
    { mot: "Tension U", def: "en volts (V) ; 1 kV = 1 000 V." },
    { mot: "Intensité I", def: "en ampères (A) : débit des charges électriques dans le câble." },
    { mot: "Effet Joule", def: "échauffement des câbles parcourus par un courant : c'est de l'énergie perdue." },
    { mot: "Rendement", def: "part de l'énergie qui arrive vraiment à destination." },
    { mot: "Transformateur", def: "appareil qui élève ou abaisse la tension." },
  ],
} satisfies Guide;

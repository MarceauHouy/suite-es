import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Le forçage radiatif du CO₂ croît comme le logarithme de sa concentration : F = 5,35·ln(C/C₀), environ 3,7 W/m² par doublement.",
    "À l'équilibre, le réchauffement vaut ΔT = F/λ ; les rétroactions positives (vapeur d'eau, albédo, nuages) diminuent λ et amplifient la réponse de Planck.",
    "Sensibilité climatique à l'équilibre : meilleure estimation 3 °C, fourchette probable 2,5 à 4 °C (GIEC AR6).",
    "L'inertie thermique de l'océan retarde la réponse : une partie du réchauffement est encore à venir.",
    "Les projections dépendent des scénarios d'émissions ; un modèle est une représentation simplifiée, confrontée aux observations.",
  ],
  prerequis: ["Effet de serre et bilan radiatif de la Terre (module Bilan Terre, classe de première), puissance surfacique, logarithme (calculatrice)."],
  deroule: [
    { duree: "7 min", etape: "Onglet Bilan radiatif : retrouver F(2C₀) ≈ 3,7 W/m², puis désactiver toutes les rétroactions (Planck seul, environ 1,2 °C) et les réactiver une à une. Laquelle amplifie le plus ?" },
    { duree: "8 min", etape: "Réponse à un doublement brutal : comparer surface seule et océan profond ; part du réchauffement atteinte après 70 ans." },
    { duree: "10 min", etape: "Onglet Projection : comparer le modèle aux observations HadCRUT5 (2011-2020), puis les cinq scénarios en 2100 ; situer +1,5 °C et +2 °C." },
    { duree: "5 min", etape: "Discussion : limites (CO₂ seul, aérosols), corrélation et causalité, rôle des choix de société." },
  ],
  questions: [
    { q: "La concentration en CO₂ passe de 280 à 420 ppm. Calculer le forçage radiatif.", r: "F = 5,35 × ln(420/280) ≈ 2,17 W/m²." },
    { q: "Avec λ = 1,15 W·m⁻²·K⁻¹, quel réchauffement d'équilibre correspond à ce forçage ? Pourquoi le réchauffement observé est-il plus faible ?", r: "ΔT = 2,17 / 1,15 ≈ 1,9 °C. L'océan n'a pas encore atteint l'équilibre (inertie thermique) ; de plus, les aérosols exercent un forçage négatif." },
    { q: "Pourquoi la vapeur d'eau est-elle une rétroaction et non un forçage ?", r: "Sa concentration dans l'atmosphère est contrôlée par la température (relation de Clausius-Clapeyron) : elle augmente parce que l'air se réchauffe et amplifie alors le réchauffement initial." },
    { q: "Dans le scénario SSP1-1.9, la concentration en CO₂ diminue après 2040. Que devient la température ?", r: "Elle se stabilise puis baisse légèrement, lentement, à cause de l'inertie de l'océan qui continue d'absorber de la chaleur." },
  ],
  vigilance: [
    "Avec toutes les rétroactions, le module affiche une sensibilité de 3,2 °C (somme des valeurs centrales du tableau 7.10) et non 3 °C : la meilleure estimation du GIEC combine plusieurs lignes de preuves. La bande colorée reste la fourchette probable 2,5 à 4 °C.",
    "Seul le CO₂ est pris en compte : ni méthane, ni protoxyde d'azote, ni aérosols. L'accord avec les observations est donc en partie fortuit.",
    "Le forçage est calculé par la formule de Myhre (1998) ; le GIEC AR6 retient 3,93 W/m² pour un doublement (contre 3,71 ici).",
    "Le modèle à deux réservoirs (Held et al. 2010) ne représente ni la variabilité naturelle (El Niño, volcans) ni la géographie.",
    "Le dégel du pergélisol et les autres rétroactions du cycle du carbone ne sont pas modélisés : les concentrations sont imposées par les scénarios.",
  ],
  sources: [
    "Met Office Hadley Centre / CRU, HadCRUT5 (5.0.2.0), série globale annuelle, téléchargée le 4 décembre 2026 (ramenée à 1850-1900).",
    "NOAA Global Monitoring Laboratory, CO₂ annuel à Mauna Loa (1959-2025).",
    "GIEC, AR6 WG1 (2021), annexe III : tableau AIII.1a (CO₂ historique, Zenodo 10.5281/zenodo.5705391) et tableau AIII.2 (CO₂ des scénarios SSP, d'après Meinshausen et al. 2020, <em>Geosci. Model Dev.</em> 13, 3571).",
    "GIEC, AR6 WG1, chapitre 7, tableau 7.10 (paramètres de rétroaction) et résumé pour décideurs A.1.2 et A.4.4.",
    "Myhre et al. 1998, <em>Geophys. Res. Lett.</em> 25, 2715 (forçage du CO₂) ; Held et al. 2010, <em>J. Climate</em> 23, 2418 (modèle à deux réservoirs).",
  ],
} satisfies Fiche;

import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Une fraction de la puissance solaire reçue, quantifiée par l'<strong>albédo</strong> terrestre moyen, est renvoyée vers l'espace ; le reste est absorbé par l'atmosphère, les continents et les océans.",
    "Le sol émet un rayonnement électromagnétique dans le domaine <strong>infrarouge</strong> dont la puissance par unité de surface augmente avec la température.",
    "Une partie de cette puissance est absorbée par l'atmosphère, qui émet à son tour un rayonnement infrarouge vers le sol et vers l'espace : c'est l'<strong>effet de serre</strong>.",
    "La puissance reçue par le sol est la somme de celle reçue du Soleil et de celle reçue de l'atmosphère ; ces deux contributions sont du même ordre de grandeur.",
    "Un <strong>équilibre dynamique</strong> est atteint quand le sol reçoit en moyenne autant de puissance qu'il en émet : sa température moyenne est alors constante.",
    "Capacités : représenter sur un schéma les rayonnements reçus et émis par le sol ; expliquer qualitativement l'influence de l'albédo et de l'effet de serre sur la température moyenne.",
  ],
  prerequis: [
    "Notion de puissance (W) et de puissance par unité de surface (W·m⁻²).",
    "Constante solaire (BO 2.1) ; échelles de température kelvin et degré Celsius.",
  ],
  deroule: [
    { duree: "4 min", etape: "Lancer « Terre sans atmosphère ». Expliquer le facteur S/4 avec l'encart (disque intercepté, sphère émettrice). Lire T<sub>eq</sub> ≈ 255 K ≈ −18 °C et la comparer à la valeur mesurée ≈ 15 °C : le modèle est-il satisfaisant ?" },
    { duree: "6 min", etape: "Faire varier l'albédo seul (ε = 0). Observer les flèches « réfléchi » et « absorbé par le sol », puis le graphique avec l'abscisse α. Lien avec la glace, les nuages, les océans." },
    { duree: "8 min", etape: "Augmenter ε progressivement jusqu'au préréglage « Terre actuelle ». Faire décrire le schéma : d'où vient l'énergie reçue par le sol ? Vérifier les trois bilans dans le tableau (sol, atmosphère, Terre entière)." },
    { duree: "5 min", etape: "Préréglage « Terre englacée » : effet d'une forte hausse de l'albédo. Introduire la rétroaction glace-albédo." },
    { duree: "5 min", etape: "Encart « Qu'est-ce qu'un modèle ? » : lister les simplifications, comparer les flux du modèle aux flux mesurés (voir vigilance)." },
  ],
  questions: [
    {
      q: "Pourquoi la puissance solaire moyenne reçue par m² de surface terrestre vaut-elle S/4 et non S ?",
      r: "La Terre intercepte le rayonnement sur la surface d'un disque πR², mais cette énergie est répartie (rotation, jour et nuit) sur toute la surface de la sphère 4πR². En moyenne : S × πR² / (4πR²) = S/4 ≈ 340 W·m⁻².",
    },
    {
      q: "Avec α = 0,30 et sans atmosphère, calculer la puissance absorbée par m² puis la température d'équilibre (σ = 5,67 × 10⁻⁸ W·m⁻²·K⁻⁴).",
      r: "P = 1 361 × 0,70 / 4 ≈ 238 W·m⁻². À l'équilibre σT⁴ = 238 W·m⁻², donc T = (238 / 5,67 × 10⁻⁸)<sup>1/4</sup> ≈ 255 K, soit environ −18 °C.",
    },
    {
      q: "Préréglage « Terre actuelle » : écrire le bilan du sol. Quelles sont les deux sources d'énergie du sol, et laquelle est la plus grande dans ce modèle ?",
      r: "Le sol reçoit 238 W·m⁻² du Soleil et 152 W·m⁻² de l'atmosphère, soit 390 W·m⁻², et il émet 390 W·m⁻² en infrarouge : bilan équilibré. Dans ce modèle le Soleil apporte davantage ; les mesures montrent au contraire que l'atmosphère renvoie environ 340 W·m⁻² vers le sol, plus que le solaire absorbé par le sol (≈ 160 W·m⁻²), car le modèle ignore la convection, l'évaporation et l'absorption du solaire par l'atmosphère.",
    },
    {
      q: "Que devient la température de surface si l'albédo passe à 0,6 (Terre englacée) ? Pourquoi parle-t-on de rétroaction positive ?",
      r: "T<sub>s</sub> ≈ 250 K, soit environ −23 °C. Une Terre plus froide a plus de glace, donc un albédo plus élevé, donc absorbe moins de rayonnement solaire et se refroidit encore : l'effet amplifie la cause.",
    },
    {
      q: "Le modèle donne 255 K sans effet de serre et la mesure 288 K. Que peut-on conclure ? La valeur ε = 0,78 est-elle une mesure ?",
      r: "Le modèle sans atmosphère est insuffisant : il faut prendre en compte l'absorption de l'infrarouge par l'atmosphère (effet de serre). La valeur ε = 0,78 n'est pas mesurée : elle est choisie pour que le modèle redonne la température observée. C'est un paramètre ajusté.",
    },
  ],
  vigilance: [
    "Modèle à une couche : atmosphère de température unique, transparente au visible, sans convection ni chaleur latente, nuages comptés dans l'albédo, moyenne globale annuelle. Il reproduit la température moyenne mais pas le détail des flux.",
    "Comparaison avec les mesures (Trenberth et al., 2009) : rayonnement émis par le sol ≈ 396 W·m⁻² (modèle : 390), rayonnement de l'atmosphère vers le sol ≈ 333 W·m⁻² (modèle : 152), solaire absorbé par le sol ≈ 161 W·m⁻² et par l'atmosphère ≈ 78 W·m⁻² (modèle : 238 et 0), convection et évaporation ≈ 97 W·m⁻² (absentes du modèle). Le total sortant au sommet (≈ 239 W·m⁻²) est bien retrouvé.",
    "« Terre sans atmosphère » garde α = 0,30 par convention, alors que l'albédo terrestre est dû en grande partie aux nuages : sans atmosphère il serait plus faible (Lune : ≈ 0,11).",
    "La loi σT⁴ (Stefan-Boltzmann) sert au calcul mais le programme demande seulement que la puissance émise augmente avec la température : à présenter qualitativement si besoin.",
    "Ne pas confondre « absorber » et « réfléchir » : l'effet de serre ne renvoie pas le rayonnement du sol comme un miroir ; l'atmosphère l'absorbe, s'échauffe et réémet dans toutes les directions.",
    "Vénus et Mars ne sont pas proposés : leurs valeurs n'ont pas été vérifiées pour ce module, et le modèle à une couche ne peut pas reproduire la température de Vénus (≈ 740 K).",
  ],
  sources: [
    "Constante solaire S = 1 361 W·m⁻² : G. Kopp et J. Lean, <em>Geophysical Research Letters</em>, 38, L01706 (2011).",
    "Constante de Stefan-Boltzmann σ = 5,670 374 419 × 10⁻⁸ W·m⁻²·K⁻⁴ : CODATA 2018.",
    "Flux mesurés et albédo ≈ 0,30 : K. E. Trenberth, J. T. Fasullo, J. Kiehl, « Earth's global energy budget », <em>Bulletin of the American Meteorological Society</em>, 90, 311-323 (2009).",
    "Température moyenne de surface ≈ 288 K (15 °C) : valeur de référence usuelle (NASA, NOAA).",
    "Programme d'enseignement scientifique de Première, thème 2.2 « Le bilan radiatif terrestre » (BO spécial n° 1 du 22 janvier 2019).",
  ],
} satisfies Fiche;

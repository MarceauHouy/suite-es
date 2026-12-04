import type { Fiche } from "../../core/fiche";
export default {
  notions: [
    "Les phases de la Lune s'expliquent par la position relative du Soleil, de la Terre et de la Lune : le Soleil éclaire toujours une moitié de la Lune, dont on voit depuis la Terre une part variable.",
    "La lunaison (mois synodique, ≈ 29,53 j) est plus longue que la période de révolution de la Lune par rapport aux étoiles (mois sidéral, ≈ 27,32 j), car la Terre avance sur son orbite.",
    "Le mouvement d'un astre dépend du référentiel : description géocentrique et description héliocentrique.",
    "Histoire des sciences : le passage du géocentrisme (Ptolémée) à l'héliocentrisme (Copernic) ; les observations de Galilée, dont les phases de Vénus, réfutent le modèle de Ptolémée.",
    "Capacités : interpréter l'aspect de la Lune à l'aide d'un schéma ; relier mois synodique et mois sidéral ; confronter un modèle à des observations.",
  ],
  prerequis: ["Mouvements de rotation de la Terre sur elle-même et de révolution autour du Soleil.", "Notion de référentiel (classe de seconde)."],
  deroule: [
    { duree: "5 min", etape: "Recueillir les conceptions : « pourquoi la Lune change-t-elle d'aspect ? » (erreur fréquente : l'ombre de la Terre). Onglet Phases, animation à 2 j/s : la moitié tournée vers le Soleil est toujours éclairée." },
    { duree: "7 min", etape: "Placer la Lune aux quatre positions repères (boutons « Aller à ») et faire dessiner l'aspect correspondant avant de le dévoiler. Relier élongation θ et fraction éclairée k = (1 − cos θ)/2." },
    { duree: "5 min", etape: "Afficher le lever et le coucher : la pleine lune se lève au coucher du Soleil ; le premier quartier est visible l'après-midi et en début de nuit." },
    { duree: "5 min", etape: "Onglet Référentiels : comparer les trajectoires héliocentrique et géocentrique sur un an, puis sur une lunaison. Expliquer les 2 jours d'écart entre mois sidéral et synodique." },
    { duree: "8 min", etape: "Onglet Vénus : faire varier le temps dans les deux modèles ; mêmes directions dans le ciel, mais phases différentes. Présenter les observations de Galilée (1610) et conclure ; nuancer avec le système de Tycho Brahe." },
  ],
  questions: [
    { q: "Un soir, juste après le coucher du Soleil, on voit un fin croissant au-dessus de l'horizon ouest, éclairé à droite. La Lune est-elle croissante ou décroissante ? Que verra-t-on une semaine plus tard ?", r: "Croissante (premier croissant, à l'est du Soleil, partie éclairée tournée vers le Soleil couché). Une semaine plus tard : premier quartier (moitié droite éclairée), visible en début de nuit." },
    { q: "Pourquoi n'y a-t-il pas d'éclipse de Lune à chaque pleine lune ?", r: "L'orbite de la Lune est inclinée d'environ 5° sur celle de la Terre : à la plupart des pleines lunes, la Lune passe au-dessus ou au-dessous de l'ombre de la Terre. (Le modèle du module, plan, ne le montre pas.)" },
    { q: "Calculer la durée de la lunaison à partir de T<sub>sid</sub> = 27,32 j et T<sub>an</sub> = 365,26 j.", r: "1/T<sub>syn</sub> = 1/27,32 − 1/365,26 ≈ 0,036 60 − 0,002 74 = 0,033 86 j<sup>−1</sup>, donc T<sub>syn</sub> ≈ 29,53 j." },
    { q: "La pleine lune se lève-t-elle le matin ou le soir ? Justifier avec la vue de dessus.", r: "Le soir, vers 18 h (heure solaire) : la Lune est alors à l'opposé du Soleil, elle apparaît à l'est quand le Soleil se couche à l'ouest." },
    { q: "En quoi l'observation des phases de Vénus par Galilée met-elle en défaut le modèle de Ptolémée ?", r: "Chez Ptolémée, Vénus reste entre la Terre et le Soleil : on ne verrait que des croissants (au plus la moitié éclairée). Galilée observe des phases presque pleines, avec un petit diamètre apparent : Vénus passe donc derrière le Soleil, elle tourne autour de lui." },
  ],
  vigilance: [
    "Les schémas sont hors échelle : en réalité la Lune est à environ 384 400 km de la Terre (≈ 30 diamètres terrestres) et le Soleil 390 fois plus loin.",
    "Orbites circulaires et dans le même plan : le module ignore l'inclinaison de l'orbite lunaire (≈ 5°, cause de la rareté des éclipses) et l'excentricité des orbites (la durée d'une lunaison varie de quelques heures).",
    "L'aspect de la Lune est dessiné pour un observateur de l'hémisphère Nord : dans l'hémisphère Sud, l'image est inversée (croissant éclairé à gauche).",
    "Les heures de lever et de coucher sont des approximations (± 6 h autour du passage au méridien, comme à l'équinoxe) : elles varient avec la latitude et la saison. Le nom « quartier » désigne une demi-Lune visible.",
    "Le modèle de Ptolémée est simplifié (centre de l'épicycle aligné avec la Terre et le Soleil, comme l'exigeait Ptolémée pour Vénus ; pas d'équant ni d'excentrique).",
  ],
  sources: [
    "Mois sidéral 27,321 661 j, année sidérale 365,256 363 j ; lunaison moyenne 29,530 589 j : IMCCE (Institut de mécanique céleste et de calcul des éphémérides), Annuaire du Bureau des longitudes.",
    "Vénus : demi-grand axe 0,723 332 ua, période sidérale 224,701 j, diamètre 12 104 km : NASA, <em>Venus Fact Sheet</em> (NSSDCA).",
    "G. Galilée, <em>Sidereus Nuncius</em> (1610) ; les phases de Vénus sont annoncées dans sa correspondance de décembre 1610 (anagramme envoyée à Kepler).",
    "N. Copernic, <em>De revolutionibus orbium coelestium</em> (1543) ; C. Ptolémée, <em>Almageste</em> (IIᵉ siècle).",
    "Programme d'enseignement scientifique de Première générale, thème 3 « La Terre, un astre singulier », 3.3 « La Terre dans l'Univers » (BO spécial n° 1 du 22 janvier 2019).",
  ],
} satisfies Fiche;

// Constantes et valeurs de référence partagées par tous les modules (SI sauf mention).
// Sources : CODATA 2018 (valeurs exactes du SI depuis 2019), NASA / IAU, NNDC.

/** Vitesse de la lumière dans le vide (m·s⁻¹), exacte. */
export const C = 299_792_458;
/** Constante de Planck (J·s), exacte. */
export const H = 6.626_070_15e-34;
/** Constante de Boltzmann (J·K⁻¹), exacte. */
export const KB = 1.380_649e-23;
/** Nombre d'Avogadro (mol⁻¹), exact. */
export const NA = 6.022_140_76e23;
/** Constante de Stefan-Boltzmann (W·m⁻²·K⁻⁴), CODATA 2018 ; ≈ 5,67 × 10⁻⁸. */
export const SIGMA = 5.670_374_419e-8;
/** Constante de Wien (m·K), CODATA 2018 ; ≈ 2,898 × 10⁻³. */
export const WIEN_B = 2.897_771_955e-3;
/** Zéro absolu en °C. */
export const ZERO_C_IN_K = 273.15;

/** Constante solaire : puissance moyenne reçue au sommet de l'atmosphère (W·m⁻²), Kopp & Lean 2011. */
export const SOLAR_CONSTANT = 1361;
/** Albédo moyen de la Terre (sans unité). */
export const EARTH_ALBEDO = 0.3;
/** Rayon moyen de la Terre (km). */
export const EARTH_RADIUS_KM = 6371;
/** Température de surface effective du Soleil (K). */
export const SUN_TEMPERATURE = 5772;
/** Unité astronomique (m), exacte (UAI 2012). */
export const AU = 149_597_870_700;
/** Rayon du Soleil (m), valeur nominale UAI 2015. */
export const SUN_RADIUS = 6.957e8;

/** Demi-vie du carbone 14 (années), valeur conventionnelle de Cambridge. */
export const C14_HALF_LIFE_YEARS = 5730;
/** Demi-vie du potassium 40 (années) ≈ 1,25 × 10⁹. */
export const K40_HALF_LIFE_YEARS = 1.248e9;

/** Intensité sonore de référence (W·m⁻²) pour L = 10·log(I/I₀). */
export const I0_SOUND = 1e-12;

export const kelvinToCelsius = (t: number) => t - ZERO_C_IN_K;
export const celsiusToKelvin = (t: number) => t + ZERO_C_IN_K;

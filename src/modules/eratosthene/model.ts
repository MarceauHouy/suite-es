// Mesures de la Terre : Ératosthène, horizon, distances sur la sphère, projections, triangulation.
import { degToRad, radToDeg } from "../../core/math";
import { EARTH_RADIUS_KM } from "../../core/constants";

/** Circonférence méridienne de référence (km), ellipsoïde WGS 84. */
export const CIRCONFERENCE_MERIDIEN_KM = 40_008;
/** Circonférence équatoriale (km), WGS 84 : 40 075 km ; moyenne courante citée : 40 030 km (sphère de rayon 6 371 km). */
export const CIRCONFERENCE_SPHERE_KM = 2 * Math.PI * EARTH_RADIUS_KM;

/** Longueurs du stade (m) : la valeur utilisée par Ératosthène est discutée. */
export const STADES = { egyptien: 157.5, attique: 185 } as const;

/** Ératosthène : l'angle α au centre de la Terre intercepte l'arc d : C = d × 360 / α. */
export const circonference = (d: number, alphaDeg: number) => (d * 360) / alphaDeg;
export const rayon = (C: number) => C / (2 * Math.PI);
/** Angle des rayons avec la verticale, à partir d'un gnomon de hauteur g et de son ombre o. */
export const angleGnomon = (g: number, o: number) => radToDeg(Math.atan2(o, g));

/** Distance à l'horizon (approximation h ≪ R) : d = √(2Rh). Mêmes unités pour R et h. */
export const horizon = (R: number, h: number) => Math.sqrt(2 * R * h);
/** Distance exacte en ligne droite jusqu'au point de tangence : √(2Rh + h²). */
export const horizonExact = (R: number, h: number) => Math.sqrt(2 * R * h + h * h);

export interface LatLon { lat: number; lon: number }

/** Distance orthodromique (plus court chemin sur la sphère), formule de haversine. */
export function haversine(a: LatLon, b: LatLon, R = EARTH_RADIUS_KM): number {
  const p1 = degToRad(a.lat), p2 = degToRad(b.lat), dp = p2 - p1, dl = degToRad(b.lon - a.lon);
  const s = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

const toVec = (p: LatLon) => { const f = degToRad(p.lat), l = degToRad(p.lon); return [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)]; };
const toLatLon = (v: number[]): LatLon => ({ lat: radToDeg(Math.asin(Math.max(-1, Math.min(1, v[2])))), lon: radToDeg(Math.atan2(v[1], v[0])) });

/** n + 1 points régulièrement espacés sur l'arc de grand cercle de a à b. */
export function grandCercle(a: LatLon, b: LatLon, n = 100): LatLon[] {
  const A = toVec(a), B = toVec(b);
  const w = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  if (w < 1e-12) return [a, b];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, k1 = Math.sin((1 - t) * w) / Math.sin(w), k2 = Math.sin(t * w) / Math.sin(w);
    return toLatLon([k1 * A[0] + k2 * B[0], k1 * A[1] + k2 * B[1], k1 * A[2] + k2 * B[2]]);
  });
}

export type Projection = "equirect" | "mercator";
/** Limite de latitude de la carte de Mercator (les pôles sont à l'infini). */
export const MERCATOR_MAX = 80;
/** Projection en coordonnées « carte » (x = longitude en degrés, y en degrés équivalents, vers le haut). */
export function projeter(p: LatLon, proj: Projection): { x: number; y: number } {
  if (proj === "equirect") return { x: p.lon, y: p.lat };
  const f = degToRad(Math.max(-89.9, Math.min(89.9, p.lat)));
  return { x: p.lon, y: radToDeg(Math.log(Math.tan(Math.PI / 4 + f / 2))) };
}
export function deprojeter(q: { x: number; y: number }, proj: Projection): LatLon {
  if (proj === "equirect") return { lat: q.y, lon: q.x };
  return { lat: radToDeg(2 * Math.atan(Math.exp(degToRad(q.y))) - Math.PI / 2), lon: q.x };
}

/** Longueur réelle (km) du trajet tracé en ligne droite sur la carte entre a et b. */
export function longueurLigneCarte(a: LatLon, b: LatLon, proj: Projection, n = 400): number {
  const A = projeter(a, proj), B = projeter(b, proj);
  let L = 0, prev = a;
  for (let i = 1; i <= n; i++) {
    const p = deprojeter({ x: A.x + ((B.x - A.x) * i) / n, y: A.y + ((B.y - A.y) * i) / n }, proj);
    L += haversine(prev, p); prev = p;
  }
  return L;
}

/** Loi des sinus : base c et angles α (en A) et β (en B) → γ et côtés a = BC, b = AC. */
export function loiDesSinus(c: number, alphaDeg: number, betaDeg: number): { gamma: number; a: number; b: number } {
  const gamma = 180 - alphaDeg - betaDeg;
  const k = c / Math.sin(degToRad(gamma));
  return { gamma, a: k * Math.sin(degToRad(alphaDeg)), b: k * Math.sin(degToRad(betaDeg)) };
}

/**
 * Chaîne de n triangles : chacun partage un côté connu s avec le précédent ; on mesure l'angle a opposé
 * au nouveau côté et l'angle b opposé au côté connu : nouveau côté = s·sin a / sin b.
 * `bruit()` renvoie l'erreur de mesure (en degrés) ajoutée à chaque angle.
 */
export function chaine(base: number, n: number, bruit: () => number, angle = 60): number {
  let s = base;
  for (let k = 0; k < n; k++) s = (s * Math.sin(degToRad(angle + bruit()))) / Math.sin(degToRad(angle + bruit()));
  return s;
}

/** Erreur relative typique (1 écart-type) sur le côté final d'une chaîne de n triangles équilatéraux,
 *  angles mesurés avec un écart-type σ (degrés) : d(ln s) = cot a·da − cot b·db, d'où σ_rel = σ·√(2n/3). */
export const erreurChaine = (n: number, sigmaDeg: number) => degToRad(sigmaDeg) * Math.sqrt((2 * n) / 3);

export interface Ville extends LatLon { nom: string }
export const VILLES: Ville[] = [
  { nom: "Paris", lat: 48.8566, lon: 2.3522 },
  { nom: "New York", lat: 40.7128, lon: -74.006 },
  { nom: "Tokyo", lat: 35.6762, lon: 139.6503 },
  { nom: "Los Angeles", lat: 34.0522, lon: -118.2437 },
  { nom: "Rio de Janeiro", lat: -22.9068, lon: -43.1729 },
  { nom: "Le Cap", lat: -33.9249, lon: 18.4241 },
  { nom: "Sydney", lat: -33.8688, lon: 151.2093 },
  { nom: "Pointe-à-Pitre", lat: 16.2411, lon: -61.5331 },
  { nom: "Saint-Denis (La Réunion)", lat: -20.8823, lon: 55.4504 },
  { nom: "Nouméa", lat: -22.2758, lon: 166.458 },
  { nom: "Alexandrie", lat: 31.2001, lon: 29.9187 },
  { nom: "Assouan (Syène)", lat: 24.0889, lon: 32.8998 },
];

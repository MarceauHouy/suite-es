import { describe, it, expect } from "vitest";
import { EARTH_RADIUS_KM } from "../../core/constants";
import { createRng } from "../../core/math";
import {
  circonference, rayon, angleGnomon, horizon, horizonExact, haversine, grandCercle, projeter, deprojeter,
  longueurLigneCarte, loiDesSinus, chaine, erreurChaine, STADES, VILLES,
} from "./model";

const ville = (nom: string) => VILLES.find((v) => v.nom === nom)!;

describe("Ératosthène", () => {
  it("5 000 stades de 157,5 m et α = 7,2° → C = 39 375 km ; 185 m → 46 250 km", () => {
    expect(circonference((5000 * STADES.egyptien) / 1000, 7.2)).toBeCloseTo(39_375, 6);
    expect(circonference((5000 * STADES.attique) / 1000, 7.2)).toBeCloseTo(46_250, 6);
    expect(rayon(39_375)).toBeCloseTo(6266.7, 1);
  });

  it("rayon de référence R = 6 371 km ↔ C ≈ 40 030 km", () => {
    expect(EARTH_RADIUS_KM).toBe(6371);
    expect(2 * Math.PI * EARTH_RADIUS_KM).toBeCloseTo(40_030, -1);
  });

  it("gnomon : ombre / hauteur = tan α", () => {
    expect(angleGnomon(1, 1)).toBeCloseTo(45, 12);
    expect(angleGnomon(1, Math.tan((7.2 * Math.PI) / 180))).toBeCloseTo(7.2, 12);
  });
});

describe("horizon", () => {
  it("œil à 1,7 m : d = √(2Rh) ≈ 4,65 km", () => {
    expect(horizon(EARTH_RADIUS_KM * 1000, 1.7) / 1000).toBeCloseTo(4.65, 2);
  });
  it("la formule exacte ne diffère qu'en altitude (Everest : < 0,1 %)", () => {
    const R = EARTH_RADIUS_KM * 1000;
    expect(horizonExact(R, 1.7) / horizon(R, 1.7)).toBeCloseTo(1, 6);
    expect(horizonExact(R, 8849) / horizon(R, 8849) - 1).toBeLessThan(1e-3);
  });
});

describe("distances sur la sphère", () => {
  it("Paris – New York ≈ 5 837 km (± 10)", () => {
    expect(Math.abs(haversine(ville("Paris"), ville("New York")) - 5837)).toBeLessThan(10);
  });
  it("un quart de méridien = πR/2 ≈ 10 008 km ; Paris – Tokyo ≈ 9 710 km", () => {
    expect(haversine({ lat: 0, lon: 0 }, { lat: 90, lon: 0 })).toBeCloseTo((Math.PI * EARTH_RADIUS_KM) / 2, 6);
    expect(Math.abs(haversine(ville("Paris"), ville("Tokyo")) - 9710)).toBeLessThan(20);
  });
  it("le grand cercle passe par ses extrémités ; sa longueur égale la distance orthodromique", () => {
    const a = ville("Paris"), b = ville("New York"), pts = grandCercle(a, b, 200);
    expect(pts[0].lat).toBeCloseTo(a.lat, 9);
    expect(pts[200].lon).toBeCloseTo(b.lon, 9);
    let L = 0; for (let i = 1; i < pts.length; i++) L += haversine(pts[i - 1], pts[i]);
    expect(L).toBeCloseTo(haversine(a, b), 3);
    // le plus court chemin Paris – New York passe plus au nord que les deux villes
    expect(Math.max(...pts.map((p) => p.lat))).toBeGreaterThan(51);
  });
  it("une ligne droite sur la carte est plus longue que le grand cercle", () => {
    const a = ville("Paris"), b = ville("Tokyo"), d = haversine(a, b);
    expect(longueurLigneCarte(a, b, "equirect")).toBeGreaterThan(d);
    expect(longueurLigneCarte(a, b, "mercator")).toBeGreaterThan(d);
  });
  it("projection de Mercator : aller-retour exact", () => {
    for (const lat of [-70, -10, 0, 45, 79]) expect(deprojeter(projeter({ lat, lon: 10 }, "mercator"), "mercator").lat).toBeCloseTo(lat, 9);
  });
});

describe("triangulation", () => {
  it("loi des sinus : a / sin α = b / sin β = c / sin γ", () => {
    const t = loiDesSinus(1000, 50, 70);
    expect(t.gamma).toBeCloseTo(60, 12);
    const k = 1000 / Math.sin((60 * Math.PI) / 180);
    expect(t.a / Math.sin((50 * Math.PI) / 180)).toBeCloseTo(k, 9);
    expect(t.b / Math.sin((70 * Math.PI) / 180)).toBeCloseTo(k, 9);
    expect(loiDesSinus(10, 60, 60).a).toBeCloseTo(10, 12); // équilatéral
  });
  it("chaîne de triangles : sans erreur de mesure, le côté est conservé ; l'erreur croît avec le nombre de triangles", () => {
    expect(chaine(10, 50, () => 0)).toBeCloseTo(10, 12);
    const rng = createRng(1);
    const sigma = 2 / 3600; // 2″
    const dispersion = (n: number) => {
      const v = Array.from({ length: 400 }, () => chaine(1, n, () => rng.normal(0, sigma)));
      const m = v.reduce((s, x) => s + x, 0) / v.length;
      return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1));
    };
    expect(dispersion(100)).toBeGreaterThan(dispersion(10));
    // la simulation confirme la formule σ·√(2n/3) (à 15 % près avec 400 tirages)
    expect(dispersion(100) / erreurChaine(100, sigma)).toBeGreaterThan(0.85);
    expect(dispersion(100) / erreurChaine(100, sigma)).toBeLessThan(1.15);
  });
});

import { describe, it, expect } from "vitest";
import { lirePlanetes, flux, fluxPlanete, luminosite, seff, zoneFlux, zoneDistance, dansLaZone, SYSTEME_SOLAIRE } from "./model";
import { TOTAL_ARCHIVE, TOTAL_PAR_METHODE } from "./data/planetes";

const planetes = lirePlanetes();
const terre = SYSTEME_SOLAIRE.find((p) => p.nom === "Terre")!;
const trouve = (nom: string) => planetes.find((p) => p.nom === nom)!;

describe("flux et zone d'habitabilité", () => {
  it("Terre : 1 ua, 1 L☉ → S = 1, dans la zone", () => {
    expect(fluxPlanete(terre)).toBe(1);
    expect(dansLaZone(terre)).toBe(true);
  });
  it("flux à 2 ua = 0,25 ; loi en 1/a²", () => {
    expect(flux(1, 2)).toBe(0.25);
    expect(flux(4, 2)).toBe(1);
  });
  it("Kopparapu 2014, Soleil : effet de serre emballé 1,107 → 0,95 ua ; effet de serre maximal 0,356 → 1,68 ua", () => {
    expect(seff("effetSerreEmballe", 5780)).toBe(1.107);
    expect(seff("effetSerreMaximal", 5780)).toBe(0.356);
    const z = zoneDistance(1, 5780);
    expect(z.interne).toBeCloseTo(0.95, 2);
    expect(z.externe).toBeCloseTo(1.676, 3);
  });
  it("bornes ordonnées sur tout le domaine 2 600 – 7 200 K, plus rapprochées en flux pour les étoiles froides", () => {
    for (let t = 2600; t <= 7200; t += 100) {
      expect(seff("venusRecente", t)).toBeGreaterThan(seff("effetSerreEmballe", t));
      expect(seff("effetSerreEmballe", t)).toBeGreaterThan(seff("effetSerreMaximal", t));
      expect(seff("effetSerreMaximal", t)).toBeGreaterThan(seff("marsPrimitive", t));
    }
    expect(seff("effetSerreEmballe", 3000)).toBeLessThan(seff("effetSerreEmballe", 6000));
  });
  it("hors domaine : valeur à la borne ; sans T_eff : Kasting (0,95 – 1,37 ua)", () => {
    expect(zoneFlux(2566)).toEqual({ interne: seff("effetSerreEmballe", 2600), externe: seff("effetSerreMaximal", 2600), source: "borne" });
    expect(zoneFlux(10_000).source).toBe("borne");
    const z = zoneFlux(null);
    expect(z.source).toBe("kasting");
    expect(Math.sqrt(1 / z.interne)).toBeCloseTo(0.95, 12);
    expect(Math.sqrt(1 / z.externe)).toBeCloseTo(1.37, 12);
  });
  it("Mars dans la zone (prudente), Vénus hors zone", () => {
    expect(dansLaZone(SYSTEME_SOLAIRE.find((p) => p.nom === "Mars")!)).toBe(true);
    expect(dansLaZone(SYSTEME_SOLAIRE.find((p) => p.nom === "Vénus")!)).toBe(false);
  });
  it("luminosité de secours par Stefan-Boltzmann", () => {
    expect(luminosite({ logL: null, rayonEtoile: 1, teff: 5772 })).toBe(1);
    expect(luminosite({ logL: null, rayonEtoile: 2, teff: 5772 })).toBe(4);
  });
});

describe("extrait de la NASA Exoplanet Archive", () => {
  it("1 344 lignes, 15 colonnes, au plus 1 500", () => {
    expect(planetes.length).toBe(1344);
    expect(planetes.length).toBeLessThanOrEqual(1500);
    expect(Object.values(TOTAL_PAR_METHODE).reduce((s, n) => s + n, 0)).toBe(TOTAL_ARCHIVE);
  });
  it("valeurs de planètes connues", () => {
    const e = trouve("TRAPPIST-1 e");
    expect(e.methode).toBe("Transit");
    expect(e.periode).toBeCloseTo(6.101, 3);
    expect(dansLaZone(e)).toBe(true);
    const p = trouve("Proxima Cen b");
    expect(p.rayonCalcule).toBe(true); // pas de transit : rayon non mesuré
    expect(p.origineMasse).toBe("s");
    expect(trouve("51 Peg b").annee).toBe(1995);
  });
  it("proportions des méthodes conservées à quelques points près", () => {
    const part = (m: string) => planetes.filter((p) => p.methode === m).length / planetes.length;
    expect(Math.abs(part("Transit") - TOTAL_PAR_METHODE.Transit / TOTAL_ARCHIVE)).toBeLessThan(0.03);
    expect(Math.abs(part("Radial Velocity") - TOTAL_PAR_METHODE["Radial Velocity"] / TOTAL_ARCHIVE)).toBeLessThan(0.03);
  });
});

import { describe, it, expect } from "vitest";
import { SOLAR_CONSTANT as S } from "../../core/constants";
import {
  declinaison, facteurDistance, hauteur, puissance, demiJour, dureeJour, moyenneJour, qJour, moyenneGlobale,
  moyennePeriode, dateDuJour, JOURS, OBLIQUITE,
} from "./model";

describe("ensoleillement au sommet de l'atmosphère", () => {
  it("équateur, équinoxe, midi solaire : Soleil au zénith et P = S", () => {
    expect(hauteur(0, 0, 12)).toBeCloseTo(90, 9);
    expect(puissance(S, hauteur(0, 0, 12))).toBeCloseTo(S, 9);
  });

  it("P = S·sin h, nulle la nuit", () => {
    expect(puissance(S, 30)).toBeCloseTo(S / 2, 9);
    expect(puissance(S, -10)).toBe(0);
    expect(puissance(S, hauteur(0, 0, 0))).toBe(0); // minuit
  });

  it("hauteur à midi = 90° − φ + δ (Paris au solstice d'été ≈ 64,6°)", () => {
    expect(hauteur(48.85, 23.44, 12)).toBeCloseTo(90 - 48.85 + 23.44, 9);
  });

  it("moyenne journalière à l'équateur à l'équinoxe = S/π ≈ 433 W·m⁻²", () => {
    expect(moyenneJour(S, 0, 0)).toBeCloseTo(S / Math.PI, 9);
    expect(S / Math.PI).toBeCloseTo(433.2, 1);
  });

  it("nuit polaire : Q = 0 au pôle Nord au solstice de décembre ; jour polaire au solstice de juin", () => {
    expect(qJour(S, 90, JOURS.solsticeDec, false)).toBe(0);
    expect(dureeJour(90, declinaison(JOURS.solsticeDec))).toBe(0);
    expect(dureeJour(90, declinaison(JOURS.solsticeJuin))).toBe(24);
    // au pôle en juin, le Soleil reste à la hauteur δ toute la journée : Q = S·f·sin δ
    expect(moyenneJour(S, 90, 23.44)).toBeCloseTo(S * Math.sin((23.44 * Math.PI) / 180), 6);
  });

  it("durée du jour : 12 h partout aux équinoxes, h₀ = π/2", () => {
    for (const lat of [-60, 0, 48.85, 66]) {
      expect(demiJour(lat, 0)).toBeCloseTo(Math.PI / 2, 12);
      expect(dureeJour(lat, 0)).toBeCloseTo(12, 9);
    }
  });

  it("déclinaison : ≈ +23,44° le 21 juin, ≈ −23,44° le 21 décembre, ≈ 0 aux équinoxes", () => {
    expect(declinaison(JOURS.solsticeJuin)).toBeCloseTo(OBLIQUITE, 0);
    expect(Math.abs(declinaison(JOURS.solsticeJuin) - OBLIQUITE)).toBeLessThan(0.1);
    expect(Math.abs(declinaison(JOURS.solsticeDec) + OBLIQUITE)).toBeLessThan(0.1);
    // près des équinoxes δ varie de ≈ 0,4° par jour et la date exacte change selon l'année : tolérance ≈ 2 jours
    expect(Math.abs(declinaison(JOURS.equinoxeMars))).toBeLessThan(1);
    expect(Math.abs(declinaison(JOURS.equinoxeSept))).toBeLessThan(1);
  });

  it("facteur de distance : maximum début janvier (≈ 1,034), minimum début juillet (≈ 0,967)", () => {
    expect(facteurDistance(3)).toBeCloseTo(1.034, 2);
    expect(facteurDistance(185)).toBeCloseTo(0.967, 2);
  });

  it("moyenne annuelle sur toute la Terre, pondérée par cos φ ≈ S/4 (±1 %)", () => {
    const m = moyenneGlobale(S, false, 1);
    expect(Math.abs(m / (S / 4) - 1)).toBeLessThan(0.01);
  });

  it("moyenne sur une période et passage du 31 décembre au 1er janvier", () => {
    expect(moyennePeriode(S, 0, 100, 100, false)).toBeCloseTo(qJour(S, 0, 100, false), 12);
    const hiver = moyennePeriode(S, 48.85, 335, 59, false); // déc. → févr.
    const ete = moyennePeriode(S, 48.85, 152, 243, false); // juin → août
    expect(ete).toBeGreaterThan(3 * hiver);
  });

  it("dates : jour 172 = 21 juin, jour 1 = 1er janv.", () => {
    expect(dateDuJour(JOURS.solsticeJuin)).toBe("21 juin");
    expect(dateDuJour(1)).toBe("1er janv.");
    expect(dateDuJour(365)).toBe("31 déc.");
  });
});

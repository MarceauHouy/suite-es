import { describe, it, expect } from "vitest";
import {
  synodique, T_SYN, T_SID, T_AN, elongation, fractionEclairee, nomPhase, horairesLune, positions, venus, venusApparent,
  T_SYN_VENUS, partieEclairee,
} from "./model";

describe("lunaisons", () => {
  it("1/T_syn = 1/T_sid − 1/T_an : 27,3217 j et 365,256 j donnent 29,53 j", () => {
    expect(synodique(27.3217, 365.256)).toBeCloseTo(29.53, 2);
    expect(T_SYN).toBeCloseTo(29.5306, 3); // valeur de référence 29,530 589 j
    expect(T_SYN).toBeGreaterThan(T_SID);
  });

  it("fraction éclairée k = (1 − cos θ)/2", () => {
    expect(fractionEclairee(0)).toBeCloseTo(0, 12);
    expect(fractionEclairee(Math.PI / 2)).toBeCloseTo(0.5, 12);
    expect(fractionEclairee(Math.PI)).toBeCloseTo(1, 12);
    expect(fractionEclairee(elongation(T_SYN / 2))).toBeCloseTo(1, 12);
  });

  it("nom de la phase selon l'âge", () => {
    expect(nomPhase(0)).toBe("nouvelle lune");
    expect(nomPhase(3)).toBe("premier croissant");
    expect(nomPhase(T_SYN / 4)).toBe("premier quartier");
    expect(nomPhase(11)).toBe("gibbeuse croissante");
    expect(nomPhase(T_SYN / 2)).toBe("pleine lune");
    expect(nomPhase(18.5)).toBe("gibbeuse décroissante");
    expect(nomPhase((3 * T_SYN) / 4)).toBe("dernier quartier");
    expect(nomPhase(26)).toBe("dernier croissant");
    expect(nomPhase(T_SYN - 0.3)).toBe("nouvelle lune");
    expect(nomPhase(T_SYN + 3)).toBe("premier croissant"); // lunaison suivante
  });

  it("horaires : la pleine lune se lève vers 18 h et culmine à minuit ; le premier quartier culmine vers 18 h", () => {
    const pl = horairesLune(T_SYN / 2);
    expect(pl.meridien).toBeCloseTo(0, 9);
    expect(pl.lever).toBeCloseTo(18, 9);
    expect(horairesLune(T_SYN / 4).meridien).toBeCloseTo(18, 9);
  });

  it("vue de dessus : Lune entre la Terre et le Soleil à la nouvelle lune, à l'opposé à la pleine lune", () => {
    const nl = positions(0, "geo", 100, 10), pl = positions(T_SYN / 2, "geo", 100, 10);
    const dir = (p: { x: number; y: number }) => Math.atan2(p.y, p.x);
    expect(Math.cos(dir(nl.lune) - dir(nl.soleil))).toBeCloseTo(1, 9);
    expect(Math.cos(dir(pl.lune) - dir(pl.soleil))).toBeCloseTo(-1, 6);
    // après un mois sidéral, la Lune a la même direction par rapport aux étoiles, mais ce n'est pas encore la nouvelle lune
    expect(Math.cos(positions(T_SID, "geo", 100, 10).lambdaLune - nl.lambdaLune)).toBeCloseTo(1, 9);
    expect(nomPhase(T_SID)).not.toBe("nouvelle lune");
  });

  it("la partie éclairée est à droite (Lune croissante) puis à gauche (décroissante)", () => {
    expect(partieEclairee(Math.PI / 2, 10)).toContain("A10 10 0 0 1 0 10");
    expect(partieEclairee((3 * Math.PI) / 2, 10)).toContain("A10 10 0 0 0 0 10");
  });

  it("Vénus (Copernic) : pleine près de la conjonction supérieure, nouvelle à la conjonction inférieure ; période synodique ≈ 584 j", () => {
    expect(T_SYN_VENUS).toBeCloseTo(583.9, 0);
    expect(venus(0, "copernic").k).toBeCloseTo(0, 6);
    expect(venus(T_SYN_VENUS / 2, "copernic").k).toBeCloseTo(1, 6);
    // diamètre apparent ≈ 60″ à la conjonction inférieure, ≈ 10″ à la supérieure
    expect(venusApparent(0).diam).toBeGreaterThan(55);
    expect(venusApparent(T_SYN_VENUS / 2).diam).toBeLessThan(11);
  });

  it("Vénus (Ptolémée) : jamais plus qu'à moitié éclairée — les phases gibbeuses vues par Galilée sont impossibles", () => {
    let kMax = 0;
    for (let t = 0; t < T_SYN_VENUS; t += 1) kMax = Math.max(kMax, venus(t, "ptolemee").k);
    expect(kMax).toBeLessThan(0.5);
    // les deux modèles placent Vénus dans la même direction du ciel
    for (const t of [50, 200, 400]) expect(venus(t, "ptolemee").elong).toBeCloseTo(venus(t, "copernic").elong, 9);
    expect(T_AN).toBeCloseTo(365.256, 3);
  });
});

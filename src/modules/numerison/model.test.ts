import { describe, it, expect } from "vitest";
import {
  partials, evalPartials, levels, quantStep, quantize, levelValues, nyquist, isWellSampled, apparentFrequency,
  foldedSigned, sampleAndHold, rawBitrate, rawSizeBits, sizeUnits, compressionRatio, songsFitting, CD_BITRATE, FORMATS, AMPLITUDE,
} from "./model";

describe("débit et taille non compressés", () => {
  it("CD : 44 100 Hz × 16 bits × 2 voies = 1 411 200 bit/s", () => {
    expect(rawBitrate(44_100, 16, 2)).toBe(1_411_200);
    expect(CD_BITRATE).toBe(1_411_200);
  });
  it("1 min de CD ≈ 10,58 Mo (ko = 1 000 o, Kio = 1 024 o)", () => {
    const s = sizeUnits(rawSizeBits(44_100, 16, 2, 60));
    expect(s.bits).toBe(84_672_000);
    expect(s.o).toBe(10_584_000);
    expect(s.ko).toBeCloseTo(10_584, 6);
    expect(s.Mo).toBeCloseTo(10.58, 2);
    expect(s.Kio).toBeCloseTo(10_584_000 / 1024, 6);
    expect(s.Mio).toBeCloseTo(10.094, 3);
  });
});

describe("quantification", () => {
  it("2⁸ = 256 niveaux, pas = 2/2ⁿ", () => {
    expect(levels(8)).toBe(256);
    expect(levels(16)).toBe(65_536);
    expect(quantStep(1)).toBe(1);
    expect(levelValues(2)).toEqual([-0.75, -0.25, 0.25, 0.75]);
  });
  it("erreur de quantification bornée par ½ pas", () => {
    for (const n of [1, 2, 3, 8, 16]) {
      const q = quantStep(n);
      for (let i = 0; i <= 2000; i++) {
        const x = -1 + i / 1000;
        expect(Math.abs(quantize(x, n) - x)).toBeLessThanOrEqual(q / 2 + 1e-12);
      }
    }
  });
  it("valeurs hors pleine échelle écrêtées au niveau extrême", () => {
    expect(quantize(1.5, 2)).toBe(0.75);
    expect(quantize(-3, 2)).toBe(-0.75);
  });
});

describe("repliement", () => {
  it("5 kHz échantillonné à 8 kHz apparaît à 3 kHz", () => {
    expect(apparentFrequency(5000, 8000)).toBe(3000);
    expect(isWellSampled(5000, 8000)).toBe(false);
    expect(nyquist(8000)).toBe(4000);
  });
  it("pas de repliement sous fe/2 ; |f − k·fe| au-delà", () => {
    expect(apparentFrequency(1000, 8000)).toBe(1000);
    expect(apparentFrequency(9000, 8000)).toBe(1000);
    expect(apparentFrequency(15_000, 8000)).toBe(1000);
    expect(isWellSampled(20_000, 44_100)).toBe(true);
  });
  it("la sinusoïde repliée passe par les mêmes échantillons", () => {
    const f = 5000, fe = 8000, fa = foldedSigned(f, fe);
    for (let k = 0; k < 20; k++) expect(Math.sin(2 * Math.PI * fa * k / fe)).toBeCloseTo(Math.sin(2 * Math.PI * f * k / fe), 9);
  });
});

describe("signal synthétique", () => {
  it("le son composé ne dépasse pas l'amplitude et omet les harmoniques inaudibles", () => {
    expect(partials("compose", 440).map((p) => p.f)).toEqual([440, 880, 1320]);
    expect(partials("compose", 8000).map((p) => p.f)).toEqual([8000, 16_000]);
    const ps = partials("compose", 100);
    expect(ps.reduce((s, p) => s + p.a, 0)).toBeCloseTo(AMPLITUDE, 12);
    expect(evalPartials(ps, 0)).toBe(0);
  });
});

describe("maintien d'ordre zéro", () => {
  it("chaque échantillon quantifié est tenu jusqu'au suivant", () => {
    const out = sampleAndHold((t) => t * 1000 - 1, 1000, 16, 4000, 8); // rampe, 4 sorties par échantillon
    expect(Array.from(out.slice(0, 4)).every((v) => v === out[0])).toBe(true);
    expect(out[4]).not.toBe(out[0]);
    expect(out[0]).toBeCloseTo(-1, 4);
    expect(out[4]).toBeCloseTo(0, 4);
  });
});

describe("compression", () => {
  it("MP3 128 kbit/s par rapport au CD ≈ 9,07 % (≈ 1/11)", () => {
    const r = compressionRatio(128_000, CD_BITRATE);
    expect(r).toBeCloseTo(0.0907, 4);
    expect(1 / r).toBeCloseTo(11.03, 2);
  });
  it("FLAC donné à 55 % du CD (ordre de grandeur 50–60 %)", () => {
    const flac = FORMATS.find((f) => f.nom === "FLAC")!;
    expect(compressionRatio(flac.debit, CD_BITRATE)).toBeCloseTo(0.55, 12);
  });
  it("morceaux de 3 min dans 1 Go", () => {
    expect(songsFitting(1e9, CD_BITRATE, 180)).toBe(31);
    expect(songsFitting(1e9, 128_000, 180)).toBe(347);
    expect(songsFitting(1e9, 320_000, 180)).toBe(138);
  });
});

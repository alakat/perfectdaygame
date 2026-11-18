// DEC-046: fórmula Elo (función pura). Parte unitaria de TC-370.
import { describe, expect, it } from "vitest";
import { ELO_INITIAL, ELO_K, clampLimit, eloDelta, eloExpected, formatEloDelta } from "./ranking";

describe("DEC-046 fórmula Elo", () => {
  it("TC-370 [fórmula] entre iguales la victoria vale +16/−16 y el empate no mueve nada", () => {
    expect(eloExpected(ELO_INITIAL, ELO_INITIAL)).toBe(0.5);
    expect(eloDelta(1000, 1000, 1)).toEqual({ a: 16, b: -16 });
    expect(eloDelta(1000, 1000, 0)).toEqual({ a: -16, b: 16 });
    expect(eloDelta(1000, 1000, 0.5)).toEqual({ a: 0, b: 0 });
  });

  it("TC-370 [fórmula] ganar al favorito da más puntos que ganar al débil, y el empate reparte según Elo", () => {
    expect(eloExpected(1400, 1000)).toBeCloseTo(0.909, 3);
    expect(eloDelta(1000, 1400, 1)).toEqual({ a: 29, b: -29 });
    expect(eloDelta(1400, 1000, 1)).toEqual({ a: 3, b: -3 });
    // Empate: el de menor puntuación gana lo que pierde el favorito.
    expect(eloDelta(1000, 1400, 0.5)).toEqual({ a: 13, b: -13 });
  });

  it("TC-370 [fórmula] es de suma cero y nunca supera K", () => {
    for (const [a, b] of [
      [1000, 1000],
      [800, 2400],
      [1516, 984],
      [1001, 1000],
    ] as const) {
      for (const s of [0, 0.5, 1] as const) {
        const d = eloDelta(a, b, s);
        expect(d.a + d.b).toBe(0);
        expect(Math.abs(d.a)).toBeLessThanOrEqual(ELO_K);
      }
    }
  });

  it("formatea la variación con signo y acota los límites de las rutas", () => {
    expect([formatEloDelta(16), formatEloDelta(-12), formatEloDelta(0)]).toEqual([
      "+16",
      "−12",
      "0",
    ]);
    expect(clampLimit(undefined, 20, 50)).toBe(20);
    expect(clampLimit("abc", 20, 50)).toBe(20);
    expect(clampLimit("0", 20, 50)).toBe(20);
    expect(clampLimit("-3", 20, 50)).toBe(20);
    expect(clampLimit("7", 20, 50)).toBe(7);
    expect(clampLimit("999", 20, 50)).toBe(50);
  });
});

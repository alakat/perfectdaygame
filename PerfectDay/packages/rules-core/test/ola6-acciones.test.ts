/**
 * Ola 6, A-13: el núcleo dice en qué se diferencian Esperar y Terminar (UT con las que acaba la activación) y qué da
 * «¡A por ellos!» (probabilidad del próximo intento, premio y coste si falla). La interfaz solo lo pinta (DEC-079).
 * TC-1402.
 */
import { describe, expect, it } from "vitest";
import { actionCost, activationEndUt, chargeOdds } from "../src";
import { CATALOG } from "./fixtures/catalog";
import { act, adv, first, setup, withRolls } from "./helpers";

function escena() {
  const { state } = setup(
    [{ unitId: "unit.soldier", pos: [0, 0] }],
    [{ unitId: "unit.soldier", pos: [9, 9], attrs: { INI: 0 } }],
  );
  return adv(state).state;
}

describe("TC-1402 Esperar, Terminar y «¡A por ellos!» desde el núcleo", () => {
  it("TC-1402 sin haber hecho nada, Esperar y Terminar cuestan lo mismo y es lo que aplica el motor", () => {
    const s = escena();
    const u = s.units.A1;
    if (!u) throw new Error("sin A1");
    const espera = actionCost(s, CATALOG, u, "wait");
    expect(activationEndUt(s, CATALOG, "A1", "esperar")).toBe(espera);
    expect(activationEndUt(s, CATALOG, "A1", "terminar")).toBe(espera);
    const r = act(s, { type: "Wait", unitId: "A1" });
    expect(first(r.events, "ActivationEnded").turnTime).toBe(espera);
    const t = act(s, { type: "EndActivation", unitId: "A1" });
    expect(first(t.events, "ActivationEnded").turnTime).toBe(espera);
  });

  it("TC-1402 tras mover, Terminar no suma nada y Esperar suma su coste; coincide con el motor", () => {
    const s = act(escena(), { type: "Move", unitId: "A1", to: [2, 0] }).state;
    const gastado = s.active?.turnTime ?? 0;
    expect(gastado).toBeGreaterThan(0);
    const u = s.units.A1;
    if (!u) throw new Error("sin A1");
    const espera = actionCost(s, CATALOG, u, "wait");
    expect(activationEndUt(s, CATALOG, "A1", "terminar")).toBe(gastado);
    expect(activationEndUt(s, CATALOG, "A1", "esperar")).toBe(gastado + espera);
    expect(
      first(act(s, { type: "EndActivation", unitId: "A1" }).events, "ActivationEnded").turnTime,
    ).toBe(gastado);
    expect(first(act(s, { type: "Wait", unitId: "A1" }).events, "ActivationEnded").turnTime).toBe(
      gastado + espera,
    );
  });

  it("TC-1402 «¡A por ellos!»: probabilidad del intento, premio de un paso y UT si falla, como el motor", () => {
    let s = escena();
    const o1 = chargeOdds(s, CATALOG, "A1");
    expect(o1).toMatchObject({ intento: 1, maxIntentos: 3, pasos: 1 });
    expect(o1?.probabilidad).toBeCloseTo(0.45, 12);
    const r = act(withRolls(s, [0.01]), { type: "Charge", unitId: "A1" });
    expect(first(r.events, "ChargeAttempted").probability).toBeCloseTo(o1?.probabilidad ?? 0, 12);
    s = r.state;
    const o2 = chargeOdds(s, CATALOG, "A1");
    expect(o2?.intento).toBe(2);
    expect(o2?.probabilidad).toBeCloseTo(0.2025, 12);
    // Si falla, la activación acaba con las UT que dice la previsión.
    const f = act(withRolls(s, [0.99]), { type: "Charge", unitId: "A1" });
    expect(first(f.events, "ActivationEnded").turnTime).toBe(o2?.utSiFalla);
  });

  it("TC-1402 [error] sin intentos o sin activación no hay previsión", () => {
    let s = withRolls(escena(), [0.01, 0.01, 0.01]);
    for (let i = 0; i < 3; i++) s = act(s, { type: "Charge", unitId: "A1" }).state;
    expect(chargeOdds(s, CATALOG, "A1")).toBeNull();
    expect(chargeOdds(s, CATALOG, "B1")).toBeNull();
    expect(activationEndUt(s, CATALOG, "B1", "esperar")).toBeNull();
  });
});

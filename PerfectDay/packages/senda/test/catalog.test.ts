/** TC-540 (HU-044, feliz): prueba de concepto del catálogo derivado (ESP-009 §4.4, DEC-057). */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  playBattle,
  runCatalog,
  validateRunCatalog,
  type RunState,
  type SendaCtx,
} from "../src";
import { newRun, toBattle } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

/** Arma que u1 no lleva de serie y le da algo nuevo: la de mayor alcance sin preparación (golpe inmediato). */
function armaNueva(c: SendaCtx, unitId: string): string {
  const propias = new Set(c.catalog.units[unitId]?.actions ?? []);
  const [id] = Object.values(c.catalog.weapons)
    .filter((w) => !propias.has(w.id) && w.preparationUt === 0)
    .sort((a, b) => b.reach.max - a.reach.max || a.id.localeCompare(b.id))
    .map((w) => w.id);
  if (!id) throw new Error("sin arma nueva");
  return id;
}

/** La senda en fase de batalla con u1 enseñada (el arma se añade a mano: el efecto `ensenanza` es la tarea 2). */
function conArma(seed: number, arma: string): RunState {
  const run = toBattle(ctx, newRun(ctx, seed));
  return {
    ...run,
    compania: run.compania.map((u) =>
      u.key === "u1" ? { ...u, ensenanzas: [{ tipo: "arma", id: arma }] } : u,
    ),
  };
}

describe("TC-540 catálogo derivado: prueba de concepto", () => {
  it("TC-540 la variante unit.senda_u1 lleva el arma nueva y el derivado pasa la validación", () => {
    const base = newRun(ctx, 1);
    const arma = armaNueva(ctx, base.compania[0]?.unitId ?? "");
    const run = conArma(1, arma);
    const pend = run.pendiente;
    if (pend?.fase !== "batalla") throw new Error("sin batalla");
    const cat = runCatalog(ctx, run, pend.luz);
    const variante = cat.units["unit.senda_u1"];
    const propias = ctx.catalog.units[base.compania[0]?.unitId ?? ""]?.actions ?? [];
    expect(variante?.actions).toEqual([...propias, arma]);
    expect(validateRunCatalog(cat)).toEqual({ ok: true });
    // El catálogo base no cambia y la senda guarda el id base.
    expect(ctx.catalog.units["unit.senda_u1"]).toBeUndefined();
    expect(run.compania[0]?.unitId).toBe(base.compania[0]?.unitId);
    const setup = battleSetup(ctx, run);
    expect(setup.armies[0]?.units[0]?.unitId).toBe("unit.senda_u1");
    expect(stableHash(setup.catalog)).toBe(stableHash(cat));
    evidence("TC-540", "variante.json", { arma, variante, validacion: validateRunCatalog(cat) });
  });

  it("TC-540 un catálogo derivado roto no pasa la validación", () => {
    const run = conArma(1, "weapon.no_existe");
    const pend = run.pendiente;
    if (pend?.fase !== "batalla") throw new Error("sin batalla");
    const r = validateRunCatalog(runCatalog(ctx, run, pend.luz));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toContain("weapon.no_existe");
    // battleSetup no prepara una batalla con un catálogo derivado que no valida.
    expect(() => battleSetup(ctx, run)).toThrow(/catálogo derivado no válido/);
  });

  it("TC-540 la unidad enseñada usa el arma nueva en una batalla jugada con playBattle (20 semillas)", () => {
    const arma = armaNueva(ctx, newRun(ctx, 1).compania[0]?.unitId ?? "");
    const usos: { seed: number; usos: number; atascada: boolean }[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const run = conArma(seed, arma);
      const setup = battleSetup(ctx, run);
      const id = Object.entries(setup.unidades).find(([, k]) => k === "u1")?.[0];
      const b = playBattle(ctx, setup);
      expect(b.state.status === "ended" || b.atascada).toBe(true);
      const n = b.events.filter(
        (e) =>
          (e.type === "AttackResolved" ||
            e.type === "CounterAttackResolved" ||
            e.type === "PreparedAttackQueued") &&
          e.attackerId === id &&
          e.actionId === arma,
      ).length;
      usos.push({ seed, usos: n, atascada: b.atascada });
    }
    evidence("TC-540", "usos-del-arma.json", { arma, usos });
    expect(usos.some((u) => u.usos > 0)).toBe(true);
  }, 120_000);
});

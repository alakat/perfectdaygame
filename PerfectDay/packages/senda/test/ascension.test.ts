/** TC-547 (HU-046, feliz): las ascensiones como ajustes acumulativos de la configuración efectiva. */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { createRun, effectiveConfig, unitMaxPv, type RunState } from "../src";
import { fakeOutcome, resolve, toBattle } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const cfg = ctx.config;
const todas = cfg.desbloqueos.map((d) => d.id);

/** Valor de una ruta con puntos dentro de un objeto. */
const leer = (obj: unknown, ruta: string): number =>
  ruta.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], obj) as number;

function run(ascension: number, muertePermanente = true): RunState {
  const r = createRun(ctx, {
    seed: 3,
    companyId: "guardia",
    ascension,
    desbloqueos: todas,
    muertePermanente,
  });
  if (!r.ok) throw new Error(r.code);
  return r.run;
}

describe("TC-547 ascensiones", () => {
  it("TC-547 senda.json trae las ascensiones con niveles consecutivos desde 1 y rutas distintas a números de la configuración", () => {
    expect(cfg.ascensiones.length).toBeGreaterThan(0);
    expect(cfg.ascensiones.map((a) => a.nivel)).toEqual(cfg.ascensiones.map((_, i) => i + 1));
    const rutas = cfg.ascensiones.flatMap((a) => a.ajustes.map((x) => x.ruta));
    expect(new Set(rutas).size).toBe(rutas.length);
    for (const ruta of rutas) expect(Number.isFinite(leer(cfg, ruta)), ruta).toBe(true);
    // Las rutas a plantillas de rivales apuntan a plantillas que existen.
    for (const ruta of rutas.filter((r) => r.startsWith("rivales.plantillas."))) {
      expect(cfg.rivales.plantillas[Number(ruta.split(".")[2])], ruta).toBeDefined();
    }
    evidence("TC-547", "rutas.json", rutas);
  });

  it("TC-547 con la ascensión n se aplican los ajustes de los niveles 1 a n, y solo esos", () => {
    const out: Record<number, Record<string, number>> = {};
    for (let n = 0; n <= cfg.ascensiones.length; n++) {
      const eff = effectiveConfig(ctx, n);
      out[n] = {};
      for (const a of cfg.ascensiones) {
        for (const aj of a.ajustes) {
          const antes = leer(cfg, aj.ruta);
          const ahora = leer(eff, aj.ruta);
          const esperado =
            a.nivel > n
              ? antes
              : aj.op === "sumar"
                ? antes + aj.valor
                : aj.op === "multiplicar"
                  ? antes * aj.valor
                  : aj.valor;
          expect(ahora).toBeCloseTo(esperado, 9);
          (out[n] as Record<string, number>)[aj.ruta] = ahora;
        }
      }
    }
    expect(effectiveConfig(ctx, 0)).toBe(cfg);
    // La configuración base no cambia.
    expect(leer(cfg, "rivales.escaladoPorDia")).toBe(leer(ctx.config, "rivales.escaladoPorDia"));
    evidence("TC-547", "configuracion-efectiva.json", out);
  });

  // DEC-137: la ascensión 1 ya no adelanta el plazo; sube el escalado por día de los rivales.
  it("TC-547 la ascensión 1 sube rivales.escaladoPorDia y configHash sigue siendo el de la base", () => {
    const a1 = cfg.ascensiones
      .find((a) => a.nivel === 1)
      ?.ajustes.find((x) => x.ruta === "rivales.escaladoPorDia");
    if (!a1) throw new Error("la ascensión 1 no toca el escalado por día");
    const r0 = run(0);
    const r1 = run(1);
    expect(effectiveConfig(ctx, r0.ascension).rivales.escaladoPorDia).toBe(
      cfg.rivales.escaladoPorDia,
    );
    expect(effectiveConfig(ctx, r1.ascension).rivales.escaladoPorDia).toBeCloseTo(
      cfg.rivales.escaladoPorDia + a1.valor,
      9,
    );
    for (const n of [0, 1, 3, 5]) expect(run(n).configHash).toBe(stableHash(cfg));
  });

  it("TC-547 una caída con ascensión 3 (modo clásico) vuelve con el pvRetorno de la ascensión", () => {
    const eff = effectiveConfig(ctx, 3);
    const enBatalla = toBattle(ctx, run(3, false));
    const tras = resolve(
      ctx,
      enBatalla,
      fakeOutcome(ctx, enBatalla, { winner: "A", time: 40, dead: ["u1"] }),
    );
    const u1 = tras.compania.find((u) => u.key === "u1");
    const esperado = Math.max(1, Math.round(eff.caidas.pvRetorno * unitMaxPv(ctx, tras, "u1")));
    expect(u1?.pv).toBe(esperado);
  });
});

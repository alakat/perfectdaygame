/** TC-536 (feliz): duelo de luz con una configuración de prueba de afinidades muy grandes. REQ-075, ESP-009 §6. */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  DUELO_DIFERENCIA_MIN,
  POLITICAS,
  battleSetup,
  dueloDeLuz,
  lucesDe,
  runSenda,
  unitAffinity,
  type Politica,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, newRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
/**
 * Afinidades exageradas: la luz propia da +5 a ATQ, DEF y AM y la contraria los baja 5 (suelo 1). El rival de la
 * primera batalla es más caro que en los datos reales, para que la luz decida la batalla.
 */
const ctx: SendaCtx = withConfig(base, (c) => {
  const fuerte = (luz: string, delta: number) =>
    ["ATQ", "DEF", "AM"].map((attr) => ({ luz, attr, delta }));
  c.luz.reglas.diurna = [...fuerte("dia", 5), ...fuerte("noche", -5)];
  c.luz.reglas.nocturna = [...fuerte("noche", 5), ...fuerte("dia", -5)];
  c.rivales.presupuestoBase = 45;
});
const cauto = POLITICAS.cauto as Politica;

/**
 * Primera batalla de La Guardia lista para jugarse (fase "batalla"), contra un rival sin unidades diurnas, en la que la
 * luz decide: se gana de día y se pierde de noche (la busca entre semillas para no depender de los números de los
 * rivales de senda.json, ESP-012 §8.1).
 */
function batallaDeGuardia(): RunState {
  for (let seed = 1; seed <= 200; seed++) {
    let r = newRun(ctx, seed, "guardia");
    const parada = r.paradas
      ? Object.values(r.paradas).find((p) => p.acto === 1 && p.etapa === 1)
      : null;
    if (!parada) continue;
    r = act(ctx, r, { type: "elegirParada", paradaId: parada.id });
    const p = r.pendiente;
    if (p?.fase !== "despliegue") continue;
    const units = p.rival.asaltos.flatMap((a) => a.units);
    if (units.some((u) => unitAffinity(ctx, u.unitId).afinidad === "diurna")) continue;
    const lista = act(ctx, r, { type: "desplegar", unidades: r.compania.map((u) => u.key) });
    const [dia, noche] = dueloDeLuz(ctx, lista, ["dia", "noche"]);
    if (dia?.ganada && noche && !noche.ganada && !noche.atascada) return lista;
  }
  throw new Error("sin batalla de prueba");
}

describe("TC-536 duelo de luz", () => {
  it("TC-536 la luz propia gana y la contraria pierde, con el mismo rival y la misma semilla, sin cambiar el run", () => {
    const run = batallaDeGuardia();
    const luces = lucesDe(ctx, run);
    expect(luces).toMatchObject({ propia: "dia", contraria: "noche" });
    expect(luces?.diferencia ?? 0).toBeGreaterThanOrEqual(DUELO_DIFERENCIA_MIN);
    const antes = stableHash(run);
    const duelo = dueloDeLuz(ctx, run, ["dia", "noche"]);
    expect(stableHash(run)).toBe(antes);
    expect(duelo).toEqual([
      { luz: "dia", ganada: true, atascada: false },
      { luz: "noche", ganada: false, atascada: false },
    ]);
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const setups = (["dia", "noche"] as const).map((luz) =>
      battleSetup(ctx, { ...run, pendiente: { ...p, luz } }),
    );
    const rival = (i: number) => setups[i]?.armies[1]?.units.map((u) => [u.unitId, u.rank, u.pos]);
    expect(setups[0]?.seed).toBe(setups[1]?.seed);
    expect(rival(0)).toEqual(rival(1));
    expect(dueloDeLuz(ctx, { ...run, fase: "mapa" }, ["dia"])).toEqual([]);
    evidence("TC-536", "duelo.json", {
      paradaId: p.paradaId,
      rival: p.rival.asaltos.map((a) => a.units),
      luces,
      duelo,
      semilla: setups[0]?.seed,
    });
  });

  it("TC-536 onBatalla se llama una vez por asalto y el duelo no altera el resultado de runSenda", () => {
    const resumen: Record<string, unknown>[] = [];
    for (const seed of [1, 2, 3]) {
      const sin = runSenda(base, { seed, companyId: "circulo", politica: cauto });
      let llamadas = 0;
      const con = runSenda(base, {
        seed,
        companyId: "circulo",
        politica: cauto,
        onBatalla: (run) => {
          llamadas += 1;
          const l = lucesDe(base, run);
          if (l) dueloDeLuz(base, run, [l.propia, l.contraria]);
        },
      });
      expect(stableHash(con)).toBe(stableHash(sin));
      // Una llamada por asalto (R2: una parada puede tener varios asaltos).
      expect(llamadas).toBe(con.batallas.reduce((n, b) => n + b.asaltos, 0));
      resumen.push({ seed, batallas: con.batallas.length, llamadas });
    }
    evidence("TC-536", "onBatalla.json", resumen);
  }, 60_000);
});

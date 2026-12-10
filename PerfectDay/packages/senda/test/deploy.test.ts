/**
 * TC-501 (HU-043, feliz) y TC-502 (HU-043, error): despliegue manual con `casillas` validadas contra la zona del
 * bando A. TC-505 (HU-046, error): un guardado de la configuración de R1 da CONFIG_DISTINTA.
 */
import { deployableCells } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  battleSetup,
  parseRun,
  serializeRun,
  type RunAction,
  type RunState,
} from "../src";
import { act, lineal, newRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());

function despliegue(): { run: RunState; zonaA: [number, number][]; zonaB: [number, number][] } {
  // Tres plazas fijadas en el test: el despliegue de tres unidades no depende de compania.plazasIniciales.
  const run = act(ctx, newRun(ctx, 14, "guardia", { plazas: 3 }), {
    type: "elegirParada",
    paradaId: "a1e1p0",
  });
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error("sin despliegue");
  const map = ctx.maps.find((m) => m.id === p.mapId);
  if (!map) throw new Error("sin mapa");
  return {
    run,
    zonaA: deployableCells(ctx.catalog, map, "A") as [number, number][],
    zonaB: deployableCells(ctx.catalog, map, "B") as [number, number][],
  };
}
const code = (r: RunState, a: RunAction) => {
  const x = applyAction(ctx, r, a);
  return x.ok ? "ok" : x.code;
};

describe("TC-501 despliegue manual", () => {
  it("TC-501 casillas válidas de la zona A se guardan y llegan a battleSetup, en cualquier orden de unidades", () => {
    const { run, zonaA } = despliegue();
    const casillas = [...zonaA].reverse().slice(0, 3);
    const next = act(ctx, run, { type: "desplegar", unidades: ["u3", "u1", "u2"], casillas });
    const p = next.pendiente;
    expect(p?.fase === "batalla" && p.casillas).toEqual(casillas);
    expect(p?.fase === "batalla" && p.desplegadas).toEqual(["u3", "u1", "u2"]);
    const setup = battleSetup(ctx, next);
    expect(setup.armies[0]?.units.map((u) => u.pos)).toEqual(casillas);
    expect(setup.unidades).toEqual({ A1: "u3", A2: "u1", A3: "u2" });
    evidence("TC-501", "despliegue-manual.json", { casillas, unidades: setup.unidades });
  });

  it("TC-501 sin casillas se usa el despliegue automático", () => {
    const { run } = despliegue();
    const next = act(ctx, run, { type: "desplegar", unidades: ["u1", "u2"] });
    expect(next.pendiente?.fase === "batalla" && next.pendiente.casillas).toHaveLength(2);
  });
});

describe("TC-502 [alternativo] casillas que no valen", () => {
  it("TC-502 [alternativo] fuera de zona, repetidas, en número distinto o mal formadas: DESPLIEGUE_INVALIDO", () => {
    const { run, zonaA, zonaB } = despliegue();
    const [a, b] = zonaA;
    const casos: Record<string, RunAction> = {
      fueraDeZona: {
        type: "desplegar",
        unidades: ["u1", "u2"],
        casillas: [a as [number, number], zonaB[0] as [number, number]],
      },
      repetidas: {
        type: "desplegar",
        unidades: ["u1", "u2"],
        casillas: [a as [number, number], a as [number, number]],
      },
      numeroDistinto: {
        type: "desplegar",
        unidades: ["u1", "u2"],
        casillas: [a as [number, number]],
      },
      deMas: {
        type: "desplegar",
        unidades: ["u1"],
        casillas: [a as [number, number], b as [number, number]],
      },
      fueraDelMapa: { type: "desplegar", unidades: ["u1"], casillas: [[-1, 99]] },
      malFormadas: {
        type: "desplegar",
        unidades: ["u1"],
        casillas: [[0.5, 1] as [number, number]],
      },
    };
    const out: Record<string, string> = {};
    for (const [k, accion] of Object.entries(casos)) {
      out[k] = code(run, accion);
      expect(out[k]).toBe("DESPLIEGUE_INVALIDO");
    }
    evidence("TC-502", "casillas-invalidas.json", out);
  });
});

describe("TC-505 [alternativo] guardado de otra configuración", () => {
  it("TC-505 [alternativo] un RunState de la configuración de R1 (un acto) da ACTOS_DISTINTOS y uno con otro plazo, CONFIG_DISTINTA", () => {
    const r1 = withConfig(sendaCtx(), (c) => {
      c.actos = [c.actos[0]];
      c.reloj.plazo = 4 * c.reloj.tramosPorFranja; // alba del día 2
      c.generador = {
        paradasPorEtapa: [1, 1],
        pesos: { batalla: 1, elite: 0, encrucijada: 0, campamento: 0, mercado: 0 },
        probModificador: 0,
      };
      c.reliquias.lista = [];
      c.encuentros = [];
      c.malosEncuentros.lista = [];
      c.modificadores = [];
      c.rivales.plantillas = c.rivales.plantillas.filter(
        (t: { tipo: string }) => t.tipo !== "elite",
      );
    });
    const guardado = serializeRun(newRun(r1, 3));
    let res: ReturnType<typeof parseRun> | undefined;
    expect(() => (res = parseRun(sendaCtx(), guardado))).not.toThrow();
    // Ola 7 (DEC-123): un solo acto no es la estructura de ahora; avisa con ACTOS_DISTINTOS antes que la huella.
    expect(res).toEqual({ ok: false, code: "ACTOS_DISTINTOS" });
    expect(parseRun(r1, guardado).ok).toBe(true);
    // Con los mismos actos y otro número de la configuración (el plazo), CONFIG_DISTINTA.
    const otroPlazo = withConfig(sendaCtx(), (c) => {
      c.reloj.plazo = 4 * c.reloj.tramosPorFranja;
    });
    const mismaEstructura = parseRun(sendaCtx(), serializeRun(newRun(otroPlazo, 3)));
    expect(mismaEstructura).toEqual({ ok: false, code: "CONFIG_DISTINTA" });
    evidence("TC-505", "config-distinta.json", { res, mismaEstructura });
  });
});

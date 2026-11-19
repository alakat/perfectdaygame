/** TC-442 (HU-042, feliz) y TC-443 (HU-042, error): recorrer la senda lineal y acciones no válidas. */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  arrivals,
  legalActions,
  subSeed,
  type RunAction,
  type RunState,
} from "../src";
import { act, newRun, randomRun, toBattle, winFake } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

/** Acciones candidatas de todos los tipos (para buscar las no legales). */
function candidates(run: RunState, rand: () => number): RunAction[] {
  const keys = [...run.compania.map((u) => u.key), "u99"];
  const k = () => keys[Math.floor(rand() * keys.length)] ?? "u1";
  const paradas = [...Object.keys(run.paradas), "a9e9p9"];
  return [
    ...paradas.map((paradaId): RunAction => ({ type: "elegirParada", paradaId })),
    { type: "descansar", descanso: "alto" },
    { type: "descansar", descanso: "acamparAlba" },
    { type: "descansar", descanso: "acamparOcaso" },
    { type: "desplegar", unidades: [] },
    { type: "desplegar", unidades: [k(), k()] },
    { type: "desplegar", unidades: ["u99"] },
    { type: "elegirBotin", opcionId: "galon", unidad: k() },
    { type: "elegirBotin", opcionId: "vendas" },
    { type: "elegirBotin", opcionId: "provisiones" },
    { type: "elegirBotin", opcionId: "nada" },
    { type: "asignarAscenso", unidad: k(), attr: "ATQ" },
    { type: "asignarAscenso", unidad: k(), attr: "VIT" },
    { type: "abandonar" },
  ];
}

const same = (a: RunAction, b: RunAction) => stableHash(a) === stableHash(b);

describe("TC-442 recorrer la senda lineal", () => {
  it("TC-442 subSeed: entero en rango, estable y distinto al cambiar una etiqueta", () => {
    const vals = [
      subSeed(1, "botin", "a1e1p0"),
      subSeed(1, "botin", "a1e2p0"),
      subSeed(2, "botin", "a1e1p0"),
    ];
    for (const v of vals) {
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(4_294_967_295);
    }
    expect(subSeed(1, "botin", "a1e1p0")).toBe(vals[0]);
    expect(new Set(vals).size).toBe(3);
  });

  it("TC-442 la senda se recorre parada a parada hasta el jefe", () => {
    let run = newRun(ctx, 3, "guardia");
    const recorrido: string[] = [];
    for (let guard = 0; guard < 200 && run.fase !== "fin"; guard++) {
      if (run.fase === "mapa") {
        const elegibles = legalActions(ctx, run).filter((a) => a.type === "elegirParada");
        expect(elegibles).toHaveLength(1);
        run = act(ctx, run, elegibles[0] as RunAction);
        recorrido.push(run.visitadas[run.visitadas.length - 1] ?? "");
      } else if (run.fase === "despliegue") run = toBattle(ctx, run);
      else if (run.fase === "batalla") run = winFake(ctx, run);
      else {
        const a = legalActions(ctx, run).find((x) => x.type !== "abandonar");
        run = act(ctx, run, a as RunAction);
      }
    }
    expect(run.resultado).toBe("victoria");
    expect(recorrido).toEqual(Object.keys(run.paradas).sort());
    evidence("TC-442", "recorrido.json", { recorrido, reloj: run.reloj });
  });

  it("TC-442 independencia entre paradas: botín y marcha no dependen de la historia previa", () => {
    // Historia 1: marcha directa. Historia 2: alto antes de marchar y otra unidad desplegada.
    const base = newRun(ctx, 11, "guardia");
    const h1 = winFake(ctx, toBattle(ctx, base, ["u1", "u2", "u3"]), 50);
    const h2 = winFake(
      ctx,
      toBattle(ctx, act(ctx, base, { type: "descansar", descanso: "alto" }), ["u2"]),
      80,
    );
    const ofertas = (r: RunState) =>
      r.pendiente?.fase === "botin" ? r.pendiente.opciones.map((o) => o.id) : [];
    expect(ofertas(h1)).toEqual(ofertas(h2));
    const sigue = (r: RunState) =>
      act(
        ctx,
        r,
        legalActions(ctx, r).find((a) => a.type === "elegirBotin" && !a.unidad) as RunAction,
      );
    const m1 = arrivals(ctx, sigue(h1)).map((l) => l.minutos);
    const m2 = arrivals(ctx, sigue(h2)).map((l) => l.minutos);
    expect(m1).toEqual(m2);
    evidence("TC-442", "independencia.json", { botin: ofertas(h1), marcha: m1 });
  });

  it("TC-442 legalActions frente a applyAction en sendas al azar", () => {
    let legalesProbadas = 0;
    let ilegalesProbadas = 0;
    for (let seed = 1; seed <= 6; seed++) {
      randomRun(
        ctx,
        seed,
        ["guardia", "cazadores", "circulo"][seed % 3] ?? "guardia",
        (run, legales, rand) => {
          for (const a of legales) {
            const r = applyAction(ctx, run, a);
            expect(r.ok, `${run.fase} ${JSON.stringify(a)}`).toBe(true);
            legalesProbadas++;
          }
          const todas = legalActions(ctx, run);
          for (const c of candidates(run, rand)) {
            if (todas.some((l) => same(l, c))) continue;
            if (c.type === "desplegar" && run.fase === "despliegue") continue; // variantes de desplegar
            const r = applyAction(ctx, run, c);
            expect(r.ok, `${run.fase} ${JSON.stringify(c)}`).toBe(false);
            ilegalesProbadas++;
          }
        },
      );
    }
    expect(legalesProbadas).toBeGreaterThan(0);
    evidence("TC-442", "legales-frente-a-aplicar.json", { legalesProbadas, ilegalesProbadas });
  }, 60_000);

  it("TC-442 determinismo: misma semilla, compañía y acciones dan el mismo estado", () => {
    const a = randomRun(ctx, 21, "circulo");
    const b = randomRun(ctx, 21, "circulo");
    expect(stableHash(a)).toBe(stableHash(b));
  }, 60_000);
});

describe("TC-443 [alternativo] acciones no válidas al recorrer la senda", () => {
  const codes: Record<string, string> = {};
  const code = (name: string, run: RunState, a: RunAction) => {
    const r = applyAction(ctx, run, a);
    codes[name] = r.ok ? "ok" : r.code;
    return codes[name];
  };

  it("TC-443 [alternativo] PARADA_NO_CONECTADA y FASE_INCORRECTA", () => {
    const run = newRun(ctx, 4, "guardia");
    expect(code("saltarse", run, { type: "elegirParada", paradaId: "a1e3p0" })).toBe(
      "PARADA_NO_CONECTADA",
    );
    expect(code("inexistente", run, { type: "elegirParada", paradaId: "zz" })).toBe(
      "PARADA_NO_CONECTADA",
    );
    expect(code("desplegarEnMapa", run, { type: "desplegar", unidades: ["u1"] })).toBe(
      "FASE_INCORRECTA",
    );
    expect(code("botinEnMapa", run, { type: "elegirBotin", opcionId: "galon" })).toBe(
      "FASE_INCORRECTA",
    );
    const enBatalla = toBattle(ctx, run);
    expect(code("marcharEnBatalla", enBatalla, { type: "elegirParada", paradaId: "a1e2p0" })).toBe(
      "FASE_INCORRECTA",
    );
    expect(legalActions(ctx, enBatalla)).toEqual([{ type: "abandonar" }]);
  });

  it("TC-443 [alternativo] DESPLIEGUE_INVALIDO: ninguna, repetidas, desconocidas o demasiadas", () => {
    const run = act(ctx, newRun(ctx, 4, "guardia"), { type: "elegirParada", paradaId: "a1e1p0" });
    expect(code("ninguna", run, { type: "desplegar", unidades: [] })).toBe("DESPLIEGUE_INVALIDO");
    expect(code("repetidas", run, { type: "desplegar", unidades: ["u1", "u1"] })).toBe(
      "DESPLIEGUE_INVALIDO",
    );
    expect(code("desconocida", run, { type: "desplegar", unidades: ["u9"] })).toBe(
      "DESPLIEGUE_INVALIDO",
    );
    const max = ctx.config.compania.despliegueMax;
    const muchas = Array.from({ length: max + 1 }, (_, i) => `u${i + 1}`);
    expect(code("demasiadas", run, { type: "desplegar", unidades: muchas })).toBe(
      "DESPLIEGUE_INVALIDO",
    );
    expect(code("otroOrden", run, { type: "desplegar", unidades: ["u3", "u1"] })).toBe("ok");
    expect(code("casillas", run, { type: "desplegar", unidades: ["u1"], casillas: [[0, 0]] })).toBe(
      "NO_DISPONIBLE",
    );
  });

  it("TC-443 [alternativo] SENDA_TERMINADA tras abandonar; ninguna acción ilegal lanza", () => {
    const run = act(ctx, newRun(ctx, 4, "guardia"), { type: "abandonar" });
    expect(run.fase).toBe("fin");
    expect(run.resultado).toBe("abandono");
    expect(legalActions(ctx, run)).toEqual([]);
    expect(code("marcharTerminada", run, { type: "elegirParada", paradaId: "a1e1p0" })).toBe(
      "SENDA_TERMINADA",
    );
    expect(code("abandonarTerminada", run, { type: "abandonar" })).toBe("SENDA_TERMINADA");
    const raras = [
      { type: "nada" },
      { type: "elegirParada" },
      { type: "descansar", descanso: "siesta" },
      { type: "desplegar", unidades: null },
      { type: "asignarAscenso", unidad: "u1", attr: "XXX" },
    ] as unknown as RunAction[];
    const vivo = newRun(ctx, 4, "guardia");
    for (const a of raras) {
      expect(() => applyAction(ctx, vivo, a)).not.toThrow();
      expect(applyAction(ctx, vivo, a).ok).toBe(false);
    }
    evidence("TC-443", "codigos.json", codes);
  });
});

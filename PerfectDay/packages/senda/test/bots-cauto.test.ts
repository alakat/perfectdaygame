/** TC-478 y TC-479 (felices): comportamiento del jugador automático «cauto» con estados a medida. REQ-075, ESP-009 §6. */
import { describe, expect, it } from "vitest";
import {
  cauto,
  legalActions,
  lucesDe,
  unitMaxPv,
  type RunAction,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, newRun, toBattle, winFake } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const elige = (c: SendaCtx, run: RunState): RunAction => cauto(c, run, legalActions(c, run));

/** Copia de la senda con los PV de cada unidad a una fracción de su máximo (mínimo 1). */
function conPv(c: SendaCtx, run: RunState, fraccion: Readonly<Record<string, number>>): RunState {
  return {
    ...run,
    compania: run.compania.map((u) => {
      const f = fraccion[u.key];
      return f === undefined
        ? u
        : { ...u, pv: Math.max(1, Math.round(unitMaxPv(c, run, u.key) * f)) };
    }),
  };
}
const todas = (f: number): Record<string, number> => ({ u1: f, u2: f, u3: f });

describe("TC-478 cauto en el botín y en el despliegue", () => {
  const alBotin = (): RunState => {
    const r = winFake(ctx, toBattle(ctx, newRun(ctx, 1, "guardia")));
    expect(r.fase).toBe("botin");
    // Sin la enseñanza (R3), que cauto acepta antes que el galón: aquí se prueban vendas y galón.
    const p = r.pendiente;
    if (p?.fase !== "botin") return r;
    const opciones = p.opciones.filter((o) => !o.efectos.some((e) => e.kind === "ensenanza"));
    return { ...r, pendiente: { ...p, opciones } };
  };
  const opcionCon = (run: RunState, kind: string) => {
    const p = run.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    return p.opciones.find((o) => o.efectos.some((e) => e.kind === kind))?.id;
  };

  it("TC-478 con los PV de la compañía por debajo del 60 % elige vendas", () => {
    const run = conPv(ctx, alBotin(), todas(0.4));
    const a = elige(ctx, run);
    expect(a).toEqual({ type: "elegirBotin", opcionId: opcionCon(run, "curar") });
    evidence("TC-478", "botin-vendas.json", { pendiente: run.pendiente, eleccion: a });
  });

  it("TC-478 por encima del 60 % elige galón para la unidad a la que le faltan menos galones", () => {
    const base = alBotin();
    const run: RunState = {
      ...conPv(ctx, base, todas(0.9)),
      compania: conPv(ctx, base, todas(0.9)).compania.map((u) => ({
        ...u,
        galones: u.key === "u3" ? 1 : 0,
      })),
    };
    const a = elige(ctx, run);
    expect(a).toEqual({ type: "elegirBotin", opcionId: opcionCon(run, "galones"), unidad: "u3" });
    evidence("TC-478", "botin-galon.json", {
      galones: run.compania.map((u) => [u.key, u.galones]),
      eleccion: a,
    });
  });

  it("TC-478 no despliega a una malherida si hay 2 sanas; con menos de 2 sanas completa hasta 3", () => {
    const inicio = newRun(ctx, 2, "guardia");
    const llegar = (r: RunState) => {
      const p = legalActions(ctx, r).find((x) => x.type === "elegirParada");
      if (!p) throw new Error("sin parada");
      return act(ctx, r, p);
    };
    // Malherida: por debajo de caidas.umbralMalherida (se lee de la configuración, no se fija).
    const mal = ctx.config.caidas.umbralMalherida / 2;
    const una = llegar(conPv(ctx, inicio, { u1: mal }));
    expect(una.pendiente?.fase === "despliegue" && una.pendiente.malheridas).toEqual(["u1"]);
    const a = elige(ctx, una);
    expect(a).toEqual({ type: "desplegar", unidades: ["u2", "u3"] });
    const dos = llegar(conPv(ctx, inicio, { u1: mal, u2: mal }));
    const b = elige(ctx, dos);
    expect(b).toEqual({ type: "desplegar", unidades: ["u1", "u2", "u3"] });
    expect(legalActions(ctx, dos)).toContainEqual(b);
    evidence("TC-478", "despliegue.json", { unaMalherida: a, dosMalheridas: b });
  });
});

describe("TC-479 cauto con el reloj de la senda", () => {
  /** Senda en el mapa, antes de la primera marcha, con el reloj, la última acampada, los PV y las provisiones dados. */
  const estado = (
    companyId: string,
    o: { reloj: number; ultimaAcampada?: number; pv?: number; provisiones?: number },
  ): RunState => {
    const r = newRun(ctx, 4, companyId);
    return {
      ...conPv(ctx, r, todas(o.pv ?? 1)),
      reloj: o.reloj,
      ultimaAcampada: o.ultimaAcampada ?? ctx.config.reloj.inicio,
      provisiones: o.provisiones ?? r.provisiones,
    };
  };
  const registro: Record<string, RunAction> = {};
  const caso = (nombre: string, run: RunState) => {
    const a = elige(ctx, run);
    registro[nombre] = a;
    return a;
  };
  const plazo = ctx.config.reloj.plazo;
  const inicio = ctx.config.reloj.inicio;

  it("TC-479 con vigilia o por debajo del 50 % hace el descanso largo: acamparAlba La Guardia y acamparOcaso El Círculo", () => {
    // Más de vigilia.horas despierta desde la acampada inicial, con el plazo de la senda completa aún lejos.
    const vigilia = inicio + ctx.config.reloj.vigilia.horas * 60 + 100;
    expect(vigilia).toBeLessThan(plazo);
    expect(caso("vigilia-guardia", estado("guardia", { reloj: vigilia }))).toEqual({
      type: "descansar",
      descanso: "acamparAlba",
    });
    expect(caso("vigilia-circulo", estado("circulo", { reloj: vigilia }))).toEqual({
      type: "descansar",
      descanso: "acamparOcaso",
    });
    expect(caso("pv40-guardia", estado("guardia", { reloj: 600, pv: 0.4 }))).toEqual({
      type: "descansar",
      descanso: "acamparAlba",
    });
    expect(caso("pv40-circulo", estado("circulo", { reloj: 600, pv: 0.4 }))).toEqual({
      type: "descansar",
      descanso: "acamparOcaso",
    });
  });

  it("TC-479 de noche La Guardia acampa y El Círculo marcha", () => {
    expect(caso("noche-guardia", estado("guardia", { reloj: 1320 }))).toEqual({
      type: "descansar",
      descanso: "acamparAlba",
    });
    expect(caso("noche-circulo", estado("circulo", { reloj: 1320 })).type).toBe("elegirParada");
  });

  it("TC-479 sin provisiones no hace un alto; con provisiones, por debajo del 70 %, sí", () => {
    expect(caso("pv60-sin", estado("guardia", { reloj: 600, pv: 0.6, provisiones: 0 })).type).toBe(
      "elegirParada",
    );
    expect(caso("pv60-con", estado("guardia", { reloj: 600, pv: 0.6 }))).toEqual({
      type: "descansar",
      descanso: "alto",
    });
  });

  it("TC-479 con el plazo sin vencer y un descanso largo que lo superaría, hace un alto", () => {
    // El Círculo dos horas antes del plazo con el 40 %: acampar hasta el ocaso siguiente pasa del plazo.
    const antes = plazo - 120;
    expect(
      caso(
        "plazo-circulo",
        estado("circulo", { reloj: antes, ultimaAcampada: antes - 600, pv: 0.4 }),
      ),
    ).toEqual({
      type: "descansar",
      descanso: "alto",
    });
    expect(
      caso(
        "plazo-circulo-sin",
        estado("circulo", { reloj: antes, ultimaAcampada: antes - 600, pv: 0.4, provisiones: 0 }),
      ).type,
    ).toBe("elegirParada");
    evidence("TC-479", "decisiones.json", registro);
  });

  it("TC-479 lucesDe: La Guardia dia/noche, El Círculo noche/dia y Los Cazadores crepusculo/dia", () => {
    const luces = Object.fromEntries(
      ["guardia", "circulo", "cazadores"].map((c) => [c, lucesDe(ctx, newRun(ctx, 1, c))]),
    );
    expect(luces.guardia).toEqual({ propia: "dia", contraria: "noche", diferencia: 6 });
    expect(luces.circulo).toEqual({ propia: "noche", contraria: "dia", diferencia: 4 });
    expect(luces.cazadores).toEqual({ propia: "crepusculo", contraria: "dia", diferencia: 3 });
    evidence("TC-479", "luces.json", luces);
  });
});

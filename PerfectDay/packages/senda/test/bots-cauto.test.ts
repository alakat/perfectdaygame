/**
 * TC-478 y TC-479 (felices): comportamiento del jugador automático «cauto» con estados a medida. REQ-075, ESP-009 §6;
 * v2 (tramos, experiencia y despliegue por plazas): ESP-010 §5.6, BRIEF-S §3.
 */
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
import { REGLAS_LUZ_DE_PRUEBA } from "./bots-datos";
import { act, newRun, toBattle, winFake, withConfig } from "./helpers";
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
    // Sin la enseñanza (R3), que cauto acepta antes que la experiencia: aquí se prueban vendas y experiencia.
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

  it("TC-478 por encima del 60 % elige experiencia para la unidad a la que le falta menos para ascender", () => {
    const base = alBotin();
    const run: RunState = {
      ...conPv(ctx, base, todas(0.9)),
      compania: conPv(ctx, base, todas(0.9)).compania.map((u) => ({
        ...u,
        rank: 1,
        experiencia: u.key === "u3" ? 1 : 0,
      })),
    };
    const a = elige(ctx, run);
    expect(a).toEqual({
      type: "elegirBotin",
      opcionId: opcionCon(run, "experiencia"),
      unidad: "u3",
    });
    evidence("TC-478", "botin-experiencia.json", {
      experiencia: run.compania.map((u) => [u.key, u.experiencia]),
      eleccion: a,
    });
  });

  it("TC-478 no despliega a una malherida si hay sanas para llenar las plazas; si no, la malherida ocupa la plaza vacía", () => {
    // La Guardia con una cuarta unidad (copia de u3) y las 3 plazas iniciales.
    const base = newRun(ctx, 2, "guardia", { muertePermanente: false });
    const u3 = base.compania[2];
    if (!u3) throw new Error("sin u3");
    const inicio: RunState = {
      ...base,
      compania: [...base.compania, { ...u3, key: "u4", nombre: "Cuarta" }],
      unidadesCreadas: 4,
    };
    const llegar = (r: RunState) => {
      const p = legalActions(ctx, r).find((x) => x.type === "elegirParada");
      if (!p) throw new Error("sin parada");
      return act(ctx, r, p);
    };
    // Malherida: por debajo de caidas.umbralMalherida (se lee de la configuración, no se fija).
    const mal = ctx.config.caidas.umbralMalherida / 2;
    const una = llegar(conPv(ctx, inicio, { u1: mal }));
    expect(una.pendiente?.fase === "despliegue" && una.pendiente.malheridas).toEqual(["u1"]);
    expect(una.pendiente?.fase === "despliegue" && una.pendiente.maximo).toBe(3);
    const a = elige(ctx, una);
    expect(a).toEqual({ type: "desplegar", unidades: ["u2", "u3", "u4"] });
    // Con dos malheridas solo quedan dos sanas: la malherida más sana ocupa la tercera plaza.
    const dos = llegar(conPv(ctx, inicio, { u1: mal, u2: mal / 2 }));
    const b = elige(ctx, dos);
    expect(b).toEqual({ type: "desplegar", unidades: ["u1", "u3", "u4"] });
    expect(legalActions(ctx, dos)).toContainEqual(b);
    evidence("TC-478", "despliegue.json", { unaMalherida: a, dosMalheridas: b });
  });
});

describe("TC-479 cauto con el reloj de la senda", () => {
  /** Senda en el mapa, antes de la primera marcha, con el reloj (en tramos), la última acampada, los PV y las provisiones dados. */
  const estado = (
    companyId: string,
    o: { reloj: number; ultimaAcampada?: number; pv?: number; provisiones?: number },
  ): RunState => {
    const r = newRun(ctx, 4, companyId);
    return {
      ...conPv(ctx, r, todas(o.pv ?? 1)),
      reloj: o.reloj,
      ultimaAcampada: o.ultimaAcampada ?? 0,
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
  // Tramos de una franja y del día, leídos de la configuración (alba, día, ocaso, noche).
  const T = ctx.config.reloj.tramosPorFranja;
  const mediodia = T + Math.floor(T / 2);
  // Al empezar el día y la noche, la acampada hasta el ocaso y hasta el alba dura una franja entera: no vale como alto.
  const dia = T;
  const noche = 3 * T;

  it("TC-479 con vigilia o por debajo del 50 % hace el descanso largo: acamparAlba La Guardia y acamparOcaso El Círculo", () => {
    // Más de vigilia.tramos despierta desde la acampada inicial, con el plazo de la senda completa aún lejos.
    const vigilia = ctx.config.reloj.vigilia.tramos + dia;
    expect(vigilia).toBeLessThan(plazo);
    expect(caso("vigilia-guardia", estado("guardia", { reloj: vigilia }))).toEqual({
      type: "descansar",
      descanso: "acamparAlba",
    });
    expect(caso("vigilia-circulo", estado("circulo", { reloj: vigilia }))).toEqual({
      type: "descansar",
      descanso: "acamparOcaso",
    });
    expect(caso("pv40-guardia", estado("guardia", { reloj: dia, pv: 0.4 }))).toEqual({
      type: "descansar",
      descanso: "acamparAlba",
    });
    expect(caso("pv40-circulo", estado("circulo", { reloj: dia, pv: 0.4 }))).toEqual({
      type: "descansar",
      descanso: "acamparOcaso",
    });
  });

  it("TC-479 de noche La Guardia acampa y El Círculo marcha", () => {
    expect(caso("noche-guardia", estado("guardia", { reloj: noche }))).toEqual({
      type: "descansar",
      descanso: "acamparAlba",
    });
    expect(caso("noche-circulo", estado("circulo", { reloj: noche })).type).toBe("elegirParada");
  });

  it("TC-479 sin provisiones no hace un alto; con provisiones, por debajo del 70 %, sí", () => {
    expect(
      caso("pv60-sin", estado("guardia", { reloj: mediodia, pv: 0.6, provisiones: 0 })).type,
    ).toBe("elegirParada");
    expect(caso("pv60-con", estado("guardia", { reloj: mediodia, pv: 0.6 }))).toEqual({
      type: "descansar",
      descanso: "alto",
    });
  });

  it("TC-479 con el plazo sin vencer y un descanso largo que lo superaría, hace un alto", () => {
    // El Círculo un tramo antes del plazo con el 40 %: acampar hasta el ocaso siguiente pasa del plazo.
    const antes = plazo - 1;
    expect(
      caso(
        "plazo-circulo",
        estado("circulo", { reloj: antes, ultimaAcampada: antes - T, pv: 0.4 }),
      ),
    ).toEqual({
      type: "descansar",
      descanso: "alto",
    });
    expect(
      caso(
        "plazo-circulo-sin",
        estado("circulo", { reloj: antes, ultimaAcampada: antes - T, pv: 0.4, provisiones: 0 }),
      ).type,
    ).toBe("elegirParada");
    evidence("TC-479", "decisiones.json", registro);
  });

  it("TC-479 lucesDe: La Guardia dia/noche, El Círculo noche/dia y Los Cazadores crepusculo/noche", () => {
    // Reglas de afinidad de prueba (±1), no las de senda.json (ESP-012 §8.1).
    const c = withConfig(ctx, (x) => {
      x.luz.reglas = REGLAS_LUZ_DE_PRUEBA;
    });
    const luces = Object.fromEntries(
      ["guardia", "circulo", "cazadores"].map((id) => [id, lucesDe(c, newRun(c, 1, id))]),
    );
    // La Guardia: tres diurnas. El Círculo: maga y asesino nocturnos y un goliath neutro. Los Cazadores: arquero y
    // lancero diurnos, asesino nocturno y el druida crepuscular en la reserva.
    expect(luces.guardia).toEqual({ propia: "dia", contraria: "noche", diferencia: 6 });
    expect(luces.circulo).toEqual({ propia: "noche", contraria: "dia", diferencia: 4 });
    expect(luces.cazadores).toEqual({ propia: "crepusculo", contraria: "noche", diferencia: 3 });
    evidence("TC-479", "luces.json", luces);
  });
});

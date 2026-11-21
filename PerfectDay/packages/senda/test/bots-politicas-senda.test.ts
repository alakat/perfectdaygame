/**
 * TC-531 y TC-532 (felices): «codicioso» y «cauto» en la senda completa (mapa ramificado, botín con pacto,
 * campamento, mercado, encrucijadas y malos encuentros) con estados a medida. REQ-075, ESP-009 §6, BRIEF-S §4.
 */
import type { Efecto } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  cauto,
  codicioso,
  legalActions,
  slotOffer,
  unitMaxPv,
  type OpcionPendiente,
  type Parada,
  type Politica,
  type RunAction,
  type RunState,
  type SendaCtx,
} from "../src";
import { enterStop } from "../src/stops";
import { newRun, toBattle, winFake, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
// Tramos de una franja (alba, día, ocaso, noche), leídos de la configuración.
const T = ctx.config.reloj.tramosPorFranja;
const MEDIODIA = T + Math.floor(T / 2);
const NOCHE = 3 * T;
const elige = (p: Politica, run: RunState): RunAction => p(ctx, run, legalActions(ctx, run));

/** Copia con los PV de cada unidad a una fracción de su máximo (mínimo 1). */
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

/**
 * Senda en el mapa antes de la primera marcha, con las paradas elegibles (las de la etapa 1) cambiadas de tipo y de
 * duración de marcha de entrada, en el orden en que las ofrece legalActions.
 */
function mapaCon(
  companyId: string,
  paradas: readonly { readonly tipo: Parada["tipo"]; readonly entrada?: number }[],
  o: { readonly reloj?: number; readonly seed?: number } = {},
): { run: RunState; ids: string[] } {
  const base = newRun(ctx, o.seed ?? 3, companyId);
  const ids = legalActions(ctx, base).flatMap((a) =>
    a.type === "elegirParada" ? [a.paradaId] : [],
  );
  if (ids.length < paradas.length) throw new Error("faltan paradas elegibles");
  const cambiadas = { ...base.paradas };
  paradas.forEach((p, i) => {
    const id = ids[i] as string;
    const actual = cambiadas[id] as Parada;
    cambiadas[id] = { ...actual, tipo: p.tipo, entrada: p.entrada ?? actual.entrada };
  });
  const reloj = o.reloj ?? base.reloj;
  return { run: { ...base, paradas: cambiadas, reloj, ultimaAcampada: reloj }, ids };
}

/** Opción de botín, encrucijada o mal encuentro fabricada (disponible, sin unidad). */
const opcion = (id: string, efectos: readonly Efecto[], provisiones = 0): OpcionPendiente => ({
  id,
  texto: id,
  descripcion: "",
  coste: { provisiones, tramos: 0 },
  efectos,
  pideUnidad: false,
  disponible: true,
  motivo: null,
});

/** Senda en el botín de su primera batalla con estas opciones. */
function botinCon(opciones: readonly OpcionPendiente[]): RunState {
  const r = winFake(ctx, toBattle(ctx, newRun(ctx, 1, "guardia")));
  if (r.pendiente?.fase !== "botin") throw new Error("sin botín");
  return { ...r, pendiente: { ...r.pendiente, opciones } };
}

/** Senda en una encrucijada o en un mal encuentro con estas opciones. */
function encuentroCon(
  fase: "encrucijada" | "malEncuentro",
  opciones: readonly OpcionPendiente[],
  provisiones = 50,
): RunState {
  const base = newRun(ctx, 1, "guardia");
  const pendiente =
    fase === "encrucijada"
      ? { fase, paradaId: "a1e2p0", encuentroId: "prueba", texto: "prueba", opciones }
      : {
          fase,
          encuentroId: "prueba",
          texto: "prueba",
          origen: "marcha" as const,
          destino: "a1e1p0",
          descanso: null,
          unidadAzar: "u1",
          opciones,
          enCurso: { tramos: 3, pagado: true, cura: 0, coste: 0, comoAlto: false },
        };
  return { ...base, fase, provisiones, pendiente };
}

/** Senda dentro de una parada de mercado o de campamento generada por el núcleo (enterStop). */
function enParada(run: RunState, tipo: "mercado" | "campamento"): RunState {
  const parada: Parada = { id: "a1e2p0", acto: 1, etapa: 2, tipo, siguientes: [], entrada: null };
  return enterStop(ctx, { ...run, paradas: { ...run.paradas, [parada.id]: parada } }, parada, []);
}

/** Juega una política en el mercado hasta que sale; devuelve los artículos comprados en orden. */
function compras(p: Politica, run: RunState): { compradas: string[]; precios: number[] } {
  let r = run;
  const compradas: string[] = [];
  const precios: number[] = [];
  for (let i = 0; i < 20 && r.fase === "mercado"; i++) {
    const a = elige(p, r);
    if (a.type === "comprar") {
      const pend = r.pendiente;
      const art =
        pend?.fase === "mercado" ? pend.articulos.find((x) => x.id === a.articuloId) : undefined;
      compradas.push(a.articuloId);
      precios.push(art?.coste.provisiones ?? -1);
    }
    const res = applyAction(ctx, r, a);
    if (!res.ok) throw new Error(`${res.code}: ${JSON.stringify(a)}`);
    r = res.run;
  }
  expect(r.fase).toBe("mapa");
  return { compradas, precios };
}

const RELIQUIA: Efecto = { kind: "reliquia", id: "farol" };
const PACTO: Efecto = { kind: "pacto", id: "corona_del_eclipse" };
const EXPERIENCIA: Efecto = { kind: "experiencia", cantidad: 10, a: "elegida" };
const VENDAS: Efecto = { kind: "curar", fraccion: 0.4, a: "todas" };

describe("TC-531 codicioso con estados a medida", () => {
  const registro: Record<string, unknown> = {};

  it("TC-531 elige la élite si la hay; si no, el mercado; si no, la primera parada", () => {
    const elite = mapaCon("guardia", [{ tipo: "batalla" }, { tipo: "elite" }]);
    expect(elige(codicioso, elite.run)).toEqual({ type: "elegirParada", paradaId: elite.ids[1] });
    const mercado = mapaCon("guardia", [{ tipo: "batalla" }, { tipo: "mercado" }]);
    expect(elige(codicioso, mercado.run)).toEqual({
      type: "elegirParada",
      paradaId: mercado.ids[1],
    });
    const batallas = mapaCon("guardia", [{ tipo: "batalla" }, { tipo: "batalla" }]);
    expect(elige(codicioso, batallas.run)).toEqual({
      type: "elegirParada",
      paradaId: batallas.ids[0],
    });
    registro.paradas = { elite: elite.ids[1], mercado: mercado.ids[1], primera: batallas.ids[0] };
  });

  it("TC-531 acepta el pacto del botín; sin pacto, la reliquia; sin ninguna, la experiencia", () => {
    const conPacto = botinCon([opcion("reliquia", [RELIQUIA]), opcion("pacto", [PACTO])]);
    expect(elige(codicioso, conPacto)).toEqual({ type: "elegirBotin", opcionId: "pacto" });
    const sinPacto = botinCon([opcion("provisiones", []), opcion("reliquia", [RELIQUIA])]);
    expect(elige(codicioso, sinPacto)).toEqual({ type: "elegirBotin", opcionId: "reliquia" });
    // Sin pacto, reliquia ni enseñanza: la experiencia (no depende del botín real de una semilla).
    const exp = { ...opcion("experiencia", [EXPERIENCIA]), pideUnidad: true };
    const sinNada = botinCon([opcion("vendas", [VENDAS]), exp, opcion("provisiones", [])]);
    const a = elige(codicioso, sinNada);
    expect(a.type === "elegirBotin" && a.opcionId).toBe("experiencia");
    registro.botin = { conPacto: "pacto", sinPacto: "reliquia", sinNada: a };
  });

  it("TC-531 sin pacto, reliquia ni enseñanza elige lo que más le rinde: vendas si está herida, experiencia si asciende y si no provisiones", () => {
    const exp = { ...opcion("experiencia", [EXPERIENCIA]), pideUnidad: true };
    const opciones = [
      opcion("vendas", [VENDAS]),
      exp,
      opcion("provisiones", [{ kind: "provisiones", cantidad: 10 }]),
    ];
    const r = botinCon(opciones);
    const conExperiencia = (n: number): RunState => ({
      ...r,
      compania: r.compania.map((u) => ({ ...u, rank: 1, experiencia: n })),
    });
    // Umbral del rango 2 y experiencia de la opción, leídos de la configuración y de la opción.
    const umbral = ctx.config.experiencia.umbrales["2"] ?? 1;
    const cantidad = EXPERIENCIA.kind === "experiencia" ? EXPERIENCIA.cantidad : 1;
    // A todas les falta exactamente lo que da la opción: asciende la primera.
    expect(elige(codicioso, conExperiencia(umbral - cantidad))).toEqual({
      type: "elegirBotin",
      opcionId: "experiencia",
      unidad: "u1",
    });
    // Con el umbral ya alcanzado, la experiencia no asciende a nadie ahora: provisiones para el mercado.
    expect(elige(codicioso, conExperiencia(umbral))).toEqual({
      type: "elegirBotin",
      opcionId: "provisiones",
    });
    // Por debajo del 50 % de PV, las vendas.
    const herida = conPv(ctx, conExperiencia(umbral - cantidad), { u1: 0.3, u2: 0.3, u3: 0.3 });
    expect(elige(codicioso, herida)).toEqual({
      type: "elegirBotin",
      opcionId: "vendas",
    });
    registro.botinSinNada = {
      asciende: "experiencia",
      sinAscenso: "provisiones",
      herida: "vendas",
    };
  });

  it("TC-531 solo descansa con vigilia y marcha de noche aunque la compañía esté herida", () => {
    const noche = mapaCon("guardia", [{ tipo: "batalla" }], { reloj: NOCHE });
    const herida = conPv(ctx, noche.run, { u1: 0.3, u2: 0.3, u3: 0.3 });
    expect(elige(codicioso, herida).type).toBe("elegirParada");
    expect(elige(cauto, herida).type).toBe("descansar");
    const vigilia: RunState = {
      ...noche.run,
      ultimaAcampada: NOCHE - ctx.config.reloj.vigilia.tramos - 2,
    };
    expect(elige(codicioso, vigilia)).toEqual({ type: "descansar", descanso: "acamparAlba" });
    registro.descansos = { nocheHerida: "marcha", vigilia: "acamparAlba" };
  });

  it("TC-531 en el mercado compra lo más caro que puede pagar hasta que no puede más, y sale", () => {
    // Sin llegar al precio de la plaza, que «codicioso» compraría primero (R2).
    const base = newRun(ctx, 6, "guardia");
    const tope = Math.min(70, (slotOffer(ctx, { ...base, fase: "mercado" }).precio ?? 71) - 1);
    const run = enParada({ ...base, provisiones: tope }, "mercado");
    const pend = run.pendiente;
    if (pend?.fase !== "mercado") throw new Error("sin mercado");
    const { compradas, precios } = compras(codicioso, run);
    expect(compradas.length).toBeGreaterThan(0);
    // Cada compra es la más cara entre reclutas, reliquias y enseñanzas (R3) que se podía pagar en ese momento.
    let provisiones = tope;
    const quedan = pend.articulos.filter((x) =>
      ["recluta", "reliquia", "ensenanza"].includes(x.tipo),
    );
    compradas.forEach((id, i) => {
      const pagables = quedan.filter((x) => x.coste.provisiones <= provisiones && x.disponible);
      expect(precios[i]).toBe(Math.max(...pagables.map((x) => x.coste.provisiones)));
      provisiones -= precios[i] ?? 0;
      quedan.splice(
        quedan.findIndex((x) => x.id === id),
        1,
      );
    });
    const tipoDe = (id: string) => pend.articulos.find((x) => x.id === id)?.tipo;
    expect(
      compradas.every((id) => ["recluta", "reliquia", "ensenanza"].includes(tipoDe(id) ?? "")),
    ).toBe(true);
    registro.mercado = { compradas, precios, provisionesFinales: provisiones };
  });

  it("TC-531 en un mal encuentro elige la opción sin coste; en una encrucijada, la que da reliquia, recluta o experiencia", () => {
    const mal = encuentroCon("malEncuentro", [
      opcion("pagar", [{ kind: "provisiones", cantidad: -10 }], 10),
      opcion("aguantar", [{ kind: "afliccion", accion: "poner", id: "fiebre", a: "azar" }]),
    ]);
    expect(elige(codicioso, mal)).toEqual({ type: "elegirOpcion", opcionId: "aguantar" });
    const cruce = encuentroCon("encrucijada", [
      opcion("dejar", [{ kind: "provisiones", cantidad: 5 }]),
      opcion("abrir", [
        {
          kind: "azar",
          prob: 0.3,
          si: [{ kind: "maldicion", accion: "poner", id: "azar" }],
          no: [RELIQUIA],
        },
      ]),
    ]);
    expect(elige(codicioso, cruce)).toEqual({ type: "elegirOpcion", opcionId: "abrir" });
    registro.encuentros = { malEncuentro: "aguantar", encrucijada: "abrir" };
    evidence("TC-531", "codicioso.json", registro);
  });

  it("TC-531 en el campamento entrena a la unidad con más experiencia y nunca descansa", () => {
    // Modo clásico: sin el recluta del campamento, que codicioso compraría antes de entrenar.
    const base = newRun(ctx, 1, "guardia", { muertePermanente: false });
    const run = enParada(
      {
        ...conPv(ctx, base, { u1: 0.3, u2: 0.3, u3: 0.3 }),
        compania: base.compania.map((u) => ({ ...u, experiencia: u.key === "u2" ? 3 : 0 })),
      },
      "campamento",
    );
    expect(elige(codicioso, run)).toEqual({ type: "campamento", accion: "entrenar", unidad: "u2" });
    const pobre = enParada({ ...base, provisiones: 0 }, "campamento");
    expect(elige(codicioso, pobre)).toEqual({ type: "campamento", accion: "seguir" });
  });
});

describe("TC-532 cauto en la senda completa con estados a medida", () => {
  const registro: Record<string, unknown> = {};

  it("TC-532 por debajo del 50 % descansa en el mapa y acampa en el campamento", () => {
    const { run } = mapaCon("guardia", [{ tipo: "batalla" }], { reloj: MEDIODIA });
    const herida = conPv(ctx, run, { u1: 0.4, u2: 0.4, u3: 0.4 });
    expect(elige(cauto, herida)).toEqual({ type: "descansar", descanso: "acamparAlba" });
    const campamento = enParada(herida, "campamento");
    expect(elige(cauto, campamento)).toEqual({ type: "campamento", accion: "acamparAlba" });
    const sana = enParada(run, "campamento");
    expect(elige(cauto, sana)).toEqual({ type: "campamento", accion: "seguir" });
    registro.descanso = { mapa: "acamparAlba", campamento: "acamparAlba", sana: "seguir" };
  });

  it("TC-532 evita la élite con una unidad malherida y prefiere el campamento por debajo del 50 %", () => {
    const { run, ids } = mapaCon("guardia", [{ tipo: "elite" }, { tipo: "batalla" }], {
      reloj: MEDIODIA,
    });
    // Sin reglas de afinidad todas las llegadas valen lo mismo (luz v2: la de la compañía menos la del rival) y gana la
    // primera: la élite.
    const neutro = withConfig(ctx, (c) => {
      c.luz.reglas = { diurna: [], nocturna: [], crepuscular: [], neutra: [] };
    });
    const eligeNeutro = (r: RunState) => cauto(neutro, r, legalActions(neutro, r));
    expect(eligeNeutro(run)).toEqual({ type: "elegirParada", paradaId: ids[0] });
    const malherida = conPv(ctx, run, { u1: ctx.config.caidas.umbralMalherida / 2 });
    expect(eligeNeutro({ ...malherida, descansoUsado: true })).toEqual({
      type: "elegirParada",
      paradaId: ids[1],
    });
    const camp = mapaCon("guardia", [{ tipo: "batalla" }, { tipo: "campamento" }], {
      reloj: MEDIODIA,
    });
    const baja = conPv(ctx, camp.run, { u1: 0.4, u2: 0.4, u3: 0.4 });
    expect(elige(cauto, { ...baja, descansoUsado: true })).toEqual({
      type: "elegirParada",
      paradaId: camp.ids[1],
    });
    registro.elite = { sinMalheridas: ids[0], conMalherida: ids[1], campamento: camp.ids[1] };
  });

  it("TC-532 entre dos paradas de combate elige la de mejor luz para su compañía", () => {
    // A tres tramos de la noche, una marcha de 2 tramos llega en el ocaso (crepúsculo) y una de 4, de noche.
    const paradas = [
      { tipo: "batalla" as const, entrada: 2 },
      { tipo: "batalla" as const, entrada: 4 },
    ];
    const guardia = mapaCon("guardia", paradas, { reloj: NOCHE - 3 });
    const circulo = mapaCon("circulo", paradas, { reloj: NOCHE - 3 });
    expect(elige(cauto, guardia.run)).toEqual({ type: "elegirParada", paradaId: guardia.ids[0] });
    expect(elige(cauto, circulo.run)).toEqual({ type: "elegirParada", paradaId: circulo.ids[1] });
    registro.luz = { guardia: "crepúsculo", circulo: "noche" };
  });

  it("TC-532 nunca acepta un pacto: entre reliquias y pacto, la primera reliquia", () => {
    const run = botinCon([opcion("pacto", [PACTO]), opcion("reliquia", [RELIQUIA])]);
    expect(elige(cauto, run)).toEqual({ type: "elegirBotin", opcionId: "reliquia" });
    const soloPacto = botinCon([
      opcion("pacto", [PACTO]),
      { ...opcion("experiencia", [EXPERIENCIA]), pideUnidad: true },
    ]);
    const a = elige(cauto, conPv(ctx, soloPacto, { u1: 1, u2: 1, u3: 1 }));
    expect(a.type === "elegirBotin" && a.opcionId).toBe("experiencia");
    registro.pacto = "nunca";
  });

  it("TC-532 en un mal encuentro paga si puede; si no puede, la primera opción disponible", () => {
    const opciones = [
      opcion("aguantar", [{ kind: "afliccion", accion: "poner", id: "fiebre", a: "azar" }]),
      opcion("pagar", [{ kind: "provisiones", cantidad: -10 }], 10),
    ];
    expect(elige(cauto, encuentroCon("malEncuentro", opciones))).toEqual({
      type: "elegirOpcion",
      opcionId: "pagar",
    });
    const sinProvisiones = opciones.map((o) =>
      o.id === "pagar" ? { ...o, disponible: false, motivo: "PROVISIONES_INSUFICIENTES" } : o,
    );
    expect(elige(cauto, encuentroCon("malEncuentro", sinProvisiones, 0))).toEqual({
      type: "elegirOpcion",
      opcionId: "aguantar",
    });
    // Encrucijada: la primera sin coste y sin riesgo.
    const cruce = encuentroCon("encrucijada", [
      opcion("vadear", [{ kind: "herir", fraccion: 0.3, a: "azar" }]),
      opcion("pagar", [{ kind: "cicatriz", accion: "quitar", a: "azar" }], 10),
      opcion("rodeo", [{ kind: "reloj", tramos: 3 }]),
    ]);
    expect(elige(cauto, cruce)).toEqual({ type: "elegirOpcion", opcionId: "rodeo" });
    registro.encuentros = {
      malEncuentro: "pagar",
      sinProvisiones: "aguantar",
      encrucijada: "rodeo",
    };
  });

  it("TC-532 en el mercado quita la maldición y la aflicción antes que la cicatriz, y sale", () => {
    const base = newRun(ctx, 1, "guardia");
    const run = enParada(
      {
        ...base,
        provisiones: 100,
        reliquias: ["bolsa_agujereada"],
        compania: base.compania.map((u) =>
          u.key === "u1"
            ? { ...u, aflicciones: [{ id: "torcedura", restantes: 2 }] }
            : u.key === "u2"
              ? { ...u, cicatrices: [{ id: "cojera", attr: null }] }
              : u,
        ),
      },
      "mercado",
    );
    const { compradas } = compras(cauto, run);
    expect(compradas).toEqual(["quitarMaldicion", "quitarAfliccion", "quitarCicatriz"]);
    // Con una malherida, primero la cura.
    const herida = enParada(
      { ...conPv(ctx, base, { u3: ctx.config.caidas.umbralMalherida / 2 }), provisiones: 100 },
      "mercado",
    );
    expect(elige(cauto, herida)).toEqual({ type: "comprar", articuloId: "curar", unidad: "u3" });
    registro.mercado = { compradas, conMalherida: "curar u3" };
    evidence("TC-532", "cauto.json", registro);
  });
});

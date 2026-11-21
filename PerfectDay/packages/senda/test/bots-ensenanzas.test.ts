/**
 * TC-572 (feliz): los jugadores automáticos usan las enseñanzas (R3) con estados a medida. «codicioso» las compra y
 * las elige en el botín; «cauto» solo las acepta del botín; la destinataria es la unidad con más experiencia que pueda
 * aprenderla; una enseñanza de luz suma +1 al valor de las luces en las que mejora a su base y −1 en las que la
 * empeora. REQ-075, ESP-009 §6, BRIEF-S §7 (R3).
 */
import type { Efecto } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  cauto,
  codicioso,
  ensenanzaLuz,
  legalActions,
  lucesDe,
  valorDeLuz,
  type OpcionPendiente,
  type Parada,
  type Politica,
  type RunAction,
  type RunState,
  type RunUnit,
} from "../src";
import { enterStop } from "../src/stops";
import { REGLAS_LUZ_DE_PRUEBA } from "./bots-datos";
import { newRun, toBattle, winFake, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const elige = (p: Politica, run: RunState): RunAction => p(ctx, run, legalActions(ctx, run));

const opcion = (id: string, efectos: readonly Efecto[], pideUnidad = false): OpcionPendiente => ({
  id,
  texto: id,
  descripcion: "",
  coste: { provisiones: 0, tramos: 0 },
  efectos,
  pideUnidad,
  disponible: true,
  motivo: null,
});
const EXPERIENCIA: Efecto = { kind: "experiencia", cantidad: 10, a: "elegida" };
const VENDAS: Efecto = { kind: "curar", fraccion: 0.4, a: "todas" };
const BASE = newRun(ctx, 1, "guardia");
const ARCO: Efecto = { kind: "ensenanza", tipo: "arma", id: "weapon.bow" };

/** La Guardia con esta experiencia por unidad y, opcionalmente, enseñanzas ya aprendidas. */
function guardia(
  experiencia: Readonly<Record<string, number>>,
  ensenanzas: Readonly<Record<string, RunUnit["ensenanzas"]>> = {},
  seed = 1,
): RunState {
  const r = newRun(ctx, seed, "guardia");
  return {
    ...r,
    compania: r.compania.map((u) => ({
      ...u,
      experiencia: experiencia[u.key] ?? 0,
      ensenanzas: ensenanzas[u.key] ?? u.ensenanzas,
    })),
  };
}

/** Senda en el botín de su primera batalla con estas opciones. */
function botinCon(run: RunState, opciones: readonly OpcionPendiente[]): RunState {
  const r = winFake(ctx, toBattle(ctx, run));
  if (r.pendiente?.fase !== "botin") throw new Error("sin botín");
  // winFake da experiencia por la batalla: se restaura la de la senda a medida.
  const compania = r.compania.map((u) => ({
    ...u,
    experiencia: run.compania.find((x) => x.key === u.key)?.experiencia ?? u.experiencia,
    pv: run.compania.find((x) => x.key === u.key)?.pv ?? u.pv,
  }));
  return { ...r, compania, pendiente: { ...r.pendiente, opciones } };
}

/** Senda dentro de un mercado generado por el núcleo, dejando solo los artículos que cumplen `filtro`. */
function mercadoCon(run: RunState, filtro: (tipo: string) => boolean): RunState {
  const parada: Parada = {
    id: "a1e2p0",
    acto: 1,
    etapa: 2,
    tipo: "mercado",
    siguientes: [],
    entrada: null,
  };
  const r = enterStop(
    ctx,
    { ...run, paradas: { ...run.paradas, [parada.id]: parada } },
    parada,
    [],
  );
  if (r.pendiente?.fase !== "mercado") throw new Error("sin mercado");
  const articulos = r.pendiente.articulos.filter((a) => filtro(a.tipo));
  return { ...r, pendiente: { ...r.pendiente, articulos } };
}

/** Dos armas aprendidas: con las dos de su unidad, la unidad llega a 4 acciones y no puede aprender otra arma. */
const LLENA: RunUnit["ensenanzas"] = [
  { tipo: "arma", id: "weapon.bow" },
  { tipo: "arma", id: "weapon.axe" },
];

describe("TC-572 los jugadores automáticos usan las enseñanzas", () => {
  const registro: Record<string, unknown> = {};

  it("TC-572 en el botín, codicioso y cauto eligen la enseñanza para la unidad con más experiencia que pueda aprenderla", () => {
    const opciones = [
      opcion("experiencia", [EXPERIENCIA], true),
      opcion("ensenanza", [ARCO], true),
      opcion("vendas", [VENDAS]),
    ];
    const run = botinCon(guardia({ u1: 1, u2: 4, u3: 2 }), opciones);
    const esperado = { type: "elegirBotin", opcionId: "ensenanza", unidad: "u2" };
    expect(elige(codicioso, run)).toEqual(esperado);
    expect(elige(cauto, run)).toEqual(esperado);
    // La de más experiencia ya tiene 4 acciones: la enseñanza va a la siguiente.
    const llena = botinCon(guardia({ u1: 1, u2: 4, u3: 2 }, { u2: LLENA }), opciones);
    expect(elige(codicioso, llena)).toEqual({ ...esperado, unidad: "u3" });
    expect(elige(cauto, llena)).toEqual({ ...esperado, unidad: "u3" });
    registro.botin = { destinataria: "u2", conU2Llena: "u3" };
  });

  it("TC-572 cauto prefiere las vendas por debajo del 60 % y codicioso prefiere el pacto", () => {
    const base = guardia({ u2: 4 });
    const herida: RunState = { ...base, compania: base.compania.map((u) => ({ ...u, pv: 1 })) };
    const opciones = [opcion("ensenanza", [ARCO], true), opcion("vendas", [VENDAS])];
    expect(elige(cauto, botinCon(herida, opciones))).toEqual({
      type: "elegirBotin",
      opcionId: "vendas",
    });
    const conPacto = botinCon(base, [
      ...opciones,
      opcion("pacto", [{ kind: "pacto", id: "corona_del_eclipse" }]),
    ]);
    expect(elige(codicioso, conPacto)).toEqual({ type: "elegirBotin", opcionId: "pacto" });
    registro.prioridades = { cautoHerido: "vendas", codiciosoConPacto: "pacto" };
  });

  it("TC-572 en el mercado codicioso compra la enseñanza para la unidad con más experiencia que pueda aprenderla; cauto no la compra", () => {
    const run = mercadoCon(
      { ...guardia({ u1: 0, u2: 3, u3: 1 }, { u2: LLENA }), provisiones: 200 },
      (t) => t === "ensenanza",
    );
    const p = run.pendiente;
    if (p?.fase !== "mercado") throw new Error("sin mercado");
    const armas = p.articulos.filter((a) => a.ensenanza?.tipo === "arma");
    const a = elige(codicioso, run);
    expect(a.type).toBe("comprar");
    if (a.type !== "comprar") return;
    const art = p.articulos.find((x) => x.id === a.articuloId);
    expect(art?.tipo).toBe("ensenanza");
    // u2 (3 de experiencia) no puede aprender un arma: un arma va a u3 (1); otra enseñanza, a u2.
    expect(a.unidad).toBe(art?.ensenanza?.tipo === "arma" ? "u3" : "u2");
    expect(elige(cauto, run)).toEqual({ type: "salirDelMercado" });
    registro.mercado = { compra: a, articulo: art?.ensenanza, armasOfrecidas: armas.length };
  });

  it("TC-572 una enseñanza de luz suma +1 en las luces en las que mejora a su base y −1 en las que la empeora", () => {
    expect(ensenanzaLuz(ctx, BASE, "luz.hoja_del_alba")).toEqual({
      dia: 1,
      crepusculo: 0,
      noche: -1,
    });
    expect(ensenanzaLuz(ctx, BASE, "luz.fuego_solar")).toEqual({
      dia: 1,
      crepusculo: 0,
      noche: -1,
    });
    expect(ensenanzaLuz(ctx, BASE, "luz.luz_de_luna")).toEqual({
      dia: -1,
      crepusculo: 0,
      noche: 1,
    });
    expect(ensenanzaLuz(ctx, BASE, "luz.arco_del_ocaso")).toEqual({
      dia: 0,
      crepusculo: 1,
      noche: 0,
    });
    expect(ensenanzaLuz(ctx, BASE, "weapon.bow")).toEqual({ dia: 0, crepusculo: 0, noche: 0 });
    const sin = guardia({});
    // Reglas de afinidad de prueba (±1), no las de senda.json (ESP-012 §8.1).
    const c = withConfig(ctx, (x) => {
      x.luz.reglas = REGLAS_LUZ_DE_PRUEBA;
    });
    const valores = (r: RunState) => ({
      dia: valorDeLuz(c, r, "dia"),
      crepusculo: valorDeLuz(c, r, "crepusculo"),
      noche: valorDeLuz(c, r, "noche"),
    });
    // La Guardia: tres diurnas (+3 de día, −3 de noche). Daga de sombra y Luz de luna: +2 de noche, −2 de día.
    const con = guardia(
      {},
      {
        u1: [{ tipo: "arma", id: "luz.daga_de_sombra" }],
        u3: [
          { tipo: "hechizo", id: "luz.luz_de_luna" },
          { tipo: "apoyo", id: "luz.velo_del_crepusculo" },
        ],
      },
    );
    expect(valores(sin)).toEqual({ dia: 3, crepusculo: 0, noche: -3 });
    expect(valores(con)).toEqual({ dia: 1, crepusculo: 1, noche: -1 });
    expect(lucesDe(c, con)).toEqual({ propia: "dia", contraria: "noche", diferencia: 2 });
    registro.valorDeLuz = { sin: valores(sin), con: valores(con) };
    evidence("TC-572", "ensenanzas.json", registro);
  });
});

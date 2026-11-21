/** TC-541 (HU-044, feliz) y TC-542 (HU-044, error): enseñanzas en encuentros, botín y mercado (ESP-008 §6.5). */
import type { Efecto } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  legalActions,
  runCatalog,
  validateRunCatalog,
  type ArticuloMercado,
  type OpcionPendiente,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, lineal, newRun, winFake, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = lineal(sendaCtx());
const cfg = base.config;
const max = cfg.ensenanzas.accionesMax;

/** Contexto con un único encuentro: «o» con los efectos dados y «nada». */
function withEncounter(efectos: readonly Efecto[], coste?: number): SendaCtx {
  return withConfig(base, (c) => {
    c.encuentros = [
      {
        id: "prueba",
        name: "Prueba",
        texto: "Encuentro de prueba",
        opciones: [
          {
            id: "o",
            texto: "Opción",
            efectos,
            ...(coste === undefined ? {} : { coste: { provisiones: coste } }),
          },
          { id: "nada", texto: "Nada", efectos: [] },
        ],
      },
    ];
  });
}

/** Senda en una parada a1e2p0 del tipo indicado, con cambios previos al estado. */
function at(
  c: SendaCtx,
  tipo: "encrucijada" | "mercado",
  f: (r: ReturnType<typeof clone>) => void = () => {},
  seed = 9,
): RunState {
  const r = clone(newRun(c, seed, "guardia"));
  r.visitadas = ["a1e1p0"];
  r.paradas.a1e2p0.tipo = tipo;
  r.provisiones = 200;
  f(r);
  return act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
}

const opcion = (r: RunState, id: string): OpcionPendiente | undefined =>
  r.pendiente?.fase === "encrucijada" ? r.pendiente.opciones.find((o) => o.id === id) : undefined;
const accionesBase = (c: SendaCtx, r: RunState, key: string) =>
  c.catalog.units[r.compania.find((u) => u.key === key)?.unitId ?? ""]?.actions.length ?? 0;
/** Enseñanzas de relleno hasta dejar a la unidad con `accionesMax` acciones. */
const llenar = (c: SendaCtx, r: ReturnType<typeof clone>, i: number) => {
  const n = max - (c.catalog.units[r.compania[i].unitId]?.actions.length ?? 0);
  r.compania[i].ensenanzas = Array.from({ length: n }, () => ({
    tipo: "arma",
    id: "weapon.knife",
  }));
};
const log: Record<string, unknown> = {};

describe("TC-541 enseñanzas", () => {
  it("TC-541 enseñar un arma, un hechizo y un apoyo a la unidad elegida", () => {
    const arma = Object.keys(base.catalog.weapons).sort()[0] ?? "";
    const hechizo = Object.keys(base.catalog.spells).sort()[0] ?? "";
    const c = withEncounter([
      { kind: "ensenanza", tipo: "arma", id: arma },
      { kind: "ensenanza", tipo: "hechizo", id: hechizo },
    ]);
    const run = at(c, "encrucijada");
    expect(opcion(run, "o")?.pideUnidad).toBe(true);
    const legales = legalActions(c, run).filter((a) => a.type === "elegirOpcion" && a.unidad);
    expect(legales.length).toBe(run.compania.length);
    const r = applyAction(c, run, { type: "elegirOpcion", opcionId: "o", unidad: "u2" });
    if (!r.ok) throw new Error(r.code);
    const u2 = r.run.compania.find((u) => u.key === "u2");
    expect(u2?.ensenanzas).toEqual([
      { tipo: "arma", id: arma },
      { tipo: "hechizo", id: hechizo },
    ]);
    const aprendidas = r.eventos.filter((e) => e.tipo === "ensenanzaAprendida");
    expect(aprendidas).toHaveLength(2);
    // v2: cada enseñanza aprendida lleva su origen.
    expect(
      aprendidas.every((e) => e.tipo === "ensenanzaAprendida" && e.origen === "encuentro"),
    ).toBe(true);
    // El id base de la unidad no cambia; la variante de la batalla lleva las acciones nuevas.
    expect(u2?.unitId).toBe(run.compania.find((u) => u.key === "u2")?.unitId);
    const cat = runCatalog(c, r.run, "dia");
    const propias = c.catalog.units[u2?.unitId ?? ""]?.actions ?? [];
    expect(cat.units["unit.senda_u2"]?.actions).toEqual([...propias, arma, hechizo]);
    expect(validateRunCatalog(cat)).toEqual({ ok: true });
    log.armaYHechizo = u2?.ensenanzas;
  });

  it("TC-541 un apoyo nuevo sustituye al anterior y no gasta acción", () => {
    const [a1, a2] = Object.keys(base.catalog.supports).sort();
    if (!a1 || !a2) throw new Error("faltan apoyos");
    const c = withEncounter([{ kind: "ensenanza", tipo: "apoyo", id: a2 }]);
    const run = at(c, "encrucijada", (r) => {
      llenar(base, r, 0);
      r.compania[0].ensenanzas.push({ tipo: "apoyo", id: a1 });
    });
    // Con las acciones al máximo, un apoyo sí cabe.
    const next = act(c, run, { type: "elegirOpcion", opcionId: "o", unidad: "u1" });
    const u1 = next.compania.find((u) => u.key === "u1");
    expect(u1?.ensenanzas.filter((e) => e.tipo === "apoyo")).toEqual([{ tipo: "apoyo", id: a2 }]);
    expect(runCatalog(c, next, "dia").units["unit.senda_u1"]?.supportId).toBe(a2);
    log.apoyo = u1?.ensenanzas;
  });

  it('TC-541 los ids "azar" aparecen resueltos en Pendiente (encuentro y botín)', () => {
    const c = withEncounter([{ kind: "ensenanza", tipo: "azar", id: "azar" }]);
    const run = at(c, "encrucijada");
    const [e] = opcion(run, "o")?.efectos ?? [];
    expect(e?.kind).toBe("ensenanza");
    if (e?.kind !== "ensenanza") throw new Error("sin enseñanza");
    expect(e.id).not.toBe("azar");
    expect(e.tipo).not.toBe("azar");
    // Igual con la misma semilla.
    expect(opcion(at(c, "encrucijada"), "o")?.efectos).toEqual([e]);
    // Al elegirla, la unidad aprende exactamente lo que se enseñaba.
    const next = act(c, run, { type: "elegirOpcion", opcionId: "o", unidad: "u1" });
    expect(next.compania[0]?.ensenanzas).toEqual([{ tipo: e.tipo, id: e.id }]);
    // Botín: la entrada de enseñanza de la tabla se ofrece ya resuelta.
    const entrada = cfg.botin.tabla.find((t) => t.efectos.some((x) => x.kind === "ensenanza"));
    if (!entrada) throw new Error("botin.tabla sin enseñanza");
    const cb = withConfig(base, (x) => {
      x.botin.tabla = [entrada];
      x.botin.opciones = 1;
    });
    const botin = winFake(cb, toBattle(cb, newRun(cb, 3)));
    const p = botin.pendiente;
    if (p?.fase !== "botin") throw new Error("sin botín");
    const [eb] = p.opciones[0]?.efectos ?? [];
    expect(eb?.kind === "ensenanza" && eb.id !== "azar" && eb.tipo !== "azar").toBe(true);
    expect(p.opciones[0]?.pideUnidad).toBe(true);
    log.azar = { encuentro: e, botin: eb };
  });

  it("TC-541 el mercado vende enseñanzas; las de luz con su recargo", () => {
    const c = withConfig(base, (x) => {
      x.mercado.ensenanzas.ofertas = 40;
    });
    const run = at(c, "mercado");
    const p = run.pendiente;
    if (p?.fase !== "mercado") throw new Error("sin mercado");
    const ens = p.articulos.filter((a): a is ArticuloMercado => a.tipo === "ensenanza");
    const m = c.config.mercado;
    const deLuz = new Set(c.config.ensenanzas.deLuz.map((d) => d.id));
    expect(ens.length).toBeGreaterThan(0);
    for (const a of ens) {
      const e = a.ensenanza;
      if (!e) throw new Error("artículo sin enseñanza");
      const precio = Math.ceil(
        (m.ensenanzas[e.tipo] + (deLuz.has(e.id) ? m.ensenanzas.recargoLuz : 0)) * m.multPrecio -
          1e-9,
      );
      expect(a.coste.provisiones).toBe(precio);
      expect(a.pideUnidad).toBe(true);
      expect(a.id).toBe(`ensenanza.${e.id}`);
    }
    expect(ens.some((a) => deLuz.has(a.ensenanza?.id ?? ""))).toBe(true);
    const a = ens[0] as ArticuloMercado;
    const next = act(c, run, { type: "comprar", articuloId: a.id, unidad: "u1" });
    expect(next.compania[0]?.ensenanzas).toEqual([a.ensenanza]);
    const np = next.pendiente;
    expect(np?.fase === "mercado" && np.articulos.find((x) => x.id === a.id)?.vendido).toBe(true);
    log.mercado = ens.map((x) => ({ id: x.id, precio: x.coste.provisiones }));
  });

  it("TC-541 cada encuentro del senda.json real (ids únicos) se resuelve por todas sus opciones", () => {
    expect(cfg.encuentros.length).toBeGreaterThan(0);
    expect(new Set(cfg.encuentros.map((d) => d.id)).size).toBe(cfg.encuentros.length);
    const afl = cfg.aflicciones.lista.find((x) => x.id !== cfg.reloj.vigilia.afliccion)?.id;
    const maldicion = cfg.reliquias.lista.find((r) => r.clase === "maldicion")?.id;
    const out: Record<string, string[]> = {};
    for (const def of cfg.encuentros) {
      const c = withConfig(base, (x) => (x.encuentros = [def]));
      const run = at(c, "encrucijada", (r) => {
        r.provisiones = 999;
        r.compania[0].aflicciones = [{ id: afl, restantes: 2 }];
        r.compania[0].cicatrices = [{ id: cfg.caidas.cicatrices[0]?.id, attr: null }];
        r.reliquias = [maldicion];
      });
      const legales = legalActions(c, run).filter((a) => a.type === "elegirOpcion");
      expect(legales.length).toBeGreaterThan(0);
      for (const a of legales) expect(applyAction(c, run, a).ok).toBe(true);
      out[def.id] = legales.map((a) => (a.type === "elegirOpcion" ? a.opcionId : ""));
    }
    expect(out.ofrenda_tumulo?.length).toBeGreaterThan(1);
    evidence("TC-541", "encuentros-reales.json", out);
    evidence("TC-541", "ensenanzas.json", log);
  });
});

describe("TC-542 [alternativo] límites de las enseñanzas", () => {
  const out: Record<string, unknown> = {};

  it("TC-542 [alternativo] enseñar una acción más allá de accionesMax da ACCIONES_MAXIMAS", () => {
    const c = withEncounter([{ kind: "ensenanza", tipo: "arma", id: "weapon.bow" }]);
    const run = at(c, "encrucijada", (r) => llenar(base, r, 0));
    expect(accionesBase(c, run, "u1") + (run.compania[0]?.ensenanzas.length ?? 0)).toBe(max);
    const r = applyAction(c, run, { type: "elegirOpcion", opcionId: "o", unidad: "u1" });
    expect(r.ok === false && r.code).toBe("ACCIONES_MAXIMAS");
    // La unidad llena no figura entre las legales; las demás sí.
    const legales = legalActions(c, run).filter((a) => a.type === "elegirOpcion" && a.unidad);
    expect(legales.some((a) => a.type === "elegirOpcion" && a.unidad === "u1")).toBe(false);
    expect(legales.length).toBe(run.compania.length - 1);
    out.unidadLlena = r.ok ? null : r.code;
  });

  it("TC-542 [alternativo] sin ninguna unidad con hueco la opción no está disponible", () => {
    const c = withEncounter([{ kind: "ensenanza", tipo: "hechizo", id: "spell.heal" }]);
    const run = at(c, "encrucijada", (r) =>
      r.compania.forEach((_: unknown, i: number) => llenar(base, r, i)),
    );
    const o = opcion(run, "o");
    expect(o?.disponible).toBe(false);
    expect(o?.motivo).toBe("ACCIONES_MAXIMAS");
    const r = applyAction(c, run, { type: "elegirOpcion", opcionId: "o", unidad: "u1" });
    expect(r.ok === false && r.code).toBe("ACCIONES_MAXIMAS");
    out.todasLlenas = o?.motivo;
  });

  it("TC-542 [alternativo] sin unidad: FALTA_UNIDAD; en el mercado, ACCIONES_MAXIMAS", () => {
    const c = withEncounter([{ kind: "ensenanza", tipo: "arma", id: "weapon.bow" }]);
    const run = at(c, "encrucijada");
    const r = applyAction(c, run, { type: "elegirOpcion", opcionId: "o" });
    expect(r.ok === false && r.code).toBe("FALTA_UNIDAD");
    const cm = withConfig(base, (x) => (x.mercado.ensenanzas.ofertas = 40));
    const mercado = at(cm, "mercado", (r2) => llenar(base, r2, 0));
    const p = mercado.pendiente;
    if (p?.fase !== "mercado") throw new Error("sin mercado");
    const arma = p.articulos.find((a) => a.tipo === "ensenanza" && a.ensenanza?.tipo === "arma");
    if (!arma) throw new Error("sin arma en el mercado");
    const rm = applyAction(cm, mercado, { type: "comprar", articuloId: arma.id, unidad: "u1" });
    expect(rm.ok === false && rm.code).toBe("ACCIONES_MAXIMAS");
    out.sinUnidad = r.ok ? null : r.code;
    out.mercado = rm.ok ? null : rm.code;
    evidence("TC-542", "limites.json", out);
  });
});

/**
 * Plazas de despliegue (ESP-012 §4.4, regla 6; reglas cerradas 12 a 15 del carril N; DEC-069): TC-589 (comprar y
 * desplegar), TC-590 [alternativo] (errores de compra y de despliegue) y TC-591 (reliquias de plazas).
 */
import { describe, expect, it } from "vitest";
import { deploySlots } from "../src/core";
import { slotOffer } from "../src/market";
import { applyAction, legalActions } from "../src/run";
import { parseRun, serializeRun } from "../src/score";
import { ceilPrice, enterStop } from "../src/stops";
import type { Parada, RunEvent, RunState, SendaCtx } from "../src/types";
import { act, fakeOutcome, lineal, newRun, resolve, toBattle, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const ctx: SendaCtx = lineal(sendaCtx());
const parada = (tipo: Parada["tipo"]): Parada => ({
  id: `a1e2p0`,
  acto: 1,
  etapa: 2,
  tipo,
  siguientes: [],
  entrada: null,
});
const en = (c: SendaCtx, run: RunState, tipo: Parada["tipo"]): RunState =>
  enterStop(c, run, parada(tipo), []);
const precio = (c: SendaCtx, plazas: number) =>
  ceilPrice(
    (c.config.compania.preciosPlaza[plazas - c.config.compania.plazasIniciales] ?? 0) *
      c.config.compania.multPrecioPlaza,
  );
/** Senda con una cuarta unidad (copia de la primera) y provisiones de sobra. */
function cuatro(c: SendaCtx, seed: number, provisiones = 10_000): RunState {
  const run = newRun(c, seed);
  const u1 = run.compania[0];
  if (!u1) throw new Error("sin unidades");
  return {
    ...run,
    provisiones,
    compania: [...run.compania, { ...u1, key: "u4", nombre: "Cuarta" }],
    unidadesCreadas: 4,
  };
}

describe("TC-589 comprar una plaza y desplegar con ella", () => {
  it("TC-589 en el mercado: comprarPlaza sube plazas en 1, cobra el precio de la configuración y regenera el artículo", () => {
    const run0 = en(ctx, cuatro(ctx, 1), "mercado");
    const c = ctx.config.compania;
    expect(run0.plazas).toBe(c.plazasIniciales);
    const o = slotOffer(ctx, run0);
    // `precios` (ampliación de R2 para el carril C): todas las plazas que quedan, con su precio.
    expect(o).toEqual({
      siguiente: c.plazasIniciales + 1,
      precio: precio(ctx, c.plazasIniciales),
      disponible: true,
      motivo: null,
      precios: Array.from({ length: c.plazasMax - c.plazasIniciales }, (_, i) => ({
        plaza: c.plazasIniciales + 1 + i,
        precio: precio(ctx, c.plazasIniciales + i),
      })),
    });
    const legales = legalActions(ctx, run0);
    expect(legales).toContainEqual({ type: "comprarPlaza" });
    expect(legales.some((a) => a.type === "comprar" && a.articuloId === "plaza")).toBe(false);
    const r = applyAction(ctx, run0, { type: "comprarPlaza" });
    if (!r.ok) throw new Error(r.code);
    expect(r.run.plazas).toBe(c.plazasIniciales + 1);
    expect(r.run.provisiones).toBe(run0.provisiones - (o.precio ?? 0));
    expect(r.eventos).toContainEqual({
      tipo: "plazaComprada",
      plazas: c.plazasIniciales + 1,
      precio: o.precio,
      lugar: "mercado",
    });
    const art =
      r.run.pendiente?.fase === "mercado"
        ? r.run.pendiente.articulos.find((a) => a.id === "plaza")
        : null;
    expect(art?.vendido).toBe(false);
    expect(art?.coste.provisiones).toBe(precio(ctx, c.plazasIniciales + 1));
    // `comprar` con articuloId "plaza" hace lo mismo.
    const r2 = act(ctx, r.run, { type: "comprar", articuloId: "plaza" });
    expect(r2.plazas).toBe(c.plazasIniciales + 2);
    evidence("TC-589", "compra-mercado.json", { oferta: o, eventos: r.eventos, articulo: art });
  });

  it("TC-589 en el campamento: pendiente.plaza ofrece la plaza y comprarla no termina el campamento", () => {
    const run0 = en(ctx, cuatro(ctx, 2), "campamento");
    const p = run0.pendiente;
    expect(p?.fase === "campamento" ? p.plaza?.coste.provisiones : null).toBe(
      precio(ctx, run0.plazas),
    );
    const r = applyAction(ctx, run0, { type: "comprarPlaza" });
    if (!r.ok) throw new Error(r.code);
    expect(r.run.fase).toBe("campamento");
    expect(r.eventos.find((e) => e.tipo === "plazaComprada")).toMatchObject({
      lugar: "campamento",
    });
  });

  it("TC-589 la plaza comprada persiste tras serializeRun y parseRun y deja desplegar una unidad más", () => {
    const run0 = en(ctx, cuatro(ctx, 3), "mercado");
    const comprado = act(ctx, run0, { type: "comprarPlaza" });
    const vuelta = parseRun(ctx, serializeRun(comprado));
    if (!vuelta.ok) throw new Error(vuelta.code);
    expect(vuelta.run.plazas).toBe(comprado.plazas);
    const enMapa = { ...vuelta.run, fase: "mapa" as const, pendiente: null };
    const desp = act(
      ctx,
      enMapa,
      legalActions(ctx, enMapa).find((a) => a.type === "elegirParada") ?? { type: "abandonar" },
    );
    const p = desp.pendiente;
    if (p?.fase !== "despliegue") throw new Error(`fase ${desp.fase}`);
    expect(p.plazas).toBe(deploySlots(ctx, desp, "batalla"));
    expect(p.maximo).toBe(Math.min(p.plazas, desp.compania.length));
    const max = Math.max(
      ...legalActions(ctx, desp).map((a) => (a.type === "desplegar" ? a.unidades.length : 0)),
    );
    expect(max).toBe(p.maximo);
    const b = act(ctx, desp, {
      type: "desplegar",
      unidades: desp.compania.map((u) => u.key).slice(0, p.maximo),
    });
    expect(b.fase).toBe("batalla");
  });
});

describe("TC-590 [alternativo] errores de compra y de despliegue", () => {
  it("TC-590 [alternativo] comprarPlaza fuera de fase, sin provisiones y con el máximo", () => {
    const codigos: Record<string, string> = {};
    const mapa = cuatro(ctx, 4);
    const r1 = applyAction(ctx, mapa, { type: "comprarPlaza" });
    codigos.fase = r1.ok ? "" : r1.code;
    expect(codigos.fase).toBe("FASE_INCORRECTA");
    expect(slotOffer(ctx, mapa).motivo).toBe("FASE_INCORRECTA");
    const pobre = en(ctx, cuatro(ctx, 4, 0), "mercado");
    const r2 = applyAction(ctx, pobre, { type: "comprarPlaza" });
    codigos.provisiones = r2.ok ? "" : r2.code;
    expect(codigos.provisiones).toBe("PROVISIONES_INSUFICIENTES");
    expect(legalActions(ctx, pobre).some((a) => a.type === "comprarPlaza")).toBe(false);
    const lleno = en(ctx, { ...cuatro(ctx, 4), plazas: ctx.config.compania.plazasMax }, "mercado");
    const r3 = applyAction(ctx, lleno, { type: "comprarPlaza" });
    codigos.maximo = r3.ok ? "" : r3.code;
    expect(codigos.maximo).toBe("PLAZAS_MAXIMAS");
    expect(slotOffer(ctx, lleno)).toMatchObject({
      siguiente: null,
      precio: null,
      disponible: false,
      precios: [],
    });
    expect(
      lleno.pendiente?.fase === "mercado"
        ? lleno.pendiente.articulos.some((a) => a.id === "plaza")
        : true,
    ).toBe(false);
    const camp = en(
      ctx,
      { ...cuatro(ctx, 4), plazas: ctx.config.compania.plazasMax },
      "campamento",
    );
    expect(camp.pendiente?.fase === "campamento" ? camp.pendiente.plaza : "x").toBeNull();
    evidence("TC-590", "errores-compra.json", codigos);
  });

  it("TC-590 [alternativo] desplegar de más, ninguna o una bloqueada", () => {
    const run = act(
      ctx,
      cuatro(ctx, 5),
      legalActions(ctx, cuatro(ctx, 5)).find((a) => a.type === "elegirParada") ?? {
        type: "abandonar",
      },
    );
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("fase");
    const todas = run.compania.map((u) => u.key);
    expect(todas.length).toBeGreaterThan(p.maximo);
    const ex = applyAction(ctx, run, { type: "desplegar", unidades: todas });
    expect(ex.ok ? "" : ex.code).toBe("DESPLIEGUE_EXCEDIDO");
    const vacio = applyAction(ctx, run, { type: "desplegar", unidades: [] });
    expect(vacio.ok ? "" : vacio.code).toBe("DESPLIEGUE_VACIO");
    const bloq = { ...run, pendiente: { ...p, bloqueadas: ["u1"] } };
    const b = applyAction(ctx, bloq, { type: "desplegar", unidades: ["u1"] });
    expect(b.ok ? "" : b.code).toBe("UNIDAD_BLOQUEADA");
    expect(
      legalActions(ctx, bloq).some((a) => a.type === "desplegar" && a.unidades.includes("u1")),
    ).toBe(false);
  });

  it("TC-590 [alternativo] deploySlots nunca baja de plazasMin ni pasa de plazasMax", () => {
    const c = ctx.config.compania;
    const run = newRun(ctx, 6);
    const malditas = { ...run, plazas: c.plazasMin, reliquias: ["filas_rotas"] };
    expect(deploySlots(ctx, malditas, "batalla")).toBe(c.plazasMin);
    const llenas = {
      ...run,
      plazas: c.plazasMax,
      reliquias: ["leva_forzosa", "cuerno_de_llamada"],
    };
    expect(deploySlots(ctx, llenas, "jefe")).toBe(c.plazasMax);
  });
});

describe("TC-591 reliquias de plazas", () => {
  const efecto = (id: string, kind: string) =>
    ctx.config.reliquias.lista.find((r) => r.id === id)?.efectos.find((e) => e.kind === kind);

  it("TC-591 Cuerno de llamada: +delta solo en batallas contra jefes (también el jefe final)", () => {
    const run = { ...newRun(ctx, 7), reliquias: ["cuerno_de_llamada"] };
    const e = efecto("cuerno_de_llamada", "plazas");
    const d = e?.kind === "plazas" ? e.delta : 0;
    expect(e?.kind === "plazas" ? e.solo : null).toBe("jefe");
    expect(deploySlots(ctx, run, "batalla")).toBe(run.plazas);
    expect(deploySlots(ctx, run, "elite")).toBe(run.plazas);
    expect(deploySlots(ctx, run, "jefe")).toBe(run.plazas + d);
    expect(deploySlots(ctx, run, "jefeFinal")).toBe(run.plazas + d);
  });

  it("TC-591 Leva forzosa: +delta plazas y provisiones por batalla por su factor", () => {
    const sin = toBattle(ctx, newRun(ctx, 8));
    const con = { ...sin, reliquias: ["leva_forzosa"] };
    const e = efecto("leva_forzosa", "plazas");
    expect(deploySlots(ctx, con, "batalla")).toBe(
      sin.plazas + (e?.kind === "plazas" ? e.delta : 0),
    );
    const f = efecto("leva_forzosa", "provisionesBatallaFactor");
    const factor = f?.kind === "provisionesBatallaFactor" ? f.factor : 1;
    expect(factor).toBeLessThan(1);
    const ganancia = (r: RunState) => {
      const fin = resolve(ctx, r, fakeOutcome(ctx, r, { winner: "A", time: 30 }));
      const ev = fin.cronica.find(
        (x): x is Extract<RunEvent, { tipo: "provisionesCambiadas" }> =>
          x.tipo === "provisionesCambiadas" && x.causa === "batalla",
      );
      return ev?.cantidad ?? 0;
    };
    expect(ganancia(con)).toBe(Math.round(ganancia(sin) * factor));
  });

  it("TC-591 Filas rotas: −1 plaza mientras se lleve; son una reliquia, un pacto y una maldición de la familia plazas", () => {
    const run = { ...newRun(ctx, 9), plazas: 4, reliquias: ["filas_rotas"] };
    const e = efecto("filas_rotas", "plazas");
    expect(deploySlots(ctx, run, "batalla")).toBe(4 + (e?.kind === "plazas" ? e.delta : 0));
    const clases = ["cuerno_de_llamada", "leva_forzosa", "filas_rotas"].map((id) =>
      ctx.config.reliquias.lista.find((r) => r.id === id),
    );
    expect(clases.map((r) => r?.clase)).toEqual(["reliquia", "pacto", "maldicion"]);
    expect(clases.every((r) => r?.familia === "plazas")).toBe(true);
    evidence("TC-591", "reliquias-de-plazas.json", clases);
  });

  it("TC-591 con Filas rotas el despliegue ofrece una plaza menos", () => {
    const c = withConfig(ctx, () => undefined);
    const run = { ...cuatro(c, 10), plazas: 4, reliquias: ["filas_rotas"] };
    const desp = act(
      c,
      run,
      legalActions(c, run).find((a) => a.type === "elegirParada") ?? { type: "abandonar" },
    );
    const p = desp.pendiente;
    expect(p?.fase === "despliegue" ? p.maximo : 0).toBe(3);
  });
});

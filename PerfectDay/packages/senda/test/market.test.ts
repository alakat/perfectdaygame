/**
 * TC-486 (HU-044, feliz) y TC-487 (HU-044, error): mercado; errores del mercado y límites de la compañía.
 * Estados a medida; precios calculados desde ctx.config.
 */
import { unitCost } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import {
  applyAction,
  legalActions,
  slotOffer,
  unitMaxPv,
  type ArticuloMercado,
  type RunAction,
  type RunState,
} from "../src";
import { act, lineal, newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = lineal(sendaCtx());
const cfg = ctx.config;
const m = cfg.mercado;
const ceil = (x: number) => Math.ceil(x - 1e-9);
const afl = cfg.aflicciones.lista[0]?.id ?? "";
const maldicion = cfg.reliquias.lista.find((r) => r.clase === "maldicion")?.id ?? "";
const pacto = cfg.reliquias.lista.find((r) => r.clase === "pacto")?.id ?? "";

/** Senda ante la parada a1e2p0 convertida en mercado, con cambios previos. */
function before(f: (r: ReturnType<typeof clone>) => void = () => {}): RunState {
  const r = clone(newRun(ctx, 9, "guardia"));
  r.visitadas = ["a1e1p0"];
  r.paradas.a1e2p0.tipo = "mercado";
  r.provisiones = 999;
  f(r);
  return r as RunState;
}
const enter = (r: RunState) => act(ctx, r, { type: "elegirParada", paradaId: "a1e2p0" });
const arts = (r: RunState): readonly ArticuloMercado[] =>
  r.pendiente?.fase === "mercado" ? r.pendiente.articulos : [];
const art = (r: RunState, tipo: ArticuloMercado["tipo"]) => arts(r).find((a) => a.tipo === tipo);
const code = (r: RunState, a: RunAction) => {
  const x = applyAction(ctx, r, a);
  return x.ok ? "ok" : x.code;
};

describe("TC-486 mercado", () => {
  it("TC-486 artículos y precios: reclutas, reliquias, curar y quitar; todo redondea hacia arriba", () => {
    const run = enter(before());
    expect(run.fase).toBe("mercado");
    const reclutas = arts(run).filter((a) => a.tipo === "recluta");
    expect(reclutas).toHaveLength(m.reclutas.ofertas);
    for (const a of reclutas) {
      expect(m.reclutas.rangos.marca).toContain(a.unidad?.rank);
      expect(a.coste.provisiones).toBe(
        ceil(
          (unitCost(ctx.catalog, a.unidad?.unitId ?? "", a.unidad?.rank ?? 1) ?? 0) * m.multPrecio,
        ),
      );
    }
    const reliquias = arts(run).filter((a) => a.tipo === "reliquia");
    expect(reliquias).toHaveLength(m.reliquias.ofertas);
    for (const a of reliquias) {
      expect(cfg.reliquias.lista.find((r) => r.id === a.reliquiaId)?.clase).toBe("reliquia");
      expect(a.coste.provisiones).toBeGreaterThanOrEqual(
        ceil(m.reliquias.precioMin * m.multPrecio),
      );
      expect(a.coste.provisiones).toBeLessThanOrEqual(ceil(m.reliquias.precioMax * m.multPrecio));
    }
    expect(art(run, "curar")?.coste.provisiones).toBe(ceil(m.curar * m.multPrecio));
    expect(art(run, "quitarMaldicion")?.coste.provisiones).toBe(
      ceil(m.quitarMaldicion * m.multPrecio),
    );
    // Con un costeCurar (Cáliz del usurero) curar cuesta su factor dentro del mismo ceil.
    const caliz = cfg.reliquias.lista.find((r) => r.efectos.some((e) => e.kind === "costeCurar"));
    if (caliz) {
      const f = caliz.efectos.find((e) => e.kind === "costeCurar");
      const conCaliz = enter(before((r) => (r.reliquias = [caliz.id])));
      expect(art(conCaliz, "curar")?.coste.provisiones).toBe(
        ceil(m.curar * m.multPrecio * (f && "factor" in f ? f.factor : 1)),
      );
    }
    evidence("TC-486", "articulos.json", arts(run));
  });

  it("TC-486 comprar recluta, reliquia, curar y quitar aflicción, maldición y cicatriz; salir del mercado", () => {
    let run = enter(
      before((r) => {
        r.compania[0].pv = 1;
        r.compania[0].aflicciones = [{ id: afl, restantes: 2 }];
        r.reliquias = [maldicion];
        const c = cfg.caidas.cicatrices[0] as (typeof cfg.caidas.cicatrices)[number];
        r.compania[1].cicatrices = [{ id: c.id, attr: c.attr }];
        r.compania[1].attrs[c.attr] += c.delta;
      }),
    );
    const antes = clone(run);
    const recluta = art(run, "recluta") as ArticuloMercado;
    run = act(ctx, run, { type: "comprar", articuloId: recluta.id });
    expect(run.compania).toHaveLength(antes.compania.length + 1);
    expect(run.compania.at(-1)?.unitId).toBe(recluta.unidad?.unitId);
    expect(art(run, "recluta")?.vendido).toBe(true);
    const reliquia = art(run, "reliquia") as ArticuloMercado;
    run = act(ctx, run, { type: "comprar", articuloId: reliquia.id });
    expect(run.reliquias).toContain(reliquia.reliquiaId);
    run = act(ctx, run, { type: "comprar", articuloId: "curar", unidad: "u1" });
    expect(run.compania[0]?.pv).toBe(unitMaxPv(ctx, run, "u1"));
    run = act(ctx, run, {
      type: "comprar",
      articuloId: "quitarAfliccion",
      unidad: "u1",
      objetivo: afl,
    });
    expect(run.compania[0]?.aflicciones).toHaveLength(0);
    run = act(ctx, run, { type: "comprar", articuloId: "quitarMaldicion", objetivo: maldicion });
    expect(run.reliquias).not.toContain(maldicion);
    run = act(ctx, run, { type: "comprar", articuloId: "quitarCicatriz", unidad: "u2" });
    expect(run.compania[1]?.cicatrices).toHaveLength(0);
    expect(run.compania[1]?.attrs).toEqual(newRun(ctx, 9, "guardia").compania[1]?.attrs);
    const gastado =
      recluta.coste.provisiones +
      reliquia.coste.provisiones +
      ceil(m.curar * m.multPrecio) +
      ceil(m.quitarAfliccion * m.multPrecio) +
      ceil(m.quitarMaldicion * m.multPrecio) +
      ceil(m.quitarCicatriz * m.multPrecio);
    expect(antes.provisiones - run.provisiones).toBe(gastado);
    const fuera = act(ctx, run, { type: "salirDelMercado" });
    expect(fuera.fase).toBe("mapa");
    evidence(
      "TC-486",
      "compras.json",
      run.cronica.filter((e) => e.tipo === "compra"),
    );
  });
});

describe("TC-487 [alternativo] errores del mercado y límites de la compañía", () => {
  it("TC-487 [alternativo] PROVISIONES_INSUFICIENTES, ARTICULO_VENDIDO y OBJETIVO_INVALIDO", () => {
    const out: Record<string, string> = {};
    const pobre = enter(before((r) => (r.provisiones = 0)));
    out.pobre = code(pobre, {
      type: "comprar",
      articuloId: (art(pobre, "recluta") as ArticuloMercado).id,
    });
    expect(out.pobre).toBe("PROVISIONES_INSUFICIENTES");
    let run = enter(before((r) => (r.reliquias = [pacto])));
    const recluta = (art(run, "recluta") as ArticuloMercado).id;
    run = act(ctx, run, { type: "comprar", articuloId: recluta });
    out.vendido = code(run, { type: "comprar", articuloId: recluta });
    expect(out.vendido).toBe("ARTICULO_VENDIDO");
    // Un pacto no es una maldición: no se puede quitar.
    out.pacto = code(run, { type: "comprar", articuloId: "quitarMaldicion", objetivo: pacto });
    expect(out.pacto).toBe("OBJETIVO_INVALIDO");
    expect(
      legalActions(ctx, run).some(
        (a) => a.type === "comprar" && a.articuloId === "quitarMaldicion",
      ),
    ).toBe(false);
    out.sinCicatriz = code(run, { type: "comprar", articuloId: "quitarCicatriz", unidad: "u1" });
    expect(out.sinCicatriz).toBe("OBJETIVO_INVALIDO");
    out.desconocido = code(run, { type: "comprar", articuloId: "nada" });
    expect(out.desconocido).toBe("OPCION_DESCONOCIDA");
    evidence("TC-487", "errores.json", out);
  });

  it("TC-487 [alternativo] COMPANIA_LLENA con compania.max unidades y LIMITE_DE_CLASE con maxPorClase", () => {
    const base = enter(before());
    const recluta = art(base, "recluta") as ArticuloMercado;
    const llena = enter(
      before((r) => {
        while (r.compania.length < cfg.compania.max)
          r.compania.push({ ...clone(r.compania[0]), key: `u${r.compania.length + 1}` });
      }),
    );
    expect(code(llena, { type: "comprar", articuloId: recluta.id })).toBe("COMPANIA_LLENA");
    const clase = ctx.catalog.units[recluta.unidad?.unitId ?? ""]?.classId;
    const limite = enter(
      before((r) => {
        r.compania = Array.from({ length: cfg.compania.maxPorClase }, (_, i) => ({
          ...clone(r.compania[0]),
          key: `u${i + 1}`,
          unitId: recluta.unidad?.unitId,
        }));
      }),
    );
    expect(ctx.catalog.units[limite.compania[0]?.unitId ?? ""]?.classId).toBe(clase);
    expect(code(limite, { type: "comprar", articuloId: recluta.id })).toBe("LIMITE_DE_CLASE");
  });

  it("TC-487 [alternativo] una unidad con experiencia de sobra no asciende a héroe si ya hay uno", () => {
    const heroe = cfg.compania.rangoHeroe;
    const r = clone(newRun(ctx, 9, "guardia"));
    // Mapa lineal: el campamento de la última etapa del acto 1, tras visitar las anteriores.
    const p1 = Object.values(r.paradas as RunState["paradas"]).filter((p) => p.acto === 1);
    const camp = p1.find((p) => p.tipo === "campamento");
    if (!camp) throw new Error("acto 1 sin campamento");
    r.visitadas = p1
      .filter((p) => p.etapa < camp.etapa)
      .sort((a, b) => a.etapa - b.etapa)
      .map((p) => p.id);
    r.compania[0].rank = heroe;
    r.compania[1].rank = heroe - 1;
    r.compania[1].experiencia = 999;
    let run = act(ctx, r as RunState, { type: "elegirParada", paradaId: camp.id });
    expect(run.fase).toBe("campamento");
    run = act(ctx, run, { type: "campamento", accion: "seguir" });
    expect(run.fase).toBe("mapa");
    expect(run.compania[1]?.rank).toBe(heroe - 1);
    expect(run.compania[1]?.experiencia).toBe(999);
  });
});

// ── Tarea 9 de PLAN-015a (DEC-141): el mercado por Tier y el precio de mercado de las reliquias ─────────────

const rel = (
  id: string,
  tier: "C" | "B" | "A" | "S",
  extra: Record<string, unknown> = {},
  efectos: unknown[] = [{ kind: "utPorTramo", delta: 0 }],
) => ({
  id,
  name: id,
  description: "",
  clase: "reliquia",
  tier,
  familia: "atributos",
  efectos,
  ...extra,
});
const ctxCon = (lista: unknown[]) =>
  withConfig(ctx, (x) => {
    x.reliquias.lista = lista;
  });
const entrar = (c: typeof ctx, seed: number, tenidas: string[] = []): RunState => {
  const r = clone(newRun(c, seed, "guardia"));
  r.visitadas = ["a1e1p0"];
  r.paradas.a1e2p0.tipo = "mercado";
  r.provisiones = 999;
  r.reliquias = tenidas;
  return act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
};

describe("TC-1426 el mercado por Tier", () => {
  it("TC-1426 el mercado solo ofrece reliquias de Tier C y B y nunca de encargo", () => {
    const c = ctxCon([
      rel("a", "A"),
      rel("s", "S"),
      rel("metal_especial", "B", { encargo: true }, []),
      rel("b1", "B"),
      rel("b2", "B"),
      rel("c1", "C"),
      rel("c2", "C"),
    ]);
    const vistas: Record<string, number> = {};
    for (let seed = 0; seed < 200; seed++) {
      for (const a of arts(entrar(c, seed)).filter((x) => x.tipo === "reliquia")) {
        const id = a.reliquiaId ?? "";
        vistas[id] = (vistas[id] ?? 0) + 1;
      }
    }
    expect(Object.keys(vistas).sort()).toEqual(["b1", "b2", "c1", "c2"]);
    evidence("TC-1426", "mercado-por-tier.json", vistas);
  });
});

describe("TC-1427 precio de mercado de las reliquias", () => {
  it("TC-1427 con el Sello del barón y el Arca de la capataz, los precios del mercado bajan un 10 % y un 15 % (producto 0,765), redondeando hacia arriba", () => {
    const sello = rel("sello_baron", "B", {}, [{ kind: "precioMercado", factor: 0.9 }]);
    const arca = rel("arca_capataz", "B", {}, [{ kind: "precioMercado", factor: 0.85 }]);
    const c = ctxCon([sello, arca, rel("otra", "B")]);
    const sin = entrar(c, 9);
    const con = entrar(c, 9, ["sello_baron", "arca_capataz"]);
    const solo = entrar(c, 9, ["sello_baron"]);
    const f = 0.9 * 0.85;
    expect(f).toBeCloseTo(0.765, 10);
    const filas: unknown[] = [];
    for (const a of arts(con)) {
      if (a.tipo === "recluta" && a.unidad) {
        const base = unitCost(c.catalog, a.unidad.unitId, a.unidad.rank) ?? 0;
        expect(a.coste.provisiones).toBe(ceil(base * c.config.mercado.multPrecio * f));
      }
    }
    const precio = (r: RunState, tipo: ArticuloMercado["tipo"]) => art(r, tipo)?.coste.provisiones;
    const mm = c.config.mercado;
    expect(precio(con, "curar")).toBe(ceil(mm.curar * mm.multPrecio * f));
    expect(precio(con, "quitarAfliccion")).toBe(ceil(mm.quitarAfliccion * mm.multPrecio * f));
    expect(precio(con, "quitarMaldicion")).toBe(ceil(mm.quitarMaldicion * mm.multPrecio * f));
    expect(precio(con, "quitarCicatriz")).toBe(ceil(mm.quitarCicatriz * mm.multPrecio * f));
    expect(precio(solo, "quitarCicatriz")).toBe(ceil(mm.quitarCicatriz * mm.multPrecio * 0.9));
    expect(precio(sin, "quitarCicatriz")).toBe(ceil(mm.quitarCicatriz * mm.multPrecio));
    expect(precio(con, "quitarCicatriz") ?? 0).toBeLessThan(precio(sin, "quitarCicatriz") ?? 0);
    // La reliquia (con precio base fijo) y la plaza de despliegue también llevan el factor.
    const fijo = withConfig(c, (x) => {
      x.mercado.reliquias.precioMin = 40;
      x.mercado.reliquias.precioMax = 40;
    });
    const conFijo = entrar(fijo, 9, ["sello_baron", "arca_capataz"]);
    expect(precio(conFijo, "reliquia")).toBe(ceil(40 * mm.multPrecio * f));
    expect(precio(entrar(fijo, 9, []), "reliquia")).toBe(ceil(40 * mm.multPrecio));
    const cc = c.config.compania;
    const plazaBase = (cc.preciosPlaza[0] ?? 0) * cc.multPrecioPlaza;
    expect(precio(con, "plaza")).toBe(ceil(plazaBase * f));
    expect(precio(sin, "plaza")).toBe(ceil(plazaBase));
    filas.push({
      tipo: "reliquia",
      sin: ceil(40 * mm.multPrecio),
      con: precio(conFijo, "reliquia"),
    });
    filas.push({ tipo: "plaza", sin: precio(sin, "plaza"), con: precio(con, "plaza") });
    for (const tipo of ["curar", "quitarAfliccion", "quitarMaldicion", "quitarCicatriz"] as const)
      filas.push({
        tipo,
        sin: precio(sin, tipo),
        solo: precio(solo, tipo),
        con: precio(con, tipo),
      });
    evidence("TC-1427", "precios-con-descuento.json", filas);
  });

  // Revisión final de PLAN-015a (DEC-149): alcance de precioMercado.
  const sello = rel("sello_baron", "B", {}, [{ kind: "precioMercado", factor: 0.9 }]);

  it("TC-1427 [alternativo] en el campamento la plaza y el recluta no llevan el descuento del mercado", () => {
    const c = ctxCon([sello]);
    const acampar = (tenidas: string[]): RunState => {
      const r = clone(newRun(c, 9, "guardia", { muertePermanente: true }));
      r.visitadas = ["a1e1p0"];
      r.paradas.a1e2p0.tipo = "campamento";
      r.provisiones = 999;
      r.reliquias = tenidas;
      return act(c, r as RunState, { type: "elegirParada", paradaId: "a1e2p0" });
    };
    const sin = acampar([]);
    const con = acampar(["sello_baron"]);
    expect(con.fase).toBe("campamento");
    const plaza = (r: RunState) =>
      r.pendiente?.fase === "campamento" ? r.pendiente.plaza?.coste.provisiones : undefined;
    const recluta = (r: RunState) =>
      r.pendiente?.fase === "campamento" ? r.pendiente.recluta?.coste.provisiones : undefined;
    const cc = c.config.compania;
    expect(plaza(con)).toBe(ceil((cc.preciosPlaza[0] ?? 0) * cc.multPrecioPlaza));
    expect(plaza(con)).toBe(plaza(sin));
    expect(slotOffer(c, con).precio).toBe(plaza(sin));
    expect(recluta(con)).toBe(recluta(sin));
    // En el mercado, la misma plaza sí lleva el descuento.
    const mercado = entrar(c, 9, ["sello_baron"]);
    expect(art(mercado, "plaza")?.coste.provisiones).toBe(
      ceil((cc.preciosPlaza[0] ?? 0) * cc.multPrecioPlaza * 0.9),
    );
    evidence("TC-1427", "campamento-sin-descuento.json", {
      campamento: {
        plazaSin: plaza(sin),
        plazaCon: plaza(con),
        reclutaSin: recluta(sin),
        reclutaCon: recluta(con),
      },
      mercadoPlazaCon: art(mercado, "plaza")?.coste.provisiones,
    });
  });

  it("TC-1427 comprar el Sello del barón en un mercado abarata al momento el resto de ese mercado", () => {
    const c = withConfig(ctxCon([sello]), (x) => {
      x.mercado.reliquias.precioMin = 40;
      x.mercado.reliquias.precioMax = 40;
    });
    const mm = c.config.mercado;
    const cc = c.config.compania;
    const antes = entrar(c, 9);
    const articulo = arts(antes).find((a) => a.reliquiaId === "sello_baron");
    expect(articulo?.coste.provisiones).toBe(ceil(40 * mm.multPrecio));
    const tras = act(c, antes, { type: "comprar", articuloId: articulo?.id ?? "" });
    expect(tras.reliquias).toContain("sello_baron");
    const precio = (r: RunState, tipo: ArticuloMercado["tipo"]) => art(r, tipo)?.coste.provisiones;
    // El Sello comprado conserva lo que costó; el resto baja un 10 %.
    expect(arts(tras).find((a) => a.reliquiaId === "sello_baron")?.coste.provisiones).toBe(
      ceil(40 * mm.multPrecio),
    );
    expect(precio(tras, "quitarCicatriz")).toBe(ceil(mm.quitarCicatriz * mm.multPrecio * 0.9));
    expect(precio(tras, "curar")).toBe(ceil(mm.curar * mm.multPrecio * 0.9));
    expect(precio(tras, "plaza")).toBe(ceil((cc.preciosPlaza[0] ?? 0) * cc.multPrecioPlaza * 0.9));
    for (const a of arts(tras))
      if (a.tipo === "recluta" && a.unidad)
        expect(a.coste.provisiones).toBe(
          ceil((unitCost(c.catalog, a.unidad.unitId, a.unidad.rank) ?? 0) * mm.multPrecio * 0.9),
        );
    const filas = (
      ["curar", "quitarAfliccion", "quitarMaldicion", "quitarCicatriz", "plaza"] as const
    ).map((tipo) => ({ tipo, antes: precio(antes, tipo), tras: precio(tras, tipo) }));
    evidence("TC-1427", "sello-comprado-en-el-mercado.json", filas);
  });
});

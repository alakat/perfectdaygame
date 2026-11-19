/** TC-446 (HU-044, feliz) y TC-447 (HU-044, error): botín y ascensos. */
import { ATTRS } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { applyAction, legalActions, unitMaxPv, type RunAction, type RunState } from "../src";
import { act, newRun, sinAscensos, toBattle, winFake, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

// Botín de prueba: las tres entradas de R1 siempre ofrecidas (los números salen de la propia configuración).
const ctx = withConfig(lineal(sendaCtx()), (c) => {
  c.botin.opciones = 3;
  c.botin.tabla = c.botin.tabla.filter((t: { id: string }) =>
    ["galon", "vendas", "provisiones"].includes(t.id),
  );
  for (const t of c.botin.tabla) t.peso = 1;
});
const tabla = (id: string) => ctx.config.botin.tabla.find((t) => t.id === id);
const atBotin = (seed = 5): RunState => winFake(ctx, toBattle(ctx, newRun(ctx, seed, "guardia")));
const ofertas = (r: RunState) => (r.pendiente?.fase === "botin" ? r.pendiente.opciones : []);

describe("TC-446 botín y ascenso", () => {
  it("TC-446 la oferta es la misma con la misma semilla y trae opciones de la tabla", () => {
    const a = ofertas(atBotin(5));
    expect(a.map((o) => o.id)).toEqual(ofertas(atBotin(5)).map((o) => o.id));
    expect(a).toHaveLength(ctx.config.botin.opciones);
    for (const o of a) expect(tabla(o.id)).toBeDefined();
    evidence("TC-446", "oferta.json", a);
  });

  it("TC-446 vendas curan su fracción y provisiones suman su cantidad", () => {
    const m = clone(atBotin());
    for (const u of m.compania) u.pv = 1;
    const run = m as RunState;
    const cura = tabla("vendas")?.efectos[0];
    const v = act(ctx, run, { type: "elegirBotin", opcionId: "vendas" });
    for (const u of v.compania) {
      const f = cura?.kind === "curar" ? cura.fraccion : 0;
      expect(u.pv).toBe(
        Math.min(unitMaxPv(ctx, v, u.key), 1 + Math.round(f * unitMaxPv(ctx, v, u.key))),
      );
    }
    const prov = tabla("provisiones")?.efectos[0];
    const p = act(ctx, run, { type: "elegirBotin", opcionId: "provisiones" });
    expect(p.provisiones - run.provisiones).toBe(
      prov?.kind === "provisiones" ? prov.cantidad : NaN,
    );
    expect(sinAscensos(ctx, p).fase).toBe("mapa");
  });

  it("TC-446 un galón que alcanza el umbral abre el ascenso con 2 atributos distintos por punto", () => {
    const umbral = ctx.config.galones.umbrales["2"] ?? 0;
    const run = clone(atBotin());
    run.compania[0].galones = umbral - 1;
    const antes = run.compania[0] as unknown as RunState["compania"][number];
    let r = act(ctx, run, { type: "elegirBotin", opcionId: "galon", unidad: "u1" });
    expect(r.fase).toBe("ascenso");
    const pts =
      (ctx.catalog.ranks.find((x) => x.rank === 2)?.attrPoints ?? 0) -
      (ctx.catalog.ranks.find((x) => x.rank === 1)?.attrPoints ?? 0);
    const p = r.pendiente;
    expect(p?.fase === "ascenso" && p.puntos).toBe(pts);
    const elegidos: string[] = [];
    for (let i = 0; i < pts; i++) {
      const q = r.pendiente;
      if (q?.fase !== "ascenso") throw new Error("sin ascenso");
      expect(q.opciones).toHaveLength(2);
      expect(new Set(q.opciones).size).toBe(2);
      expect(q.punto).toBe(i + 1);
      const attr = q.opciones[0] ?? "ATQ";
      elegidos.push(attr);
      r = act(ctx, r, { type: "asignarAscenso", unidad: "u1", attr });
    }
    const u = r.compania.find((x) => x.key === "u1");
    expect(u?.rank).toBe(2);
    // Otras unidades pueden ascender también con los galones de la batalla: no son de este caso.
    expect(r.pendiente?.fase === "ascenso" ? r.pendiente.unidad : null).not.toBe("u1");
    expect(sinAscensos(ctx, r).fase).toBe("mapa");
    const total = ATTRS.reduce((s, a) => s + (u?.attrs[a] ?? 0) - antes.attrs[a], 0);
    expect(total).toBe(pts);
    expect(r.cronica.some((e) => e.tipo === "ascenso" && e.unidad === "u1" && e.rango === 2)).toBe(
      true,
    );
    evidence("TC-446", "ascenso.json", { elegidos, attrs: u?.attrs, eventos: r.cronica.slice(-8) });
  });

  it("TC-446 los atributos ofrecidos son los mismos con la misma semilla", () => {
    const go = () => {
      const run = clone(atBotin(12));
      run.compania[1].galones = 999;
      return act(ctx, run, { type: "elegirBotin", opcionId: "provisiones" }).pendiente;
    };
    expect(go()).toEqual(go());
  });
});

describe("TC-447 [alternativo] opciones, unidades y atributos no válidos", () => {
  const codes: Record<string, string> = {};
  const code = (name: string, run: RunState, a: RunAction) => {
    const r = applyAction(ctx, run, a);
    codes[name] = r.ok ? "ok" : r.code;
    return codes[name];
  };

  it("TC-447 [alternativo] OPCION_DESCONOCIDA y FALTA_UNIDAD en el botín", () => {
    const run = atBotin();
    expect(code("opcion", run, { type: "elegirBotin", opcionId: "tesoro" })).toBe(
      "OPCION_DESCONOCIDA",
    );
    expect(code("faltaUnidad", run, { type: "elegirBotin", opcionId: "galon" })).toBe(
      "FALTA_UNIDAD",
    );
    expect(
      code("unidadDesconocida", run, { type: "elegirBotin", opcionId: "galon", unidad: "u42" }),
    ).toBe("UNIDAD_DESCONOCIDA");
    expect(
      legalActions(ctx, run).filter((a) => a.type === "elegirBotin" && a.opcionId === "galon"),
    ).toHaveLength(run.compania.length);
  });

  it("TC-447 [alternativo] ATRIBUTO_NO_OFRECIDO con otro atributo o con otra unidad", () => {
    const run = clone(atBotin());
    run.compania[0].galones = 999;
    const r = act(ctx, run, { type: "elegirBotin", opcionId: "provisiones" });
    const p = r.pendiente;
    if (p?.fase !== "ascenso") throw new Error("sin ascenso");
    const fuera = ATTRS.find((a) => !p.opciones.includes(a)) ?? "VIT";
    expect(code("atributo", r, { type: "asignarAscenso", unidad: p.unidad, attr: fuera })).toBe(
      "ATRIBUTO_NO_OFRECIDO",
    );
    expect(
      code("otraUnidad", r, { type: "asignarAscenso", unidad: "u2", attr: p.opciones[0] ?? "ATQ" }),
    ).toBe("ATRIBUTO_NO_OFRECIDO");
    expect(code("enMapa", newRun(ctx), { type: "asignarAscenso", unidad: "u1", attr: "ATQ" })).toBe(
      "FASE_INCORRECTA",
    );
    evidence("TC-447", "codigos.json", codes);
  });
});

/**
 * Enseñanzas de rival (N3-03; ESP-012 §4.4, regla 13; ESP-010 §4.9): TC-775 (vistas, trofeo y botín), TC-776
 * (mercado y uso en batalla) y TC-777 [alternativo] (sin candidatas, pieza excluida, sin hueco de acción).
 */
import { describe, expect, it } from "vitest";
import { parseSendaConfig } from "@perfectday/content";
import { battleSetup, playBattle } from "../src/battle";
import { validateRunCatalog, variantId } from "../src/catalog";
import { rivalTeachings, teach } from "../src/effects";
import { marketPending } from "../src/market";
import { lootOffer } from "../src/stops";
import { applyAction } from "../src/run";
import type { Parada, RivalPendiente, RunEvent, RunState } from "../src/types";
import { act, enFase, ganarParada, lineal, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const real = sendaCtx();
const ctx = lineal(real);
const R = (unitId: string) => ({ unitId, rank: 1, sentencia: false });
const rivalDe = (...ids: string[]): Pick<RivalPendiente, "asaltos"> => ({
  asaltos: [{ nombre: "prueba", despliegue: "zona", units: ids.map(R) }],
});
const ensenables = new Set(real.config.rivales.ensenables.map((e) => e.id));

describe("TC-775 enseñanzas de rival: vistas, trofeo y botín", () => {
  it("TC-775 rivalTeachings: las enseñables que lleva el rival, sin repetir, en orden de aparición y con su portador", () => {
    const run = enFase(ctx, "mapa");
    const c = rivalTeachings(
      ctx,
      run,
      rivalDe(
        "unit.rival_morralla",
        "unit.rival_escudero",
        "unit.rival_escudero",
        "unit.rival_chaman",
      ),
    );
    expect(c.map((x) => x.portador)).toEqual(
      c.map((x) => (x.id.startsWith("spell.") ? "unit.rival_chaman" : "unit.rival_escudero")),
    );
    for (const x of c) expect(ensenables.has(x.id)).toBe(true);
    expect(new Set(c.map((x) => x.id)).size).toBe(c.length);
    expect(c.length).toBeGreaterThan(0);
    evidence("TC-775", "candidatas.json", c);
  });

  it("TC-775 al ganar una parada, sus enseñables pasan a ensenanzasVistas (sin repetir)", () => {
    // La primera senda (desde la semilla 1) cuyo primer rival lleva alguna enseñable.
    let run = enFase(ctx, "despliegue", { seed: 1 });
    for (let seed = 2; seed < 200; seed++) {
      const q = run.pendiente;
      if (q?.fase === "despliegue" && rivalTeachings(ctx, run, q.rival).length > 0) break;
      run = enFase(ctx, "despliegue", { seed });
    }
    const p = run.pendiente;
    if (p?.fase !== "despliegue") throw new Error("fase");
    const esperadas = rivalTeachings(ctx, run, p.rival).map((x) => x.id);
    expect(esperadas.length).toBeGreaterThan(0);
    run = ganarParada(ctx, run);
    expect(run.ensenanzasVistas).toEqual(esperadas);
    expect(new Set(run.ensenanzasVistas).size).toBe(run.ensenanzasVistas.length);
    evidence("TC-775", "vistas.json", { rival: p.rival.plantillaId, vistas: run.ensenanzasVistas });
  });

  it("TC-775 trofeo en élite y jefe: «Lo llevaba: <unidad>», sorteado entre las de la parada, y se aprende con origen trofeo", () => {
    const run = enFase(ctx, "mapa");
    const cands = rivalTeachings(ctx, run, rivalDe("unit.rival_escudero", "unit.rival_hostigador"));
    for (const origen of ["elite", "jefe"] as const) {
      const ops = lootOffer(ctx, run, "p-prueba", origen, cands);
      const t = ops.find((o) => o.id === "trofeo");
      const e = t?.efectos[0];
      expect(e?.kind).toBe("ensenanza");
      const c = cands.find((x) => e?.kind === "ensenanza" && x.id === e.id);
      expect(c).toBeDefined();
      const nombre =
        ctx.catalog.units[c?.portador ?? ""]?.name ??
        real.config.rivales.catalogo.units[c?.portador ?? ""]?.name;
      expect(t?.descripcion).toBe(`Lo llevaba: ${nombre}`);
      // Determinista: misma semilla y parada, mismo trofeo.
      expect(lootOffer(ctx, run, "p-prueba", origen, cands).find((o) => o.id === "trofeo")).toEqual(
        t,
      );
    }
    // Elegir el trofeo en la fase de botín: la unidad aprende la pieza con origen «trofeo».
    let r = enFase(ctx, "botin", { seed: 5 });
    const pb = r.pendiente;
    if (pb?.fase !== "botin") throw new Error("fase");
    const opciones = lootOffer(ctx, r, pb.paradaId, "elite", cands);
    r = { ...r, pendiente: { ...pb, origen: "elite", opciones } };
    const trofeo = opciones.find((o) => o.id === "trofeo");
    const u = r.compania.find((x) => x.ensenanzas.length === 0)?.key ?? "u1";
    const res = applyAction(ctx, r, { type: "elegirBotin", opcionId: "trofeo", unidad: u });
    if (!res.ok) throw new Error(res.code);
    const ap = res.eventos.find((e) => e.tipo === "ensenanzaAprendida") as Extract<
      RunEvent,
      { tipo: "ensenanzaAprendida" }
    >;
    expect(ap.origen).toBe("trofeo");
    expect(trofeo?.efectos[0]?.kind === "ensenanza" && ap.id).toBe(
      trofeo?.efectos[0]?.kind === "ensenanza" ? trofeo.efectos[0].id : null,
    );
    evidence("TC-775", "trofeo.json", { trofeo, aprendida: ap });
  });

  it("TC-775 botín: con probBotin 1 la opción de enseñanza es de rival; con probBotin 0, nunca", () => {
    const solo = (p: number) =>
      withConfig(ctx, (c) => {
        c.botin.tabla = c.botin.tabla.filter((t: { id: string }) => t.id === "ensenanza");
        c.botin.opciones = 1;
        c.rivales.ensenanzaDeRival.probBotin = p;
      });
    const run = enFase(ctx, "mapa");
    const cands = rivalTeachings(ctx, run, rivalDe("unit.rival_escudero"));
    const salida: unknown[] = [];
    for (let k = 0; k < 30; k++) {
      const siempre = lootOffer(solo(1), run, `p${k}`, "batalla", cands)[0];
      const e = siempre?.efectos[0];
      expect(e?.kind === "ensenanza" && cands.some((x) => x.id === e.id)).toBe(true);
      expect(siempre?.descripcion.startsWith("Lo llevaba: ")).toBe(true);
      const nunca = lootOffer(solo(0), run, `p${k}`, "batalla", cands)[0]?.efectos[0];
      expect(nunca?.kind === "ensenanza" && ensenables.has(nunca.id)).toBe(false);
      salida.push({ siempre: e, nunca });
    }
    evidence("TC-775", "botin.json", salida);
  });
});

describe("TC-776 enseñanzas de rival: mercado y uso en batalla", () => {
  const conVistas = (run: RunState, vistas: string[]): RunState => ({
    ...run,
    ensenanzasVistas: vistas,
  });
  /** Una parada de la senda llevada al acto pedido (el mercado solo mira su id y su acto). */
  const paradaDe = (run: RunState, acto: number): Parada => ({
    ...(Object.values(run.paradas)[0] as Parada),
    acto,
  });

  it("TC-776 desde el acto actoMercado una oferta de enseñanza sale de las vistas, al precio de su tipo más el recargo; en el acto 1, ninguna", () => {
    const c = withConfig(ctx, (cfg) => (cfg.mercado.multPrecio = 1.25));
    // La pieza sale de la lista de la configuración (la calibra el carril S, §8.1), no de un id fijo.
    const e0 = c.config.rivales.ensenables[0];
    if (!e0) throw new Error("sin enseñanzas de rival");
    const run = conVistas(enFase(c, "mapa"), [e0.id]);
    const m = c.config.mercado;
    const acto = c.config.rivales.ensenanzaDeRival.actoMercado;
    const p2 = marketPending(c, run, paradaDe(run, acto));
    const arts = p2.fase === "mercado" ? p2.articulos : [];
    const a = arts.find((x) => x.tipo === "ensenanza" && x.ensenanza?.id === e0.id);
    expect(a?.coste.provisiones).toBe(
      Math.ceil((m.ensenanzas[e0.tipo] + e0.recargo) * 1.25 - 1e-9),
    );
    expect(arts.filter((x) => x.tipo === "ensenanza")).toHaveLength(m.ensenanzas.ofertas);
    for (let acto1 = 1; acto1 < acto; acto1++) {
      const p1 = marketPending(c, run, paradaDe(run, acto1));
      const ens = p1.fase === "mercado" ? p1.articulos.filter((x) => x.tipo === "ensenanza") : [];
      expect(ens.some((x) => ensenables.has(x.ensenanza?.id ?? ""))).toBe(false);
    }
    evidence("TC-776", "mercado.json", a);
  });

  it("TC-776 una unidad que aprende una enseñanza de rival la usa en la batalla siguiente y el catálogo derivado valida", () => {
    const salida: Record<string, unknown> = {};
    for (const e of ctx.config.rivales.ensenables) {
      let run = enFase(ctx, "despliegue", { seed: 2 });
      const u = run.compania.find((x) => x.ensenanzas.length === 0);
      if (!u) throw new Error("sin unidad");
      run = teach(ctx, run, u.key, e.tipo, e.id, "trofeo", []);
      expect(run.compania.find((x) => x.key === u.key)?.ensenanzas.at(-1)?.id).toBe(e.id);
      const p = run.pendiente;
      if (p?.fase !== "despliegue") throw new Error("fase");
      run = act(ctx, run, { type: "desplegar", unidades: [u.key] });
      const setup = battleSetup(ctx, run);
      const def = setup.catalog.units[variantId(u.key)];
      if (e.tipo === "apoyo") expect(def?.supportId).toBe(e.id);
      else expect(def?.actions).toContain(e.id);
      expect(validateRunCatalog(setup.catalog).ok).toBe(true);
      expect(() => playBattle(ctx, setup)).not.toThrow();
      salida[e.id] = { unidad: def?.id, acciones: def?.actions, apoyo: def?.supportId };
    }
    evidence("TC-776", "uso-en-batalla.json", salida);
  }, 60_000);
});

describe("TC-777 [alternativo] enseñanzas de rival: sin candidatas, piezas excluidas y sin hueco", () => {
  it("TC-777 [alternativo] sin candidatas no hay trofeo y el botín es el de siempre", () => {
    const run = enFase(ctx, "mapa");
    const cands = rivalTeachings(ctx, run, rivalDe("unit.rival_morralla", "unit.rival_acechador"));
    expect(cands).toEqual([]);
    for (const origen of ["elite", "jefe"] as const) {
      expect(lootOffer(ctx, run, "p", origen, cands).some((o) => o.id === "trofeo")).toBe(false);
      expect(lootOffer(ctx, run, "p", origen, cands)).toEqual(lootOffer(ctx, run, "p", origen));
    }
    // Sin vistas, el mercado no ofrece ninguna de rival.
    const p = marketPending(ctx, run, {
      ...(Object.values(run.paradas)[0] as Parada),
      acto: ctx.config.rivales.ensenanzaDeRival.actoMercado,
    });
    const ens = p.fase === "mercado" ? p.articulos.filter((x) => x.tipo === "ensenanza") : [];
    expect(ens.some((x) => ensenables.has(x.ensenanza?.id ?? ""))).toBe(false);
  });

  it("TC-777 [alternativo] «Sentencia» y las piezas que no son del catálogo de rivales o de su tipo no se pueden declarar enseñables", () => {
    const casos: [string, { id: string; tipo: string }][] = [
      ["sentencia", { id: real.config.rivales.sentencia.spellId, tipo: "hechizo" }],
      ["tipo equivocado", { id: "weapon.rival_alabarda", tipo: "hechizo" }],
      ["no existe", { id: "weapon.rival_nada", tipo: "arma" }],
      ["del catálogo base", { id: "weapon.bow", tipo: "arma" }],
      [
        "repetida",
        {
          id: real.config.rivales.ensenables[0]?.id ?? "",
          tipo: real.config.rivales.ensenables[0]?.tipo ?? "",
        },
      ],
    ];
    const salida: Record<string, boolean> = {};
    for (const [nombre, e] of casos) {
      const c = clone(real.config);
      c.rivales.ensenables.push({ ...e, recargo: 10 });
      const r = parseSendaConfig(c);
      salida[nombre] = r.ok;
      expect(r.ok, nombre).toBe(false);
    }
    // Aunque el rival lleve «Sentencia», no es candidata.
    const run = enFase(ctx, "mapa");
    const c2 = withConfig(ctx, (cfg) => {
      cfg.rivales.catalogo.units["unit.rival_chaman"].actions.push(cfg.rivales.sentencia.spellId);
    });
    expect(
      rivalTeachings(c2, run, rivalDe("unit.rival_chaman")).some(
        (x) => x.id === c2.config.rivales.sentencia.spellId,
      ),
    ).toBe(false);
    evidence("TC-777", "excluidas.json", salida);
  });

  it("TC-777 [alternativo] un trofeo de arma no se puede dar a una unidad sin hueco de acción", () => {
    let r = enFase(ctx, "botin", { seed: 5 });
    const pb = r.pendiente;
    if (pb?.fase !== "botin") throw new Error("fase");
    const max = ctx.config.ensenanzas.accionesMax;
    const cands = [
      { id: "weapon.rival_alabarda", tipo: "arma" as const, portador: "unit.rival_escudero" },
    ];
    // u1 con todas sus acciones ocupadas.
    const lleno = clone(r);
    const u1 = lleno.compania[0];
    const base = ctx.catalog.units[u1.unitId]?.actions.length ?? 0;
    u1.ensenanzas = Array.from({ length: Math.max(0, max - base) }, () => ({
      tipo: "arma",
      id: "weapon.knife",
    }));
    r = lleno as RunState;
    const opciones = lootOffer(ctx, r, pb.paradaId, "jefe", cands);
    r = { ...r, pendiente: { ...pb, origen: "jefe", opciones } };
    const res = applyAction(ctx, r, { type: "elegirBotin", opcionId: "trofeo", unidad: u1.key });
    expect(res.ok === false && res.code).toBe("ACCIONES_MAXIMAS");
    evidence("TC-777", "sin-hueco.json", { unidad: u1.key, codigo: res.ok ? null : res.code });
  });
});

/** TC-452 (HU-047, feliz) y TC-453 (HU-047, error): luz de la batalla y afinidad de luz de los dos bandos. */
import type { Attrs, Luz } from "@perfectday/content";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  lightAt,
  subSeed,
  unitAffinity,
  unitAttrs,
  type RunState,
  type SendaCtx,
} from "../src";
import { act, fakeOutcome, newRun, resolve, toBattle, withConfig, lineal } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

// Configuración de prueba: tabla de luz propia y una compañía diurna + crepuscular + neutra.
const ctx: SendaCtx = withConfig(lineal(sendaCtx()), (c) => {
  c.luz.reglas = {
    diurna: [
      { luz: "dia", attr: "propio", delta: 1 },
      { luz: "noche", attr: "propio", delta: -1 },
    ],
    nocturna: [
      { luz: "noche", attr: "propio", delta: 1 },
      { luz: "dia", attr: "propio", delta: -1 },
    ],
    crepuscular: [
      { luz: "crepusculo", attr: "propio", delta: 2 },
      { luz: "crepusculo", attr: "INI", delta: 1 },
    ],
    neutra: [],
  };
  c.luz.porUnidad = {
    "unit.soldier": { afinidad: "diurna", attr: "ATQ" },
    "unit.druid": { afinidad: "crepuscular", attr: "AM" },
    "unit.goliath": { afinidad: "neutra", attr: null },
    "unit.mage": { afinidad: "nocturna", attr: "AM" },
  };
  c.luz.porClase = {};
  c.companias.push({
    id: "prueba",
    name: "Prueba de luz",
    description: "Diurna, crepuscular y neutra.",
    units: [
      { unitId: "unit.soldier", rank: 1 },
      { unitId: "unit.druid", rank: 1 },
      { unitId: "unit.goliath", rank: 1 },
    ],
  });
});
const reglas = ctx.config.luz.reglas;
/** Ajustes esperados de una unidad con una luz, calculados desde la configuración de prueba. */
function expected(unitId: string, luz: Luz): Partial<Attrs> {
  const def = unitAffinity(ctx, unitId);
  const out: Record<string, number> = {};
  for (const r of reglas[def.afinidad]) {
    if (r.luz !== luz) continue;
    const a = r.attr === "propio" ? def.attr : r.attr;
    if (a) out[a] = (out[a] ?? 0) + r.delta;
  }
  return out;
}
const diff = (a: Attrs, b: Attrs) =>
  Object.fromEntries(
    Object.entries(a).flatMap(([k, v]) =>
      v !== b[k as keyof Attrs] ? [[k, v - b[k as keyof Attrs]]] : [],
    ),
  );
/** Senda con atributos altos (para que el suelo 1 no actúe) y el reloj a una hora dada. */
function run(reloj = 600): RunState {
  const r = clone(newRun(ctx, 5, "prueba"));
  for (const u of r.compania) for (const k of Object.keys(u.attrs)) u.attrs[k] = 4;
  r.reloj = reloj;
  r.ultimaAcampada = reloj;
  return r as RunState;
}

describe("TC-452 luz de la batalla y afinidad de luz", () => {
  it("TC-452 diurna suma de día y resta de noche; crepuscular suma en alba y ocaso; neutra no cambia", () => {
    const r = run();
    const tabla: Record<string, unknown> = {};
    for (const u of r.compania) {
      for (const luz of ["dia", "crepusculo", "noche"] as const) {
        const d = diff(unitAttrs(ctx, r, u.key, luz), unitAttrs(ctx, r, u.key));
        expect(d).toEqual(expected(u.unitId, luz));
        tabla[`${u.unitId}@${luz}`] = d;
      }
    }
    expect(expected("unit.soldier", "dia")).toEqual({ ATQ: 1 });
    expect(expected("unit.soldier", "noche")).toEqual({ ATQ: -1 });
    expect(expected("unit.druid", "crepusculo")).toEqual({ AM: 2, INI: 1 });
    expect(expected("unit.goliath", "noche")).toEqual({});
    // Alba y ocaso son las dos franjas con luz de crepúsculo.
    const crep = ctx.config.reloj.franjas.filter((f) => f.luz === "crepusculo");
    for (const f of crep) expect(lightAt(ctx.config, f.desde)).toBe("crepusculo");
    evidence("TC-452", "afinidades.json", tabla);
  });

  it("TC-452 pendiente.ajustes y ajustesRival siguen la tabla; coinciden con unitAttrs con y sin luz", () => {
    const log: unknown[] = [];
    for (const reloj of [400, 600, 1100, 1300]) {
      const r = act(ctx, run(reloj), { type: "elegirParada", paradaId: "a1e1p0" });
      const p = r.pendiente;
      if (p?.fase !== "despliegue") throw new Error("sin despliegue");
      expect(p.luz).toBe(lightAt(ctx.config, p.reloj));
      for (const u of r.compania) {
        const nominal: Record<string, number> = {};
        for (const a of p.ajustes[u.key] ?? []) nominal[a.attr] = (nominal[a.attr] ?? 0) + a.delta;
        expect(nominal).toEqual(diff(unitAttrs(ctx, r, u.key, p.luz), unitAttrs(ctx, r, u.key)));
      }
      p.rival.units.forEach((x, i) => {
        const nominal: Record<string, number> = {};
        for (const a of p.ajustesRival[i] ?? []) nominal[a.attr] = (nominal[a.attr] ?? 0) + a.delta;
        expect(nominal).toEqual(expected(x.unitId, p.luz));
      });
      log.push({
        reloj: p.reloj,
        luz: p.luz,
        ajustes: p.ajustes,
        rival: p.rival.units,
        ajustesRival: p.ajustesRival,
      });
    }
    evidence("TC-452", "pendiente.json", log);
  });

  it("TC-452 battleSetup lleva la afinidad de setup.luz en los attrs de los dos bandos", () => {
    const b = toBattle(ctx, act(ctx, run(1300), { type: "elegirParada", paradaId: "a1e1p0" }));
    const setup = battleSetup(ctx, b);
    const p = b.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const [A, B] = setup.armies;
    A?.units.forEach((u, i) => {
      const key = setup.unidades[`A${i + 1}`] ?? "";
      expect(u.attrs).toEqual(unitAttrs(ctx, b, key, setup.luz));
    });
    B?.units.forEach((u, i) => {
      const base = rollRankAttrs(
        ctx.catalog,
        u.unitId,
        u.rank,
        createRng(subSeed(b.seed, "atributos-rival", p.paradaId, i)),
      ).attrs;
      const exp: Record<string, number> = { ...base };
      for (const [k, v] of Object.entries(expected(u.unitId, setup.luz)))
        exp[k] = Math.max(1, (exp[k] ?? 0) + v);
      expect(u.attrs).toEqual(exp);
    });
    evidence("TC-452", "battle-setup.json", { luz: setup.luz, armies: setup.armies });
  });
});

describe("TC-453 [alternativo] bordes de la luz", () => {
  const log: Record<string, unknown> = {};

  it("TC-453 [alternativo] la luz no cambia aunque la batalla cruce de franja", () => {
    // Llegada justo antes de un cambio de franja y batalla larga.
    const b = toBattle(ctx, act(ctx, run(1000), { type: "elegirParada", paradaId: "a1e1p0" }));
    const p = b.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const after = resolve(ctx, b, fakeOutcome(ctx, b, { winner: "A", time: 600 }));
    expect(lightAt(ctx.config, after.reloj)).not.toBe(p.luz);
    const ev = after.cronica.find((e) => e.tipo === "batallaResuelta");
    expect(ev?.tipo === "batallaResuelta" && ev.luz).toBe(p.luz);
    // battleSetup lee pendiente.luz, no run.reloj.
    const movido = { ...clone(b), reloj: b.reloj + 600 } as RunState;
    expect(battleSetup(ctx, movido).armies).toEqual(battleSetup(ctx, b).armies);
    log.cruce = { luz: p.luz, relojFinal: after.reloj, luzFinal: lightAt(ctx.config, after.reloj) };
  });

  it("TC-453 [alternativo] el suelo 1 se aplica tras la afinidad", () => {
    const m = clone(run());
    m.compania[0].attrs.ATQ = 1; // soldado diurno
    const r = m as RunState;
    expect(unitAttrs(ctx, r, "u1", "noche").ATQ).toBe(1);
    expect(unitAttrs(ctx, r, "u1", "dia").ATQ).toBe(2);
  });

  it("TC-453 [alternativo] sin entrada por unidad vale la de su clase; sin ninguna, neutra", () => {
    const porClase = withConfig(ctx, (c) => {
      c.luz.porClase = { "class.goliath": { afinidad: "nocturna", attr: "DEF" } };
      delete c.luz.porUnidad["unit.goliath"];
    });
    expect(unitAffinity(porClase, "unit.goliath")).toEqual({ afinidad: "nocturna", attr: "DEF" });
    expect(unitAffinity(ctx, "unit.archer")).toEqual({ afinidad: "neutra", attr: null });
    const r = run();
    expect(unitAttrs(porClase, r, "u3", "noche").DEF).toBe(5);
    log.porClase = unitAffinity(porClase, "unit.goliath");
  });

  it("TC-453 [alternativo] cambiar solo pendiente.luz cambia los attrs de battleSetup", () => {
    const b = toBattle(ctx, act(ctx, run(600), { type: "elegirParada", paradaId: "a1e1p0" }));
    const otra = clone(b);
    otra.pendiente.luz = "noche";
    const dia = battleSetup(ctx, b);
    const noche = battleSetup(ctx, otra as RunState);
    expect(noche.luz).toBe("noche");
    expect(noche.armies).not.toEqual(dia.armies);
    expect(noche.armies[0]?.units[0]?.attrs?.ATQ).toBe(
      (dia.armies[0]?.units[0]?.attrs?.ATQ ?? 0) - 2,
    );
    log.cambio = { dia: dia.armies[0]?.units, noche: noche.armies[0]?.units };
    evidence("TC-453", "bordes.json", log);
  });
});

/**
 * API para la interfaz (ESP-012 §4.3, §4.4 regla 16; DEC-079): TC-596 (desglose de atributos), TC-597
 * (previsualización del ascenso), TC-603 (rival tipo) y TC-604 [alternativo] (previsualización no válida).
 */
import { describe, expect, it } from "vitest";
import { ATTRS, type Attr, type Luz } from "@perfectday/content";
import { createRng, rollRankAttrs } from "@perfectday/rules-core";
import { attrBreakdown, unitAttrs } from "../src/attrs";
import { rivalCatalog, withUnitAdjustments } from "../src/catalog";
import { typicalRival } from "../src/rival";
import { subSeed } from "../src/rng";
import { previewAscension } from "../src/run";
import type { RunState, SendaCtx } from "../src/types";
import { act, enFase, newRun, randomRun, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
const LUCES: readonly (Luz | undefined)[] = [undefined, "dia", "crepusculo", "noche"];
/** Umbral bajo: la primera batalla ganada abre un ascenso. */
const ctxAsc: SendaCtx = withConfig(base, (c) => {
  c.experiencia.umbrales = { "2": 1, "3": 2, "4": 3, "5": 4 };
});

describe("TC-596 desglose de atributos por origen", () => {
  it("TC-596 attrBreakdown(...)[attr].efectivo === unitAttrs(...)[attr] para toda unidad, luz y atributo en 50 sendas al azar", () => {
    let comprobados = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const estados: RunState[] = [];
      let paso = 0;
      const fin = randomRun(
        base,
        seed,
        ["guardia", "cazadores", "circulo"][seed % 3] ?? "guardia",
        (r) => {
          if (paso++ % 7 === 0) estados.push(r);
        },
      );
      estados.push(fin);
      for (const r of estados) {
        for (const u of r.compania) {
          for (const luz of LUCES) {
            const d = attrBreakdown(base, r, u.key, luz);
            const a = unitAttrs(base, r, u.key, luz);
            for (const k of ATTRS) {
              expect(d[k].efectivo).toBe(a[k]);
              comprobados++;
            }
          }
        }
      }
    }
    evidence("TC-596", "desglose-50-sendas.json", { comprobados });
  }, 60_000); // 50 sendas al azar: pasa de 5 s con la suite entera en paralelo

  it("TC-596 cada ajuste lleva su causa y su origen: cicatriz, reliquia, aflicción y afinidad", () => {
    const run0 = newRun(base, 3);
    const cic = base.config.caidas.cicatrices[0];
    const afl = base.config.aflicciones.lista.find(
      (a) => a.efecto.kind === "atributo" && a.efecto.luz === undefined,
    );
    if (!cic || !afl) throw new Error("datos");
    const rel = base.config.reliquias.lista.find((r) =>
      r.efectos.some(
        (e) =>
          e.kind === "atributo" && e.luz === undefined && e.filtro.kind === "todas" && !e.bando,
      ),
    );
    if (!rel) throw new Error("sin reliquia de atributo para todas");
    const u0 = run0.compania[0];
    if (!u0) throw new Error("sin unidad");
    const run: RunState = {
      ...run0,
      reloj: 100,
      reliquias: [rel.id],
      compania: run0.compania.map((u) =>
        u.key === u0.key
          ? {
              ...u,
              attrs: { ...u.attrs, [cic.attr]: u.attrs[cic.attr] + cic.delta },
              cicatrices: [{ id: cic.id, attr: cic.attr }],
              aflicciones: [{ id: afl.id, restantes: 2 }],
            }
          : u,
      ),
    };
    const d = attrBreakdown(base, run, u0.key, "noche");
    const todos = ATTRS.flatMap((k) => d[k].ajustes);
    expect(todos).toContainEqual({
      attr: cic.attr,
      delta: cic.delta,
      causa: "cicatriz",
      origen: cic.id,
    });
    expect(todos.some((x) => x.causa === "reliquia" && x.origen === rel.id)).toBe(true);
    expect(todos.some((x) => x.causa === "afliccion" && x.origen === afl.id)).toBe(true);
    // DEC-137: ya no hay ajuste de causa «vigilia».
    expect(todos.map((x) => x.causa as string)).not.toContain("vigilia");
    for (const x of todos.filter((y) => y.causa === "afinidad")) expect(x.origen).toBeNull();
    // base sin cicatrices: la cicatriz es un ajuste y no está en la base.
    expect(d[cic.attr].base).toBe(run0.compania[0]?.attrs[cic.attr]);
    const sinLuz = attrBreakdown(base, run, u0.key);
    expect(ATTRS.flatMap((k) => sinLuz[k].ajustes).some((x) => x.causa === "afinidad")).toBe(false);
    evidence("TC-596", "desglose-con-origenes.json", d);
  });
});

/** Senda en fase de ascenso (ESP-012 §8.2, `enFase`). */
const enAscenso = (seed = 1): RunState => enFase(ctxAsc, "ascenso", { seed });

describe("TC-597 previsualización del ascenso", () => {
  it("TC-597 despues es la unidad que deja asignarAscenso con ese atributo, sin cambiar la senda", () => {
    const filas: unknown[] = [];
    for (const seed of [1, 2, 3]) {
      const run = enAscenso(seed);
      const p = run.pendiente;
      if (p?.fase !== "ascenso") throw new Error("fase");
      const copia = JSON.stringify(run);
      for (const attr of p.opciones) {
        const v = previewAscension(ctxAsc, run, p.unidad, attr);
        if (!v.ok) throw new Error(v.code);
        const tras = act(ctxAsc, run, { type: "asignarAscenso", unidad: p.unidad, attr });
        const u = tras.compania.find((x) => x.key === p.unidad);
        expect(v.despues).toEqual(u);
        expect(v.antes).toEqual(run.compania.find((x) => x.key === p.unidad));
        expect(v.attrsDespues).toEqual(unitAttrs(ctxAsc, tras, p.unidad));
        expect(v.attrsAntes).toEqual(unitAttrs(ctxAsc, run, p.unidad));
        expect(v.attrsDespues[attr]).toBeGreaterThanOrEqual(v.attrsAntes[attr]);
        expect(v.pvMaxDespues).toBeGreaterThanOrEqual(v.pvMaxAntes);
        filas.push({ seed, unidad: p.unidad, attr, antes: v.attrsAntes, despues: v.attrsDespues });
      }
      expect(JSON.stringify(run)).toBe(copia);
    }
    evidence("TC-597", "previsualizacion.json", filas);
  });
});

describe("TC-603 rival tipo: el soldado de rango 1", () => {
  it("TC-603 typicalRival es rivales.rivalTipo a rango 1 con los atributos de rollRankAttrs y la semilla fija", () => {
    const t = typicalRival(base);
    const id = base.config.rivales.rivalTipo;
    expect(t.unitId).toBe(id);
    expect(t.rank).toBe(1);
    const cat = rivalCatalog(base);
    const esperado = rollRankAttrs(cat, id, 1, createRng(subSeed(0, "rival-tipo", id, 1))).attrs;
    expect(t.attrs).toEqual(esperado);
    expect(t.unit).toBe(cat.units[id]);
    expect(t.pvMax).toBe(Math.round(esperado.VIT * cat.rules.damageScale));
    expect(typicalRival(base)).toBe(t);
    evidence("TC-603", "rival-tipo.json", t);
  });

  it("TC-603 no depende de la senda, de la luz ni del rango de la unidad propia; previewAscension lleva el mismo", () => {
    const t = typicalRival(base);
    const otro = withConfig(base, () => undefined);
    expect(typicalRival(otro)).toEqual(t);
    for (const seed of [4, 5]) {
      const run = enAscenso(seed);
      const p = run.pendiente;
      if (p?.fase !== "ascenso") throw new Error("fase");
      const subida: RunState = {
        ...run,
        compania: run.compania.map((u) => (u.key === p.unidad ? { ...u, rank: 3 } : u)),
      };
      for (const r of [run, subida]) {
        const v = previewAscension(ctxAsc, r, p.unidad, p.opciones[0] as Attr);
        if (!v.ok) throw new Error(v.code);
        expect(v.rivalTipo).toEqual(t);
      }
    }
  });

  it("TC-603 rivalCatalog contiene el catálogo base y el de rivales, y es el mismo objeto en dos llamadas", () => {
    const cat = rivalCatalog(base);
    // Las del catálogo base, iguales salvo el spriteId de config.sprites (N2-03, TC-678) y los ajustes de balance
    // de La Senda (DEC-085, `withUnitAdjustments`).
    const ajustadas = withUnitAdjustments(base.catalog.units, base.config.ajustesUnidad);
    for (const id of Object.keys(base.catalog.units)) {
      const sprite = base.config.sprites[id] ?? base.catalog.units[id]?.spriteId;
      expect(cat.units[id]?.spriteId).toBe(sprite);
      expect({ ...cat.units[id], spriteId: base.catalog.units[id]?.spriteId }).toEqual(
        ajustadas[id],
      );
    }
    for (const id of Object.keys(base.config.rivales.catalogo.units))
      expect(cat.units[id]).toBeDefined();
    expect(cat.units["unit.rival_morralla"]).toBeDefined();
    expect(rivalCatalog(base)).toBe(cat);
  });
});

describe("TC-604 [alternativo] previsualización no válida", () => {
  it("TC-604 [alternativo] fuera de fase, con otra unidad o con un atributo que no se ofrece", () => {
    const run = enAscenso(6);
    const p = run.pendiente;
    if (p?.fase !== "ascenso") throw new Error("fase");
    const mapa = newRun(ctxAsc, 6);
    const codigos = {
      fase: previewAscension(ctxAsc, mapa, "u1", "ATQ"),
      unidad: previewAscension(
        ctxAsc,
        run,
        run.compania.find((u) => u.key !== p.unidad)?.key ?? "u9",
        p.opciones[0] as Attr,
      ),
      atributo: previewAscension(
        ctxAsc,
        run,
        p.unidad,
        ATTRS.find((a) => !p.opciones.includes(a)) as Attr,
      ),
    };
    expect(codigos.fase).toEqual({ ok: false, code: "FASE_INCORRECTA" });
    expect(codigos.unidad).toEqual({ ok: false, code: "ATRIBUTO_NO_OFRECIDO" });
    expect(codigos.atributo).toEqual({ ok: false, code: "ATRIBUTO_NO_OFRECIDO" });
    evidence("TC-604", "previsualizacion-no-valida.json", codigos);
  });
});

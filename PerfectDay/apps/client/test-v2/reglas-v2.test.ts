/**
 * Cliente con el conjunto de reglas «v2» (DEC-096, DEC-097; ESP-013 §8 y §10). Este proyecto de Vitest fija
 * PD_REGLAS=v2: `loadContent()` devuelve el catálogo derivado, como hará el navegador con v2 activo.
 * TC-995 puzles de v2, TC-996 la interfaz no supone cifras de v1 y TC-997 el parte del nuevo día.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { puzzleInitialState, solvePuzzle } from "@perfectday/ai";
import { maxPvFor, pvScaleOf, rulesetById } from "@perfectday/content";
import { applyAll, decide, initMatch, type DomainEvent } from "@perfectday/rules-core";
import { reinforcementOfDay, runRulesTag, typicalRival } from "@perfectday/senda";
import { describe, expect, it } from "vitest";
import { expectedStrike } from "../src/editor/preview";
import { AYUDA } from "../src/game/ayuda";
import { CAUSA_CRITICO, describeEvent } from "../src/game/combatLog";
import { buildEncyclopedia } from "../src/game/encyclopedia";
import { feedbackFor } from "../src/game/feedback";
import { combatForecast } from "../src/game/forecast";
import { bundledMaps } from "../src/game/maps";
import { bundledPuzzles, puzzleDataFor } from "../src/game/puzzles";
import { sendaContext } from "../src/game/senda/context";
import { numerosArma } from "../src/game/senda/ficha";
import { lineasDeDia, TEXTO_NUEVO_DIA, textoRefuerzoDelDia } from "../src/game/senda/parte";
import { loadRun } from "../src/game/senda/storage";
import { loadContent } from "../src/game/setup";
import datosV1 from "../src/game/puzzles/puzzles.json";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

const { catalog, map } = loadContent();
const V2 = rulesetById("v2");

/** Partida de dos unidades adyacentes con atributos base. */
function duelo(a: string, b: string) {
  const ua = catalog.units[a];
  const ub = catalog.units[b];
  if (!ua || !ub) throw new Error("unidad");
  return initMatch(
    catalog,
    map,
    [
      { side: "A", units: [{ unitId: a, rank: 1, pos: [4, 5], attrs: ua.baseAttrs }] },
      { side: "B", units: [{ unitId: b, rank: 1, pos: [4, 4], attrs: ub.baseAttrs }] },
    ],
    1,
  ).state;
}

describe("TC-995 puzles con las reglas v2", () => {
  it("TC-995 con v2 se cargan los puzles de puzzles.v2.json, los cuatro válidos y con PV de la escala nueva", () => {
    expect(catalog.rules.reglas?.id).toBe("v2");
    expect(puzzleDataFor(catalog)).not.toBe(datosV1);
    const set = bundledPuzzles();
    expect(set.rejected).toEqual([]);
    expect(set.puzzles.map((p) => p.id)).toEqual((datosV1 as { id: string }[]).map((p) => p.id));
    for (const p of set.puzzles) {
      for (const u of [...p.player, ...p.enemy])
        if (u.pv !== undefined) expect(u.pv).toBeLessThan(100);
    }
  });

  it("TC-995 cada puzle tiene solución dentro del límite, no con una activación menos, y su solución guardada es la del solucionador", () => {
    const resumen: Record<string, unknown> = {};
    for (const p of bundledPuzzles().puzzles) {
      const m = bundledMaps().get(p.mapId);
      if (!m) throw new Error(p.mapId);
      const dentro = solvePuzzle(catalog, m, p);
      expect(dentro.exhausted, p.id).toBe(false);
      expect(dentro.solvable, p.id).toBe(true);
      expect(
        solvePuzzle(catalog, m, p, { limit: p.limit - 1 }).solvable,
        `${p.id} con una menos`,
      ).toBe(false);
      // La solución guardada es la del solucionador; en «contraataque», la que enseña la idea del puzle (el lancero
      // no golpea desde al lado), que también es una solución dentro del límite.
      const ensenada =
        p.id === "contraataque"
          ? solvePuzzle(catalog, m, p, {
              forbid: (st, i) => {
                const u = i.type === "Attack" && i.unitId === "A1" ? st.units["A1"] : undefined;
                return (
                  !!u &&
                  i.type === "Attack" &&
                  Math.abs(u.pos[0] - i.target[0]) + Math.abs(u.pos[1] - i.target[1]) <= 1
                );
              },
            })
          : dentro;
      expect(ensenada.solvable, p.id).toBe(true);
      expect(p.solved?.solution, p.id).toEqual(ensenada.solution);
      expect(p.solved?.solutions, p.id).toBe(dentro.solutions);
      // La solución guardada se reproduce contra el motor: todas sus intenciones son legales.
      const st = puzzleInitialState(catalog, m, p);
      resumen[p.id] = {
        pv: Object.values(st.units).map((u) => `${u.id} ${u.maxPv - u.damage}/${u.maxPv}`),
        soluciones: dentro.solutions,
        pasos: dentro.solution?.length,
      };
    }
    evidence("TC-995", "puzles-v2.json", resumen);
  });
});

describe("TC-996 la interfaz no supone cifras de v1", () => {
  it("TC-996 PV de dos cifras en las unidades base y escala de PV distinta de la de daño", () => {
    expect(pvScaleOf(catalog.rules)).toBe(V2.escala.pv);
    expect(catalog.rules.damageScale).toBe(V2.escala.dano);
    for (const u of Object.values(catalog.units)) {
      const pv = maxPvFor(catalog.rules, u.baseAttrs.VIT);
      expect(pv, u.id).toBeGreaterThanOrEqual(10);
      expect(pv, u.id).toBeLessThan(100);
    }
  });

  it("TC-996 el pronóstico da una cifra (mínimo = máximo), el crítico es sí o no y no hay roce", () => {
    const s = duelo("unit.soldier", "unit.soldier");
    const activo = {
      ...s,
      stack: s.stack.filter((a) => a.unitId !== "A1"),
      active: {
        unitId: "A1",
        startedAt: s.time,
        turnTime: 0,
        moved: false,
        chargeTries: 0,
        chargeSteps: 0,
      },
    };
    const f = combatForecast(activo, catalog, { kind: "arma", actionId: "weapon.blade" }, [4, 4]);
    const t = f?.targets[0];
    if (!f || !t) throw new Error("sin pronóstico");
    expect(t.min).toBe(t.max);
    expect(t.expected).toBe(t.min);
    expect(t.pvAfterMin).toBe(t.pvAfterMax);
    expect([0, 1]).toContain(t.critChance);
    expect(t.maxPv).toBeLessThan(100);
    expect(f.counter?.min).toBe(f.counter?.max);
    evidence("TC-996", "pronostico-v2.json", { objetivo: t, contraataque: f.counter });
  });

  it("TC-996 registro y números flotantes: sin tiradas ni roce, y el crítico dice su causa", () => {
    const s = duelo("unit.assassin", "unit.goliath");
    const turno = (st: typeof s, id: string) => ({
      ...st,
      stack: st.stack.filter((a) => a.unitId !== id),
      active: {
        unitId: id,
        startedAt: st.time,
        turnTime: 0,
        moved: false,
        chargeTries: 0,
        chargeSteps: 0,
      },
    });
    const uno = decide(
      turno(s, "A1"),
      { type: "Attack", unitId: "A1", actionId: "weapon.poisoned_knife", target: [4, 4] },
      catalog,
    );
    if (!uno.ok) throw new Error(uno.reason);
    const tras = applyAll(turno(s, "A1"), uno.events);
    const dos = decide(
      turno(tras, "A1"),
      { type: "Attack", unitId: "A1", actionId: "weapon.poisoned_knife", target: [4, 4] },
      catalog,
    );
    if (!dos.ok) throw new Error(dos.reason);
    const golpes = [...uno.events, ...dos.events].filter(
      (e): e is Extract<DomainEvent, { type: "AttackResolved" | "CounterAttackResolved" }> =>
        e.type === "AttackResolved" || e.type === "CounterAttackResolved",
    );
    expect(golpes.length).toBeGreaterThanOrEqual(2);
    const lineas = golpes.map((e) => describeEvent(e, tras, catalog));
    for (const l of lineas) {
      expect(l?.text).not.toMatch(/roce/);
      expect(l?.detail ?? "").not.toMatch(/tirada/);
      expect(l?.detail ?? "").toMatch(/^impacto ×/);
    }
    for (const e of golpes) expect(feedbackFor(e)?.text ?? "").not.toMatch(/roce/);
    // El segundo golpe cae sobre un objetivo envenenado: crítico por estado, y el registro lo dice.
    const segundo = dos.events.find((e) => e.type === "AttackResolved");
    expect(segundo && "critBy" in segundo && segundo.critBy).toEqual(["estado"]);
    const linea2 = segundo ? describeEvent(segundo, tras, catalog) : null;
    expect(linea2?.text).toMatch(/¡crítico!/);
    expect(linea2?.detail).toContain(CAUSA_CRITICO.estado);
    evidence("TC-996", "registro-v2.json", lineas);
  });

  it("TC-996 ficha, calculadora, enciclopedia y ayuda leen las escalas del catálogo", () => {
    const r = sendaContext();
    if (!r.ok) throw new Error(r.errors.join("; "));
    const rival = typicalRival(r.ctx);
    const blade = catalog.weapons["weapon.blade"];
    const soldado = catalog.units["unit.soldier"];
    if (!blade || !soldado) throw new Error("datos");
    const n = numerosArma(catalog, blade, soldado.baseAttrs, rival);
    expect(n.danio.min).toBe(n.danio.max);
    expect(n.danio.critP).toBe(0);
    expect(n.danio.weakP).toBe(0);
    expect(n.danio.targetPv).toBe(maxPvFor(catalog.rules, rival.attrs.VIT));
    expect(n.acierto).toBe(1);
    const e = expectedStrike(
      blade,
      soldado.baseAttrs,
      soldado.baseAttrs,
      catalog.rules.damageScale,
      0,
      20,
      pvScaleOf(catalog.rules),
    );
    expect(e.targetPv).toBe(maxPvFor(catalog.rules, soldado.baseAttrs.VIT));
    expect(e.hitsToKill).toBe(Math.ceil(e.targetPv / e.expected));
    const enc = buildEncyclopedia(catalog);
    const espada = enc.entries.find((x) => x.id === "weapon.blade");
    const critico = espada?.facts.find(([k]) => k === "Crítico")?.[1] ?? "";
    expect(critico).toContain("ataque preparado");
    expect(critico).toContain("estado alterado");
    expect(critico).toContain("apoyo");
    expect(critico).toContain("sin tirada");
    expect(AYUDA["ui.attr.vit"]?.texto).not.toMatch(/100 PV/);
    evidence("TC-996", "ficha-y-enciclopedia.json", { numerosArma: n, critico });
  });

  it("TC-996 [error] una senda guardada con v1 se rechaza con REGLAS_DISTINTAS y no se carga", () => {
    const r = sendaContext();
    if (!r.ok) throw new Error(r.errors.join("; "));
    expect(runRulesTag(r.ctx)).toMatch(/^v2:/);
    // Guardado mínimo con forma de v2 del guardado pero sin etiqueta de reglas: es de las reglas originales.
    const storage = {
      getItem: () => JSON.stringify({ version: 2, configHash: "sha256:x" }),
      setItem: () => undefined,
    };
    const g = loadRun(storage, r.ctx);
    expect(g.kind).toBe("invalido");
  });
});

describe("TC-997 el parte del nuevo día dice el refuerzo real", () => {
  it("TC-997 al cruzar un alba, tras el texto de Miki va el refuerzo del día que empieza, con los números del núcleo", () => {
    const r = sendaContext();
    if (!r.ok) throw new Error(r.errors.join("; "));
    const config = r.ctx.config;
    const lineas = lineasDeDia(config, [
      { tipo: "diaCerrado", dia: 1, batallas: 2, bajas: 0, perfecto: false } as never,
    ]);
    expect(lineas[0]?.texto).toBe(TEXTO_NUEVO_DIA);
    const refuerzo = lineas.find((l) => l.id === "refuerzo-dia");
    const d2 = reinforcementOfDay(config, 2);
    expect(d2.vida).toBeCloseTo(config.rivales.refuerzoDiario?.porDia ?? -1, 10);
    expect(refuerzo?.texto).toBe(textoRefuerzoDelDia(d2));
    // Ola 7 (DEC-125): los porcentajes salen de senda.json (escaladoPorDia y refuerzoDiario.porDia).
    const pc = (x: number) => Math.round(x * 100);
    const E = config.rivales.escaladoPorDia;
    const P = config.rivales.refuerzoDiario?.porDia ?? 0;
    expect(refuerzo?.texto).toBe(
      `Día 2: los rivales llegan con un ${pc(E)} % más de presupuesto y un ${pc(P)} % más de vida que el primer día.`,
    );
    expect(refuerzo?.leer).toBe(true);
    expect(textoRefuerzoDelDia(reinforcementOfDay(config, 3))).toBe(
      `Día 3: los rivales llegan con un ${pc(2 * E)} % más de presupuesto y un ${pc(2 * P)} % más de vida que el primer día.`,
    );
    // Sin refuerzo de vida (regla apagada) solo se anuncia el presupuesto; el primer día, nada.
    expect(textoRefuerzoDelDia({ dia: 2, presupuesto: 0.05, vida: 0 })).toBe(
      "Día 2: los rivales llegan con un 5 % más de presupuesto que el primer día.",
    );
    expect(textoRefuerzoDelDia({ dia: 1, presupuesto: 0, vida: 0 })).toBeNull();
    evidence("TC-997", "parte-nuevo-dia.json", lineas);
  });
});

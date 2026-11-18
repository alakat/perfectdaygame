// Ola 2, carril E: puzles tácticos «gana en N activaciones» (DEC-050). Formato, solucionador y progreso.
import { describe, expect, it } from "vitest";
import {
  playerActivations,
  PuzzleError,
  puzzleInitialState,
  puzzleStatus,
  solvePuzzle,
} from "@perfectday/ai";
import { parsePuzzle, type Puzzle } from "@perfectday/content";
import type { StorageLike } from "../src/game/dailyChallenge";
import { bundledMaps } from "../src/game/maps";
import {
  bundledPuzzles,
  loadProgress,
  loadPuzzles,
  markSolved,
  objectiveText,
  puzzleById,
  puzzleConnectionOptions,
  puzzleMap,
  PUZLES_STORAGE_KEY,
  solveBundled,
} from "../src/game/puzzles";
import { loadContent, parseOptions } from "../src/game/setup";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();
const { puzzles, rejected } = bundledPuzzles();
const MAPS = new Set(bundledMaps().keys());

function first(): Puzzle {
  const p = puzzles[0];
  if (!p) throw new Error("no hay puzles empaquetados");
  return p;
}

function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

describe("DEC-050 puzles tácticos", () => {
  it("TC-390 los puzles empaquetados son válidos y el solucionador los resuelve dentro del límite y no con una activación menos", () => {
    expect(rejected).toEqual([]);
    expect(puzzles).toHaveLength(2);
    expect(puzzles.map((p) => p.limit)).toEqual([...puzzles.map((p) => p.limit)].sort());
    const informe = puzzles.map((p) => {
      const t0 = performance.now();
      const dentro = solveBundled(p);
      const ms = Math.round(performance.now() - t0);
      const menos = solvePuzzle(catalog, puzzleMap(p), p, { limit: p.limit - 1 });
      expect(dentro.exhausted, p.id).toBe(false);
      expect(dentro.solvable, p.id).toBe(true);
      expect(dentro.solutions, p.id).toBeGreaterThan(0);
      expect(dentro.steps.length, p.id).toBeGreaterThan(0);
      expect(menos.exhausted, p.id).toBe(false);
      expect(menos.solvable, `${p.id} con una activación menos`).toBe(false);
      expect(menos.solutions).toBe(0);

      // La solución, jugada de verdad en una conexión local (el rival responde con la IA), resuelve.
      const ia = manualScheduler();
      const conn = new LocalConnection({
        ...puzzleConnectionOptions(p, { aiDelayMs: 0, rejectNext: null }),
        scheduler: ia,
      });
      const veredicto = () =>
        puzzleStatus(p, conn.getState(), playerActivations(conn.eventLog(), conn.getState()));
      for (const intent of dentro.solution ?? []) {
        while (ia.pending() > 0) ia.run();
        expect(veredicto(), p.id).toBe("en-curso");
        void conn.send(intent);
      }
      for (let i = 0; i < 200 && veredicto() === "en-curso" && ia.pending() > 0; i++) ia.run();
      expect(veredicto(), p.id).toBe("resuelto");
      const usadas = playerActivations(conn.eventLog(), conn.getState());
      expect(usadas).toBeLessThanOrEqual(p.limit);
      conn.close();
      return {
        id: p.id,
        titulo: p.title,
        limite: p.limit,
        soluciones: dentro.solutions,
        posicionesExploradas: dentro.nodes,
        milisegundos: ms,
        solucion: dentro.steps,
        conUnaMenos: { soluciones: menos.solutions, posicionesExploradas: menos.nodes },
      };
    });
    evidence("TC-390", "solucionador.json", informe);
  }, 600_000);

  it("TC-391 el solucionador es determinista y el objetivo «elimina a X» se decide por la unidad señalada", () => {
    const p = first();
    const a = solvePuzzle(catalog, puzzleMap(p), p);
    const b = solvePuzzle(catalog, puzzleMap(p), p);
    expect(b).toEqual(a);
    const state = puzzleInitialState(catalog, puzzleMap(p), p);
    expect(state.status).toBe("playing");
    expect(puzzleStatus(p, state, 1)).toBe("en-curso");
    const marcado: Puzzle = { ...p, objective: { kind: "eliminar", targets: ["B1"] } };
    expect(parsePuzzle(marcado).ok).toBe(true);
    expect(solvePuzzle(catalog, puzzleMap(p), marcado).solvable).toBe(true);
    expect(objectiveText(marcado)).toContain("(B1)");
    expect(objectiveText(p)).toContain("todas las unidades enemigas");
    evidence("TC-391", "determinismo.json", { soluciones: a.solutions, nodos: a.nodes });
  });

  it("TC-392 un puzle con datos inválidos se rechaza sin romper la lista", () => {
    const bueno = first();
    const casos: Record<string, unknown> = {
      sinLimite: { ...bueno, limit: undefined },
      limiteCero: { ...bueno, limit: 0 },
      idConEspacios: { ...bueno, id: "No Vale" },
      campoDesconocido: { ...bueno, trampa: true },
      casillaRepetida: {
        ...bueno,
        enemy: [{ ...bueno.enemy[0], pos: bueno.player[0]?.pos }],
      },
      objetivoInexistente: { ...bueno, objective: { kind: "eliminar", targets: ["B9"] } },
      sinEnemigos: { ...bueno, enemy: [] },
      noEsObjeto: "puzle",
    };
    const errores: Record<string, readonly string[]> = {};
    for (const [nombre, raw] of Object.entries(casos)) {
      const r = parsePuzzle(raw);
      expect(r.ok, nombre).toBe(false);
      if (!r.ok) {
        expect(r.errors.length, nombre).toBeGreaterThan(0);
        errores[nombre] = r.errors;
      }
    }
    // En una lista, los inválidos se descartan y los válidos se conservan.
    const set = loadPuzzles(
      [bueno, casos.limiteCero, { ...bueno }, { ...bueno, id: "otro", mapId: "map.no_existe" }],
      MAPS,
    );
    expect(set.puzzles.map((p) => p.id)).toEqual([bueno.id]);
    expect(set.rejected.map((r) => r.index)).toEqual([1, 2, 3]);
    expect(loadPuzzles({ no: "lista" }, MAPS).puzzles).toEqual([]);
    // Datos con buena forma que no encajan con el catálogo o el mapa: error al construir el estado.
    const sinUnidad: Puzzle = {
      ...bueno,
      enemy: [{ unitId: "unit.no_existe", rank: 1, pos: [0, 0] }],
    };
    expect(() => puzzleInitialState(catalog, puzzleMap(bueno), sinUnidad)).toThrow(PuzzleError);
    const pvDeMas: Puzzle = { ...bueno, enemy: [{ ...bueno.enemy[0], pv: 99_999 } as never] };
    expect(() => puzzleInitialState(catalog, puzzleMap(bueno), pvDeMas)).toThrow(/PV/);
    evidence("TC-392", "rechazos.json", { errores, lista: set.rejected });
  });

  it("TC-393 gastar las activaciones sin cumplir el objetivo deja el puzle fallado, y un intento nuevo empieza igual", () => {
    const p = first();
    const jugar = () => {
      const ia = manualScheduler();
      const conn = new LocalConnection({
        ...puzzleConnectionOptions(p, { aiDelayMs: 0, rejectNext: null }),
        scheduler: ia,
      });
      const inicial = JSON.stringify(conn.getState().units);
      const traza: string[] = [];
      for (let i = 0; i < 60; i++) {
        const s = conn.getState();
        const usadas = playerActivations(conn.eventLog(), s);
        const v = puzzleStatus(p, s, usadas);
        traza.push(`${usadas}:${v}`);
        if (v !== "en-curso") break;
        const activa = s.active ? s.units[s.active.unitId] : undefined;
        if (activa?.side === "A") void conn.send({ type: "EndActivation", unitId: activa.id });
        else ia.run();
      }
      conn.close();
      return { inicial, traza };
    };
    const uno = jugar();
    const dos = jugar();
    expect(uno.traza.at(-1)).toBe(`${p.limit + 1}:fallado`);
    expect(dos).toEqual(uno); // reintentar parte de la misma posición y da lo mismo (DEC-008)
    evidence("TC-393", "fallo-y-reintento.json", uno.traza);
  });

  it("TC-394 progreso en localStorage: mejor marca, datos corruptos y almacenamiento no disponible", () => {
    const st = memoryStorage();
    expect(loadProgress(st)).toEqual({});
    expect(markSolved(st, "a", 3)).toBe(true);
    expect(markSolved(st, "a", 2)).toBe(true);
    expect(markSolved(st, "a", 4)).toBe(true);
    expect(markSolved(st, "b", 1)).toBe(true);
    expect(loadProgress(st)).toEqual({ a: 2, b: 1 });
    st.data.set(PUZLES_STORAGE_KEY, "{no es json");
    expect(loadProgress(st)).toEqual({});
    st.data.set(PUZLES_STORAGE_KEY, JSON.stringify({ a: "x", b: -1, c: 2, d: 1.5 }));
    expect(loadProgress(st)).toEqual({ c: 2 });
    const roto: StorageLike = {
      getItem: () => {
        throw new Error("denegado");
      },
      setItem: () => {
        throw new Error("denegado");
      },
    };
    expect(loadProgress(roto)).toEqual({});
    expect(markSolved(roto, "a", 1)).toBe(false);
    expect(markSolved(null, "a", 1)).toBe(false);
    expect(loadProgress(null)).toEqual({});
    // Opciones por URL del modo.
    expect(parseOptions("?modo=puzle&id=alcance")).toMatchObject({
      modo: "puzle",
      puzleId: "alcance",
    });
    expect(parseOptions("?modo=puzle").puzleId).toBeNull();
    expect(puzzleById("no-existe")).toBeNull();
    expect(puzzleById(first().id)).toBe(first());
    evidence("TC-394", "progreso.json", { guardado: st.data.get(PUZLES_STORAGE_KEY) });
  });
});

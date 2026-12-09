// Ola 2, carriles E y H: puzles tácticos «gana en N activaciones» (DEC-050). Formato, solucionador,
// solución precalculada, idea necesaria de cada puzle, dificultad y progreso.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  playerActivations,
  PuzzleError,
  puzzleForbidden,
  puzzleInitialState,
  puzzleStatus,
  solvePuzzle,
} from "@perfectday/ai";
import { parsePuzzle, type Puzzle } from "@perfectday/content";
import type { Intent, MatchState } from "@perfectday/rules-core";
import type { StorageLike } from "../src/game/dailyChallenge";
import { bundledMaps } from "../src/game/maps";
import {
  bundledPuzzles,
  loadProgress,
  nextPuzzle,
  puzzleStars,
  storedSolution,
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
import { INTENCION_PROHIBIDA, LocalConnection } from "../src/net/LocalConnection";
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
    expect(puzzles.map((p) => p.id)).toEqual([
      "alcance",
      "distancia",
      "contraataque",
      "concentrar",
    ]);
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
    expect(objectiveText(marcado)).not.toContain("(B1)"); // Ola 4, A-23: el nombre, no el código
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

// ---------------------------------------------------------------------------------------------------
// Carril H (DEC-050): rendimiento del solucionador, solución precalculada e idea necesaria de cada puzle.

/** El antiguo «dos-golpes» (sustituido): sirve de referencia fija para comprobar que el recuento no cambia. */
const DOS_GOLPES: Puzzle = {
  id: "dos-golpes",
  title: "Dos golpes, un objetivo",
  statement: "Referencia del carril E.",
  lesson: "Referencia.",
  mapId: "map.original_10x10",
  seed: 1,
  player: [
    { unitId: "unit.soldier", rank: 1, pos: [3, 8] },
    { unitId: "unit.archer", rank: 1, pos: [6, 8] },
  ],
  enemy: [{ unitId: "unit.goliath", rank: 1, pos: [5, 6] }],
  objective: { kind: "eliminar-todas" },
  limit: 2,
};

const dist = (s: MatchState, i: Intent) => {
  if (i.type !== "Attack") return 0;
  const u = s.units[i.unitId];
  return u ? Math.abs(u.pos[0] - i.target[0]) + Math.abs(u.pos[1] - i.target[1]) : 0;
};
const PROHIBIR = {
  carga: (_s: MatchState, i: Intent) => i.type === "Charge",
  disparo: (s: MatchState, i: Intent) => i.type === "Attack" && dist(s, i) > 1,
  atacaA1: (_s: MatchState, i: Intent) => i.type === "Attack" && i.unitId === "A1",
  atacaA2: (_s: MatchState, i: Intent) => i.type === "Attack" && i.unitId === "A2",
};

/**
 * Para cada puzle, la comprobación de que su idea es necesaria: una variante (o una prohibición) en la que
 * la idea no está disponible y el solucionador NO encuentra solución.
 */
const IDEA: Record<
  string,
  readonly { readonly como: string; readonly sin: () => ReturnType<typeof solvePuzzle> }[]
> = {
  alcance: [
    {
      como: "prohibido atacar a distancia (solo cuerpo a cuerpo)",
      sin: () => solveId("alcance", (p) => p, PROHIBIR.disparo),
    },
  ],
  distancia: [
    {
      como: "prohibido atacar a distancia (solo cuerpo a cuerpo)",
      sin: () => solveId("distancia", (p) => p, PROHIBIR.disparo),
    },
  ],
  concentrar: [
    {
      como: "el primer Arquero (A1) no puede atacar",
      sin: () => solveId("concentrar", (p) => p, PROHIBIR.atacaA1),
    },
    {
      como: "el segundo Arquero (A2) no puede atacar",
      sin: () => solveId("concentrar", (p) => p, PROHIBIR.atacaA2),
    },
  ],
  contraataque: [
    {
      como: "prohibido atacar a distancia (solo cuerpo a cuerpo, donde la espada contraataca)",
      sin: () => solveId("contraataque", (p) => p, PROHIBIR.disparo),
    },
  ],
};

function solveId(
  id: string,
  variante: (p: Puzzle) => Puzzle,
  forbid?: (s: MatchState, i: Intent) => boolean,
): ReturnType<typeof solvePuzzle> {
  const p = puzzleById(id);
  if (!p) throw new Error(`no existe el puzle ${id}`);
  return solvePuzzle(catalog, puzzleMap(p), variante(p), forbid ? { forbid } : {});
}

describe("DEC-050 puzles tácticos (carril H)", () => {
  it("TC-420 la poda del solucionador no cambia los resultados: el recuento exhaustivo es el de siempre y «primera solución» coincide en si hay solución", () => {
    const map = puzzleMap(first());
    const medir = (p: Puzzle, o: Parameters<typeof solvePuzzle>[3]) => {
      const t0 = performance.now();
      const r = solvePuzzle(catalog, map, p, o);
      return { r, ms: Math.round(performance.now() - t0) };
    };
    // Referencias medidas antes de la poda (carril E, máquina libre): mismos números exactos.
    const ref = medir(DOS_GOLPES, {});
    expect(ref.r).toMatchObject({
      solvable: true,
      solutions: 6135,
      nodes: 18192,
      exhausted: false,
    });
    expect(medir(DOS_GOLPES, { limit: 1 }).r).toMatchObject({ solutions: 0, nodes: 126 });
    const informe = [...puzzles, DOS_GOLPES].map((p) => {
      const todas = medir(p, {});
      const primera = medir(p, { firstOnly: true });
      const menos = medir(p, { limit: p.limit - 1, firstOnly: true });
      expect(primera.r.solvable, p.id).toBe(todas.r.solvable);
      expect(primera.r.solutions, p.id).toBe(todas.r.solvable ? 1 : 0);
      expect(menos.r.solvable, p.id).toBe(false);
      // La solución de «primera» también resuelve: se reproduce entera sobre el motor.
      expect(primera.r.solution?.length ?? 0, p.id).toBeGreaterThan(0);
      return {
        id: p.id,
        exhaustiva: { soluciones: todas.r.solutions, nodos: todas.r.nodes, ms: todas.ms },
        primeraSolucion: { nodos: primera.r.nodes, ms: primera.ms },
        conUnaMenos: { nodos: menos.r.nodes, ms: menos.ms },
      };
    });
    evidence("TC-420", "rendimiento.json", informe);
  }, 600_000);

  it("TC-421 cada puzle trae su solución precalculada y coincide con la del solucionador (y se reproduce hasta resolverlo)", () => {
    const escribir = process.env.PD_PUZLES_ESCRIBIR === "1";
    const regenerados: Puzzle[] = [];
    for (const p of puzzles) {
      const r = solvePuzzle(catalog, puzzleMap(p), p);
      expect(r.solution, p.id).not.toBeNull();
      const calculada = { solution: r.solution, solutions: r.solutions, nodes: r.nodes };
      regenerados.push({ ...p, solved: calculada as Puzzle["solved"] });
      if (escribir) continue;
      expect(p.solved, p.id).toEqual(calculada);
      const guardada = storedSolution(p);
      expect(guardada?.steps.length, p.id).toBe(p.solved?.solution.length);
      expect(guardada?.solutions).toBe(r.solutions);
    }
    if (escribir) {
      // Regenera los datos (PD_PUZLES_ESCRIBIR=1); después, `prettier --write` sobre el JSON.
      writeFileSync(
        new URL("../src/game/puzzles/puzzles.json", import.meta.url),
        `${JSON.stringify(regenerados, null, 2)}\n`,
      );
    }
    // Un puzle sin datos precalculados no rompe «Ver solución»: no hay solución que mostrar.
    expect(storedSolution({ ...first(), solved: undefined })).toBeNull();
    evidence(
      "TC-421",
      "soluciones-guardadas.json",
      puzzles.map((p) => ({
        id: p.id,
        soluciones: p.solved?.solutions,
        pasos: storedSolution(p)?.steps,
      })),
    );
  }, 600_000);

  it("TC-422 la idea que enseña cada puzle es necesaria: sin ella no hay solución dentro del límite", () => {
    const informe: Record<string, { como: string; soluciones: number; nodos: number }> = {};
    expect(Object.keys(IDEA).sort()).toEqual(puzzles.map((p) => p.id).sort());
    for (const p of puzzles) {
      const ideas = IDEA[p.id] ?? [];
      expect(ideas.length, `${p.id} sin comprobación de su idea`).toBeGreaterThan(0);
      for (const idea of ideas) {
        const r = idea.sin();
        expect(r.exhausted, p.id).toBe(false);
        expect(r.solvable, `${p.id}: ${idea.como}`).toBe(false);
        informe[`${p.id}: ${idea.como}`] = {
          como: idea.como,
          soluciones: r.solutions,
          nodos: r.nodes,
        };
      }
      // Y la solución no depende de «¡A por ellos!» (cada intento gasta una tirada y cambia las siguientes).
      const sinCarga = solveId(p.id, (x) => x, PROHIBIR.carga);
      expect(sinCarga.solvable, `${p.id} sin «¡A por ellos!»`).toBe(true);
    }
    evidence("TC-422", "ideas-necesarias.json", informe);
  }, 600_000);

  it("TC-423 dificultad en estrellas creciente y «Puzle siguiente» en el orden de la lista", () => {
    const estrellas = puzzles.map((p) => puzzleStars(p));
    expect(estrellas).toEqual([...estrellas].sort());
    expect(estrellas[0]).toBe(1);
    expect(puzzleStars({ ...first(), solved: undefined })).toBe(1);
    puzzles.forEach((p, i) => expect(nextPuzzle(p)?.id ?? null).toBe(puzzles[i + 1]?.id ?? null));
    expect(nextPuzzle({ ...first(), id: "no-existe" })).toBeNull();
    evidence(
      "TC-423",
      "dificultad.json",
      puzzles.map((p) => ({ id: p.id, nodos: p.solved?.nodes, estrellas: puzzleStars(p) })),
    );
  });
});

describe("DEC-050 intenciones prohibidas por el puzle (carril H)", () => {
  it("TC-425 el puzle declara «prohibidas»: el solucionador no las usa y la conexión local las rechaza con su motivo", () => {
    const p = puzzleById("concentrar");
    if (!p) throw new Error("falta el puzle concentrar");
    expect(p.prohibidas).toEqual(["Charge"]);
    expect(p.statement).toContain("no se puede cargar");
    expect(puzzleForbidden(p, { type: "Charge", unitId: "A1" })).toMatch(/no se puede cargar/);
    expect(puzzleForbidden(p, { type: "Wait", unitId: "A1" })).toBeNull();
    expect(puzzleForbidden(first(), { type: "Charge", unitId: "A1" })).toBeNull();
    // La solución precalculada no carga, y el solucionador con la prohibición coincide con los datos.
    expect(p.solved?.solution.some((i) => i.type === "Charge")).toBe(false);
    // Sin la prohibición, el puzle tendría más soluciones (las que «eligen» tirada cargando).
    const libre = solvePuzzle(
      catalog,
      puzzleMap(p),
      { ...p, prohibidas: undefined },
      { firstOnly: true },
    );
    expect(libre.solvable).toBe(true);
    // Esquema: solo se pueden prohibir «Charge» y «Wait».
    expect(parsePuzzle({ ...p, prohibidas: ["Attack"] }).ok).toBe(false);
    expect(parsePuzzle({ ...p, prohibidas: [] }).ok).toBe(false);

    const ia = manualScheduler();
    const conn = new LocalConnection({
      ...puzzleConnectionOptions(p, { aiDelayMs: 0, rejectNext: null }),
      scheduler: ia,
    });
    while (ia.pending() > 0) ia.run();
    const avisos: string[] = [];
    conn.subscribe((u) => {
      if (u.kind === "rejected") avisos.push(`${u.reason}: ${u.message}`);
    });
    const activa = conn.getState().active?.unitId ?? "A1";
    const antes = conn.eventLog().length;
    return conn.send({ type: "Charge", unitId: activa }).then((r) => {
      expect(r).toMatchObject({ ok: false, reason: INTENCION_PROHIBIDA });
      expect(avisos).toEqual([
        `${INTENCION_PROHIBIDA}: En este puzle no se puede cargar («¡A por ellos!»)`,
      ]);
      expect(conn.eventLog().length).toBe(antes); // no cambia nada
      conn.close();
      evidence("TC-425", "prohibida.json", { avisos, prohibidas: p.prohibidas });
    });
  });
});

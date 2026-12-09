// Ola 4, A-21 (DEC-114 propuesta) y A-23 (DEC-115 propuesta): cómo puntúa el reto diario, con textos generados de
// PUNTOS, y por qué se falló un puzle, con el objetivo por su nombre. TC-1140..TC-1143.
import { describe, expect, it } from "vitest";
import { puzzleFailure, puzzleInitialState } from "@perfectday/ai";
import type { Puzzle } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import {
  challengeScore,
  desglosePuntuacion,
  PUNTOS,
  reglasPuntuacion,
} from "../src/game/dailyChallenge";
import {
  bundledPuzzles,
  nombreObjetivo,
  objectiveText,
  puzzleMap,
  textoFallo,
} from "../src/game/puzzles";
import { loadContent } from "../src/game/setup";

const { catalog } = loadContent();

function primero(): Puzzle {
  const p = bundledPuzzles().puzzles[0];
  if (!p) throw new Error("sin puzles");
  return p;
}

describe("TC-1140 reto diario: cómo se puntúa", () => {
  it("TC-1140 las reglas citan las cifras de PUNTOS (no literales)", () => {
    const t = reglasPuntuacion().join(" ");
    for (const n of [
      PUNTOS.victoria,
      PUNTOS.porSuperviviente,
      PUNTOS.porUtAhorrada,
      PUNTOS.utReferencia,
      PUNTOS.porBajaEnDerrota,
    ])
      expect(t).toContain(String(n));
    expect(reglasPuntuacion().length).toBeGreaterThanOrEqual(3);
  });

  it("TC-1140 el desglose de una victoria suma la puntuación y nombra cada parte", () => {
    const r = { won: true, ut: 62.4, alive: 2, enemyDown: 3 };
    const d = desglosePuntuacion(r);
    expect(d.reduce((s, l) => s + l.puntos, 0)).toBe(challengeScore(r));
    expect(d.map((l) => l.texto).join(" ")).toMatch(/Victoria.*2 supervivientes.*38 UT/);
  });

  it("TC-1141 [error] derrota: solo las bajas causadas; una victoria lenta no da bono negativo", () => {
    const derrota = { won: false, ut: 80, alive: 0, enemyDown: 2 };
    const d = desglosePuntuacion(derrota);
    expect(d).toHaveLength(1);
    expect(d[0]?.puntos).toBe(challengeScore(derrota));
    expect(d[0]?.texto).toContain("2 bajas");
    const lenta = desglosePuntuacion({ won: true, ut: 250, alive: 1, enemyDown: 3 });
    expect(lenta.every((l) => l.puntos >= 0)).toBe(true);
    expect(lenta.reduce((s, l) => s + l.puntos, 0)).toBe(
      challengeScore({ won: true, ut: 250, alive: 1, enemyDown: 3 }),
    );
    expect(desglosePuntuacion({ won: false, ut: 9, alive: 0, enemyDown: 0 })[0]?.puntos).toBe(0);
  });
});

describe("TC-1142 puzles: objetivo con nombre", () => {
  it("TC-1142 «Elimina a X» usa el nombre de la unidad, no el código", () => {
    const p = primero();
    const marcado: Puzzle = { ...p, objective: { kind: "eliminar", targets: ["B1"] } };
    const nombre = catalog.units[p.enemy[0]?.unitId ?? ""]?.name ?? "";
    expect(nombre).not.toBe("");
    expect(objectiveText(marcado)).toContain(`Elimina a ${nombre}`);
    expect(objectiveText(marcado)).not.toMatch(/\bB\d\b/);
  });

  it("TC-1142 [alternativo] dos enemigos con el mismo nombre se numeran; un código que no existe es «unidad»", () => {
    const p = primero();
    const e = p.enemy[0];
    if (!e) throw new Error("sin enemigos");
    const doble: Puzzle = {
      ...p,
      enemy: [e, { ...e, pos: [e.pos[0], e.pos[1] + 1] }],
      objective: { kind: "eliminar", targets: ["B2"] },
    };
    const nombre = catalog.units[e.unitId]?.name ?? "";
    expect(nombreObjetivo(doble, "B1")).toBe(`${nombre} 1`);
    expect(nombreObjetivo(doble, "B2")).toBe(`${nombre} 2`);
    expect(nombreObjetivo(doble, "B9")).toBe("unidad");
  });
});

describe("TC-1143 puzles: por qué se falló", () => {
  const p = primero();
  const inicial = puzzleInitialState(catalog, puzzleMap(p), p);

  it("TC-1143 pasarse del límite: lo dice y nombra a quien sigue en pie con su vida", () => {
    const f = puzzleFailure(p, inicial, p.limit + 1);
    expect(f?.causa).toBe("limite");
    const t = textoFallo(p, f);
    expect(t).toMatch(p.limit === 1 ? /única activación/ : new RegExp(`${p.limit} activaciones`));
    const nombre = catalog.units[p.enemy[0]?.unitId ?? ""]?.name ?? "";
    expect(t).toContain(nombre);
    expect(t).toMatch(/\d+ de \d+ PV/);
    expect(t).not.toMatch(/\bB\d\b/);
  });

  it("TC-1143 [error] derrota y fin sin objetivo tienen su propio motivo; sin fallo no hay texto", () => {
    const derrota: MatchState = { ...inicial, status: "ended", winner: "B" };
    expect(puzzleFailure(p, derrota, 1)?.causa).toBe("derrota");
    expect(textoFallo(p, puzzleFailure(p, derrota, 1))).toMatch(/rival/);
    const fin: MatchState = { ...inicial, status: "ended", winner: null };
    expect(puzzleFailure(p, fin, 1)?.causa).toBe("fin");
    expect(puzzleFailure(p, inicial, 1)).toBeNull();
    expect(textoFallo(p, null)).toBe("");
  });
});

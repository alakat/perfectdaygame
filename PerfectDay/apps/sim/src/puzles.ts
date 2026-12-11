// Regenera apps/client/src/game/puzzles/puzzles.v2.json (DEC-096): los puzles fijan PV iniciales y traen su solución
// precalculada, y las dos cosas dependen de la escala y de la fórmula de daño. Parte de los puzles de v1 (mismas
// unidades, casillas, límite y lección) y, con el catálogo del conjunto «v2», busca para cada uno la primera semilla
// en la que los PV calculados por su regla dan un puzle con solución dentro del límite y sin ella con una activación
// menos; guarda la solución del solucionador. Uso: pnpm --filter @perfectday/sim puzles
// Hay que volver a lanzarlo si cambian las escalas, la fórmula o las armas del conjunto v2, y después pasar
// `prettier --write` sobre el JSON.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalog,
  loadTiledMap,
  parsePuzzle,
  rulesetById,
  withRuleset,
} from "@perfectday/content";
import { puzzleInitialState, solvePuzzle } from "@perfectday/ai";
import { previewStrike, type Intent, type MatchState } from "@perfectday/rules-core";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(ROOT, "packages/content/data");
const PUZLES = join(ROOT, "apps/client/src/game/puzzles");
const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!loaded.ok) throw new Error(JSON.stringify(loaded.errors));
const cat = withRuleset(loaded.catalog, rulesetById("v2"));
const maps = readdirSync(join(DATA, "maps"))
  .filter((f) => f.endsWith(".tmj"))
  .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), cat));
type Json = Record<string, unknown>;
const raw = JSON.parse(readFileSync(join(PUZLES, "puzzles.json"), "utf8")) as Json[];

/** Daño de `a` con `act` sobre `b` desde una casilla a `d` de distancia en línea recta (previsión del núcleo). */
function dmg(st: MatchState, a: string, act: string, b: string, d: number): number {
  const ub = st.units[b];
  if (!ub) return 0;
  const pr = previewStrike(st, cat, {
    attackerId: a,
    actionId: act,
    targetId: b,
    from: [ub.pos[0], ub.pos[1] + d],
    desglose: false,
  });
  return pr.ok && pr.objetivo ? pr.objetivo.min : 0;
}

interface Pv {
  readonly player: readonly (number | null)[];
  readonly enemy: readonly (number | null)[];
}
/** PV iniciales de cada puzle a partir de los daños reales; null si la semilla no da cifras útiles. */
const REGLAS: Record<string, (st: MatchState) => Pv | null> = {
  // Un flechazo lo tumba; la daga no.
  alcance: (st) => {
    const bow = dmg(st, "A1", "weapon.bow", "B1", 2);
    const k = dmg(st, "A1", "weapon.knife", "B1", 1);
    return bow >= 12 && bow > k ? { player: [null], enemy: [bow] } : null;
  },
  // Flechazo más daga, justo.
  distancia: (st) => {
    const bow = dmg(st, "A1", "weapon.bow", "B1", 2);
    const k = dmg(st, "A1", "weapon.knife", "B1", 1);
    return bow >= 12 && bow > k ? { player: [null], enemy: [bow + k] } : null;
  },
  // El lancero no aguanta un contraataque; la lanza a distancia más el arco tumban al soldado.
  contraataque: (st) => {
    const sp = dmg(st, "A1", "weapon.spear", "B1", 2);
    const bow = dmg(st, "A2", "weapon.bow", "B1", 2);
    const contra = dmg(st, "B1", "weapon.blade", "A1", 1);
    const max = st.units["A1"]?.maxPv ?? 0;
    return sp >= 12 && bow >= 12 && contra >= 10
      ? { player: [Math.min(max, contra), null], enemy: [sp + bow] }
      : null;
  },
  // Los dos flechazos, ninguno solo.
  concentrar: (st) => {
    const b1 = dmg(st, "A1", "weapon.bow", "B1", 2);
    const b2 = dmg(st, "A2", "weapon.bow", "B1", 2);
    return b1 >= 12 && b2 >= 12 ? { player: [null, null], enemy: [b1 + b2] } : null;
  },
};
/**
 * Solución que se guarda cuando la más corta contradice el enunciado. En «contraataque» la más corta sacrifica al
 * lancero golpeando desde al lado; se guarda la que enseña la idea: el lancero solo golpea desde fuera del alcance.
 */
const SOLUCION_SIN: Record<string, (st: MatchState, i: Intent) => boolean> = {
  contraataque: (st, i) => {
    if (i.type !== "Attack" || i.unitId !== "A1") return false;
    const u = st.units[i.unitId];
    return !!u && Math.abs(u.pos[0] - i.target[0]) + Math.abs(u.pos[1] - i.target[1]) <= 1;
  },
};

/** Frases del enunciado que citan PV. */
const TEXTO: Record<string, (pv: Pv) => readonly [string, string] | null> = {
  alcance: () => null,
  distancia: (pv) => [
    "contra un Soldado entero que viene a por él",
    `contra un Soldado tocado (${pv.enemy[0]} PV) que viene a por él`,
  ],
  contraataque: (pv) => ["(60 PV)", `(${pv.player[0]} PV)`],
  concentrar: (pv) => ["le quedan 120 PV", `le quedan ${pv.enemy[0]} PV`],
};

const sinPv = (us: unknown): Json[] =>
  (us as Json[]).map((u) => Object.fromEntries(Object.entries(u).filter(([k]) => k !== "pv")));
const sinSolucion = (p: Json): Json =>
  Object.fromEntries(Object.entries(p).filter(([k]) => k !== "solved"));
const out: Json[] = [];
for (const item of raw) {
  const id = item["id"] as string;
  const regla = REGLAS[id];
  const texto = TEXTO[id];
  if (!regla || !texto) throw new Error(`puzle sin regla de PV: ${id}`);
  let hecho = false;
  for (let seed = 1; seed <= 80 && !hecho; seed++) {
    const base: Json = {
      ...sinSolucion(item),
      seed,
      player: sinPv(item["player"]),
      enemy: sinPv(item["enemy"]),
    };
    const p0 = parsePuzzle(base);
    if (!p0.ok) throw new Error(p0.errors.join("; "));
    const map = maps.find((m) => m.id === p0.puzzle.mapId);
    if (!map) throw new Error(`mapa desconocido: ${p0.puzzle.mapId}`);
    const pv = regla(puzzleInitialState(cat, map, p0.puzzle));
    if (!pv) continue;
    const con = (us: Json[], pvs: readonly (number | null)[]) =>
      us.map((u, i) => (pvs[i] ? { ...u, pv: pvs[i] } : u));
    const cand: Json = {
      ...base,
      player: con(base["player"] as Json[], pv.player),
      enemy: con(base["enemy"] as Json[], pv.enemy),
    };
    const pr = parsePuzzle(cand);
    if (!pr.ok) throw new Error(pr.errors.join("; "));
    const s = solvePuzzle(cat, map, pr.puzzle);
    if (!s.solvable || s.exhausted || !s.solution) continue;
    // Un puzle con demasiadas soluciones no enseña su idea y tarda en comprobarse.
    if (s.solutions > 500) continue;
    if (solvePuzzle(cat, map, pr.puzzle, { limit: pr.puzzle.limit - 1 }).solvable) continue;
    const sin = SOLUCION_SIN[id];
    const ensenada = sin ? solvePuzzle(cat, map, pr.puzzle, { forbid: sin }) : s;
    if (!ensenada.solvable || !ensenada.solution) continue;
    const frase = texto(pv);
    let statement = item["statement"] as string;
    if (frase) {
      if (!statement.includes(frase[0])) throw new Error(`${id}: el enunciado de v1 ha cambiado`);
      statement = statement.replace(frase[0], frase[1]);
    }
    out.push({
      ...cand,
      statement,
      solved: { solution: ensenada.solution, solutions: s.solutions, nodes: s.nodes },
    });
    console.log(`${id}: semilla ${seed}, PV ${JSON.stringify(pv)}, ${s.solutions} soluciones`);
    hecho = true;
  }
  if (!hecho) throw new Error(`${id}: ninguna semilla da un puzle válido con v2`);
}
writeFileSync(join(PUZLES, "puzzles.v2.json"), `${JSON.stringify(out, null, 2)}\n`);

/**
 * IA heurística (REQ-041, HU-030). Reproduce y amplía la heurística original (SimpleBrain):
 * atacar al enemigo con menos PV restantes y, si no hay a quién atacar, acercarse al enemigo más cercano.
 * Considera arma primaria, secundaria y hechizos (curar aliados heridos, dañar enemigos).
 * La IA solo propone intenciones; quien valida es decide() del núcleo (DEC-003): nunca hace trampas.
 */
import type { Catalog, Id } from "@perfectday/content";
import {
  attackTargets,
  decide,
  enterable,
  inShape,
  manhattan,
  reachableCells,
  terrainAt,
} from "@perfectday/rules-core";
import type { Cell, Intent, MatchState, UnitState } from "@perfectday/rules-core";

export interface Context {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly self: UnitState;
}

/** Función de valoración ampliable: puntúa una intención ya válida; -Infinity la descarta. */
export type Evaluator = (ctx: Context, intent: Intent) => number;

const remaining = (u: UnitState) => u.maxPv - u.damage;
const alive = (s: MatchState) =>
  s.unitOrder.map((id) => s.units[id]).filter((u): u is UnitState => !!u?.alive);
const unitAt = (s: MatchState, c: Cell) =>
  alive(s).find((u) => u.pos[0] === c[0] && u.pos[1] === c[1]);

/** Atacar: cuanto menos PV le queden al objetivo, mejor (SimpleBrain). */
export const attackWeakest: Evaluator = ({ state, self }, i) => {
  if (i.type !== "Attack") return 0;
  const t = unitAt(state, i.target);
  return t && t.side !== self.side ? 10_000 - remaining(t) : -Infinity;
};

/** Hechizos: curar al aliado más herido; dañar al enemigo más débil. */
export const castSpells: Evaluator = ({ state, catalog, self }, i) => {
  if (i.type !== "Cast") return 0;
  const spell = catalog.spells[i.spellId];
  const t = unitAt(state, i.target);
  if (!spell || !t) return -Infinity;
  if (spell.effect.kind === "heal") {
    return t.side === self.side && t.damage > 0 ? 9_000 + t.damage : -Infinity;
  }
  if (t.side === self.side) return -Infinity;
  // F4 (ESP-006 T4.4): un hechizo de daño se prefiere a un arma sobre el mismo objetivo (el mago ya no lleva dos
  // dagas); uno de estado o de otro tipo, solo si no hay a quién golpear.
  return spell.effect.kind === "damage" ? 10_001 - remaining(t) : 5_000 - remaining(t);
};

/**
 * Coste de viaje desde cada casilla hasta la casilla más cercana desde la que la unidad puede golpear a un enemigo.
 * Dijkstra inverso con el coste de terreno; una casilla cuyo coste supera el MOV de la unidad es infranqueable para ella
 * (el movimiento de una activación nunca puede pagarla). Las unidades bloquean (DEC-015, ANA-003).
 */
function travelMap(state: MatchState, catalog: Catalog, self: UnitState): Map<string, number> {
  const key = (c: Cell) => `${c[0]},${c[1]}`;
  const enemies = alive(state).filter((u) => u.side !== self.side);
  // Alcances desde los que puede golpear: armas y hechizos de daño que puede pagar (F4, ESP-006 T4.4).
  const weapons = (catalog.units[self.unitId]?.actions ?? [])
    .map((a) => {
      const sp = catalog.spells[a];
      if (sp) return sp.effect.kind === "damage" && self.pm >= sp.pmCost ? sp : undefined;
      return catalog.weapons[a];
    })
    .filter((w) => !!w);
  const mov = self.attrs.MOV;
  const cost = (c: Cell) => {
    if (!enterable(state, catalog, c, self.id)) return Infinity;
    const t = terrainAt(state, catalog, c);
    return t && t.moveCost <= mov ? t.moveCost : Infinity;
  };
  const dist = new Map<string, number>();
  const open: { c: Cell; d: number }[] = [];
  for (let y = 0; y < state.map.height; y++) {
    for (let x = 0; x < state.map.width; x++) {
      const c: Cell = [x, y];
      if (cost(c) === Infinity) continue;
      if (weapons.some((w) => enemies.some((e) => inShape(w.reach, c, e.pos, state.map)))) {
        dist.set(key(c), 0);
        open.push({ c, d: 0 });
      }
    }
  }
  while (open.length > 0) {
    open.sort((p, q) => p.d - q.d || p.c[1] - q.c[1] || p.c[0] - q.c[0]);
    const cur = open.shift();
    if (!cur || cur.d > (dist.get(key(cur.c)) ?? Infinity)) continue;
    const step = cost(cur.c); // entrar en cur desde un vecino cuesta su terreno
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const n: Cell = [cur.c[0] + dx, cur.c[1] + dy];
      if (cost(n) === Infinity) continue;
      const d = cur.d + step;
      if (d < (dist.get(key(n)) ?? Infinity)) {
        dist.set(key(n), d);
        open.push({ c: n, d });
      }
    }
  }
  return dist;
}

const travelCache = new WeakMap<MatchState, Map<string, Map<string, number>>>();
function travel(state: MatchState, catalog: Catalog, self: UnitState, c: Cell): number {
  let bySelf = travelCache.get(state);
  if (!bySelf) travelCache.set(state, (bySelf = new Map()));
  let m = bySelf.get(self.id);
  if (!m) bySelf.set(self.id, (m = travelMap(state, catalog, self)));
  return m.get(`${c[0]},${c[1]}`) ?? Infinity;
}

/** Mover: acercarse por el camino real (rodeando obstáculos) a una casilla desde la que golpear; si no hay camino, por distancia. */
export const approach: Evaluator = ({ state, catalog, self }, i) => {
  if (i.type !== "Move") return 0;
  const enemies = alive(state).filter((u) => u.side !== self.side);
  if (enemies.length === 0) return -Infinity;
  const here = travel(state, catalog, self, self.pos);
  const there = travel(state, catalog, self, i.to);
  if (there < here) return there === 0 ? 3_000 : 2_000 - there;
  if (here === Infinity) {
    const dist = (c: Cell) => Math.min(...enemies.map((e) => manhattan(c, e.pos)));
    if (dist(i.to) < dist(self.pos)) return 1_000 - dist(i.to);
  }
  return -Infinity; // no moverse por moverse
};

/** Cerrar la activación: última opción. */
export const pass: Evaluator = (_ctx, i) => (i.type === "EndActivation" ? 1 : 0);

export const DEFAULT_EVALUATORS: readonly Evaluator[] = [attackWeakest, castSpells, approach, pass];

function candidates(state: MatchState, catalog: Catalog, self: UnitState): Intent[] {
  const def = catalog.units[self.unitId];
  const out: Intent[] = [];
  for (const actionId of def?.actions ?? []) {
    if (catalog.weapons[actionId]) {
      for (const target of attackTargets(state, catalog, self.id, actionId)) {
        out.push({ type: "Attack", unitId: self.id, actionId, target });
      }
    } else if (catalog.spells[actionId]) {
      for (const u of alive(state))
        out.push({ type: "Cast", unitId: self.id, spellId: actionId as Id, target: u.pos });
    }
  }
  for (const to of reachableCells(state, catalog, self.id))
    out.push({ type: "Move", unitId: self.id, to });
  out.push({ type: "EndActivation", unitId: self.id }, { type: "Wait", unitId: self.id });
  return out;
}

/** Elige la intención de la unidad activa. Determinista: mismo estado → misma intención. */
export function chooseIntent(
  state: MatchState,
  catalog: Catalog,
  evaluators: readonly Evaluator[] = DEFAULT_EVALUATORS,
): Intent {
  const a = state.active;
  const self = a ? state.units[a.unitId] : undefined;
  if (!a || !self) throw new Error("chooseIntent: no hay unidad activa");
  const ctx: Context = { state, catalog, self };
  let best: Intent | null = null;
  let bestScore = -Infinity;
  for (const intent of candidates(state, catalog, self)) {
    if (!decide(state, intent, catalog).ok) continue;
    const score = evaluators.reduce((acc, ev) => acc + ev(ctx, intent), 0);
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  if (!best) throw new Error(`chooseIntent: ${self.id} no tiene ninguna intención válida`);
  return best;
}

export * from "./simulate";
export * from "./duel"; // ESP-006 T4.2, DEC-038
export * from "./profiles"; // DEC-045
export * from "./puzzle"; // DEC-050
export * from "./puzzleFallo"; // Ola 4, A-23
export * from "./intencion"; // D-5, DEC-098 (propuesta)

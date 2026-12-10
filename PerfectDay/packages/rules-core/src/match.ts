/**
 * Creación de partida, avance de la pila de activación y utilidades de repetición (DEC-006, DEC-009).
 */
import type { Attr, Attrs, Catalog, GameMap, Id, Side } from "@perfectday/content";
import { maxPvFor } from "@perfectday/content";
import { applyAll, emptyState } from "./apply";
import { decide } from "./decide";
import type { Ctx } from "./engine";
import {
  checkEnd,
  collectDeaths,
  emit,
  flatEffectDelta,
  newCtx,
  resolveAreaStrike,
  resolveStrike,
  tryCounter,
} from "./engine";
import type { DomainEvent } from "./events";
import type { Cell } from "./grid";
import { cellKey, inBounds, inShape } from "./grid";
import type { DecideResult, Intent } from "./intents";
import { rollRankAttrs } from "./progression";
import type { MatchState } from "./state";
import { initialActivationUt } from "./time";

export interface ArmyUnitInput {
  readonly unitId: Id;
  readonly rank: number;
  readonly pos: Cell;
  /** Atributos ya repartidos (p. ej. previsualizados por el servidor al componer el ejército). */
  readonly attrs?: Attrs;
  /**
   * PV máximos ya calculados por quien crea la partida (el refuerzo diario de La Senda, DEC-097). Sin indicar,
   * VIT × escala de PV del catálogo.
   */
  readonly maxPv?: number;
}

export interface ArmyInput {
  readonly side: Side;
  readonly units: readonly ArmyUnitInput[];
}

export class MatchSetupError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "MatchSetupError";
  }
}

/** PM = AM × 100 (ANA-005 §3.1). */
export const PM_PER_AM = 100;

/**
 * Crea la partida: despliega los ejércitos (intercalando bandos para el orden de inserción),
 * reparte los puntos de rango con el generador de la semilla y programa la activación inicial
 * trunc(10 − INI) de cada unidad. El estado es exactamente applyAll(emptyState(), events).
 */
export function initMatch(
  catalog: Catalog,
  map: GameMap,
  armies: readonly ArmyInput[],
  seed: number,
): { state: MatchState; events: readonly DomainEvent[] } {
  validateSetup(catalog, map, armies);
  const ctx = newCtx(emptyState(), catalog);
  emit(ctx, { type: "MatchCreated", seed, catalogVersion: catalog.version, map });
  const max = Math.max(0, ...armies.map((a) => a.units.length));
  for (let i = 0; i < max; i++) {
    for (const army of armies) {
      const input = army.units[i];
      if (!input) continue;
      const def = catalog.units[input.unitId];
      if (!def) throw new MatchSetupError("UNIDAD_INEXISTENTE", input.unitId);
      let attrs: Attrs;
      let rolls: readonly number[] = [];
      let added: Partial<Record<Attr, number>> = {};
      if (input.attrs) {
        attrs = input.attrs;
      } else {
        const r = rollRankAttrs(catalog, input.unitId, input.rank, ctx.state.rng); // DEC-008
        attrs = r.attrs;
        rolls = r.rolls;
        added = r.added;
      }
      emit(ctx, {
        type: "UnitDeployed",
        unit: {
          id: `${army.side}${i + 1}`,
          side: army.side,
          unitId: def.id,
          name: def.name,
          rank: input.rank,
          attrs,
          maxPv: input.maxPv ?? maxPvFor(catalog.rules, attrs.VIT), // DEC-018, DEC-096
          pm: Math.round(attrs.AM * PM_PER_AM),
          pos: input.pos,
        },
        added,
        rolls,
        firstActivationUt: initialActivationUt(attrs.INI),
      });
    }
  }
  emit(ctx, { type: "MatchStarted" });
  return { state: ctx.state, events: ctx.events };
}

function validateSetup(catalog: Catalog, map: GameMap, armies: readonly ArmyInput[]): void {
  if (map.terrain.length !== map.height || map.terrain.some((row) => row.length !== map.width)) {
    throw new MatchSetupError("MAPA_INVALIDO", "dimensiones de terreno incoherentes");
  }
  const sides = new Set<Side>();
  const used = new Set<string>();
  for (const army of armies) {
    if (sides.has(army.side)) throw new MatchSetupError("BANDO_DUPLICADO", army.side);
    sides.add(army.side);
    if (army.units.length === 0) throw new MatchSetupError("EJERCITO_VACIO", army.side);
    for (const u of army.units) {
      if (!catalog.units[u.unitId]) throw new MatchSetupError("UNIDAD_INEXISTENTE", u.unitId);
      if (!catalog.ranks.some((r) => r.rank === u.rank)) {
        throw new MatchSetupError("RANGO_INEXISTENTE", String(u.rank));
      }
      if (!inBounds(map, u.pos)) throw new MatchSetupError("FUERA_DEL_CAMPO", cellKey(u.pos));
      const tid = map.terrain[u.pos[1]]?.[u.pos[0]];
      if (tid === undefined || !catalog.terrains[tid]?.passable) {
        throw new MatchSetupError("TERRENO_INTRANSITABLE", cellKey(u.pos));
      }
      if (used.has(cellKey(u.pos))) throw new MatchSetupError("CASILLA_OCUPADA", cellKey(u.pos));
      used.add(cellKey(u.pos));
    }
  }
}

/**
 * Procesa sucesos de la pila en orden (UT, prioridad, secuencia) hasta la próxima activación de
 * una unidad o el fin de la partida (DEC-006). No hace nada si hay una activación en curso.
 */
export function advance(state: MatchState, catalog: Catalog): readonly DomainEvent[] {
  if (state.status !== "playing" || state.active) return [];
  const ctx = newCtx(state, catalog);
  for (let guard = 0; guard < 100_000; guard++) {
    const top = ctx.state.stack[0];
    if (!top) break;
    if (top.kind === "activation") {
      emit(ctx, { type: "ActivationStarted", accidentId: top.id, unitId: top.unitId, ut: top.ut });
      break;
    }
    processAccident(ctx, top);
    if (checkEnd(ctx)) break;
  }
  return ctx.events;
}

/** Un suceso de la pila que no es una activación: ataque preparado, efecto de estado o fin de un estado. */
function processAccident(
  ctx: Ctx,
  top: Exclude<MatchState["stack"][number], { kind: "activation" }>,
): void {
  if (top.kind === "preparedAttack") {
    emit(ctx, { type: "PreparedAttackTriggered", accidentId: top.id, ut: top.ut });
    processPreparedAttack(ctx, top.id, top.unitId, top.targetId, top.actionId);
  } else if (top.kind === "stateTick") {
    processTick(ctx, top.id, top.unitId, top.instanceId, top.ut);
  } else {
    // A-08: el evento nombra el estado que termina (tras aplicarlo, la instancia ya no está en la unidad).
    const stateId = ctx.state.units[top.unitId]?.states.find(
      (i) => i.instanceId === top.instanceId,
    )?.stateId;
    emit(ctx, {
      type: "StateCleared",
      accidentId: top.id,
      instanceId: top.instanceId,
      targetId: top.unitId,
      ...(stateId !== undefined ? { stateId } : {}),
      ut: top.ut,
    });
  }
}

/**
 * DEC-122 (ola 5): estado al empezar la PRÓXIMA activación de `unitId` si nadie más actúa antes. Se resuelven, en el
 * orden de la pila, los sucesos que no son activaciones (efectos de estado como el veneno, fin de estados y ataques
 * preparados) y se saltan las activaciones de las demás unidades (lo que harán no se sabe). Sirve para prever qué
 * hará una unidad de la IA con lo que tendrá al actuar (intención enemiga, DEC-098). Si ya le toca, el estado tal
 * cual; null si no tiene activación pendiente. La unidad puede llegar caída (por su veneno) o la partida terminada:
 * quien llama lo mira. No cambia `state`.
 */
export function stateAtActivation(
  state: MatchState,
  catalog: Catalog,
  unitId: string,
): MatchState | null {
  if (state.active?.unitId === unitId) return state;
  if (state.status !== "playing") return null;
  if (!state.stack.some((a) => a.kind === "activation" && a.unitId === unitId)) return null;
  const ctx = newCtx(
    {
      ...state,
      active: null,
      stack: state.stack.filter((a) => a.kind !== "activation" || a.unitId === unitId),
    },
    catalog,
  );
  for (let guard = 0; guard < 100_000; guard++) {
    const top = ctx.state.stack[0];
    if (!top || !ctx.state.units[unitId]?.alive) break;
    if (top.kind === "activation") {
      // La activación se adelanta a «ahora» si su UT ya pasó (el reloj nunca retrocede).
      emit(ctx, {
        type: "ActivationStarted",
        accidentId: top.id,
        unitId,
        ut: Math.max(top.ut, state.time),
      });
      break;
    }
    processAccident(ctx, top);
    if (checkEnd(ctx)) break;
  }
  return ctx.state;
}

function processPreparedAttack(
  ctx: Ctx,
  accidentId: string,
  attackerId: string,
  defenderId: string,
  actionId: Id,
): void {
  const att = ctx.state.units[attackerId];
  const def = ctx.state.units[defenderId];
  const weapon = ctx.catalog.weapons[actionId];
  if (!att?.alive || !weapon) return; // los ataques de un muerto ya se purgaron al morir
  if (!def?.alive) {
    emit(ctx, {
      type: "PreparedAttackCancelled",
      accidentId,
      attackerId,
      defenderId,
      reason: "OBJETIVO_MUERTO",
      actionId, // P-11
    });
    return;
  }
  // DEC-018 (BUG-012): el alcance se mide desde la casilla ACTUAL del atacante.
  if (!inShape(weapon.reach, att.pos, def.pos, ctx.state.map)) {
    emit(ctx, {
      type: "PreparedAttackCancelled",
      accidentId,
      attackerId,
      defenderId,
      reason: "FUERA_DE_ALCANCE",
      actionId, // P-11
    });
    return;
  }
  if (weapon.area) {
    resolveAreaStrike(ctx, attackerId, weapon, def.pos, true);
  } else {
    resolveStrike(ctx, attackerId, defenderId, weapon, {
      counter: false,
      prepared: true,
      multi: false,
    });
    tryCounter(ctx, attackerId, defenderId);
  }
  collectDeaths(ctx, "ataque preparado");
}

function processTick(
  ctx: Ctx,
  accidentId: string,
  unitId: string,
  instanceId: string,
  ut: number,
): void {
  const u = ctx.state.units[unitId];
  const inst = u?.states.find((i) => i.instanceId === instanceId);
  const def = inst ? ctx.catalog.states[inst.stateId] : undefined;
  if (!u || !inst || !def?.tick) return;
  const next = ut + def.tick.everyUt;
  emit(ctx, {
    type: "StateTicked",
    accidentId,
    instanceId,
    targetId: unitId,
    stateId: inst.stateId, // A-08
    ut,
    effect: def.tick.effect.kind,
    damageDelta: flatEffectDelta(ctx, def.tick.effect, u, u),
    nextTickUt: next <= inst.endsAt ? next : null,
  });
  collectDeaths(ctx, `estado ${inst.stateId}`); // DEC-007 (BUG-011): muertes tras cada tick
}

/** decide + apply + advance: un paso completo de servidor/simulador. */
export function step(
  state: MatchState,
  intent: Intent,
  catalog: Catalog,
): DecideResult & { readonly state: MatchState } {
  const r = decide(state, intent, catalog);
  if (!r.ok) return { ...r, state };
  let s = applyAll(state, r.events);
  const more = advance(s, catalog);
  s = applyAll(s, more);
  return { ok: true, events: [...r.events, ...more], state: s };
}

/** Repetición: reconstruye el estado desde el registro de eventos completo (incluida la creación). */
export function replay(events: readonly DomainEvent[]): MatchState {
  return applyAll(emptyState(), events);
}

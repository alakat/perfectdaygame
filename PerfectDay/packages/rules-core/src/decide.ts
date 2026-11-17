/**
 * decide(estado, intención, catálogo) → eventos | error (DEC-009). Puro: no modifica el estado.
 * Todo coste lo calcula el núcleo; cualquier coste o tirada aportada en la intención se ignora
 * (DEC-008, BUG-035/036).
 */
import type { Catalog, Spell } from "@perfectday/content";
import { nextAccidentId } from "./apply";
import { effectiveAttrs } from "./attrs";
import type { Ctx } from "./engine";
import {
  applySpellEffect,
  areaCells,
  checkEnd,
  collectDeaths,
  emit,
  endActivation,
  newCtx,
  peek,
  resolveAreaStrike,
  resolveStrike,
  tryCounter,
} from "./engine";
import type { Cell } from "./grid";
import { inBounds, inShape, manhattan, sameCell } from "./grid";
import type { DecideResult, Intent } from "./intents";
import { reject } from "./intents";
import { chargeStepCells, movementReach } from "./movement";
import type { ActiveTurn, MatchState, UnitState } from "./state";
import { unitAt } from "./state";
import { chargeProbability, initiativeCost } from "./time";

const isCell = (c: unknown): c is Cell =>
  Array.isArray(c) && c.length === 2 && Number.isInteger(c[0]) && Number.isInteger(c[1]);

const INTENT_TYPES = new Set(["Move", "Attack", "Cast", "Wait", "EndActivation", "Charge"]);

/** Coste en UT de una acción para la unidad, con su INI efectiva (DEC-006). */
export function actionCost(
  state: MatchState,
  catalog: Catalog,
  unit: UnitState,
  kind: keyof Catalog["rules"]["costs"],
): number {
  const ini = effectiveAttrs(state, catalog, unit).INI;
  return initiativeCost(catalog.rules.costs[kind], ini);
}

/**
 * Coste en UT de lanzar `spell` (ESP-006 T4.4, ESP-004 §1): `spell.castUt` si lo tiene; si no, el global
 * `rules.costs.cast`. Misma fórmula de iniciativa que el resto de acciones (DEC-006).
 */
export function castCost(
  state: MatchState,
  catalog: Catalog,
  unit: UnitState,
  spell: Pick<Spell, "castUt">,
): number {
  const ini = effectiveAttrs(state, catalog, unit).INI;
  return initiativeCost(spell.castUt ?? catalog.rules.costs.cast, ini);
}

export function decide(state: MatchState, intent: Intent, catalog: Catalog): DecideResult {
  if (state.status === "ended") return reject("PARTIDA_TERMINADA", "la partida ha terminado");
  if (
    typeof intent !== "object" ||
    intent === null ||
    !INTENT_TYPES.has((intent as { type?: unknown }).type as string) ||
    typeof intent.unitId !== "string"
  ) {
    return reject("INTENCION_INVALIDA", "intención mal formada");
  }
  const a = state.active;
  if (state.status !== "playing" || !a)
    return reject("SIN_ACTIVACION", "no hay activación en curso");
  const u = state.units[intent.unitId];
  if (!u?.alive) return reject("UNIDAD_INEXISTENTE", `unidad inexistente: ${intent.unitId}`);
  if (a.unitId !== u.id) {
    return reject("NO_ES_SU_ACTIVACION", `la unidad activa es ${a.unitId}, no ${u.id}`);
  }
  const ctx = newCtx(state, catalog);
  switch (intent.type) {
    case "Move":
      return decideMove(ctx, a, u, intent.to);
    case "Attack":
      return decideAttack(ctx, a, u, intent.actionId, intent.target);
    case "Cast":
      return decideCast(ctx, a, u, intent.spellId, intent.target);
    case "Charge":
      return decideCharge(ctx, a, u);
    case "Wait":
      endActivation(ctx, u.id, a.turnTime + actionCost(state, catalog, u, "wait"));
      return { ok: true, events: ctx.events };
    case "EndActivation":
      // Cerrar sin haber actuado equivale a esperar (evita reactivaciones a coste 0).
      endActivation(ctx, u.id, a.turnTime > 0 ? a.turnTime : actionCost(state, catalog, u, "wait"));
      return { ok: true, events: ctx.events };
  }
}

function decideMove(ctx: Ctx, a: ActiveTurn, u: UnitState, to: unknown): DecideResult {
  const { state, catalog } = ctx;
  if (!isCell(to)) return reject("INTENCION_INVALIDA", "destino mal formado");
  if (!inBounds(state.map, to)) return reject("FUERA_DEL_CAMPO", "destino fuera del campo");
  const occ = unitAt(state, to);
  if (occ && occ.id !== u.id) return reject("CASILLA_OCUPADA", `casilla ocupada por ${occ.id}`);
  if (!a.moved) {
    const node = movementReach(state, catalog, u).find((n) => sameCell(n.cell, to));
    if (node) {
      emit(ctx, {
        type: "UnitMoved",
        unitId: u.id,
        from: u.pos,
        to,
        path: node.path,
        utCost: actionCost(state, catalog, u, "move"), // DEC-015: coste fijo
        charge: false,
      });
      return { ok: true, events: ctx.events };
    }
  }
  if (a.chargeSteps > 0 && chargeStepCells(state, catalog, u).some((c) => sameCell(c, to))) {
    emit(ctx, {
      type: "UnitMoved",
      unitId: u.id,
      from: u.pos,
      to,
      path: [u.pos, to],
      utCost: 0,
      charge: true,
    });
    return { ok: true, events: ctx.events };
  }
  return reject(
    "NO_ALCANZABLE",
    a.moved && a.chargeSteps === 0 ? "la unidad ya se ha movido" : "casilla no alcanzable",
  );
}

function decideAttack(
  ctx: Ctx,
  a: ActiveTurn,
  u: UnitState,
  actionId: unknown,
  target: unknown,
): DecideResult {
  const { state, catalog } = ctx;
  const def = catalog.units[u.unitId];
  const weapon = typeof actionId === "string" ? catalog.weapons[actionId] : undefined;
  if (!weapon || !def?.actions.includes(weapon.id)) {
    return reject("ACCION_INVALIDA", `la unidad no tiene el arma ${String(actionId)}`);
  }
  if (!isCell(target)) return reject("INTENCION_INVALIDA", "objetivo mal formado");
  if (!inBounds(state.map, target)) return reject("FUERA_DEL_CAMPO", "objetivo fuera del campo");
  const tgt = unitAt(state, target);
  const needsUnit = !weapon.area || weapon.preparationUt > 0;
  if (needsUnit && (!tgt || tgt.side === u.side)) {
    return reject("OBJETIVO_INVALIDO", "el objetivo debe ser una unidad enemiga");
  }
  if (!inShape(weapon.reach, u.pos, target, state.map)) {
    return reject("FUERA_DE_ALCANCE", "objetivo fuera del alcance del arma");
  }
  const combat = actionCost(state, catalog, u, "combat");
  if (weapon.preparationUt > 0 && tgt) {
    // Ataque preparado: se encola en inicio + tiempo de activación + preparación (ANA-004 §7).
    emit(ctx, {
      type: "PreparedAttackQueued",
      accidentId: nextAccidentId(ctx.state),
      attackerId: u.id,
      defenderId: tgt.id,
      actionId: weapon.id,
      ut: a.startedAt + a.turnTime + weapon.preparationUt,
    });
    endActivation(ctx, u.id, a.turnTime + combat + weapon.preparationUt);
    return { ok: true, events: ctx.events };
  }
  if (weapon.area) {
    resolveAreaStrike(ctx, u.id, weapon, target, false);
  } else if (tgt) {
    resolveStrike(ctx, u.id, tgt.id, weapon, { counter: false, prepared: false, multi: false });
    tryCounter(ctx, u.id, tgt.id);
  }
  collectDeaths(ctx, "combate");
  if (!checkEnd(ctx)) endActivation(ctx, u.id, a.turnTime + combat); // atacar cierra la activación
  return { ok: true, events: ctx.events };
}

function decideCast(
  ctx: Ctx,
  a: ActiveTurn,
  u: UnitState,
  spellId: unknown,
  target: unknown,
): DecideResult {
  const { state, catalog } = ctx;
  const def = catalog.units[u.unitId];
  const spell = typeof spellId === "string" ? catalog.spells[spellId] : undefined;
  if (!spell || !def?.actions.includes(spell.id)) {
    return reject("ACCION_INVALIDA", `la unidad no tiene el hechizo ${String(spellId)}`);
  }
  if (!isCell(target)) return reject("INTENCION_INVALIDA", "objetivo mal formado");
  if (!inBounds(state.map, target)) return reject("FUERA_DEL_CAMPO", "objetivo fuera del campo");
  if (!inShape(spell.reach, u.pos, target, state.map)) {
    return reject("FUERA_DE_ALCANCE", "objetivo fuera del alcance del hechizo");
  }
  if (u.pm < spell.pmCost) {
    return reject("PM_INSUFICIENTES", `PM ${u.pm} < coste ${spell.pmCost}`);
  }
  const affected: string[] = [];
  for (const c of areaCells(state, target, spell.area)) {
    const t = unitAt(state, c);
    if (t) affected.push(t.id);
  }
  const [roll = 0] = peek(ctx, 1);
  const failed = roll < spell.failChance;
  const base = {
    casterId: u.id,
    spellId: spell.id,
    target,
    pmCost: spell.pmCost,
    failChance: spell.failChance,
    rolls: [roll] as const,
  };
  if (failed) {
    emit(ctx, { type: "SpellFailed", ...base });
    applySpellEffect(ctx, u.id, spell.id, spell.failEffect, affected, target, true);
  } else {
    emit(ctx, { type: "SpellCast", ...base, affected });
    applySpellEffect(ctx, u.id, spell.id, spell.effect, affected, target, false);
  }
  collectDeaths(ctx, "hechizo");
  if (!checkEnd(ctx)) endActivation(ctx, u.id, a.turnTime + castCost(state, catalog, u, spell));
  return { ok: true, events: ctx.events };
}

function decideCharge(ctx: Ctx, a: ActiveTurn, u: UnitState): DecideResult {
  const { state, catalog } = ctx;
  const { p0, decay, maxTries } = catalog.rules.charge;
  if (a.chargeTries >= maxTries) {
    return reject("MAX_INTENTOS", `máximo de ${maxTries} intentos de «¡A por ellos!»`);
  }
  const attempt = a.chargeTries + 1;
  const probability = chargeProbability(p0, decay, attempt);
  const [roll = 0] = peek(ctx, 1); // tirada en el servidor (DEC-008, BUG-020)
  const success = roll < probability;
  emit(ctx, {
    type: "ChargeAttempted",
    unitId: u.id,
    attempt,
    probability,
    rolls: [roll],
    success,
  });
  if (!success) {
    endActivation(ctx, u.id, a.turnTime + actionCost(state, catalog, u, "chargeFail"));
  }
  return { ok: true, events: ctx.events };
}

/** Casillas con enemigos al alcance de un arma desde la posición actual (resaltados, IA). */
export function attackTargets(
  state: MatchState,
  catalog: Catalog,
  unitId: string,
  actionId: string,
): Cell[] {
  const u = state.units[unitId];
  const w = catalog.weapons[actionId];
  if (!u?.alive || !w) return [];
  const out: Cell[] = [];
  for (const id of state.unitOrder) {
    const t = state.units[id];
    if (t?.alive && t.side !== u.side && inShape(w.reach, u.pos, t.pos, state.map)) {
      out.push(t.pos);
    }
  }
  return out.sort((p, q) => manhattan(u.pos, p) - manhattan(u.pos, q));
}

/**
 * Primitivas internas compartidas por decide() y advance(): un contexto local que acumula eventos
 * aplicándolos con el MISMO reductor apply(), de modo que decidir y repetir nunca divergen (DEC-009).
 */
import type { Catalog, Effect, Id, Weapon } from "@perfectday/content";
import { apply, nextAccidentId } from "./apply";
import { effectiveAttrs } from "./attrs";
import type { DomainEvent } from "./events";
import { strikeOutcome, toPv } from "./formulas";
import type { Cell } from "./grid";
import { cellKey, floorEuclid, inShape, shapeCells } from "./grid";
import { peekRolls } from "./rng";
import type { MatchState, UnitState } from "./state";
import { mustUnit, unitAt } from "./state";

export interface Ctx {
  state: MatchState;
  readonly events: DomainEvent[];
  readonly catalog: Catalog;
}

export function newCtx(state: MatchState, catalog: Catalog): Ctx {
  return { state, events: [], catalog };
}

export function emit(ctx: Ctx, e: DomainEvent): void {
  ctx.state = apply(ctx.state, e);
  ctx.events.push(e);
}

/** Tiradas que consumirá el próximo evento (apply() avanza el generador). DEC-008 */
export function peek(ctx: Ctx, n: number): number[] {
  return peekRolls(ctx.state.rng, n);
}

const isAlive = (u: UnitState | undefined): u is UnitState =>
  u !== undefined && u.alive && u.damage < u.maxPv;

export interface StrikeOptions {
  readonly counter: boolean;
  readonly prepared: boolean;
  readonly multi: boolean;
  /** Centro del área para las funciones con caída por distancia. */
  readonly focus?: Cell;
}

/** Combate en dos fases de un arma (DEC-006, DEC-018): r1 impacto, r2 crítico/roce. */
export function resolveStrike(
  ctx: Ctx,
  attackerId: string,
  defenderId: string,
  weapon: Weapon,
  opts: StrikeOptions,
): void {
  const s = ctx.state;
  const att = mustUnit(s, attackerId);
  const def = mustUnit(s, defenderId);
  const aAttrs = effectiveAttrs(s, ctx.catalog, att, "attack");
  const dAttrs = effectiveAttrs(s, ctx.catalog, def, "defense");
  const distance = opts.focus ? floorEuclid(opts.focus, def.pos) : 0;
  const [r1 = 0, r2 = 0] = peek(ctx, 2);
  const o = strikeOutcome(
    weapon.hit,
    weapon.damage,
    weapon.strength,
    aAttrs,
    dAttrs,
    r1,
    r2,
    ctx.catalog.rules.damageScale,
    distance,
  );
  emit(ctx, {
    type: opts.counter ? "CounterAttackResolved" : "AttackResolved",
    attackerId,
    defenderId,
    actionId: weapon.id,
    from: att.pos,
    to: def.pos,
    attacker: aAttrs,
    defender: dAttrs,
    distance,
    rolls: [r1, r2],
    hitMod: o.hitMod,
    baseDamage: o.baseDamage,
    multiplier: o.multiplier,
    crit: o.crit,
    weak: o.weak,
    damage: o.damage,
    defenderPv: Math.max(0, def.maxPv - def.damage - o.damage),
    prepared: opts.prepared,
    multi: opts.multi,
  });
  // El estado del arma se aplica siempre que el defensor sigue vivo, sin tirada (ANA-005 §2.1).
  if (weapon.onHitState && isAlive(ctx.state.units[defenderId])) {
    applyStateTo(ctx, defenderId, weapon.onHitState);
  }
}

/** Contraataque único: defensor vivo, con arma de contraataque que alcanza al atacante (REQ-006). */
export function tryCounter(ctx: Ctx, attackerId: string, defenderId: string): void {
  const def = ctx.state.units[defenderId];
  const att = ctx.state.units[attackerId];
  if (!isAlive(def) || !isAlive(att)) return;
  const cid = ctx.catalog.units[def.unitId]?.counterAction;
  const w = cid === undefined ? undefined : ctx.catalog.weapons[cid];
  if (!w || !inShape(w.reach, def.pos, att.pos, ctx.state.map)) return;
  // Nunca encadena: el contraataque no llama a tryCounter.
  resolveStrike(ctx, defenderId, attackerId, w, { counter: true, prepared: false, multi: false });
}

/** Ataque multiobjetivo: target + área centrada en el objetivo; sin contraataque (ANA-004 §5). */
export function resolveAreaStrike(
  ctx: Ctx,
  attackerId: string,
  weapon: Weapon,
  target: Cell,
  prepared: boolean,
): void {
  for (const c of areaCells(ctx.state, target, weapon.area)) {
    const u = unitAt(ctx.state, c);
    if (!isAlive(u) || u.id === attackerId) continue;
    if (!isAlive(ctx.state.units[attackerId])) return;
    resolveStrike(ctx, attackerId, u.id, weapon, {
      counter: false,
      prepared,
      multi: true,
      focus: target,
    });
  }
}

/** Casilla objetivo + área centrada en ella (DEC-007: centrada en el objetivo, no en el lanzador). */
export function areaCells(state: MatchState, target: Cell, area: Weapon["area"]): Cell[] {
  const out: Cell[] = [target];
  if (!area) return out;
  const seen = new Set([cellKey(target)]);
  for (const c of shapeCells(area, target, state.map)) {
    if (seen.has(cellKey(c))) continue;
    seen.add(cellKey(c));
    out.push(c);
  }
  return out;
}

/** Aplica un estado alterado como instancia propia de la víctima (DEC-007, BUG-002/003). */
export function applyStateTo(ctx: Ctx, targetId: string, stateId: Id): void {
  const def = ctx.catalog.states[stateId];
  if (!def) throw new Error(`estado inexistente en el catálogo: ${stateId}`);
  const u = mustUnit(ctx.state, targetId);
  const now = ctx.state.time;
  const endsAt = now + def.durationUt;
  const firstTick = def.tick ? now + def.tick.everyUt : null;
  const existing = u.states.find((i) => i.stateId === stateId);
  emit(ctx, {
    type: "StateApplied",
    targetId,
    stateId,
    instanceId: `st-${ctx.state.nextInstance}`,
    ut: now,
    endsAt,
    modifiers: def.modifiers,
    firstTickUt: firstTick !== null && firstTick <= endsAt ? firstTick : null,
    replacedInstanceId: existing ? existing.instanceId : null,
  });
}

/** Variación de daño de un efecto sin tirada (ticks y efectos planos). */
export function flatEffectDelta(
  ctx: Ctx,
  effect: Effect,
  source: UnitState,
  recipient: UnitState,
): number {
  const scale = ctx.catalog.rules.damageScale;
  const sAttrs = effectiveAttrs(ctx.state, ctx.catalog, source);
  switch (effect.kind) {
    case "flatDamage":
      return toPv(effect.coef * sAttrs[effect.attr], scale);
    case "percentVitDamage":
      return Math.floor((recipient.maxPv * effect.percent) / 100);
    case "heal":
      return -Math.min(recipient.damage, toPv(effect.coef * sAttrs[effect.attr], scale));
    case "death":
      return Math.max(0, recipient.maxPv - recipient.damage);
    default:
      return 0;
  }
}

/** Efecto de hechizo (éxito o fallo) sobre sus destinatarios. */
export function applySpellEffect(
  ctx: Ctx,
  casterId: string,
  spellId: Id,
  effect: Effect,
  targets: readonly string[],
  center: Cell,
  failure: boolean,
): void {
  if (effect.kind === "none") return;
  const recipients = "target" in effect && effect.target === "self" ? [casterId] : [...targets];
  for (const rid of recipients) {
    const caster = ctx.state.units[casterId];
    const r = ctx.state.units[rid];
    if (!caster || !isAlive(r)) continue;
    if (effect.kind === "applyState") {
      applyStateTo(ctx, rid, effect.stateId);
      continue;
    }
    if (effect.kind === "damage") {
      const aAttrs = effectiveAttrs(ctx.state, ctx.catalog, caster, "attack");
      const dAttrs = effectiveAttrs(ctx.state, ctx.catalog, r, "defense");
      const [r1 = 0, r2 = 0] = peek(ctx, 2);
      const o = strikeOutcome(
        effect.hit,
        effect.damage,
        effect.strength,
        aAttrs,
        dAttrs,
        r1,
        r2,
        ctx.catalog.rules.damageScale,
        floorEuclid(center, r.pos),
      );
      emit(ctx, {
        type: "SpellEffectResolved",
        casterId,
        targetId: rid,
        spellId,
        effect: effect.kind,
        failure,
        rolls: [r1, r2],
        hitMod: o.hitMod,
        crit: o.crit,
        weak: o.weak,
        damageDelta: o.damage,
      });
      continue;
    }
    emit(ctx, {
      type: "SpellEffectResolved",
      casterId,
      targetId: rid,
      spellId,
      effect: effect.kind,
      failure,
      rolls: [],
      hitMod: null,
      crit: false,
      weak: false,
      damageDelta: flatEffectDelta(ctx, effect, caster, r),
    });
  }
}

/** Retira a los muertos (daño ≥ PV máximos) y purga sus sucesos (BUG-011: también tras ticks). */
export function collectDeaths(ctx: Ctx, cause: string): void {
  for (const id of ctx.state.unitOrder) {
    const u = ctx.state.units[id];
    if (!u?.alive || u.damage < u.maxPv) continue;
    emit(ctx, {
      type: "UnitDied",
      unitId: id,
      cause,
      purged: ctx.state.stack.filter((a) => a.unitId === id).map((a) => a.id),
    });
  }
}

/** Condición de victoria de serie: aniquilación, comprobada tras cada suceso (REQ-011). */
export function checkEnd(ctx: Ctx): boolean {
  if (ctx.state.status === "ended") return true;
  const alive = { A: 0, B: 0 };
  for (const id of ctx.state.unitOrder) {
    const u = ctx.state.units[id];
    if (u?.alive) alive[u.side]++;
  }
  if (alive.A > 0 && alive.B > 0) return false;
  emit(ctx, {
    type: "MatchEnded",
    winner: alive.A > 0 ? "A" : alive.B > 0 ? "B" : null,
    reason: "aniquilacion",
  });
  return true;
}

/** Cierra la activación en curso y reprograma la unidad en inicio + tiempo de activación. */
export function endActivation(ctx: Ctx, unitId: string, turnTime: number): void {
  const a = ctx.state.active;
  if (ctx.state.status === "ended" || !a || a.unitId !== unitId) return;
  if (!ctx.state.units[unitId]?.alive) return;
  emit(ctx, {
    type: "ActivationEnded",
    unitId,
    accidentId: nextAccidentId(ctx.state),
    turnTime,
    nextUt: a.startedAt + turnTime,
  });
}

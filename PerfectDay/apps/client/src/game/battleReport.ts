/**
 * Informe de batalla (DEC-044): función PURA que resume el registro de eventos de dominio de una partida
 * por unidad (daño infligido y recibido, bajas, curación y fallos) y elige la unidad más valiosa de cada bando.
 * No toca el estado ni depende del modo de juego: sirve igual en práctica, hot-seat, reto diario y en línea.
 */
import type { Side } from "@perfectday/content";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";

export interface UnitReport {
  readonly id: string;
  readonly side: Side;
  readonly name: string;
  readonly alive: boolean;
  /** Daño infligido en PV (golpes, contraataques, hechizos y estados que provocó). */
  readonly dealt: number;
  /** Daño recibido en PV. */
  readonly taken: number;
  /** Unidades rematadas (la baja es de quien hizo el último daño). */
  readonly kills: number;
  /** PV curados a otros o a sí misma. */
  readonly healing: number;
  /** Golpes sin daño y hechizos fallados. */
  readonly misses: number;
  /** Valor para la unidad más valiosa: daño infligido + curación + VALOR_BAJA por baja. */
  readonly value: number;
}

export interface BattleReport {
  /** En orden de despliegue. */
  readonly units: readonly UnitReport[];
  /** Id de la unidad más valiosa de cada bando (null si nadie aportó nada). */
  readonly mvp: Readonly<Record<Side, string | null>>;
}

/** Puntos de valor que suma cada baja. */
export const VALOR_BAJA = 100;

interface Acc {
  dealt: number;
  taken: number;
  kills: number;
  healing: number;
  misses: number;
}

/**
 * `events`: registro de la partida (basta con los que haya visto este cliente). `state`: estado final, del que
 * salen nombres, bandos y supervivientes. Las unidades que no aparecen en el estado se ignoran.
 */
export function battleReport(events: readonly DomainEvent[], state: MatchState): BattleReport {
  const acc = new Map<string, Acc>();
  const of = (id: string): Acc => {
    let a = acc.get(id);
    if (!a) acc.set(id, (a = { dealt: 0, taken: 0, kills: 0, healing: 0, misses: 0 }));
    return a;
  };
  /** Última unidad que dañó a cada una: a ella se le apunta la baja y los estados que le siguen. */
  const lastHitBy = new Map<string, string>();
  /** Quién provocó cada instancia de estado (el último que golpeó a la víctima antes de aplicarse). */
  const stateSource = new Map<string, string>();

  const damage = (sourceId: string | undefined, targetId: string, pv: number) => {
    of(targetId).taken += pv;
    if (sourceId === undefined) return;
    of(sourceId).dealt += pv;
    lastHitBy.set(targetId, sourceId);
  };

  for (const e of events) {
    switch (e.type) {
      case "AttackResolved":
      case "CounterAttackResolved":
        if (e.damage > 0) damage(e.attackerId, e.defenderId, e.damage);
        else {
          of(e.attackerId).misses += 1;
          lastHitBy.set(e.defenderId, e.attackerId);
        }
        break;
      case "SpellFailed":
        of(e.casterId).misses += 1;
        break;
      case "SpellEffectResolved":
        if (e.damageDelta > 0) damage(e.casterId, e.targetId, e.damageDelta);
        else if (e.damageDelta < 0) of(e.casterId).healing += -e.damageDelta;
        else if (e.effect === "damage") of(e.casterId).misses += 1;
        else if (e.effect === "applyState" && e.casterId !== e.targetId)
          lastHitBy.set(e.targetId, e.casterId);
        break;
      case "StateApplied": {
        const source = lastHitBy.get(e.targetId);
        if (source !== undefined) stateSource.set(e.instanceId, source);
        break;
      }
      case "StateTicked": {
        const source = stateSource.get(e.instanceId);
        if (e.damageDelta > 0) damage(source, e.targetId, e.damageDelta);
        else if (e.damageDelta < 0 && source !== undefined) of(source).healing += -e.damageDelta;
        break;
      }
      case "UnitDied": {
        const killer = lastHitBy.get(e.unitId);
        if (killer !== undefined && killer !== e.unitId) of(killer).kills += 1;
        break;
      }
      default:
        break;
    }
  }

  const units: UnitReport[] = [];
  for (const id of state.unitOrder) {
    const u = state.units[id];
    if (!u) continue;
    const a = of(id);
    units.push({
      id,
      side: u.side,
      name: u.name,
      alive: u.alive,
      ...a,
      value: a.dealt + a.healing + VALOR_BAJA * a.kills,
    });
  }
  const mvpOf = (side: Side): string | null => {
    let best: UnitReport | null = null;
    for (const u of units) {
      if (u.side !== side || u.value <= 0) continue;
      // Empate: más bajas; si sigue el empate, la primera en el orden de despliegue.
      if (!best || u.value > best.value || (u.value === best.value && u.kills > best.kills))
        best = u;
    }
    return best?.id ?? null;
  };
  return { units, mvp: { A: mvpOf("A"), B: mvpOf("B") } };
}

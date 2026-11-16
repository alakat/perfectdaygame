/**
 * Reductor puro (estado, evento) → estado (DEC-009). Repetición: reducir los eventos de una
 * partida desde emptyState() reproduce exactamente el estado. No necesita el catálogo.
 */
import type { DomainEvent } from "./events";
import { advanceRng, createRng } from "./rng";
import type { MatchState } from "./state";
import { accidentIdFor, pushAccident, removeAccidents, updateUnit } from "./state";

/** Estado vacío previo a MatchCreated. */
export function emptyState(): MatchState {
  return {
    catalogVersion: "",
    seed: 0,
    map: { id: "", name: "", width: 0, height: 0, terrain: [], deployZones: { A: [], B: [] } },
    rng: createRng(0),
    time: 0,
    nextSeq: 0,
    nextInstance: 0,
    units: {},
    unitOrder: [],
    stack: [],
    active: null,
    status: "setup",
    winner: null,
    endReason: null,
  };
}

function popAccident(state: MatchState, accidentId: string, ut: number): MatchState {
  return { ...removeAccidents(state, (a) => a.id === accidentId), time: ut };
}

function applyCore(state: MatchState, e: DomainEvent): MatchState {
  switch (e.type) {
    case "MatchCreated":
      return {
        ...emptyState(),
        seed: e.seed,
        catalogVersion: e.catalogVersion,
        map: e.map,
        rng: createRng(e.seed), // DEC-008
      };
    case "UnitDeployed": {
      const u = e.unit;
      const s: MatchState = {
        ...state,
        units: {
          ...state.units,
          [u.id]: { ...u, damage: 0, alive: true, states: [] },
        },
        unitOrder: [...state.unitOrder, u.id],
      };
      return pushAccident(s, {
        kind: "activation",
        ut: e.firstActivationUt,
        prio: 0,
        unitId: u.id,
      });
    }
    case "MatchStarted":
      return { ...state, status: "playing" };
    case "ActivationStarted":
      return {
        ...popAccident(state, e.accidentId, e.ut),
        active: {
          unitId: e.unitId,
          startedAt: e.ut,
          turnTime: 0,
          moved: false,
          chargeTries: 0,
          chargeSteps: 0,
        },
      };
    case "UnitMoved": {
      const s = updateUnit(state, e.unitId, (u) => ({ ...u, pos: e.to }));
      const a = s.active;
      if (!a) return s;
      return {
        ...s,
        active: e.charge
          ? { ...a, chargeSteps: a.chargeSteps - 1 }
          : { ...a, moved: true, turnTime: a.turnTime + e.utCost },
      };
    }
    case "ChargeAttempted": {
      const a = state.active;
      if (!a) return state;
      return {
        ...state,
        active: {
          ...a,
          chargeTries: a.chargeTries + 1,
          chargeSteps: a.chargeSteps + (e.success ? 1 : 0),
        },
      };
    }
    case "AttackResolved":
    case "CounterAttackResolved":
      return updateUnit(state, e.defenderId, (u) => ({ ...u, damage: u.damage + e.damage }));
    case "PreparedAttackQueued":
      return pushAccident(state, {
        kind: "preparedAttack",
        ut: e.ut,
        prio: 0,
        unitId: e.attackerId,
        targetId: e.defenderId,
        actionId: e.actionId,
      });
    case "PreparedAttackTriggered":
      return popAccident(state, e.accidentId, e.ut);
    case "PreparedAttackCancelled":
      return state;
    case "StateApplied": {
      let s = state;
      if (e.replacedInstanceId !== null) {
        const old = e.replacedInstanceId;
        s = removeAccidents(
          s,
          (a) => (a.kind === "stateTick" || a.kind === "stateClear") && a.instanceId === old,
        );
        s = updateUnit(s, e.targetId, (u) => ({
          ...u,
          states: u.states.filter((i) => i.instanceId !== old),
        }));
      }
      s = updateUnit(s, e.targetId, (u) => ({
        ...u,
        states: [
          ...u.states,
          {
            instanceId: e.instanceId,
            stateId: e.stateId,
            appliedAt: e.ut,
            endsAt: e.endsAt,
            modifiers: e.modifiers,
          },
        ],
      }));
      s = { ...s, nextInstance: s.nextInstance + 1 };
      s = pushAccident(s, {
        kind: "stateClear",
        ut: e.endsAt,
        prio: 1,
        unitId: e.targetId,
        instanceId: e.instanceId,
      });
      if (e.firstTickUt !== null) {
        s = pushAccident(s, {
          kind: "stateTick",
          ut: e.firstTickUt,
          prio: 0,
          unitId: e.targetId,
          instanceId: e.instanceId,
        });
      }
      return s;
    }
    case "StateTicked": {
      let s = popAccident(state, e.accidentId, e.ut);
      s = updateUnit(s, e.targetId, (u) => ({
        ...u,
        damage: Math.max(0, u.damage + e.damageDelta),
      }));
      if (e.nextTickUt !== null) {
        s = pushAccident(s, {
          kind: "stateTick",
          ut: e.nextTickUt,
          prio: 0,
          unitId: e.targetId,
          instanceId: e.instanceId,
        });
      }
      return s;
    }
    case "StateCleared": {
      let s = popAccident(state, e.accidentId, e.ut);
      s = removeAccidents(
        s,
        (a) => (a.kind === "stateTick" || a.kind === "stateClear") && a.instanceId === e.instanceId,
      );
      return updateUnit(s, e.targetId, (u) => ({
        ...u,
        states: u.states.filter((i) => i.instanceId !== e.instanceId),
      }));
    }
    case "SpellCast":
    case "SpellFailed":
      return updateUnit(state, e.casterId, (u) => ({ ...u, pm: u.pm - e.pmCost })); // DEC-007: descuento de PM
    case "SpellEffectResolved":
      return updateUnit(state, e.targetId, (u) => ({
        ...u,
        damage: Math.max(0, u.damage + e.damageDelta),
      }));
    case "UnitDied": {
      // DEC-007/BUG-013: el aura deja de existir porque los apoyos se derivan de las unidades vivas.
      let s = updateUnit(state, e.unitId, (u) => ({ ...u, alive: false }));
      s = removeAccidents(s, (a) => a.unitId === e.unitId);
      if (s.active?.unitId === e.unitId) s = { ...s, active: null };
      return s;
    }
    case "ActivationEnded": {
      const s = pushAccident(
        { ...state, active: null },
        { kind: "activation", ut: e.nextUt, prio: 0, unitId: e.unitId },
      );
      return s;
    }
    case "MatchEnded":
      return { ...state, status: "ended", winner: e.winner, endReason: e.reason, active: null };
  }
}

/** Aplica un evento de dominio; si el evento lleva tiradas, avanza el generador (DEC-008). */
export function apply(state: MatchState, event: DomainEvent): MatchState {
  const s = applyCore(state, event);
  if ("rolls" in event && event.rolls.length > 0) {
    return { ...s, rng: advanceRng(s.rng, event.rolls.length) };
  }
  return s;
}

/** Reduce una lista de eventos. */
export function applyAll(state: MatchState, events: readonly DomainEvent[]): MatchState {
  return events.reduce(apply, state);
}

/** Id que tendrá el próximo suceso insertado (para que decide() lo anuncie en el evento). */
export function nextAccidentId(state: MatchState): string {
  return accidentIdFor(state.nextSeq);
}

/** Pila de activación visible (HU-032): los próximos sucesos con tipo, unidad y UT. */
import type { Catalog } from "@perfectday/content";
import type { Accident, MatchState } from "@perfectday/rules-core";
import { unitLabel } from "./combatLog";

export type StackKind = "activacion" | "ataque-preparado" | "tick" | "fin-estado";

export interface StackEntry {
  readonly id: string;
  readonly kind: StackKind;
  readonly icon: string;
  readonly unitId: string;
  /** Unidad propietaria (activación, atacante o portadora del estado). */
  readonly label: string;
  readonly detail: string;
  readonly ut: number;
}

const KIND: Record<Accident["kind"], { kind: StackKind; icon: string }> = {
  activation: { kind: "activacion", icon: "▶" },
  preparedAttack: { kind: "ataque-preparado", icon: "⏳" },
  stateTick: { kind: "tick", icon: "✺" },
  stateClear: { kind: "fin-estado", icon: "✓" },
};

function detail(a: Accident, state: MatchState, catalog: Catalog): string {
  switch (a.kind) {
    case "activation":
      return "activación";
    case "preparedAttack":
      return `${catalog.weapons[a.actionId]?.name ?? a.actionId} → ${unitLabel(state, a.targetId)}`;
    case "stateTick":
    case "stateClear": {
      const inst = state.units[a.unitId]?.states.find((s) => s.instanceId === a.instanceId);
      const name = inst ? (catalog.states[inst.stateId]?.name ?? inst.stateId) : "estado";
      return a.kind === "stateTick" ? `efecto de ${name}` : `fin de ${name}`;
    }
  }
}

export function nextEntries(state: MatchState, catalog: Catalog, count = 5): StackEntry[] {
  return state.stack.slice(0, count).map((a) => ({
    id: a.id,
    ...KIND[a.kind],
    unitId: a.unitId,
    label: unitLabel(state, a.unitId),
    detail: detail(a, state, catalog),
    ut: a.ut,
  }));
}

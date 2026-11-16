/**
 * Eventos de dominio → líneas del registro de combate (HU-037). PV siempre enteros (DEC-018:
 * 121, nunca 1,21); crítico y roce se informan.
 */
import type { Catalog } from "@perfectday/content";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";

export type LogTone = "info" | "combate" | "muerte" | "fin";

export interface LogLine {
  readonly text: string;
  readonly tone: LogTone;
}

const SIDE_NAME = { A: "A", B: "B" } as const;

export function unitLabel(state: MatchState, id: string): string {
  const u = state.units[id];
  return u ? `${u.name} ${u.id}` : id;
}

function actionName(catalog: Catalog, id: string): string {
  return catalog.weapons[id]?.name ?? catalog.spells[id]?.name ?? id;
}

const pv = (n: number) => `${Math.round(n)} PV`;
const pct = (p: number) => `${Math.round(p * 100)} %`;

/** Texto de un evento, o null si no merece línea en el registro. `state` aporta los nombres. */
export function describeEvent(e: DomainEvent, state: MatchState, catalog: Catalog): LogLine | null {
  const n = (id: string) => unitLabel(state, id);
  switch (e.type) {
    case "MatchStarted":
      return { text: "Empieza la partida", tone: "info" };
    case "ActivationStarted":
      return { text: `Se activa ${n(e.unitId)} (UT ${e.ut})`, tone: "info" };
    case "UnitMoved":
      return e.charge
        ? {
            text: `${n(e.unitId)} avanza a (${e.to[0]},${e.to[1]}) con «¡A por ellos!»`,
            tone: "info",
          }
        : {
            text: `${n(e.unitId)} se mueve a (${e.to[0]},${e.to[1]}) · ${e.utCost} UT`,
            tone: "info",
          };
    case "ChargeAttempted":
      return {
        text: `${n(e.unitId)} grita «¡A por ellos!» (intento ${e.attempt}, ${pct(e.probability)}): ${e.success ? "éxito, paso extra" : "fallo"}`,
        tone: "info",
      };
    case "AttackResolved":
    case "CounterAttackResolved": {
      const kind =
        e.type === "CounterAttackResolved"
          ? "contraataca a"
          : e.prepared
            ? "descarga su ataque preparado sobre"
            : "ataca a";
      const extra = e.crit ? " ¡crítico!" : e.weak ? " (roce)" : "";
      return {
        text: `${n(e.attackerId)} ${kind} ${n(e.defenderId)} con ${actionName(catalog, e.actionId)}: ${pv(e.damage)} de daño${extra} · quedan ${pv(e.defenderPv)}`,
        tone: "combate",
      };
    }
    case "PreparedAttackQueued":
      return {
        text: `${n(e.attackerId)} prepara ${actionName(catalog, e.actionId)} contra ${n(e.defenderId)} (UT ${e.ut})`,
        tone: "combate",
      };
    case "PreparedAttackCancelled":
      return {
        text: `Se anula el ataque preparado de ${n(e.attackerId)} contra ${n(e.defenderId)} (${e.reason === "OBJETIVO_MUERTO" ? "objetivo muerto" : "fuera de alcance"})`,
        tone: "info",
      };
    case "StateApplied":
      return {
        text: `${n(e.targetId)} sufre ${catalog.states[e.stateId]?.name ?? e.stateId} hasta UT ${e.endsAt}`,
        tone: "combate",
      };
    case "StateTicked":
      return e.damageDelta === 0
        ? null
        : {
            text:
              e.damageDelta > 0
                ? `${n(e.targetId)} pierde ${pv(e.damageDelta)} por un estado alterado`
                : `${n(e.targetId)} recupera ${pv(-e.damageDelta)}`,
            tone: "combate",
          };
    case "StateCleared":
      return { text: `${n(e.targetId)} se libra de un estado alterado`, tone: "info" };
    case "SpellCast":
      return {
        text: `${n(e.casterId)} lanza ${actionName(catalog, e.spellId)} (−${e.pmCost} PM)`,
        tone: "combate",
      };
    case "SpellFailed":
      return {
        text: `${n(e.casterId)} falla ${actionName(catalog, e.spellId)} (−${e.pmCost} PM)`,
        tone: "combate",
      };
    case "SpellEffectResolved": {
      if (e.damageDelta === 0) return null;
      const extra = e.crit ? " ¡crítico!" : e.weak ? " (roce)" : "";
      return {
        text:
          e.damageDelta > 0
            ? `${n(e.targetId)} recibe ${pv(e.damageDelta)} de ${actionName(catalog, e.spellId)}${extra}`
            : `${n(e.targetId)} recupera ${pv(-e.damageDelta)} con ${actionName(catalog, e.spellId)}${extra}`,
        tone: "combate",
      };
    }
    case "UnitDied":
      return { text: `${n(e.unitId)} muere (${e.cause})`, tone: "muerte" };
    case "ActivationEnded":
      return {
        text: `${n(e.unitId)} termina su activación · próxima en UT ${e.nextUt}`,
        tone: "info",
      };
    case "MatchEnded":
      return {
        text: e.winner
          ? `Fin de la partida: gana el bando ${SIDE_NAME[e.winner]}`
          : "Fin de la partida: empate",
        tone: "fin",
      };
    case "MatchCreated":
    case "UnitDeployed":
    case "PreparedAttackTriggered":
      return null;
  }
}

export function describeEvents(
  events: readonly DomainEvent[],
  state: MatchState,
  catalog: Catalog,
): LogLine[] {
  return events.map((e) => describeEvent(e, state, catalog)).filter((l): l is LogLine => !!l);
}

/**
 * Eventos de dominio → líneas del registro de combate (HU-037). PV siempre enteros (DEC-018:
 * 121, nunca 1,21); crítico y roce se informan.
 */
import type { Catalog, Side } from "@perfectday/content";
import type { CritCause, DomainEvent, MatchState } from "@perfectday/rules-core";

export type LogTone = "info" | "combate" | "muerte" | "fin";

export interface LogLine {
  readonly text: string;
  readonly tone: LogTone;
  /** Detalle del combate (tiradas, impacto, multiplicador) en una segunda línea (HU-037). */
  readonly detail?: string;
  /** DEC-084: tipo de evento de dominio que la origina (icono y color por tipo en el registro). */
  readonly kind?: DomainEvent["type"];
  /**
   * DEC-084: quien protagoniza la línea (etiqueta con su nombre) y su bando, para colorearla. P-08: `id` es el de la
   * partida, para señalarla en el tablero al pasar el ratón por su nombre (el texto ya no lleva el código).
   */
  readonly actor?: { readonly label: string; readonly side: Side; readonly id?: string };
  /** DEC-084: la otra unidad de la línea (defensor u objetivo), si la hay. */
  readonly target?: { readonly label: string; readonly side: Side; readonly id?: string };
}

const SIDE_NAME = { A: "A", B: "B" } as const;

/**
 * Cómo se nombra a una unidad en el registro, la línea de tiempo, el pronóstico y los paneles. P-08: solo su nombre;
 * el código de la partida («A1», «B2») ya no se pinta sobre el tablero y no serviría para encontrarla. La
 * correspondencia la dan el sprite (DEC-087), el color del bando y el resalte en el tablero al pasar el ratón.
 */
export function unitLabel(state: MatchState, id: string): string {
  const u = state.units[id];
  return u ? u.name : id;
}

function actionName(catalog: Catalog, id: string): string {
  return catalog.weapons[id]?.name ?? catalog.spells[id]?.name ?? id;
}

const pv = (n: number) => `${Math.round(n)} PV`;

/** Por qué un golpe es crítico con el crítico condicional (DEC-096). */
export const CAUSA_CRITICO: Readonly<Record<CritCause, string>> = {
  preparado: "ataque preparado",
  estado: "objetivo con un estado alterado",
  apoyo: "golpe con apoyo",
};
const pct = (p: number) => `${Math.round(p * 100)} %`;
/** Número con coma decimal y 2 cifras (multiplicadores; nunca PV, que son enteros). */
const dec = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));
/** Tirada [0,1) como entero sobre 100 (más fácil de leer que 0,4137). */
const roll = (r: number) => String(Math.floor(r * 100));

/** Unidades protagonista y objetivo de un evento (ids), para colorear su línea (DEC-084). */
function participantes(e: DomainEvent): readonly [string | null, string | null] {
  switch (e.type) {
    case "ActivationStarted":
    case "UnitMoved":
    case "ChargeAttempted":
    case "UnitDied":
    case "ActivationEnded":
      return [e.unitId, null];
    case "AttackResolved":
    case "CounterAttackResolved":
    case "PreparedAttackQueued":
    case "PreparedAttackCancelled":
      return [e.attackerId, e.defenderId];
    case "StateApplied":
    case "StateTicked":
    case "StateCleared":
      return [e.targetId, null];
    case "SpellCast":
    case "SpellFailed":
      return [e.casterId, null];
    case "SpellEffectResolved":
      return [e.targetId, null];
    default:
      return [null, null];
  }
}

/**
 * Línea del registro de un evento con su tipo y sus protagonistas (DEC-084: icono, fuente y color por tipo y
 * bando). El texto es el de `describeEvent`.
 */
export function describeEvent(e: DomainEvent, state: MatchState, catalog: Catalog): LogLine | null {
  const base = textoEvento(e, state, catalog);
  if (!base) return null;
  const [a, t] = participantes(e);
  const quien = (id: string | null) => {
    const u = id ? state.units[id] : undefined;
    return u ? { label: unitLabel(state, u.id), side: u.side, id: u.id } : undefined;
  };
  const actor = quien(a);
  const target = quien(t);
  return {
    ...base,
    kind: e.type,
    ...(actor ? { actor } : {}),
    ...(target ? { target } : {}),
  };
}

/** Texto de un evento, o null si no merece línea en el registro. `state` aporta los nombres. */
function textoEvento(e: DomainEvent, state: MatchState, catalog: Catalog): LogLine | null {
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
      // DEC-096: el golpe lleva dos tiradas, una o ninguna según el conjunto de reglas; el crítico condicional
      // dice por qué lo es.
      const tiradas =
        e.rolls.length === 0
          ? ""
          : `${e.rolls.length === 1 ? "tirada" : "tiradas"} ${e.rolls.map(roll).join(" y ")} de 100 · `;
      const porque =
        e.critBy && e.critBy.length > 0
          ? ` (${e.critBy.map((c) => CAUSA_CRITICO[c]).join(", ")})`
          : "";
      const mult = e.crit
        ? ` · crítico ×${dec(e.multiplier)}${porque}`
        : e.weak
          ? ` · roce ×${dec(e.multiplier)}`
          : "";
      return {
        text: `${n(e.attackerId)} ${kind} ${n(e.defenderId)} con ${actionName(catalog, e.actionId)}: ${pv(e.damage)} de daño${extra} · quedan ${pv(e.defenderPv)}${e.defenderPv <= 0 ? " (muere)" : ""}`,
        tone: "combate",
        detail: `${tiradas}impacto ×${dec(e.hitMod)} · ATQ ${dec(e.attacker.ATQ)} contra DEF ${dec(e.defender.DEF)}${mult}${e.distance > 0 ? ` · distancia ${e.distance}` : ""}`,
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
        text: `${n(e.targetId)} sufre ${catalog.states[e.stateId]?.name ?? e.stateId} durante ${e.endsAt - e.ut} UT (hasta UT ${e.endsAt})`,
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
        detail: `tirada ${roll(e.rolls[0] ?? 0)} de 100 · probabilidad de fallo ${pct(e.failChance)}`,
      };
    case "SpellFailed":
      return {
        text: `${n(e.casterId)} falla ${actionName(catalog, e.spellId)} (−${e.pmCost} PM)`,
        tone: "combate",
        detail: `tirada ${roll(e.rolls[0] ?? 0)} de 100 · probabilidad de fallo ${pct(e.failChance)}`,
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

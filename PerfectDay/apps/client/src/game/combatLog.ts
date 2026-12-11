/**
 * Eventos de dominio → líneas del registro de combate (HU-037). PV siempre enteros (DEC-018:
 * 121, nunca 1,21); crítico y roce se informan.
 */
import type { Attr, Catalog, Effect, Modifier, Side } from "@perfectday/content";
import type { CancelReason, CritCause, DomainEvent, MatchState } from "@perfectday/rules-core";
import { causaMuerte, nombreBando } from "./textosCombate"; // A-14 (ola 6)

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
  /**
   * A-02 (DEC-099): número del lote de la conexión que la originó (1, 2…), para enseñarla cuando el tablero termine
   * de mostrar ese lote. Ausente en el registro inicial.
   */
  readonly lote?: number;
  /** A-14 (ola 6): casilla de destino de un movimiento («x,y»), solo como dato (el texto ya no lleva coordenadas). */
  readonly destino?: string;
}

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

// ---- A-08: los estados se nombran --------------------------------------------------------------------------------

const ATRIBUTO: Readonly<Record<Attr, string>> = {
  ATQ: "Ataque",
  DEF: "Defensa",
  FUE: "Fuerza",
  RES: "Resistencia",
  INI: "Iniciativa",
  VIT: "Vitalidad",
  AM: "Magia",
  MOV: "Movimiento",
};

const conSigno = (v: number) => (v > 0 ? `+${dec(v)}` : `−${dec(Math.abs(v))}`);

/** A-08: un modificador en pocas palabras: «Fuerza −2», «Ataque ×0,50». */
function modificador(m: Modifier): string {
  const partes = [
    m.add ? conSigno(m.add) : "",
    m.mult !== undefined && m.mult !== 1 ? `×${dec(m.mult)}` : "",
  ].filter(Boolean);
  return `${ATRIBUTO[m.attr]} ${partes.join(" ")}`;
}

/** A-08: efecto periódico en pocas palabras, con los valores del catálogo (la interfaz no calcula el daño). */
function periodico(effect: Effect, cadaUt: number): string {
  switch (effect.kind) {
    case "percentVitDamage":
      return `pierde el ${dec(effect.percent)} % de su vida cada ${cadaUt} UT`;
    case "flatDamage":
      return `recibe daño cada ${cadaUt} UT`;
    case "heal":
      return `recupera vida cada ${cadaUt} UT`;
    default:
      return `efecto cada ${cadaUt} UT`;
  }
}

/** A-08: nombre de un estado y si mejora a quien lo lleva (por el signo de sus modificadores y su efecto periódico). */
export function estadoNombrado(
  catalog: Catalog,
  stateId: string | undefined,
  modifiers?: readonly Modifier[],
): { readonly nombre: string; readonly mejora: boolean; readonly efectos: readonly string[] } {
  const def = stateId === undefined ? undefined : catalog.states[stateId];
  const mods = modifiers ?? def?.modifiers ?? [];
  const tick = def?.tick;
  const suma = mods.reduce((t, m) => t + (m.add ?? 0) + (m.mult !== undefined ? m.mult - 1 : 0), 0);
  const dana = tick !== undefined && tick.effect.kind !== "heal" && tick.effect.kind !== "none";
  return {
    nombre: def?.name ?? stateId ?? "un estado alterado",
    mejora: !dana && (suma > 0 || (suma === 0 && tick?.effect.kind === "heal")),
    efectos: [...mods.map(modificador), ...(tick ? [periodico(tick.effect, tick.everyUt)] : [])],
  };
}

/** A-08: estado de un efecto periódico o de un fin de estado; los registros antiguos no llevan `stateId`. */
function estadoDeInstancia(
  state: MatchState,
  e: Extract<DomainEvent, { type: "StateTicked" | "StateCleared" }>,
): string | undefined {
  return (
    e.stateId ?? state.units[e.targetId]?.states.find((i) => i.instanceId === e.instanceId)?.stateId
  );
}

/** P-11: por qué un ataque preparado no golpea, en palabras del jugador (tablero y registro dicen lo mismo). */
export function motivoPreparadoFallido(reason: CancelReason, objetivo: string): string {
  return reason === "OBJETIVO_MUERTO"
    ? `${objetivo} cayó antes del impacto`
    : `${objetivo} ya no está a su alcance`;
}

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
    case "SpellCast": {
      // A-08: la unidad sobre la que cae el hechizo, si la hay.
      const otra = e.affected.find((id) => id !== e.casterId) ?? null;
      return [e.casterId, otra];
    }
    case "StateApplied":
    case "StateTicked":
    case "StateCleared":
      return [e.targetId, null];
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
    // A-14 (ola 6): sin coordenadas; el destino se ve en el tablero.
    case "UnitMoved":
      return e.charge
        ? {
            text: `${n(e.unitId)} avanza un paso con «¡A por ellos!»`,
            tone: "info",
            destino: `${e.to[0]},${e.to[1]}`,
          }
        : {
            text: `${n(e.unitId)} se mueve · ${e.utCost} UT`,
            tone: "info",
            destino: `${e.to[0]},${e.to[1]}`,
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
    // P-11: los tres momentos del ataque preparado quedan en el registro: empieza a cargar, impacta (la línea de
    // «descarga su ataque preparado») o no golpea, con el motivo.
    case "PreparedAttackQueued":
      return {
        text: `${n(e.attackerId)} prepara ${actionName(catalog, e.actionId)} contra ${n(e.defenderId)}: impactará en la UT ${e.ut}`,
        tone: "combate",
      };
    case "PreparedAttackCancelled":
      return {
        text: `El ataque preparado de ${n(e.attackerId)}${e.actionId ? ` (${actionName(catalog, e.actionId)})` : ""} no golpea: ${motivoPreparadoFallido(e.reason, n(e.defenderId))}`,
        tone: "combate",
      };
    // A-08: el registro NOMBRA el estado al aplicarse, al actuar y al terminar.
    case "StateApplied": {
      const st = estadoNombrado(catalog, e.stateId, e.modifiers);
      const detalle = [st.efectos.join(", "), `${e.endsAt - e.ut} UT`].filter(Boolean).join("; ");
      return {
        text: `${n(e.targetId)} ${st.mejora ? "gana" : "sufre"} ${st.nombre} (${detalle})`,
        tone: "combate",
      };
    }
    case "StateTicked": {
      if (e.damageDelta === 0) return null;
      const st = estadoNombrado(catalog, estadoDeInstancia(state, e));
      return {
        text:
          e.damageDelta > 0
            ? `${n(e.targetId)} pierde ${pv(e.damageDelta)} por ${st.nombre}`
            : `${n(e.targetId)} recupera ${pv(-e.damageDelta)} por ${st.nombre}`,
        tone: "combate",
      };
    }
    case "StateCleared": {
      const st = estadoNombrado(catalog, estadoDeInstancia(state, e));
      return {
        text: st.mejora
          ? `${n(e.targetId)} se queda sin ${st.nombre}`
          : `${n(e.targetId)} se libra de ${st.nombre}`,
        tone: "info",
      };
    }
    case "SpellCast": {
      // A-08: sobre quién se lanza (la unidad de la casilla objetivo o, en un área, la primera afectada).
      const en = Object.values(state.units).find(
        (u) => u.alive && u.pos[0] === e.target[0] && u.pos[1] === e.target[1],
      );
      const sobre = en?.id ?? e.affected[0];
      const mas = e.affected.filter((id) => id !== sobre).length;
      const quien = sobre ? ` sobre ${n(sobre)}${mas > 0 ? ` y ${mas} más` : ""}` : "";
      return {
        text: `${n(e.casterId)} lanza ${actionName(catalog, e.spellId)}${quien} (−${e.pmCost} PM)`,
        tone: "combate",
        detail: `tirada ${roll(e.rolls[0] ?? 0)} de 100 · probabilidad de fallo ${pct(e.failChance)}`,
      };
    }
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
    case "UnitDied": {
      // A-14 (ola 6): la causa en palabras, nunca el código del núcleo («estado state.poisoned»).
      const causa = causaMuerte(e.cause, catalog);
      return { text: `${n(e.unitId)} muere${causa ? ` ${causa}` : ""}`, tone: "muerte" };
    }
    case "ActivationEnded":
      return {
        text: `${n(e.unitId)} termina su activación · próxima en UT ${e.nextUt}`,
        tone: "info",
      };
    case "MatchEnded":
      return {
        text: e.winner
          ? `Fin de la partida: gana el ${nombreBando(e.winner)}`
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

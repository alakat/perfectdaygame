/**
 * Intención enemiga (D-5 del análisis de feedback; DEC-098 propuesta): qué hará una unidad de la IA en su próxima
 * activación, con el tablero de ahora. NO es una estimación aparte: ejecuta la MISMA decisión que tomará la IA
 * (chooseIntent con los mismos evaluadores del perfil) sobre un estado hipotético en el que a la unidad ya le toca,
 * encadenando lo que haría (moverse y luego golpear) hasta que actúa o cierra la activación. La IA es determinista
 * (no tira dados para decidir: mismo estado → misma intención, DEC-045), así que la intención coincide con lo que
 * hará si el tablero no cambia antes de su turno; si cambia (el jugador se mueve, alguien cae), se vuelve a calcular
 * con el estado nuevo. DEC-122 (ola 5): lo que la pila resuelve ANTES de su turno (veneno y otros efectos de estado,
 * fin de estados, ataques preparados) ya se tiene en cuenta: se decide sobre `stateAtActivation` del núcleo, así que
 * la vida del objetivo, el «cae antes» y la letalidad parten de lo que habrá al actuar, y si la unidad cae antes por
 * su propio veneno su intención es «cae». El daño lo da previewStrike del núcleo
 * (DEC-095): con el daño v2 es una sola cifra; con las reglas originales, una banda (DEC-096).
 */
import type { Catalog } from "@perfectday/content";
import {
  applyAll,
  decide,
  previewStrike,
  stateAtActivation,
  unitAt,
  type Cell,
  type Intent,
  type MatchState,
  type StrikePreviewOk,
} from "@perfectday/rules-core";
import { chooseIntent, DEFAULT_EVALUATORS, type Evaluator } from "./index";

/**
 * Qué hará: golpear (arma o hechizo que quita PV), curar, otro hechizo, solo acercarse o esperar; «cae» si un efecto
 * que la pila resuelve antes de su turno (su veneno) la derriba y no llega a actuar (DEC-122).
 */
export type TipoIntencion = "golpe" | "cura" | "hechizo" | "acercarse" | "esperar" | "cae";

export interface IntencionRival {
  readonly unitId: string;
  readonly tipo: TipoIntencion;
  /** UT de la activación en la que lo hará (la actual si ya le toca). */
  readonly ut: number;
  /** Casilla a la que se moverá antes de actuar; null si no se mueve. */
  readonly mueveA: Cell | null;
  /** Arma o hechizo con el que actuará; null si solo se acerca o espera. */
  readonly actionId: string | null;
  /** Casilla objetivo y unidad que la ocupa (null en una casilla vacía o si no actúa sobre nadie). */
  readonly objetivo: Cell | null;
  readonly objetivoId: string | null;
  /** Previsión del núcleo de ese golpe o hechizo desde la casilla a la que llega; null si no actúa sobre nadie. */
  readonly prevision: StrikePreviewOk | null;
}

/** Pasos como mucho de una activación planificada (mover y actuar; el resto es margen). */
const MAX_PASOS = 6;

/**
 * Intención de la unidad `unitId` en su próxima activación, con los evaluadores de su IA. null si la partida no
 * está en juego, la unidad no existe o está caída, o no tiene activación pendiente.
 */
export function planIntent(
  state: MatchState,
  catalog: Catalog,
  unitId: string,
  evaluators: readonly Evaluator[] = DEFAULT_EVALUATORS,
  opciones: { readonly malla?: number } = {},
): IntencionRival | null {
  if (state.status !== "playing") return null;
  const u = state.units[unitId];
  if (!u?.alive) return null;
  // DEC-122: el estado al empezar su activación, con lo que la pila resuelva antes (veneno, ataques preparados…).
  const alActuar = stateAtActivation(state, catalog, unitId);
  if (!alActuar) return null;
  if (!alActuar.units[unitId]?.alive) {
    const acc = state.stack.find((a) => a.kind === "activation" && a.unitId === unitId);
    return {
      unitId,
      tipo: "cae",
      ut: Math.max(acc?.ut ?? state.time, state.time),
      mueveA: null,
      actionId: null,
      objetivo: null,
      objetivoId: null,
      prevision: null,
    };
  }
  if (alActuar.status !== "playing") return null;
  let s = alActuar;
  const ut = s.time;
  let mueveA: Cell | null = null;
  for (let paso = 0; paso < MAX_PASOS; paso++) {
    let intent: Intent;
    try {
      intent = chooseIntent(s, catalog, evaluators);
    } catch {
      break; // sin ninguna intención válida: cerrará la activación
    }
    if (intent.type === "Move") {
      const r = decide(s, intent, catalog);
      if (!r.ok) break;
      s = applyAll(s, r.events);
      mueveA = intent.to;
      continue;
    }
    if (intent.type === "Attack" || intent.type === "Cast") {
      const actionId = intent.type === "Attack" ? intent.actionId : intent.spellId;
      const p = previewStrike(s, catalog, {
        attackerId: unitId,
        actionId,
        target: intent.target,
        desglose: false,
        ...(opciones.malla ? { malla: opciones.malla } : {}),
      });
      const prevision = p.ok ? p : null;
      const ocupa = unitAt(s, intent.target);
      const efecto = intent.type === "Cast" ? catalog.spells[intent.spellId]?.effect : undefined;
      const tipo: TipoIntencion =
        intent.type === "Attack"
          ? "golpe"
          : efecto?.kind === "heal"
            ? "cura"
            : (prevision?.objetivo?.max ?? 0) > 0
              ? "golpe"
              : "hechizo";
      return {
        unitId,
        tipo,
        ut,
        mueveA,
        actionId,
        objetivo: intent.target,
        objetivoId: ocupa?.id ?? null,
        prevision,
      };
    }
    break; // Wait, EndActivation o Charge: no golpea en esta activación
  }
  return {
    unitId,
    tipo: mueveA ? "acercarse" : "esperar",
    ut,
    mueveA,
    actionId: null,
    objetivo: null,
    objetivoId: null,
    prevision: null,
  };
}

/**
 * Intenciones de todas las unidades vivas de los bandos dados, en el orden en que actuarán (el de la pila de
 * activación). `evaluatorsBySide` da la IA de cada bando (su perfil, DEC-045); un bando sin IA no se planifica.
 */
export function planIntents(
  state: MatchState,
  catalog: Catalog,
  evaluatorsBySide: Partial<Record<"A" | "B", readonly Evaluator[]>>,
  opciones: { readonly malla?: number } = {},
): IntencionRival[] {
  if (state.status !== "playing") return [];
  const out: IntencionRival[] = [];
  for (const id of state.unitOrder) {
    const u = state.units[id];
    const evals = u ? evaluatorsBySide[u.side] : undefined;
    if (!u?.alive || !evals) continue;
    const i = planIntent(state, catalog, id, evals, opciones);
    if (i) out.push(i);
  }
  // Orden de la pila de activación (UT, prioridad, secuencia); la unidad activa, la primera.
  const orden = (i: IntencionRival) =>
    state.active?.unitId === i.unitId
      ? -1
      : state.stack.findIndex((a) => a.kind === "activation" && a.unitId === i.unitId);
  return out.sort((a, b) => orden(a) - orden(b));
}

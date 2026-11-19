/**
 * Sesión de La Senda (BRIEF-C §4): aplica una decisión con el núcleo y guarda el resultado. Funciones puras
 * salvo la escritura en el almacenamiento que reciben; nunca se llaman dentro de un actualizador de estado de
 * React (StrictMode los ejecuta dos veces). DEC-054.
 */
import {
  applyAction,
  applyInitialPv,
  battleSetup,
  resolveBattle,
  type BattleSetup,
  type RunAction,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";
import { profileById } from "@perfectday/ai";
import type { StorageLike } from "../dailyChallenge";
import type { LocalConnectionOptions } from "../../net/LocalConnection";
import { saveRun } from "./storage";

export type Paso =
  | {
      readonly ok: true;
      readonly run: RunState;
      readonly eventos: readonly RunEvent[];
      /** false: la acción se aplicó pero no se pudo guardar. */
      readonly guardado: boolean;
    }
  | { readonly ok: false; readonly code: string; readonly message: string };

/** Aplica una acción; si el núcleo la acepta, guarda la senda. */
export function aplicar(
  ctx: SendaCtx,
  run: RunState,
  action: RunAction,
  storage: StorageLike | null,
): Paso {
  const r = applyAction(ctx, run, action);
  if (!r.ok) return r;
  return { ok: true, run: r.run, eventos: r.eventos, guardado: saveRun(storage, r.run) };
}

/**
 * Resuelve la batalla de la parada `paradaId` y guarda. Idempotente: si la senda ya no está en fase
 * «batalla» para esa parada (porque ya se resolvió), devuelve null y no toca nada.
 */
export function resolver(
  ctx: SendaCtx,
  run: RunState,
  paradaId: string,
  outcome: { state: MatchState; events: readonly DomainEvent[] },
  storage: StorageLike | null,
): Paso | null {
  if (run.fase !== "batalla" || run.pendiente?.fase !== "batalla") return null;
  if (run.pendiente.paradaId !== paradaId) return null;
  const r = resolveBattle(ctx, run, outcome);
  if (!r.ok) return r;
  return { ok: true, run: r.run, eventos: r.eventos, guardado: saveRun(storage, r.run) };
}

/** Preparación de la batalla en curso; null fuera de la fase «batalla» (battleSetup lanzaría). */
export function prepararBatalla(ctx: SendaCtx, run: RunState): BattleSetup | null {
  return run.fase === "batalla" && run.pendiente?.fase === "batalla" ? battleSetup(ctx, run) : null;
}

/**
 * Adaptador a LocalConnection (BRIEF-C §4, paso 2): los atributos de los dos bandos ya llevan la luz y el
 * catálogo es el de la batalla; los PV iniciales se aplican con `prepare`, como en los puzles (DEC-050). Con
 * `resume` (R2), la partida se retoma desde el registro guardado (ESP-009 §4.5); `prepare` va siempre con él.
 */
export function sendaConnectionOptions(
  setup: BattleSetup,
  aiDelayMs: number,
  resume?: readonly DomainEvent[] | null,
): LocalConnectionOptions {
  return {
    ...(resume ? { resume } : {}),
    catalog: setup.catalog,
    map: setup.map,
    armies: setup.armies,
    seed: setup.seed,
    controllers: { A: "humano", B: "ia" },
    aiDelayMs,
    aiEvaluators: profileById(setup.rival.profileId).evaluators,
    prepare: (s) => applyInitialPv(s, setup),
  };
}

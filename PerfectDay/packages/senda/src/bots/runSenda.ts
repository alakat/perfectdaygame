/**
 * Juega una senda entera con una política (ESP-009 §6, BRIEF-S §4). Las batallas pasan por battleSetup, playBattle
 * y resolveBattle: aquí no hay otro bucle de batalla. Nunca lanza: corta con `error`. DEC-054.
 */
import type { Luz } from "@perfectday/content";
import { battleSetup, playBattle, resolveBattle } from "../battle";
import { applyAction, createRun, legalActions } from "../run";
import type { RunAction, RunState, SendaCtx } from "../types";
import type { Politica } from "./politicas";

/** Acciones de la política tras las que `runSenda` corta con `LIMITE_DE_ACCIONES`. */
export const MAX_ACCIONES = 2000;

export interface BatallaJugada {
  readonly paradaId: string;
  readonly ganada: boolean;
  readonly atascada: boolean;
  readonly ut: number;
  /** Unidades propias eliminadas en la partida. */
  readonly caidas: number;
  readonly luz: Luz;
}

export interface ResultadoSenda {
  /** Estado final. null solo si `createRun` rechaza la entrada (entonces `error` lleva su código). */
  readonly run: RunState | null;
  readonly batallas: readonly BatallaJugada[];
  readonly acciones: readonly RunAction[];
  /** Código si la política devolvió una acción ilegal, se superó el límite de acciones o createRun falló. */
  readonly error: string | null;
}

export function runSenda(
  ctx: SendaCtx,
  input: {
    seed: number;
    companyId: string;
    politica: Politica;
    ascension?: number;
    desbloqueos?: readonly string[];
    /** Modo de la senda (DEC-080); por defecto, el de `modos.porDefecto`. Toda política juega los dos modos. */
    muertePermanente?: boolean;
    maxEvents?: number;
    /** Acciones de la política tras las que corta con `LIMITE_DE_ACCIONES` (por defecto MAX_ACCIONES). Ampliación del contrato (R2). */
    maxAcciones?: number;
    /** Se llama con el RunState en fase "batalla", justo antes de jugarla. Su valor de retorno se ignora. */
    onBatalla?: (run: RunState) => void;
  },
): ResultadoSenda {
  const creada = createRun(ctx, {
    seed: input.seed,
    companyId: input.companyId,
    ...(input.ascension !== undefined ? { ascension: input.ascension } : {}),
    ...(input.desbloqueos !== undefined ? { desbloqueos: input.desbloqueos } : {}),
    ...(input.muertePermanente !== undefined ? { muertePermanente: input.muertePermanente } : {}),
  });
  if (!creada.ok) return { run: null, batallas: [], acciones: [], error: creada.code };
  let run = creada.run;
  const batallas: BatallaJugada[] = [];
  const acciones: RunAction[] = [];
  const corte = (error: string): ResultadoSenda => ({ run, batallas, acciones, error });
  while (run.fase !== "fin") {
    if (run.fase === "batalla") {
      input.onBatalla?.(run);
      const setup = battleSetup(ctx, run);
      const partida = playBattle(
        ctx,
        setup,
        input.maxEvents !== undefined ? { maxEvents: input.maxEvents } : {},
      );
      const r = resolveBattle(ctx, run, partida);
      if (!r.ok) return corte(r.code);
      const ev = r.eventos.find((e) => e.tipo === "batallaResuelta");
      const caidas = Object.entries(setup.unidades).filter(
        ([id]) => partida.state.units[id]?.alive === false,
      ).length;
      if (ev?.tipo === "batallaResuelta") {
        batallas.push({
          paradaId: ev.paradaId,
          ganada: ev.ganada,
          atascada: partida.atascada,
          ut: ev.ut,
          caidas,
          luz: ev.luz,
        });
      }
      run = r.run;
      continue;
    }
    if (acciones.length >= (input.maxAcciones ?? MAX_ACCIONES)) return corte("LIMITE_DE_ACCIONES");
    const accion = input.politica(ctx, run, legalActions(ctx, run));
    acciones.push(accion);
    const r = applyAction(ctx, run, accion);
    if (!r.ok) return corte(r.code);
    run = r.run;
  }
  return { run, batallas, acciones, error: null };
}

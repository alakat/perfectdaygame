/**
 * Guardado de La Senda en localStorage (ESP-009 §4.5): una clave con `serializeRun(run)` tras cada acción
 * aceptada. Toda lectura y escritura va en try/catch: sin almacenamiento la senda se juega igual.
 */
import type { DomainEvent } from "@perfectday/rules-core";
import {
  parseRun,
  serializeRun,
  type BattleSetup,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { StorageLike } from "../dailyChallenge";

export const SENDA_RUN_KEY = "perfectday.senda.run.v1";

export type CodigoGuardado = "FORMATO" | "VERSION" | "CONFIG_DISTINTA";

export type Guardado =
  | { readonly kind: "vacio" }
  | { readonly kind: "valido"; readonly run: RunState }
  | { readonly kind: "invalido"; readonly code: CodigoGuardado };

/** Lee la senda guardada. Un almacenamiento que no existe o que lanza cuenta como vacío. */
export function loadRun(storage: StorageLike | null, ctx: SendaCtx): Guardado {
  let text: string | null;
  try {
    text = storage?.getItem(SENDA_RUN_KEY) ?? null;
  } catch {
    return { kind: "vacio" };
  }
  if (text === null) return { kind: "vacio" };
  const r = parseRun(ctx, text);
  return r.ok ? { kind: "valido", run: r.run } : { kind: "invalido", code: r.code };
}

/** Guarda la senda; false si no hay almacenamiento o si la escritura lanza (cuota, modo privado). */
export function saveRun(storage: StorageLike | null, run: RunState): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SENDA_RUN_KEY, serializeRun(run));
    return true;
  } catch {
    return false;
  }
}

// ── Batalla retomable (R2, ESP-009 §4.5) ─────────────────────────────────────────────────────────

export const SENDA_BATALLA_KEY = "perfectday.senda.batalla.v1";

/** Registro de la batalla en curso: la parada, la semilla de la partida y su registro de eventos. */
export interface RegistroBatalla {
  readonly paradaId: string;
  readonly seed: number;
  readonly eventos: readonly DomainEvent[];
}

/** El almacenamiento del navegador tiene `removeItem`; uno de prueba puede no tenerlo. */
const borrar = (storage: StorageLike | null, key: string): void => {
  try {
    (storage as Partial<Pick<Storage, "removeItem">> | null)?.removeItem?.(key);
  } catch {
    // Sin almacenamiento utilizable no hay nada que borrar.
  }
};

/**
 * Registro de la batalla `setup` si lo hay y es de esa parada y esa semilla; si es de otra o no se puede leer,
 * se descarta la clave y la batalla empieza de nuevo.
 */
export function loadBattleLog(
  storage: StorageLike | null,
  setup: Pick<BattleSetup, "paradaId" | "seed">,
): readonly DomainEvent[] | null {
  let text: string | null;
  try {
    text = storage?.getItem(SENDA_BATALLA_KEY) ?? null;
  } catch {
    return null;
  }
  if (text === null) return null;
  try {
    const v = JSON.parse(text) as Partial<RegistroBatalla> | null;
    if (
      v &&
      v.paradaId === setup.paradaId &&
      v.seed === setup.seed &&
      Array.isArray(v.eventos) &&
      v.eventos.some((e: DomainEvent) => e.type === "MatchStarted")
    )
      return v.eventos;
  } catch {
    // Texto roto: se descarta.
  }
  borrar(storage, SENDA_BATALLA_KEY);
  return null;
}

/**
 * Guarda el registro de la batalla en curso. Devuelve los bytes escritos, o null si no se pudo (sin
 * almacenamiento o cuota agotada): en ese caso se borra la clave para no retomar un registro incompleto.
 */
export function saveBattleLog(storage: StorageLike | null, reg: RegistroBatalla): number | null {
  if (!storage) return null;
  const text = JSON.stringify(reg);
  try {
    storage.setItem(SENDA_BATALLA_KEY, text);
    return new TextEncoder().encode(text).length;
  } catch {
    borrar(storage, SENDA_BATALLA_KEY);
    return null;
  }
}

/** Borra el registro de la batalla (al resolverla o al abandonar). */
export function clearBattleLog(storage: StorageLike | null): void {
  borrar(storage, SENDA_BATALLA_KEY);
}

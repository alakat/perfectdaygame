/**
 * Guardado de La Senda en localStorage (ESP-009 §4.5): una clave con `serializeRun(run)` tras cada acción
 * aceptada. Toda lectura y escritura va en try/catch: sin almacenamiento la senda se juega igual.
 */
import { parseRun, serializeRun, type RunState, type SendaCtx } from "@perfectday/senda";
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

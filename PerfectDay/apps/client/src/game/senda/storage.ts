/**
 * Guardado de La Senda en localStorage (ESP-009 §4.5): una clave con `serializeRun(run)` tras cada acción
 * aceptada. Toda lectura y escritura va en try/catch: sin almacenamiento la senda se juega igual.
 *
 * v2 (BRIEF-C, regla cerrada 6; ESP-012 §12, regla 15): claves `…run.v2` y `…batalla.v2`. Una senda guardada por
 * la versión 1 no se convierte ni se archiva: al abrir La Senda se borra sin leerla y se avisa una vez.
 *
 * DEC-137: `RunState.version` 3 (sin plazo ni vigilia) y clave `…run.v3`. Una senda guardada en `…run.v2` se descarta
 * igual que las de la versión 1 (con su batalla en curso, si la había).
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

export const SENDA_RUN_KEY = "perfectday.senda.run.v3"; // DEC-137
/** Clave de la senda con plazo y vigilia (RunState v2): solo se borra. */
export const SENDA_RUN_KEY_V2 = "perfectday.senda.run.v2";
/** Claves de la versión 1: solo se borran. */
export const SENDA_RUN_KEY_V1 = "perfectday.senda.run.v1";
export const SENDA_BATALLA_KEY_V1 = "perfectday.senda.batalla.v1";

export type CodigoGuardado =
  | "FORMATO"
  | "VERSION"
  | "REGLAS_DISTINTAS" // DEC-096
  | "ACTOS_DISTINTOS" // DEC-123
  | "CONFIG_DISTINTA";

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

export const SENDA_BATALLA_KEY = "perfectday.senda.batalla.v2";

/**
 * Registro de la batalla en curso: la parada, el asalto (desde 1; BRIEF-C, regla cerrada 10), la semilla de la
 * partida y su registro de eventos.
 */
export interface RegistroBatalla {
  readonly paradaId: string;
  readonly asalto: number;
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
 * Registro de la batalla `setup` si lo hay y es de esa parada, ese asalto y esa semilla; si es de otra parada o de
 * otro asalto, o no se puede leer, se descarta la clave y el asalto empieza de nuevo (BRIEF-C, regla cerrada 10).
 */
export function loadBattleLog(
  storage: StorageLike | null,
  setup: Pick<BattleSetup, "paradaId" | "seed" | "asalto">,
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
      v.asalto === setup.asalto &&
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

// ── Sendas de la versión 1 (BRIEF-C, regla cerrada 6) ────────────────────────────────────────────

/** Almacenamientos en los que se acaba de descartar una senda v1 y aún no se ha enseñado el aviso. */
const descartes = new WeakMap<object, true>();

/**
 * Si hay una senda o una batalla guardadas por la versión 1, o una senda con plazo y vigilia (`…run.v2`, DEC-137),
 * las borra sin interpretarlas (solo se comprueba que la clave existe) y devuelve true; la crónica no se toca. Devuelve true también en una segunda llamada hasta que
 * se llame a `avisoDescarteVisto` (React monta dos veces en desarrollo), y false sin almacenamiento.
 */
export function descartarSendaV1(storage: StorageLike | null): boolean {
  if (!storage) return false;
  let habia = false;
  for (const key of [SENDA_RUN_KEY_V1, SENDA_BATALLA_KEY_V1]) {
    try {
      if (storage.getItem(key) === null) continue;
    } catch {
      continue;
    }
    habia = true;
    borrar(storage, key);
  }
  try {
    if (storage.getItem(SENDA_RUN_KEY_V2) !== null) {
      habia = true;
      borrar(storage, SENDA_RUN_KEY_V2);
      borrar(storage, SENDA_BATALLA_KEY); // la batalla en curso era de esa senda
    }
  } catch {
    // sin almacenamiento utilizable: nada que borrar
  }
  if (habia) descartes.set(storage, true);
  return descartes.has(storage);
}

/** El aviso del descarte ya se ha enseñado: no se vuelve a enseñar. */
export function avisoDescarteVisto(storage: StorageLike | null): void {
  if (storage) descartes.delete(storage);
}

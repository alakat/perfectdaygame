/**
 * Sesión de La Senda en React (BRIEF-C §4): el RunState vive en el estado de React y en una referencia con el
 * último valor. Cada decisión se calcula con el núcleo FUERA del actualizador de estado y se guarda tras cada
 * acción aceptada; un rechazo se muestra con su mensaje. DEC-054.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";
import type { RunAction, RunState, SendaCtx } from "@perfectday/senda";
import type { StorageLike } from "../dailyChallenge";
import { anotarEnCronica, guardarVistas, reliquiasVisibles } from "./cronica";
import { aplicar, resolver, type Paso } from "./session";
import { saveRun } from "./storage";

export interface SendaSesion {
  readonly run: RunState | null;
  /** La última escritura de la senda no se pudo hacer (sin almacenamiento o cuota agotada). */
  readonly sinGuardado: boolean;
  /** Mensaje del último rechazo del núcleo, si lo hubo. */
  readonly error: string | null;
  /** Empieza una senda recién creada y la guarda. */
  readonly empezar: (run: RunState) => void;
  /** Retoma una senda leída del guardado. */
  readonly retomar: (run: RunState) => void;
  readonly actuar: (action: RunAction) => Paso | null;
  readonly resolverBatalla: (
    paradaId: string,
    outcome: { state: MatchState; events: readonly DomainEvent[] },
  ) => Paso | null;
  readonly cerrarError: () => void;
  /**
   * Lo que dejó la senda en la crónica al terminar (R3): desbloqueos nuevos y si se pudo guardar. null mientras la
   * senda sigue en curso.
   */
  readonly cierre: { readonly nuevos: readonly string[]; readonly guardada: boolean } | null;
}

export function useSenda(ctx: SendaCtx, storage: StorageLike | null): SendaSesion {
  const [run, setRun] = useState<RunState | null>(null);
  const actual = useRef<RunState | null>(null);
  const [sinGuardado, setSinGuardado] = useState(storage === null);
  const [error, setError] = useState<string | null>(null);
  const [cierre, setCierre] = useState<SendaSesion["cierre"]>(null);

  const fijar = useCallback(
    (r: RunState, guardado: boolean) => {
      // Al terminar la senda se anota una vez en la crónica (se llama desde manejadores, no desde efectos).
      if (r.fase === "fin" && actual.current?.fase !== "fin")
        setCierre(anotarEnCronica(ctx, storage, r));
      else if (r.fase !== "fin") setCierre(null);
      // Reliquias descubiertas: las que se ven ahora quedan anotadas en la crónica (BRIEF-C, regla cerrada 16).
      guardarVistas(storage, reliquiasVisibles(r));
      actual.current = r;
      setRun(r);
      setSinGuardado(!guardado);
      setError(null);
    },
    [ctx, storage],
  );

  const empezar = useCallback((r: RunState) => fijar(r, saveRun(storage, r)), [fijar, storage]);
  const retomar = useCallback((r: RunState) => fijar(r, storage !== null), [fijar, storage]);

  const tratar = useCallback(
    (p: Paso | null) => {
      if (p?.ok) fijar(p.run, p.guardado);
      else if (p) setError(p.message);
      return p;
    },
    [fijar],
  );

  const actuar = useCallback(
    (action: RunAction) => {
      const cur = actual.current;
      return cur ? tratar(aplicar(ctx, cur, action, storage)) : null;
    },
    [ctx, storage, tratar],
  );

  const resolverBatalla = useCallback(
    (paradaId: string, outcome: { state: MatchState; events: readonly DomainEvent[] }) => {
      const cur = actual.current;
      return cur ? tratar(resolver(ctx, cur, paradaId, outcome, storage)) : null;
    },
    [ctx, storage, tratar],
  );

  const cerrarError = useCallback(() => setError(null), []);

  return useMemo(
    () => ({
      run,
      sinGuardado,
      error,
      empezar,
      retomar,
      actuar,
      resolverBatalla,
      cerrarError,
      cierre,
    }),
    [run, sinGuardado, error, empezar, retomar, actuar, resolverBatalla, cerrarError, cierre],
  );
}

/**
 * Sesión de La Senda en React (BRIEF-C §4): el RunState vive en el estado de React y en una referencia con el
 * último valor. Cada decisión se calcula con el núcleo FUERA del actualizador de estado y se guarda tras cada
 * acción aceptada; un rechazo se muestra con su mensaje. DEC-054.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";
import type { RunAction, RunState, SendaCtx } from "@perfectday/senda";
import type { StorageLike } from "../dailyChallenge";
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
}

export function useSenda(ctx: SendaCtx, storage: StorageLike | null): SendaSesion {
  const [run, setRun] = useState<RunState | null>(null);
  const actual = useRef<RunState | null>(null);
  const [sinGuardado, setSinGuardado] = useState(storage === null);
  const [error, setError] = useState<string | null>(null);

  const fijar = useCallback((r: RunState, guardado: boolean) => {
    actual.current = r;
    setRun(r);
    setSinGuardado(!guardado);
    setError(null);
  }, []);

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
    }),
    [run, sinGuardado, error, empezar, retomar, actuar, resolverBatalla, cerrarError],
  );
}

/** Estado React derivado de una GameConnection: estado, registro de combate y último rechazo. */
import { useEffect, useState } from "react";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";
import { describeEvents, type LogLine } from "../game/combatLog";
import type { GameConnection } from "../net/GameConnection";

export interface Rejection {
  readonly reason: string;
  readonly message: string;
  readonly at: number;
}

export interface MatchView {
  readonly state: MatchState;
  readonly log: readonly LogLine[];
  readonly rejection: Rejection | null;
  /** Número de lotes de eventos aceptados (para refrescos y tests). */
  readonly version: number;
  /** DEC-053: líneas del registro que corresponden al movimiento en borrador (se quitan al deshacer). */
  readonly draftLines: number;
}

const MAX_LOG = 300;

export function useMatch(conn: GameConnection): MatchView & { dismissRejection: () => void } {
  const [view, setView] = useState<MatchView>(() => ({
    state: conn.getState(),
    log: initialLog(conn),
    rejection: null,
    version: 0,
    draftLines: 0,
  }));

  useEffect(() => {
    setView((v) => ({ ...v, state: conn.getState() }));
    return conn.subscribe((u) => {
      setView((v) => {
        switch (u.kind) {
          case "snapshot":
            // DEC-053: deshacer el borrador quita sus líneas y conserva el resto del registro.
            if (u.undo)
              return {
                ...v,
                state: u.state,
                log: v.log.slice(0, v.log.length - v.draftLines),
                version: v.version + 1,
                draftLines: 0,
              };
            // Al entrar o volver a una partida en curso, el registro se reconstruye con su historial.
            return {
              ...v,
              state: u.state,
              log: initialLog(conn).map((l) => ({ ...l, lote: v.version + 1 })), // A-02
              version: v.version + 1,
              draftLines: 0,
            };
          case "events": {
            // A-02 (DEC-099): cada línea sabe de qué lote viene, para enseñarla cuando el tablero lo muestre.
            const lines = describeEvents(u.events, u.state, conn.catalog).map((l) => ({
              ...l,
              lote: v.version + 1,
            }));
            return {
              state: u.state,
              log: [...v.log, ...lines].slice(-MAX_LOG),
              rejection: null,
              version: v.version + 1,
              draftLines: u.draft ? lines.length : 0,
            };
          }
          case "rejected":
            return { ...v, rejection: { reason: u.reason, message: u.message, at: Date.now() } };
        }
      });
    });
  }, [conn]);

  return { ...view, dismissRejection: () => setView((v) => ({ ...v, rejection: null })) };
}

function initialLog(conn: GameConnection): LogLine[] {
  const history = conn.history?.() ?? [];
  const events: DomainEvent[] =
    history.length > 0 ? [...history] : [{ type: "MatchStarted" } as DomainEvent];
  return describeEvents(events, conn.getState(), conn.catalog).slice(-MAX_LOG);
}

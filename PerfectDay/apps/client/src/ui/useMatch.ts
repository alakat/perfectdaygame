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
}

const MAX_LOG = 300;

export function useMatch(conn: GameConnection): MatchView & { dismissRejection: () => void } {
  const [view, setView] = useState<MatchView>(() => ({
    state: conn.getState(),
    log: initialLog(conn),
    rejection: null,
    version: 0,
  }));

  useEffect(() => {
    setView((v) => ({ ...v, state: conn.getState() }));
    return conn.subscribe((u) => {
      setView((v) => {
        switch (u.kind) {
          case "snapshot":
            // Al entrar o volver a una partida en curso, el registro se reconstruye con su historial.
            return { ...v, state: u.state, log: initialLog(conn), version: v.version + 1 };
          case "events": {
            const lines = describeEvents(u.events, u.state, conn.catalog);
            return {
              state: u.state,
              log: [...v.log, ...lines].slice(-MAX_LOG),
              rejection: null,
              version: v.version + 1,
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

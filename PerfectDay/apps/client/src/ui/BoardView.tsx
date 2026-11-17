/** Monta el tablero Phaser dentro de React y le pasa eventos, resaltados y hover. */
import { useEffect, useRef, useState } from "react";
import type { Cell } from "@perfectday/rules-core";
import { Board } from "../board/Board";
import { makeProjection, type ProjectionKind } from "../board/projection";
import type { Highlights } from "../game/selection";
import type { GameConnection } from "../net/GameConnection";

declare global {
  interface Window {
    /** Gancho para E2E y depuración: dónde está cada casilla en la página. */
    __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
    /** DEC-039: sprite con el que se dibuja cada unidad (E2E). */
    __pdSprites?: () => Record<string, string | null>;
  }
}

interface Props {
  readonly connection: GameConnection;
  readonly highlights: Highlights;
  readonly hoverUnit: string | null;
  readonly animSpeed: number;
  readonly vista: ProjectionKind;
  readonly onCellClick: (cell: Cell, boardIdle: boolean) => void;
  readonly onIdleChange: (idle: boolean) => void;
}

export function BoardView(props: Props) {
  const { connection, highlights, hoverUnit, animSpeed, vista } = props;
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<Board | null>(null);
  const [idle, setIdle] = useState(true);
  const handlers = useRef(props);
  handlers.current = props;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const state = connection.getState();
    const projection = makeProjection(vista, { cols: state.map.width, rows: state.map.height });
    const b = new Board(el, {
      projection,
      catalog: connection.catalog,
      state,
      animSpeed,
      onCellClick: (c) => handlers.current.onCellClick(c, b.idle),
      onIdleChange: (i) => {
        setIdle(i);
        handlers.current.onIdleChange(i);
      },
    });
    board.current = b;
    window.__pdTablero = { cellToClient: (x, y) => b.cellToClient([x, y]) };
    window.__pdSprites = () => b.sprites();
    const off = connection.subscribe((u) => {
      if (u.kind === "events") b.playEvents(u.events, u.state);
      else if (u.kind === "snapshot") b.showState(u.state);
    });
    return () => {
      off();
      delete window.__pdTablero;
      delete window.__pdSprites;
      b.destroy();
      board.current = null;
    };
  }, [connection, animSpeed, vista]);

  useEffect(() => board.current?.setHighlights(highlights), [highlights]);
  useEffect(() => board.current?.setHoverUnit(hoverUnit), [hoverUnit]);

  return (
    <div
      className="tablero"
      data-testid="tablero"
      data-vista={vista}
      data-animando={idle ? "false" : "true"}
      data-resaltados-mover={JSON.stringify(highlights.move)}
      data-resaltados-objetivo={JSON.stringify(highlights.target)}
      data-hover={hoverUnit ?? ""}
      ref={host}
    />
  );
}

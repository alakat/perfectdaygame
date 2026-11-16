/** Tablero Phaser en la fase de despliegue (HU-028): mapa, zona propia resaltada y unidades colocadas. */
import { useEffect, useRef } from "react";
import type { Catalog } from "@perfectday/content";
import type { Cell, MatchState } from "@perfectday/rules-core";
import { Board } from "../../board/Board";
import { makeProjection, type ProjectionKind } from "../../board/projection";

interface Props {
  readonly catalog: Catalog;
  readonly state: MatchState;
  /** Casillas libres de la zona propia (clicables). */
  readonly free: readonly Cell[];
  /** Toda la zona propia (informativo). */
  readonly zone: readonly Cell[];
  readonly vista: ProjectionKind;
  readonly onCellClick: (cell: Cell) => void;
}

export function DeployBoard({ catalog, state, free, zone, vista, onCellClick }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<Board | null>(null);
  const click = useRef(onCellClick);
  click.current = onCellClick;
  const latest = useRef(state);
  latest.current = state;
  const mapId = state.map.id;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const s = latest.current;
    const b = new Board(el, {
      projection: makeProjection(vista, { cols: s.map.width, rows: s.map.height }),
      catalog,
      state: s,
      animSpeed: 0,
      onCellClick: (c) => click.current(c),
      onIdleChange: () => {},
    });
    board.current = b;
    window.__pdTablero = { cellToClient: (x, y) => b.cellToClient([x, y]) };
    return () => {
      delete window.__pdTablero;
      b.destroy();
      board.current = null;
    };
  }, [catalog, vista, mapId]);

  useEffect(() => board.current?.showState(state), [state]);
  useEffect(
    () => board.current?.setHighlights({ move: free, target: [], reach: zone }),
    [free, zone],
  );

  return (
    <div
      className="tablero"
      data-testid="tablero-despliegue"
      data-vista={vista}
      data-zona={JSON.stringify(zone)}
      data-libres={JSON.stringify(free)}
      ref={host}
    />
  );
}

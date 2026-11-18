/** Monta el tablero Phaser dentro de React y le pasa eventos, resaltados y hover. */
import { useEffect, useRef, useState } from "react";
import type { Cell } from "@perfectday/rules-core";
import { Board } from "../board/Board";
import { makeProjection, type ProjectionKind } from "../board/projection";
import { sound } from "../audio/player";
import type { SoundId } from "../audio/recipes";
import { soundFor } from "../audio/soundMap";
import type { Feedback } from "../game/feedback";
import type { Highlights } from "../game/selection";
import type { ThreatZone } from "../game/threat";
import type { GameConnection } from "../net/GameConnection";

declare global {
  interface Window {
    /** Gancho para E2E y depuración: dónde está cada casilla en la página. */
    __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
    /** DEC-039: sprite con el que se dibuja cada unidad (E2E). */
    __pdSprites?: () => Record<string, string | null>;
    /** DEC-042: respuestas a golpes mostradas en el tablero (E2E). */
    __pdGolpes?: () => readonly Feedback[];
    /** DEC-042: estado del sonido y sonidos pedidos (E2E; bajo automatización no hay AudioContext). */
    __pdSonido?: () => { silenciado: boolean; contexto: boolean; pedidos: readonly SoundId[] };
  }
}

interface Props {
  readonly connection: GameConnection;
  readonly highlights: Highlights;
  readonly hoverUnit: string | null;
  /** DEC-042: zona de peligro a pintar, o null si el conmutador está apagado. */
  readonly threat: ThreatZone | null;
  readonly animSpeed: number;
  readonly vista: ProjectionKind;
  /** DEC-053: `pointerType` («touch», «mouse»…) para el doble toque del pronóstico en táctil. */
  readonly onCellClick: (cell: Cell, boardIdle: boolean, pointerType?: string) => void;
  /** DEC-048: casilla bajo el puntero, para el pronóstico de combate. */
  readonly onCellHover?: (cell: Cell | null) => void;
  readonly onIdleChange: (idle: boolean) => void;
  /** DEC-052: casillas objetivo del paso del tutorial (marco pulsante); omitido = ninguna. */
  readonly guideCells?: readonly Cell[];
}

const NO_CELLS: readonly Cell[] = [];

export function BoardView(props: Props) {
  const { connection, highlights, hoverUnit, threat, animSpeed, vista } = props;
  const guideCells = props.guideCells ?? NO_CELLS;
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
      reducedMotion:
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      // DEC-042: cada evento mostrado pide su sonido (el bando de la unidad sale del estado vigente).
      onEvent: (e) => {
        const id = soundFor(e, {
          controlledSides: connection.controlledSides,
          sideOf: (unitId) => connection.getState().units[unitId]?.side,
        });
        if (id) sound.play(id);
      },
      onCellClick: (c, pt) => handlers.current.onCellClick(c, b.idle, pt),
      onCellHover: (c) => handlers.current.onCellHover?.(c),
      onIdleChange: (i) => {
        setIdle(i);
        handlers.current.onIdleChange(i);
      },
    });
    board.current = b;
    window.__pdTablero = { cellToClient: (x, y) => b.cellToClient([x, y]) };
    window.__pdSprites = () => b.sprites();
    window.__pdGolpes = () => b.feedbackShown();
    window.__pdSonido = () => ({
      silenciado: sound.muted,
      contexto: sound.hasContext,
      pedidos: sound.requested(),
    });
    const off = connection.subscribe((u) => {
      if (u.kind === "events") b.playEvents(u.events, u.state);
      else if (u.kind === "snapshot") b.showState(u.state);
    });
    return () => {
      off();
      delete window.__pdTablero;
      delete window.__pdSprites;
      delete window.__pdGolpes;
      delete window.__pdSonido;
      b.destroy();
      board.current = null;
    };
  }, [connection, animSpeed, vista]);

  useEffect(() => board.current?.setHighlights(highlights), [highlights]);
  useEffect(() => board.current?.setHoverUnit(hoverUnit), [hoverUnit]);
  useEffect(() => board.current?.setThreat(threat), [threat]);
  useEffect(
    () => board.current?.setGuideCells(guideCells),
    [guideCells, connection, animSpeed, vista],
  );

  return (
    <div
      className="tablero"
      data-testid="tablero"
      data-vista={vista}
      data-animando={idle ? "false" : "true"}
      data-resaltados-mover={JSON.stringify(highlights.move)}
      data-resaltados-objetivo={JSON.stringify(highlights.target)}
      data-resaltados-alcance={JSON.stringify(highlights.reach)}
      data-hover={hoverUnit ?? ""}
      data-guia-celdas={JSON.stringify(guideCells)}
      data-zona-peligro={threat ? "true" : "false"}
      data-peligro-ahora={threat ? threat.now.length : 0}
      data-peligro-tras-mover={threat ? threat.afterMove.length : 0}
      data-peligro-casillas={threat ? threat.now.length + threat.afterMove.length : 0}
      data-peligro-ahora-celdas={JSON.stringify(threat ? threat.now : [])}
      ref={host}
    />
  );
}

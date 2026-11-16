/** Pantalla de partida: tablero Phaser + paneles React (acciones, pila, registro, avisos, fin). */
import { useCallback, useEffect, useMemo, useState } from "react";
import { chooseIntent } from "@perfectday/ai";
import type { Cell, Intent } from "@perfectday/rules-core";
import {
  activeUnit,
  highlightsFor,
  intentForClick,
  NINGUNA,
  type Selection,
} from "../game/selection";
import type { MatchOptions } from "../game/setup";
import type { GameConnection } from "../net/GameConnection";
import { ActionPanel } from "./ActionPanel";
import { ActivationStack } from "./ActivationStack";
import { BoardView } from "./BoardView";
import { CombatLog } from "./CombatLog";
import { EndScreen } from "./EndScreen";
import { useMatch } from "./useMatch";
import { OnlineStatus } from "./OnlineStatus";
import { RemoteConnection } from "../net/RemoteConnection";

interface Props {
  readonly connection: GameConnection;
  readonly options: MatchOptions;
  readonly onExit: () => void;
}

export function MatchScreen({ connection, options, onExit }: Props) {
  const { state, log, rejection, dismissRejection } = useMatch(connection);
  const catalog = connection.catalog;
  const [selection, setSelection] = useState<Selection>(NINGUNA);
  const [hoverUnit, setHoverUnit] = useState<string | null>(null);
  const [boardIdle, setBoardIdle] = useState(true);
  const [autoplay, setAutoplay] = useState(false);
  const [sent, setSent] = useState(0);

  const active = activeUnit(state);
  const myTurn =
    state.status === "playing" && !!active && connection.controlledSides.includes(active.side);
  const activeId = active?.id ?? null;
  const moved = state.active?.moved ?? false;

  // Nueva activación o movimiento hecho: la selección anterior deja de tener sentido.
  useEffect(() => setSelection(NINGUNA), [activeId, moved]);

  const highlights = useMemo(
    () =>
      myTurn ? highlightsFor(state, catalog, selection) : highlightsFor(state, catalog, NINGUNA),
    [state, catalog, selection, myTurn],
  );

  const send = useCallback(
    (intent: Intent) => {
      setSent((n) => n + 1);
      void connection.send(intent);
    },
    [connection],
  );

  const onCellClick = useCallback(
    (cell: Cell, idle: boolean) => {
      if (!idle || !myTurn || !active) return;
      if (cell[0] === active.pos[0] && cell[1] === active.pos[1]) {
        setSelection((s) => (s.kind === "unidad" ? NINGUNA : { kind: "unidad" }));
        return;
      }
      const intent = intentForClick(state, catalog, selection, cell);
      if (intent) send(intent); // fuera de lo resaltado no se envía nada (TC-167)
    },
    [myTurn, active, state, catalog, selection, send],
  );

  const playAiStep = useCallback(() => {
    if (!myTurn) return;
    try {
      send(chooseIntent(state, catalog));
    } catch {
      if (active) send({ type: "EndActivation", unitId: active.id });
    }
  }, [myTurn, state, catalog, active, send]);

  // «IA juega por mí» (desarrollo y E2E): la IA propone y la intención viaja como cualquier otra.
  useEffect(() => {
    if (!autoplay || !myTurn || !boardIdle) return;
    const id = setTimeout(playAiStep, Math.min(options.aiDelayMs, 300));
    return () => clearTimeout(id);
  }, [autoplay, myTurn, boardIdle, playAiStep, options.aiDelayMs]);

  const turnText = !active
    ? "—"
    : myTurn
      ? connection.controlledSides.length > 1
        ? `Turno del bando ${active.side}`
        : "Tu turno"
      : options.modo === "online"
        ? "Turno del rival"
        : "Turno de la IA";

  return (
    <div
      className="partida"
      data-testid="partida"
      data-modo={options.modo}
      data-semilla={options.seed}
    >
      <div className="columna-tablero">
        <div className="barra-turno">
          <span data-testid="turno" data-mi-turno={myTurn ? "true" : "false"}>
            {turnText}
          </span>
          <span className="reloj" data-testid="reloj">
            UT {state.time}
          </span>
          {options.modo !== "online" && <span className="semilla">semilla {options.seed}</span>}
        </div>
        {connection instanceof RemoteConnection && <OnlineStatus connection={connection} />}
        <BoardView
          connection={connection}
          highlights={highlights}
          hoverUnit={hoverUnit}
          animSpeed={options.animSpeed}
          vista={options.vista}
          onCellClick={onCellClick}
          onIdleChange={setBoardIdle}
        />
        <p className="leyenda">
          <span className="ley mover" /> alcanzable <span className="ley objetivo" /> objetivo{" "}
          <span className="ley alcance" /> alcance <span className="ley activa" /> unidad activa
        </p>
        {rejection && (
          <div
            className="aviso-rechazo"
            role="alert"
            data-testid="aviso-rechazo"
            data-motivo={rejection.reason}
          >
            <strong>Intención rechazada</strong> ({rejection.reason}): {rejection.message}
            <button type="button" onClick={dismissRejection} aria-label="Cerrar aviso">
              ×
            </button>
          </div>
        )}
      </div>
      <aside className="columna-paneles">
        <ActionPanel
          state={state}
          catalog={catalog}
          myTurn={myTurn}
          busy={!boardIdle}
          selection={selection}
          onSelect={setSelection}
          onSend={send}
          sent={sent}
          autoplay={autoplay}
          onAutoplay={setAutoplay}
          onAiStep={playAiStep}
        />
        <ActivationStack state={state} catalog={catalog} onHover={setHoverUnit} />
        <CombatLog lines={log} />
      </aside>
      {state.status === "ended" && boardIdle && (
        <EndScreen
          winner={state.winner}
          controlledSides={connection.controlledSides}
          time={state.time}
          reason={state.endReason}
          vsAi={options.modo !== "online"}
          onExit={onExit}
        />
      )}
    </div>
  );
}

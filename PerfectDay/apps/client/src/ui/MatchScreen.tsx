/**
 * Pantalla de partida: tablero Phaser + paneles React (acciones, línea de tiempo, registro, avisos, fin).
 * DEC-077: común a todos los modos. DEC-084 (sustituye la disposición de DEC-077): la cabecera y la línea de
 * tiempo ocupan todo el ancho de la ventana; debajo, tres columnas (panel de unidad; botonera encima del
 * tablero enmarcado; pronóstico y leyenda); el registro de combate, bajo todo, a todo el ancho. Al empezar
 * la partida la vista se centra en el tablero.
 * DEC-077 (U2-01): `avisos` pinta una insignia con su texto sobre cada unidad marcada, en el tablero y
 * en su ficha de la línea de tiempo.
 * DEC-077 (U2-02): «Ficha completa» abre la ficha de unidad en un popup (sin `onUnitInfo`); ya no hay
 * ficha fija en la columna lateral.
 * DEC-077 (U3-01; ESP-011 §7): atajos de teclado (H leyenda, F ficha de la unidad activa, P zona de
 * peligro; Z, Intro y 1 a 6 en la barra de acciones) y cursor de casilla con las flechas para elegir
 * destino u objetivo sin ratón; ninguno actúa escribiendo en un campo de texto.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { chooseIntent } from "@perfectday/ai";
import { unitAt, type Cell, type Intent } from "@perfectday/rules-core";
import { costBar, type CostAction } from "../game/costBar";
import { combatForecast, timelineFromCost, type Forecast } from "../game/forecast"; // DEC-048
import {
  activeUnit,
  highlightsFor,
  intentForClick,
  NINGUNA,
  type Selection,
} from "../game/selection";
import type { MatchOptions } from "../game/setup";
import { enemySidesFor, threatZone } from "../game/threat";
import { sound } from "../audio/player";
import type { GameConnection } from "../net/GameConnection";
import { ActionPanel } from "./ActionPanel";
import { BoardView } from "./BoardView";
import { useGuideCells } from "./Tutorial"; // DEC-052
import { CombatLog } from "./CombatLog";
import { EndScreen } from "./EndScreen";
import { useMatch } from "./useMatch";
import { OnlineStatus } from "./OnlineStatus";
import { RemoteConnection } from "../net/RemoteConnection";
import { CostBar } from "./CostBar";
import { ForecastPanel } from "./ForecastPanel";
import { Notifications } from "./Notifications";
import { UnitSheetPanel } from "./UnitSheetPanel";
import { Popup } from "./base/Popup"; // DEC-077, DEC-078
import { battleReport } from "../game/battleReport"; // DEC-044
import { draftAllowed, readDraftPref, writeDraftPref } from "../game/draft"; // DEC-053
import { DraftConnection } from "../net/DraftConnection"; // DEC-053
import { RetoResultado } from "./RetoDiario"; // DEC-043
import { Timeline } from "./combate/Timeline"; // DEC-077
import { PanelUnidad } from "./combate/PanelUnidad"; // DEC-077
import { LeyendaTablero } from "./combate/LeyendaTablero"; // DEC-077
import { abrirFicha } from "./combate/ficha"; // DEC-077
import { preparacionFantasma, type FantasmaEntrada } from "../game/timeline"; // DEC-077
import { avisosVisibles } from "./combate/avisos"; // DEC-077
import { atajoLibre, FLECHAS } from "./combate/atajos"; // DEC-077 (U3-01)
import { BotonLeyenda, Leyenda, useLeyenda } from "./base/Leyenda"; // DEC-078
import { centrarCombate, reservarAlto } from "./combate/centrar"; // DEC-084

declare global {
  interface Window {
    /** DEC-077 (U2-01): gancho de E2E; equivale a pasar `avisos` a la pantalla (null = los de las propiedades). */
    __pdAvisos?: (avisos: Readonly<Record<string, string>> | null) => void;
  }
}

/** Acción de la selección actual para la barra de coste (la selección «unidad» no tiene coste único). */
function selectionAction(sel: Selection): CostAction | null {
  switch (sel.kind) {
    case "mover":
      return { kind: "mover" };
    case "arma":
      return { kind: "arma", actionId: sel.actionId };
    case "hechizo":
      return { kind: "hechizo", spellId: sel.spellId };
    default:
      return null;
  }
}

interface Props {
  readonly connection: GameConnection;
  readonly options: MatchOptions;
  readonly onExit: () => void;
  /** Panel extra en la columna lateral (chat de partida en línea). */
  readonly extraPanel?: ReactNode;
  /** El rival es una persona (partida en línea) o la IA. */
  readonly vsAi?: boolean;
  /** Panel de guía sobre los demás paneles (tutorial jugable, DEC-052). */
  readonly guide?: ReactNode;
  /** Texto del botón de la pantalla de fin; por defecto «Volver al inicio» (La Senda: «Continuar», DEC-054). */
  readonly exitLabel?: string;
  /** Contenido sobre el tablero; por defecto nada (La Senda: día, hora y luz de la batalla, DEC-054). */
  readonly header?: ReactNode;
  /** Color del filete del marco del tablero; por defecto, el acento (DEC-077, U1-01). */
  readonly frameColor?: string;
  /** Si se pasa, «Ficha completa» llama a esta función con el id de la unidad de la partida (DEC-077, U1-06). */
  readonly onUnitInfo?: (unitId: string) => void;
  /** Id de unidad de la partida → texto de su insignia de aviso (DEC-077, U2-01). */
  readonly avisos?: Readonly<Record<string, string>>;
}

/**
 * U3-01: botón «?» y leyenda de iconos con la tecla H (componente del carril A). En La Senda ya los pone
 * su cabecera fija; aquí se monta solo en los demás modos para no abrir dos leyendas.
 */
function LeyendaCombate() {
  const leyenda = useLeyenda();
  return (
    <>
      <BotonLeyenda onAbrir={leyenda.abrir} />
      <Leyenda abierta={leyenda.abierta} onCerrar={leyenda.cerrar} />
    </>
  );
}

const mismaCelda = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

/** DEC-053: localStorage puede no existir o lanzar (modo privado, permisos). */
const storage = (): Storage | null => (typeof window === "undefined" ? null : window.localStorage);

export function MatchScreen({
  connection,
  options,
  onExit,
  extraPanel,
  vsAi,
  guide,
  exitLabel,
  header,
  frameColor,
  onUnitInfo,
  avisos,
}: Props) {
  // DEC-053: movimiento en borrador. La vista entera (tablero, resaltados, zona de peligro, barra de
  // coste, pronóstico y pila) se alimenta de esta conexión, que da el estado proyectado.
  const offerDraft = draftAllowed(options.modo);
  const [draftPref, setDraftPref] = useState(() => readDraftPref(storage));
  const conn = useMemo(
    () => new DraftConnection(connection, offerDraft && readDraftPref(storage)),
    [connection, offerDraft],
  );
  useEffect(() => conn.setEnabled(offerDraft && draftPref), [conn, offerDraft, draftPref]);
  const { state, log, rejection, dismissRejection } = useMatch(conn);
  const draft = conn.pending;
  const catalog = connection.catalog;
  const [selection, setSelection] = useState<Selection>(NINGUNA);
  const [hoverUnit, setHoverUnit] = useState<string | null>(null);
  const [boardIdle, setBoardIdle] = useState(true);
  const [autoplay, setAutoplay] = useState(false);
  const [sent, setSent] = useState(0);
  const [previewAction, setPreviewAction] = useState<CostAction | null>(null);
  const [inspected, setInspected] = useState<string | null>(null);
  // DEC-048: casilla bajo el puntero (pronóstico de combate antes de confirmar).
  const [hoverCell, setHoverCell] = useState<Cell | null>(null);
  const guideCells = useGuideCells(
    connection,
    options.modo === "tutorial" ? options.leccion : null,
  ); // DEC-052
  // DEC-053: en táctil no hay hover; el primer toque sobre un objetivo lo «arma» (muestra el
  // pronóstico) y el segundo sobre la misma casilla confirma.
  const [touchArmed, setTouchArmed] = useState<Cell | null>(null);
  // U3-01: cursor de casilla del teclado (flechas) para elegir destino u objetivo; null = sin cursor.
  const [cursor, setCursor] = useState<Cell | null>(null);

  // DEC-042: zona de peligro (conmutador y atajo «P») y silencio del sonido procedural.
  const [showThreat, setShowThreat] = useState(false);
  const muted = useSyncExternalStore(
    (fn) => sound.subscribe(fn),
    () => sound.muted,
  );
  const controlled = connection.controlledSides;
  const threat = useMemo(
    () => (showThreat ? threatZone(state, catalog, enemySidesFor(state, controlled)) : null),
    [showThreat, state, catalog, controlled],
  );

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      sound.unlock(); // gesto del usuario: a partir de aquí el navegador deja crear el AudioContext
      // Escribiendo (chat de partida, formularios) la «P» es una letra, no el atajo (U3-01: atajoLibre).
      if (ev.key.toLowerCase() !== "p" || !atajoLibre(ev)) return;
      setShowThreat((v) => !v);
    };
    const onPointer = () => sound.unlock();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const active = activeUnit(state);
  const myTurn =
    state.status === "playing" && !!active && connection.controlledSides.includes(active.side);
  const activeId = active?.id ?? null;
  const moved = state.active?.moved ?? false;

  // Nueva activación o movimiento hecho: la selección anterior deja de tener sentido. Se ajusta
  // durante el render y no en un useEffect: con la IA a velocidad 0 las activaciones se encadenan y el
  // setState tras cada commit superaba el límite de actualizaciones anidadas de React (TC-301).
  const activationKey = `${activeId ?? ""}|${moved ? 1 : 0}`;
  const [selectionKey, setSelectionKey] = useState(activationKey);
  if (selectionKey !== activationKey) {
    setSelectionKey(activationKey);
    setSelection(NINGUNA);
    setPreviewAction(null);
    setTouchArmed(null);
    setCursor(null);
  }

  const highlights = useMemo(
    () =>
      myTurn ? highlightsFor(state, catalog, selection) : highlightsFor(state, catalog, NINGUNA),
    [state, catalog, selection, myTurn],
  );

  // DEC-048: pronóstico de la acción elegida sobre la casilla señalada. Con un arma, si no se señala
  // ninguna, se pronostica el objetivo más cercano (también sirve sin ratón). La intención sale de
  // intentForClick: es exactamente la que se enviaría con el clic.
  const targeting = myTurn && (selection.kind === "arma" || selection.kind === "hechizo");
  const forecast = useMemo<Forecast | null>(() => {
    if (!myTurn || !boardIdle) return null;
    const isTarget = (p: Cell | null): p is Cell =>
      !!p && highlights.target.some((c) => c[0] === p[0] && c[1] === p[1]);
    // DEC-053: en táctil manda la casilla del primer toque (no hay hover).
    const cell = isTarget(hoverCell)
      ? hoverCell
      : isTarget(touchArmed)
        ? touchArmed
        : selection.kind === "arma"
          ? highlights.target[0]
          : null;
    if (!cell) return null;
    const intent = intentForClick(state, catalog, selection, cell);
    if (intent?.type === "Attack")
      return combatForecast(state, catalog, { kind: "arma", actionId: intent.actionId }, cell);
    if (intent?.type === "Cast")
      return combatForecast(state, catalog, { kind: "hechizo", spellId: intent.spellId }, cell);
    return null;
  }, [myTurn, boardIdle, hoverCell, touchArmed, highlights, selection, state, catalog]);
  const costView = costBar(
    state,
    catalog,
    previewAction ?? (myTurn ? selectionAction(selection) : null),
  );
  // Línea de tiempo predictiva: en el modo «unidad» manda la acción pronosticada.
  const fromCost = myTurn ? timelineFromCost(state, costView) : null;
  const ghostBase = myTurn ? (fromCost ?? forecast?.timeline ?? null) : null;
  // DEC-077 (U1-03): si el arma previsualizada tiene preparación, banda fantasma hasta su impacto.
  const ghost = useMemo<FantasmaEntrada | null>(() => {
    if (!ghostBase) return null;
    const accion = previewAction ?? selectionAction(selection);
    const preparacion = fromCost
      ? preparacionFantasma(catalog, accion, costView)
      : forecast?.preparedUt != null && costView
        ? { inicio: costView.startedAt + costView.spent, impacto: forecast.preparedUt }
        : null;
    return { ...ghostBase, preparacion };
  }, [ghostBase, fromCost, previewAction, selection, catalog, costView, forecast]);
  // DEC-077 (U2-01): avisos de las propiedades (o del gancho de E2E), solo de unidades vivas.
  const [avisosPrueba, setAvisosPrueba] = useState<Readonly<Record<string, string>> | null>(null);
  useEffect(() => {
    window.__pdAvisos = (a) => setAvisosPrueba(a);
    return () => {
      delete window.__pdAvisos;
    };
  }, []);
  const avisosVis = useMemo(
    () => avisosVisibles(state, avisosPrueba ?? avisos),
    [state, avisosPrueba, avisos],
  );
  const ladoArriba = controlled.length === 1 ? (controlled[0] ?? "A") : "A";
  // DEC-077 (U1-06): el panel de unidad enseña la señalada en el tablero o, si no, la activa.
  const panelUnit = inspected ?? activeId;
  // DEC-077 (U2-02): unidad cuya ficha está abierta en el popup (null = cerrado).
  const [fichaAbierta, setFichaAbierta] = useState<string | null>(null);
  const openSheet = useCallback(
    (unitId: string) => {
      abrirFicha(state, unitId, onUnitInfo, setFichaAbierta);
    },
    [state, onUnitInfo],
  );

  const send = useCallback(
    (intent: Intent) => {
      setSent((n) => n + 1);
      void conn.send(intent);
    },
    [conn],
  );
  // La IA («Jugada de la IA», «IA juega por mí») envía directo, sin borrador (DEC-053).
  const sendAi = useCallback(
    (intent: Intent) => {
      setSent((n) => n + 1);
      void conn.sendDirect(intent);
    },
    [conn],
  );

  const onCellClick = useCallback(
    (cell: Cell, idle: boolean, pointerType?: string) => {
      const there = unitAt(state, cell);
      if (idle && myTurn && active) {
        if (cell[0] === active.pos[0] && cell[1] === active.pos[1]) {
          setSelection((s) => (s.kind === "unidad" ? NINGUNA : { kind: "unidad" }));
          setInspected(null);
          return;
        }
        const intent = intentForClick(state, catalog, selection, cell);
        // DEC-053: en táctil, el primer toque sobre un objetivo de arma o hechizo solo muestra el pronóstico.
        if (
          intent &&
          pointerType === "touch" &&
          (intent.type === "Attack" || intent.type === "Cast") &&
          !(touchArmed && touchArmed[0] === cell[0] && touchArmed[1] === cell[1])
        ) {
          setTouchArmed(cell);
          return;
        }
        setTouchArmed(null);
        if (intent) {
          send(intent);
          return;
        }
      }
      // Fuera de lo resaltado no se envía nada (TC-167); si hay una unidad, se muestra su ficha (HU-035).
      if (there) setInspected(there.id);
    },
    [myTurn, active, state, catalog, selection, send, touchArmed],
  );

  // U3-01: con una acción elegida, las flechas mueven el cursor de casilla por el mapa (la primera lo
  // pone en la primera casilla posible) e Intro elige la casilla del cursor si está resaltada. El
  // cursor hace de puntero: alimenta el pronóstico como la casilla bajo el ratón.
  const candidatas = useMemo(
    () => (myTurn ? [...highlights.move, ...highlights.target] : []),
    [myTurn, highlights],
  );
  const teclado = useCallback(
    (ev: KeyboardEvent) => {
      const d = FLECHAS[ev.key];
      if (!d || !atajoLibre(ev) || !boardIdle || candidatas.length === 0) return;
      ev.preventDefault();
      const w = state.map.width;
      const h = state.map.height;
      const next: Cell = cursor
        ? [
            Math.min(w - 1, Math.max(0, cursor[0] + d[0])),
            Math.min(h - 1, Math.max(0, cursor[1] + d[1])),
          ]
        : (candidatas[0] as Cell);
      setCursor(next);
      setHoverCell(next);
    },
    [boardIdle, candidatas, cursor, state.map.width, state.map.height],
  );
  useEffect(() => {
    window.addEventListener("keydown", teclado);
    return () => window.removeEventListener("keydown", teclado);
  }, [teclado]);
  const onIntro = useCallback((): boolean => {
    if (!cursor || candidatas.length === 0) return false;
    if (candidatas.some((c) => mismaCelda(c, cursor))) onCellClick(cursor, boardIdle, "keyboard");
    return true;
  }, [cursor, candidatas, onCellClick, boardIdle]);
  // U3-01: F abre la ficha de la unidad activa (o llama a `onUnitInfo`, como «Ficha completa»).
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.key !== "f" && ev.key !== "F") || !atajoLibre(ev) || !activeId) return;
      ev.preventDefault();
      openSheet(activeId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, openSheet]);

  const playAiStep = useCallback(() => {
    if (!myTurn) return;
    try {
      sendAi(chooseIntent(state, catalog));
    } catch {
      if (active) sendAi({ type: "EndActivation", unitId: active.id });
    }
  }, [myTurn, state, catalog, active, sendAi]);

  // «IA juega por mí» (desarrollo y E2E): la IA propone y la intención viaja como cualquier otra.
  useEffect(() => {
    if (!autoplay || !myTurn || !boardIdle) return;
    const id = setTimeout(playAiStep, Math.min(options.aiDelayMs, 300));
    return () => clearTimeout(id);
  }, [autoplay, myTurn, boardIdle, playAiStep, options.aiDelayMs]);

  // DEC-084: al empezar la partida la vista se desplaza para dejar el tablero (con la línea de tiempo y la
  // botonera) visible y centrado en la ventana. Una sola vez por conexión.
  const raiz = useRef<HTMLDivElement>(null);
  // DEC-084: el tablero ocupa el alto de la ventana que dejan la línea de tiempo y la botonera.
  useEffect(() => {
    const el = raiz.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => reservarAlto(el));
    reservarAlto(el);
    for (const sel of [".combate-tl", ".combate-botonera"]) {
      const x = el.querySelector(sel);
      if (x) ro.observe(x);
    }
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let cancelado = false;
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (cancelado || !raiz.current) return;
        centrarCombate(raiz.current);
      }),
    );
    return () => {
      cancelado = true;
      cancelAnimationFrame(id);
    };
  }, [connection]);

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
      className="partida combate"
      data-testid="partida"
      data-modo={options.modo}
      data-semilla={options.seed}
      ref={raiz}
    >
      {/* DEC-084: cabecera (la del modo y la barra de turno) y línea de tiempo a todo el ancho. */}
      <div className="combate-cabeza">
        {header}
        <div className="barra-turno">
          <span data-testid="turno" data-mi-turno={myTurn ? "true" : "false"}>
            {turnText}
          </span>
          <span className="reloj" data-testid="reloj">
            UT {state.time}
          </span>
          {options.modo !== "online" && <span className="semilla">semilla {options.seed}</span>}
          <span className="barra-tablero-vivo">
            {options.modo !== "senda" && <LeyendaCombate />}
            <button
              type="button"
              className="conmutador"
              data-testid="sonido"
              aria-pressed={!muted}
              data-silenciado={muted ? "true" : "false"}
              title={muted ? "Activar el sonido" : "Silenciar el sonido"}
              onClick={() => sound.setMuted(!muted)}
            >
              {muted ? "Sonido: no" : "Sonido: sí"}
            </button>
            {offerDraft && (
              <button
                type="button"
                className="conmutador"
                data-testid="pref-borrador"
                aria-pressed={draftPref}
                title="Mover sin enviar hasta la siguiente acción, con opción de deshacer"
                onClick={() => {
                  writeDraftPref(storage, !draftPref);
                  setDraftPref(!draftPref);
                }}
              >
                {draftPref ? "Deshacer movimiento: sí" : "Deshacer movimiento: no"}
              </button>
            )}
          </span>
        </div>
        {connection instanceof RemoteConnection && <OnlineStatus connection={connection} />}
      </div>
      <div className="combate-tl">
        <Timeline
          state={state}
          catalog={catalog}
          ladoArriba={ladoArriba}
          onHover={setHoverUnit}
          ghost={ghost}
          ghostLabel={costView?.label ?? forecast?.actionName ?? null}
          avisos={avisosVis}
        />
      </div>
      <aside className="combate-izq">
        <PanelUnidad
          state={state}
          catalog={catalog}
          unitId={panelUnit}
          esActiva={inspected === null}
          ladoArriba={ladoArriba}
          onFicha={openSheet}
        />
      </aside>
      <div className="columna-tablero combate-centro">
        {/* DEC-084: la botonera (acciones y coste en UT) va encima del tablero. */}
        <div className="combate-botonera" data-testid="combate-botonera">
          <ActionPanel
            state={state}
            catalog={catalog}
            myTurn={myTurn}
            busy={!boardIdle}
            selection={selection}
            onSelect={(s) => {
              setSelection(s);
              setTouchArmed(null);
              setCursor(null);
            }}
            onIntro={onIntro}
            onSend={send}
            sent={sent}
            confirmed={conn.confirmed}
            draft={draft !== null}
            onUndo={() => conn.undo()}
            autoplay={autoplay}
            onAutoplay={setAutoplay}
            onAiStep={playAiStep}
            onPreview={setPreviewAction}
            threatOn={showThreat}
            threatCells={threat ? threat.now.length + threat.afterMove.length : 0}
            onThreat={() => setShowThreat((v) => !v)}
          />
          <CostBar view={costView} />
        </div>
        <Notifications lines={log} />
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
        <div className="combate-escena">
          <BoardView
            connection={conn}
            highlights={highlights}
            hoverUnit={hoverUnit}
            threat={threat}
            animSpeed={options.animSpeed}
            vista={options.vista}
            onCellClick={onCellClick}
            onCellHover={setHoverCell}
            onIdleChange={setBoardIdle}
            guideCells={guideCells}
            avisos={avisosVis}
            cursor={cursor}
            {...(frameColor !== undefined ? { frameColor } : {})}
          />
        </div>
      </div>
      <aside className="combate-der">
        {guide}
        {/* DEC-053: el pronóstico se superpone (no desplaza los paneles de abajo); DEC-077: alto fijo
            con el estado vacío, para que la leyenda no se mueva. */}
        <div className="pronostico-capa combate-pronostico" data-testid="pronostico-capa">
          {forecast || targeting ? (
            <ForecastPanel
              forecast={forecast}
              hint={
                highlights.target.length === 0
                  ? "No hay ningún objetivo al alcance."
                  : "Pasa el ratón por una casilla objetivo (o tócala una vez) para ver el pronóstico."
              }
            />
          ) : (
            <ForecastPanel forecast={null} hint="" inicial />
          )}
        </div>
        <LeyendaTablero peligro={showThreat} />
        {extraPanel}
      </aside>
      {/* DEC-084: registro de combate bajo el tablero, a todo el ancho. */}
      <div className="combate-log">
        <CombatLog lines={log} ladoPropio={ladoArriba} />
      </div>
      <Popup
        titulo="Ficha completa"
        abierto={fichaAbierta !== null}
        onCerrar={() => setFichaAbierta(null)}
        ancho={460}
      >
        {fichaAbierta !== null && (
          <UnitSheetPanel
            state={state}
            catalog={catalog}
            unitId={fichaAbierta}
            pinned={fichaAbierta !== activeId}
            onClear={() => {
              // «ver la activa»: la ficha pasa a la unidad activa sin cerrar el popup.
              setInspected(null);
              setFichaAbierta(activeId);
            }}
          />
        )}
      </Popup>
      {state.status === "ended" && boardIdle && (
        <EndScreen
          winner={state.winner}
          controlledSides={connection.controlledSides}
          time={state.time}
          reason={state.endReason}
          vsAi={vsAi ?? options.modo !== "online"}
          onExit={onExit}
          {...(exitLabel !== undefined ? { exitLabel } : {})}
          report={battleReport(connection.eventLog?.() ?? connection.history?.() ?? [], state)}
        >
          {options.modo === "reto" && <RetoResultado dia={options.dia} state={state} />}
        </EndScreen>
      )}
    </div>
  );
}

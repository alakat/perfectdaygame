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
 * EXP-CARTUCHO (DEC-086, regla 5; sustituye en la rama experimental la disposición de DEC-084, misma información):
 * el tablero isométrico ocupa casi toda la pantalla (cámara con zoom y arrastre); a su derecha, la iniciativa en
 * columna vertical (+0 a +30, con la sombra de la línea de tiempo predictiva); encima, ventanas flotantes: chip
 * superior (cabecera del modo y turno), conmutadores, ventana pequeña de la unidad señalada, registro discreto (la
 * última línea; se despliega), leyenda plegable; junto a la unidad activa, el menú contextual de acciones (icono,
 * nombre y coste en UT; apagadas con su motivo) y, sobre el objetivo, el pronóstico en bocadillo; los apoyos que
 * cubren a la unidad activa, como línea verde (turquesa si es defensivo).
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
import { Icono } from "./base/Icono"; // EXP-CARTUCHO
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
import type { VistaCamara } from "./BoardView"; // EXP-CARTUCHO
import { apoyosRecibidos } from "../game/apoyos"; // EXP-CARTUCHO: línea verde de apoyo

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
  const forecastCell = useMemo<Cell | null>(() => {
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
    return cell ?? null;
  }, [myTurn, boardIdle, hoverCell, touchArmed, highlights, selection]);
  const forecast = useMemo<Forecast | null>(() => {
    const cell = forecastCell;
    if (!cell) return null;
    const intent = intentForClick(state, catalog, selection, cell);
    if (intent?.type === "Attack")
      return combatForecast(state, catalog, { kind: "arma", actionId: intent.actionId }, cell);
    if (intent?.type === "Cast")
      return combatForecast(state, catalog, { kind: "hechizo", spellId: intent.spellId }, cell);
    return null;
  }, [forecastCell, selection, state, catalog]);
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
  // EXP-CARTUCHO: también la unidad bajo el puntero (la ventana pequeña es «la unidad señalada»).
  const unidadBajoPuntero = hoverCell ? (unitAt(state, hoverCell)?.id ?? null) : null;
  const panelUnit = inspected ?? unidadBajoPuntero ?? activeId;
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

  // EXP-CARTUCHO: la partida ocupa el alto de la ventana que queda bajo lo que haya encima (la cabecera de la
  // senda): se mide su borde de arriba y se guarda en `--cc-arriba`; al empezar, la página vuelve arriba.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const medir = () => {
      const arriba = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
      el.style.setProperty("--cc-arriba", `${arriba}px`);
    };
    medir();
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [connection]);
  // EXP-CARTUCHO: registro discreto (la última línea; se despliega) y leyenda plegable.
  const [registroAbierto, setRegistroAbierto] = useState(false);
  // Abierta de entrada si hay sitio (ventanas altas); si no, plegada (se abre sola con la zona de peligro).
  const [leyendaAbierta, setLeyendaAbierta] = useState(
    () => typeof window === "undefined" || window.innerHeight >= 860,
  );
  const apoyosActiva = useMemo(
    () => (activeId ? apoyosRecibidos(state, catalog, activeId) : []),
    [state, catalog, activeId],
  );

  const turnText = !active
    ? "—"
    : myTurn
      ? connection.controlledSides.length > 1
        ? `Turno del bando ${active.side}`
        : "Tu turno"
      : options.modo === "online"
        ? "Turno del rival"
        : "Turno de la IA";

  // EXP-CARTUCHO: menú contextual junto a la unidad activa, bocadillo del pronóstico sobre el objetivo y línea
  // verde de los apoyos que cubren a la activa; todo en coordenadas del escenario que da la cámara del tablero.
  const superposicion = (v: VistaCamara) => {
    const posActiva = active?.alive ? active.pos : null;
    const p = posActiva ? v.aPantalla(posActiva) : null;
    // El menú va junto a la activa (a su derecha o izquierda, bajando desde su cabeza o subiendo hasta sus
    // pies) en la posición que tape menos unidades y casillas resaltadas y no se salga del escenario.
    const ANCHO_MENU = 232;
    const ALTO_MENU = 330;
    // Lo que el menú no debería tapar: casillas resaltadas (lo próximo que se pulsa, pesan más) y unidades.
    const puntos = p
      ? [
          ...Object.values(state.units)
            .filter((u) => u.alive && u.id !== activeId)
            .map((u) => ({ ...v.aPantalla(u.pos), w: 1 })),
          ...[...highlights.move, ...highlights.target].map((c) => ({ ...v.aPantalla(c), w: 3 })),
        ]
      : [];
    // Ventanas fijas del escenario (aproximadas): chip, unidad, columna de abajo a la derecha y registro.
    const hud = [
      { x0: 0, y0: 0, x1: Math.min(v.ancho * 0.6, 560), y1: 60 },
      { x0: 0, y0: v.alto - 400, x1: 270, y1: v.alto },
      { x0: v.ancho - 330, y0: v.alto - 330, x1: v.ancho, y1: v.alto },
      { x0: 0, y0: v.alto - 44, x1: v.ancho, y1: v.alto },
    ];
    const coste = (x0: number, y0: number) => {
      const x1 = x0 + ANCHO_MENU;
      const y1 = y0 + ALTO_MENU;
      const fuera = x0 < 0 || x1 > v.ancho || y0 < 0 || y1 > v.alto ? 1000 : 0;
      const tapa = puntos
        .filter((q) => q.x > x0 - 24 && q.x < x1 + 24 && q.y > y0 - 12 && q.y < y1 + v.altoFigura)
        .reduce((n, q) => n + q.w, 0);
      const solape = hud.reduce(
        (n, r) =>
          n +
          (Math.max(0, Math.min(x1, r.x1) - Math.max(x0, r.x0)) *
            Math.max(0, Math.min(y1, r.y1) - Math.max(y0, r.y0))) /
            (ANCHO_MENU * ALTO_MENU),
        0,
      );
      return fuera + tapa + solape * 6;
    };
    const sitio = (() => {
      // Sin unidad activa (partida terminada), el menú sigue (apagado) arriba en el centro.
      if (!p) return { x: v.ancho / 2 - ANCHO_MENU / 2, y: 60, izquierda: false };
      const ys = [
        p.y - v.altoFigura - 8,
        p.y + 16 - ALTO_MENU,
        p.y - ALTO_MENU / 2,
        p.y + 24,
        p.y - v.altoFigura - ALTO_MENU - 8,
      ];
      const cands = [1.3, 2.4].flatMap((k) =>
        ys.flatMap((y) => {
          const dx = v.medioAncho * k;
          const y0 = Math.min(Math.max(8, y), Math.max(8, v.alto - ALTO_MENU - 8));
          return [
            { x: p.x + dx, y: y0, izquierda: false, c: coste(p.x + dx, y0) + k * 0.2 },
            {
              x: p.x - dx,
              y: y0,
              izquierda: true,
              c: coste(p.x - dx - ANCHO_MENU, y0) + k * 0.2 + 0.1,
            },
          ];
        }),
      );
      return cands.reduce((m, c) => (c.c < m.c ? c : m));
    })();
    const izquierda = sitio.izquierda;
    const objetivo = forecast && forecastCell ? v.aPantalla(forecastCell) : null;
    const bocadilloAbajo = objetivo ? objetivo.y - v.altoFigura < 230 : false;
    return (
      <>
        {apoyosActiva.length > 0 && p && (
          <svg className="cc-apoyos" aria-hidden="true" width={v.ancho} height={v.alto}>
            {apoyosActiva.map((a) => {
              const prov = state.units[a.providerId];
              if (!prov?.alive) return null;
              const q = v.aPantalla(prov.pos);
              const dy = v.altoFigura * 0.35;
              return (
                <line
                  key={`${a.providerId}-${a.supportId}`}
                  className={`cc-apoyo-linea cc-apoyo-linea--${a.orden}`}
                  data-testid="cc-apoyo-linea"
                  data-de={a.providerId}
                  data-a={activeId ?? ""}
                  x1={q.x}
                  y1={q.y - dy}
                  x2={p.x}
                  y2={p.y - dy}
                />
              );
            })}
          </svg>
        )}
        {
          <div
            className={`cc-menu${izquierda ? " cc-menu--izq" : ""}${myTurn ? "" : " cc-menu--espera"}`}
            data-testid="combate-botonera"
            style={{ left: sitio.x, top: sitio.y }}
          >
            <ActionPanel
              partes="acciones"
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
            />
            <CostBar view={costView} />
          </div>
        }
        {forecast && objetivo && (
          <div
            className={`cc-bocadillo${bocadilloAbajo ? " cc-bocadillo--abajo" : ""}`}
            data-testid="cc-bocadillo"
            style={{
              left: Math.min(Math.max(150, objetivo.x), v.ancho - 150),
              top: bocadilloAbajo ? objetivo.y + 14 : objetivo.y - v.altoFigura - 10,
            }}
          >
            {(() => {
              const t = forecast.targets[0];
              return t ? (
                <p className="cc-bocadillo-resumen" aria-hidden="true">
                  <Icono id={t.heal ? "ui.senda.curar" : "ui.combate.espada"} size={18} />
                  {Math.round(t.expected)} · {Math.round(t.hitChance * 100)} %
                </p>
              ) : null;
            })()}
            <ForecastPanel forecast={forecast} hint="" />
          </div>
        )}
      </>
    );
  };

  return (
    <div
      className="partida combate cartucho"
      data-testid="partida"
      data-modo={options.modo}
      data-semilla={options.seed}
      ref={raiz}
    >
      <div className="cc-cuerpo">
        <div className="cc-escena c-escenario">
          <div className="combate-escena columna-tablero">
            <BoardView
              connection={conn}
              highlights={highlights}
              hoverUnit={hoverUnit}
              threat={threat}
              animSpeed={options.animSpeed}
              vista={options.vista}
              {...(options.region ? { region: options.region } : {})}
              onCellClick={onCellClick}
              onCellHover={setHoverCell}
              onIdleChange={setBoardIdle}
              guideCells={guideCells}
              avisos={avisosVis}
              cursor={cursor}
              foco={active?.alive ? active.pos : null}
              superposicion={superposicion}
              {...(frameColor !== undefined ? { frameColor } : {})}
            />
          </div>
          {/* Chip superior: cabecera del modo (La Senda: día con barra de tramos, provisiones, sello…) y turno. */}
          <div className="combate-cabeza cc-chip c-ventana c-ventana--oscura">
            {header}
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
          {/* Ventana pequeña de la unidad señalada (o la activa), en la esquina inferior izquierda. */}
          <aside className="combate-izq cc-unidad">
            <PanelUnidad
              state={state}
              catalog={catalog}
              unitId={panelUnit}
              esActiva={panelUnit === activeId}
              ladoArriba={ladoArriba}
              onFicha={openSheet}
            />
          </aside>
          {/* Registro discreto: la última línea a la vista; se despliega con su botón. */}
          <div
            className={`combate-log cc-registro${registroAbierto ? " cc-registro--abierto" : ""}`}
          >
            <button
              type="button"
              className="cc-registro-boton"
              data-testid="cc-registro-desplegar"
              aria-expanded={registroAbierto}
              onClick={() => setRegistroAbierto((v) => !v)}
            >
              <Icono id="ui.combate.espada" size={16} />
              <span className="pd-sr">
                {registroAbierto
                  ? "Plegar el registro de combate"
                  : "Desplegar el registro de combate"}
              </span>
            </button>
            <CombatLog lines={log} ladoPropio={ladoArriba} />
          </div>
          <aside className="combate-der cc-der">
            {guide}
            {forecast === null && (
              <div className="pronostico-capa combate-pronostico" data-testid="pronostico-capa">
                {targeting ? (
                  <ForecastPanel
                    forecast={null}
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
            )}
            <div
              className={`cc-leyenda${leyendaAbierta || showThreat ? " cc-leyenda--abierta" : ""}`}
            >
              <button
                type="button"
                className="cc-leyenda-boton"
                data-testid="cc-leyenda-tablero"
                aria-expanded={leyendaAbierta || showThreat}
                onClick={() => setLeyendaAbierta((v) => !v)}
              >
                Leyenda del tablero
              </button>
              {(leyendaAbierta || showThreat) && <LeyendaTablero peligro={showThreat} />}
            </div>
            {extraPanel}
          </aside>
        </div>
        {/* Iniciativa en columna vertical a la derecha (+0 a +30), con la sombra de la acción elegida. */}
        {/* Columna derecha: conmutadores arriba (nunca tapan el tablero) e iniciativa en vertical debajo. */}
        <div className="cc-columna c-ventana">
          <div className="cc-herramientas">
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
            <ActionPanel
              partes="conmutadores"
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
              threatOn={showThreat}
              threatCells={threat ? threat.now.length + threat.afterMove.length : 0}
              onThreat={() => setShowThreat((v) => !v)}
            />
          </div>
          <div className="combate-tl cc-iniciativa">
            <Timeline
              vertical
              state={state}
              catalog={catalog}
              ladoArriba={ladoArriba}
              onHover={setHoverUnit}
              ghost={ghost}
              ghostLabel={costView?.label ?? forecast?.actionName ?? null}
              avisos={avisosVis}
            />
          </div>
        </div>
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

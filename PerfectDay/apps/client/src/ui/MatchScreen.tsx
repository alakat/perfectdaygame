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
 * columna vertical (+0 a +30, con la sombra de la línea de tiempo predictiva) bajo el botón «Ajustes»; encima,
 * ventanas flotantes: chip superior (cabecera del modo y turno), registro discreto (la última línea; se despliega),
 * leyenda plegable; sobre el objetivo, el pronóstico en bocadillo; los apoyos que cubren a la unidad activa, como
 * línea verde (turquesa si es defensivo).
 * EXP-CARTUCHO (petición de Miki 2026-12-03, propuesta de decisión que modifica DEC-086 regla 5): el menú de
 * acciones (icono, nombre y coste en UT; apagadas con su motivo) ya no flota junto a la unidad activa (con zoom se
 * salía de la vista): va FIJO en la columna izquierda, justo encima de la ventana de la unidad señalada, sin
 * depender de la cámara. Los conmutadores (sonido, deshacer movimiento, zona de peligro, jugada de la IA, IA juega
 * por mí y la leyenda de iconos) pasan al menú «Ajustes» (popup); la tecla P sigue sin abrirlo.
 * D-6: al apuntar a un objetivo, su barra de vida (en el tablero y en la ventana de la unidad) enseña el tramo de daño
 * seguro, el posible y la marca letal; la de tu unidad, el contraataque. D-8: el bocadillo es una cifra y una frase
 * (el desglose completo, con la tecla D o su botón) y cada arma del menú enseña su daño contra la unidad señalada.
 * Todo sale de `previewStrike` del núcleo (DEC-095); `fuentes` aporta los orígenes de La Senda.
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
import { unitAt, type Cell, type Intent, type PreviewSources } from "@perfectday/rules-core";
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
import { MarcaLetal, PanelUnidad, TramosPrevistos } from "./combate/PanelUnidad"; // DEC-077, D-6
import { barrasPrevistas, cifraRecortada, ICONO_DANO, objetivosCriticos } from "../game/prevision"; // D-6, D-8, DEC-096
import { Bocadillo } from "./combate/Bocadillo"; // D-8
import { EstadosUnidad } from "./combate/EstadosUnidad"; // P-09
import { MAX_ICONOS_TABLERO, unidadesConEstados } from "../game/estados"; // P-09
import { LeyendaTablero } from "./combate/LeyendaTablero"; // DEC-077
import { abrirFicha } from "./combate/ficha"; // DEC-077
import { preparacionFantasma, type FantasmaEntrada } from "../game/timeline"; // DEC-077
import { avisosVisibles } from "./combate/avisos"; // DEC-077
import { atajoLibre, FLECHAS } from "./combate/atajos"; // DEC-077 (U3-01)
import { BotonLeyenda, Leyenda, useLeyenda } from "./base/Leyenda"; // DEC-078
import type { VistaCamara } from "./BoardView"; // EXP-CARTUCHO
import { apoyosRecibidos } from "../game/apoyos"; // EXP-CARTUCHO: línea verde de apoyo
import { ayudasActivas, type Side } from "@perfectday/content"; // D-5 (DEC-098): interruptor de la intención
import type { Evaluator } from "@perfectday/ai";
import { intencionesVista, marcasDeRivales } from "../game/intenciones"; // D-5, DEC-098
import { parteDelRival, RecolectorParte, type ParteRival } from "../game/parteRival"; // A-01, DEC-099
import {
  avanzarMostrado,
  eventoDe,
  mostradoInicial,
  type Mostrado,
  type PasoMostrado,
} from "../game/reproduccion"; // A-02, DEC-099
import { peligroEn, toquePeligro } from "../game/peligro"; // A-09, DEC-100, DEC-120
import { ParteTurnoRival } from "./combate/ParteTurnoRival"; // A-01, DEC-099
import {
  describirTerreno,
  nombreBando,
  terrenosDelMapa,
  textoRechazo,
} from "../game/textosCombate"; // Ola 6: A-12, A-14

declare global {
  interface Window {
    /** DEC-077 (U2-01): gancho de E2E; equivale a pasar `avisos` a la pantalla (null = los de las propiedades). */
    __pdAvisos?: (avisos: Readonly<Record<string, string>> | null) => void;
    /**
     * A-02 (DEC-099): gancho de E2E; lo que enseña la pantalla (el estado ya mostrado por el tablero) frente a lo que
     * ya ha llegado de la conexión: lotes, UT y PV por unidad.
     */
    __pdReproduccion?: () => {
      readonly mostrado: {
        readonly lotes: number;
        readonly ut: number;
        readonly pv: Readonly<Record<string, number>>;
      };
      readonly real: {
        readonly lotes: number;
        readonly ut: number;
        readonly pv: Readonly<Record<string, number>>;
      };
    };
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
  /**
   * D-8 (DEC-095): orígenes que el núcleo no conoce (La Senda: rango, reliquias, luz, enseñanzas…) para el desglose
   * de la previsión. Solo son etiquetas: no cambian ninguna cifra.
   */
  readonly fuentes?: PreviewSources;
  /** DEC-120: se llama una vez cuando la pantalla enseña el final (partida terminada y el tablero quieto). */
  readonly onFinMostrado?: () => void;
  /**
   * A-15 (ola 6): La Senda. Ids de la partida de las unidades propias que ya cuentan como participantes (lo da el
   * núcleo con `battleParticipants`) y la regla de qué cuenta como participar. Sin él, no se marca nada.
   */
  readonly participacion?: { readonly ids: readonly string[]; readonly regla: string };
}

/**
 * U3-01: leyenda de iconos con la tecla H (componente del carril A). En La Senda ya la pone su cabecera fija; aquí
 * se monta solo en los demás modos para no abrir dos leyendas. EXP-CARTUCHO: su botón «?» vive en el menú
 * «Ajustes»; la leyenda queda montada fuera del menú (la H funciona sin abrirlo) y el botón la pide con `pedida`.
 */
function LeyendaCombate({ pedida }: { readonly pedida: number }) {
  const leyenda = useLeyenda();
  const { abrir } = leyenda;
  useEffect(() => {
    if (pedida > 0) abrir();
  }, [pedida, abrir]);
  return <Leyenda abierta={leyenda.abierta} onCerrar={leyenda.cerrar} />;
}

/**
 * DEC-121: ventanas fijas que tapan el escenario; la cámara encuadra y sigue a la unidad activa en la zona que dejan
 * libre (BoardView, `ventanas`).
 */
const VENTANAS_FIJAS = {
  arriba: ".cc-chip",
  izquierda: ".cc-izquierda",
  abajo: ".cc-registro",
  derecha: ".cc-der",
} as const;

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
  fuentes,
  onFinMostrado,
  participacion,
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
  const {
    log: registroReal,
    rejection,
    dismissRejection,
    version: lotesReales,
    state: estadoReal,
  } = useMatch(conn);
  const draft = conn.pending;
  const catalog = connection.catalog;
  // A-02 (DEC-099, propuesta): reproducción sincronizada. La pantalla enseña el estado que el TABLERO ya ha
  // mostrado (cada evento al terminar su animación; al acabar el lote, su estado tal cual), no el que acaba de llegar
  // de la conexión: paneles, barras de vida, línea de tiempo y registro avanzan con el golpe que se ve.
  const mostradoRef = useRef<{ conn: DraftConnection; m: Mostrado } | null>(null);
  if (mostradoRef.current?.conn !== conn)
    mostradoRef.current = { conn, m: mostradoInicial(conn.getState()) };
  const [, setPasosMostrados] = useState(0);
  // A-01 (DEC-099, propuesta): parte del turno rival, generado de los eventos según se muestran.
  const recolector = useMemo(() => new RecolectorParte(conn.controlledSides), [conn]);
  const [parte, setParte] = useState<ParteRival | null>(null);
  const onShown = useCallback(
    (paso: PasoMostrado) => {
      const r = mostradoRef.current;
      if (!r || r.conn !== conn) return;
      const antes = r.m.estado;
      r.m = avanzarMostrado(r.m, paso);
      const ev = eventoDe(paso);
      if (ev) {
        const lote = recolector.push(ev, antes);
        if (lote) setParte(parteDelRival(lote, r.m.estado, conn.catalog, conn.controlledSides));
      } else if ("instantanea" in paso && paso.instantanea) recolector.reiniciar();
      setPasosMostrados((n) => n + 1);
    },
    [conn, recolector],
  );
  const mostrado = mostradoRef.current.m;
  const state = mostrado.estado;
  const realRef = useRef({ lotes: lotesReales, estado: estadoReal });
  realRef.current = { lotes: lotesReales, estado: estadoReal };
  useEffect(() => {
    const pv = (s: typeof state) =>
      Object.fromEntries(Object.values(s.units).map((u) => [u.id, u.maxPv - u.damage]));
    window.__pdReproduccion = () => {
      const m = mostradoRef.current?.m ?? mostrado;
      const r = realRef.current;
      return {
        mostrado: { lotes: m.lotes, ut: m.estado.time, pv: pv(m.estado) },
        real: { lotes: r.lotes, ut: r.estado.time, pv: pv(r.estado) },
      };
    };
    return () => {
      delete window.__pdReproduccion;
    };
  });
  const [selection, setSelection] = useState<Selection>(NINGUNA);
  const [hoverUnit, setHoverUnit] = useState<string | null>(null);
  const [boardIdle, setBoardIdle] = useState(true);
  // A-02: el registro enseña las líneas de los lotes que el tablero ya ha mostrado (con el tablero quieto, todas).
  const log = useMemo(
    () =>
      boardIdle
        ? registroReal
        : registroReal.filter((l) => l.lote === undefined || l.lote <= mostrado.lotes),
    [boardIdle, registroReal, mostrado.lotes],
  );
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
  // DEC-120: en táctil, la casilla cuyo detalle de la zona de peligro se enseña tras tocarla (no hay «señalar»).
  const [peligroTocado, setPeligroTocado] = useState<Cell | null>(null);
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

  // D-5 (DEC-098, propuesta): intención de cada rival de la IA (no contra personas: en línea no se calcula). Con el
  // tablero quieto y en tu turno, que es cuando sirve para decidir; se recalcula con cada cambio del estado.
  const ayudas = useMemo(() => ayudasActivas(), []);
  const iaPorBando = useMemo(() => {
    const out: Partial<Record<Side, readonly Evaluator[]>> = {};
    if (options.modo === "online" || connection instanceof RemoteConnection) return out;
    for (const side of ["A", "B"] as const) {
      if (controlled.includes(side)) continue;
      const ev = conn.iaDe(side);
      if (ev) out[side] = ev;
    }
    return out;
  }, [conn, connection, controlled, options.modo]);
  const intenciones = useMemo(
    () =>
      ayudas.intencionRival && myTurn && boardIdle && Object.keys(iaPorBando).length > 0
        ? intencionesVista(state, catalog, iaPorBando)
        : [],
    [ayudas, myTurn, boardIdle, iaPorBando, state, catalog],
  );
  const intencionPorUnidad = useMemo(
    () => new Map(intenciones.map((i) => [i.unitId, i])),
    [intenciones],
  );
  const marcasIntencion = useMemo(() => marcasDeRivales(state, intenciones), [state, intenciones]);
  // P-14: la fila del rival en la cola dice lo mismo que su pastilla del tablero.
  const marcaPorRival = useMemo(
    () => new Map(marcasIntencion.map((x) => [x.unitId, x])),
    [marcasIntencion],
  );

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
      return combatForecast(
        state,
        catalog,
        { kind: "arma", actionId: intent.actionId },
        cell,
        undefined,
        fuentes,
      );
    if (intent?.type === "Cast")
      return combatForecast(
        state,
        catalog,
        { kind: "hechizo", spellId: intent.spellId },
        cell,
        undefined,
        fuentes,
      );
    return null;
  }, [forecastCell, selection, state, catalog, fuentes]);
  // A-09 (DEC-100, propuesta): con la zona de peligro encendida, la casilla señalada (o la del cursor) dice quién la
  // amenaza, cuándo actúa y cuánto le quitaría a tu unidad (la que la ocupa o, si está vacía, la activa si fuera
  // allí). Lo calcula el núcleo (threatsWithDamage). Con un arma o un hechizo elegidos manda el pronóstico.
  const ladoPropio: Side = controlled.length === 1 ? (controlled[0] ?? "A") : (active?.side ?? "A");
  if (!showThreat && peligroTocado) setPeligroTocado(null); // DEC-120: al apagar la zona se olvida el toque
  const celdaPeligro =
    showThreat && boardIdle && !targeting && !forecast
      ? (hoverCell ?? peligroTocado ?? cursor)
      : null;
  const peligro = useMemo(() => {
    if (!celdaPeligro) return null;
    const candidata = myTurn && active?.alive ? active.id : null;
    const p = peligroEn(state, catalog, celdaPeligro, ladoPropio, candidata);
    return p.filas.length > 0 ? p : null;
  }, [celdaPeligro, state, catalog, ladoPropio, myTurn, active]);
  // A-12 (ola 6): qué hace el terreno de la casilla señalada. Se enseña solo en una casilla vacía de un terreno distinto
  // del predominante del mapa (árbol, roca…), sin pronóstico ni detalle de peligro (que ya lo lleva); la leyenda del
  // tablero lista todos los del mapa. Los textos salen del catálogo (textosCombate.ts).
  const predominante = useMemo(() => {
    const n = new Map<string, number>();
    for (const t of state.map.terrain.flat()) n.set(t, (n.get(t) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [state.map]);
  const terrenosLeyenda = useMemo(() => terrenosDelMapa(catalog, state.map), [catalog, state.map]);
  const celdaTerreno = boardIdle && !forecast && !peligro ? (hoverCell ?? cursor) : null;
  const terrenoSenalado = useMemo(() => {
    if (!celdaTerreno || unitAt(state, celdaTerreno)) return null;
    const tid = state.map.terrain[celdaTerreno[1]]?.[celdaTerreno[0]];
    if (tid === undefined || tid === predominante) return null;
    const t = describirTerreno(catalog, tid);
    return t ? { celda: celdaTerreno, t } : null;
  }, [celdaTerreno, state, catalog, predominante]);
  const terrenoPeligro = useMemo(() => {
    if (!peligro) return null;
    const tid = state.map.terrain[peligro.celda[1]]?.[peligro.celda[0]];
    return tid === undefined ? null : describirTerreno(catalog, tid);
  }, [peligro, state.map, catalog]);
  // D-6: barras de vida con el golpe previsto: el objetivo, el resto de afectados y, con contraataque, tu unidad.
  const barrasPrev = useMemo(
    () => (forecast ? barrasPrevistas(forecast.prevision) : []),
    [forecast],
  );
  const nombres = useMemo(
    () => Object.fromEntries(Object.values(state.units).map((u) => [u.id, u.name])),
    [state],
  );
  // DEC-096 (D-2): con un arma o un hechizo elegidos, qué objetivos recibirían un golpe crítico (lo dice el núcleo).
  const criticos = useMemo(() => {
    if (!myTurn || !boardIdle || !state.active) return [];
    const actionId =
      selection.kind === "arma"
        ? selection.actionId
        : selection.kind === "hechizo"
          ? selection.spellId
          : null;
    if (!actionId) return [];
    return objetivosCriticos(
      state,
      catalog,
      state.active.unitId,
      actionId,
      highlights.target,
      fuentes,
    );
  }, [myTurn, boardIdle, state, catalog, selection, highlights, fuentes]);
  // D-8: el desglose completo del golpe es opcional: tecla D o su botón (se recuerda mientras dura la partida).
  const [verDetalle, setVerDetalle] = useState(false);
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.key !== "d" && ev.key !== "D") || !atajoLibre(ev)) return;
      ev.preventDefault();
      setVerDetalle((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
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
  // P-09: estados activos de cada unidad viva, para sus iconos junto a la mini en el tablero.
  const estadosTablero = useMemo(() => unidadesConEstados(state, catalog), [state, catalog]);
  // DEC-077 (U1-06): el panel de unidad enseña la señalada en el tablero o, si no, la activa.
  // EXP-CARTUCHO: también la unidad bajo el puntero (la ventana pequeña es «la unidad señalada»).
  const unidadBajoPuntero = hoverCell ? (unitAt(state, hoverCell)?.id ?? null) : null;
  const panelUnit = inspected ?? unidadBajoPuntero ?? activeId;
  // D-8: unidad señalada contra la que el menú de acciones da el daño de cada arma (sin ella, el de referencia).
  const objetivoMenu = forecast?.targets[0]?.unitId ?? unidadBajoPuntero ?? inspected ?? null;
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
      setParte(null); // A-01: al actuar, el parte del turno rival ya está leído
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
        // DEC-120: en táctil con la zona de peligro encendida, el primer toque enseña el detalle de la casilla (en
        // un destino de «Mover», el segundo mueve); un segundo toque en una casilla sin acción lo cierra.
        if (pointerType === "touch") {
          const t = toquePeligro(showThreat, peligroTocado, cell, intent);
          if (t !== "seguir") {
            setPeligroTocado(t === "ver" ? cell : null);
            if (there && t === "ver") setInspected(there.id);
            return;
          }
        }
        setPeligroTocado(null);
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
    [myTurn, active, state, catalog, selection, send, touchArmed, showThreat, peligroTocado],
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
  // DEC-086 (modificada): la columna izquierda fija (menú de acciones y unidad) empieza bajo el chip superior,
  // cuyo alto cambia con la cabecera del modo: se mide y se guarda en `--cc-chip`.
  const chip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = chip.current;
    const r = raiz.current;
    if (!el || !r || typeof ResizeObserver === "undefined") return;
    const medir = () => r.style.setProperty("--cc-chip", `${Math.ceil(el.offsetHeight)}px`);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  // EXP-CARTUCHO: registro discreto (la última línea; se despliega) y leyenda plegable.
  const [registroAbierto, setRegistroAbierto] = useState(false);
  // Abierta de entrada si hay sitio (ventanas altas); si no, plegada (se abre sola con la zona de peligro).
  const [leyendaAbierta, setLeyendaAbierta] = useState(
    () => typeof window === "undefined" || window.innerHeight >= 860,
  );
  // EXP-CARTUCHO: menú «Ajustes» de la partida (popup) y petición de la leyenda desde su botón «?».
  const [ajustesAbierto, setAjustesAbierto] = useState(false);
  const [leyendaPedida, setLeyendaPedida] = useState(0);
  const apoyosActiva = useMemo(
    () => (activeId ? apoyosRecibidos(state, catalog, activeId) : []),
    [state, catalog, activeId],
  );

  // DEC-120: avisa (una vez por partida) cuando la pantalla ya enseña el final: la cabecera de La Senda espera a esto.
  const finVisto = state.status === "ended" && boardIdle;
  useEffect(() => {
    if (finVisto) onFinMostrado?.();
  }, [finVisto, onFinMostrado]);

  const turnText = !active
    ? "—"
    : myTurn
      ? connection.controlledSides.length > 1
        ? `Turno del ${nombreBando(active.side)}` // A-14 (ola 6)
        : "Tu turno"
      : options.modo === "online"
        ? "Turno del rival"
        : "Turno de la IA";

  // EXP-CARTUCHO: bocadillo del pronóstico sobre el objetivo y línea verde de los apoyos que cubren a la activa;
  // en coordenadas del escenario que da la cámara del tablero (el menú de acciones ya no: va fijo a la izquierda).
  const superposicion = (v: VistaCamara) => {
    const posActiva = active?.alive ? active.pos : null;
    const p = posActiva ? v.aPantalla(posActiva) : null;
    const objetivo = forecast && forecastCell ? v.aPantalla(forecastCell) : null;
    const idObjetivo = forecast?.targets[0]?.unitId;
    const barraObjetivo = idObjetivo ? v.barra(idObjetivo) : null;
    // D-8: caja de la unidad señalada (figura, barra de vida con la previsión y su marca letal), que el bocadillo
    // no debe tapar.
    const cajaObjetivo = objetivo
      ? {
          x: objetivo.x - Math.max(44, v.medioAncho * 0.8),
          y: objetivo.y - v.altoFigura,
          w: Math.max(44, v.medioAncho * 0.8) * 2 + 34,
          h: v.altoFigura + Math.max(34, (barraObjetivo?.y ?? objetivo.y) - objetivo.y + 30),
        }
      : null;
    return (
      <>
        {/* P-09: iconos de estado junto a la mini (3 como máximo y «+N»), a tamaño fijo con cualquier zoom; con el
            tablero quieto, para que no se queden atrás mientras se anima un movimiento. */}
        {boardIdle && estadosTablero.length > 0 && (
          <div className="cc-estados-capa" data-testid="cc-estados-capa">
            {estadosTablero.map(({ unitId, estados }) => {
              const u = state.units[unitId];
              if (!u) return null;
              const q = v.aPantalla(u.pos);
              return (
                <div
                  key={unitId}
                  className="cc-estados"
                  data-testid="cc-estados"
                  data-unidad={unitId}
                  style={{
                    left: Math.round(q.x + Math.max(12, v.medioAncho * 0.3)),
                    top: Math.round(q.y - v.altoFigura * 0.78),
                  }}
                >
                  <EstadosUnidad
                    unitId={unitId}
                    estados={estados}
                    max={MAX_ICONOS_TABLERO}
                    size={22} // P-17: 18 px se perdían junto al sprite
                    // El popup se abre hacia el centro del escenario (la cámara recorta lo que asoma).
                    lado={q.x > v.ancho / 2 ? "izquierda" : "derecha"}
                  />
                </div>
              );
            })}
          </div>
        )}
        {/* DEC-096 (D-2): marca discreta sobre cada objetivo que recibiría un golpe crítico con el arma elegida; el
            porqué va en su `title` y, al señalarlo, en la frase del bocadillo. */}
        {criticos.length > 0 && (
          <div className="cc-critico-capa" data-testid="cc-critico-capa">
            {criticos.map((c) => {
              const q = v.aPantalla(c.cell);
              return (
                <span
                  key={c.unitId}
                  className="cc-critico"
                  data-testid="cc-critico"
                  data-unidad={c.unitId}
                  data-causa={c.causa}
                  title={c.texto}
                  role="img"
                  aria-label={c.texto}
                  style={{
                    left: Math.round(q.x - Math.max(12, v.medioAncho * 0.3)),
                    top: Math.round(q.y - v.altoFigura * 0.78),
                  }}
                >
                  <Icono id="ui.tiempo.impacto" size={11} /> crít.
                </span>
              );
            })}
          </div>
        )}
        {/* D-5 (DEC-098): sobre cada rival de la IA que va a golpear, a quién irá y cuánto le quitará («→ Asesino −6»,
            calavera si lo derriba); la unidad atacada no lleva marca (Miki: parecía un estado). La frase completa, al
            pasar el ratón. La capa no recibe el ratón; la pastilla sí, por debajo de las ventanas fijas, y un clic en
            ella es un clic en la casilla que tapa. */}
        {marcasIntencion.length > 0 && (
          <div className="cc-intencion-capa" data-testid="cc-intencion-capa">
            {marcasIntencion.map((m) => {
              const q = v.aPantalla(m.celda);
              return (
                <span
                  key={m.unitId}
                  className={`cc-intencion${m.letal !== "no" ? ` cc-intencion--${m.letal}` : ""}${m.yaCaida ? " cc-intencion--cae-antes" : ""}`}
                  data-testid="cc-intencion"
                  data-unidad={m.unitId}
                  data-objetivo={m.objetivoId}
                  data-cifra={m.cifra ?? ""}
                  data-letal={m.letal}
                  data-cae-antes={m.yaCaida ? "true" : "false"}
                  title={m.frase}
                  role="img"
                  aria-label={`Intención: ${m.frase}`}
                  // La pastilla recibe el ratón (para su `title`) pero no se queda con él: el clic y el señalado
                  // van a la casilla del tablero que tapa, como si no estuviera.
                  onPointerMove={(ev) => setHoverCell(v.celdaEnCliente(ev.clientX, ev.clientY))}
                  onClick={(ev) => {
                    const c = v.celdaEnCliente(ev.clientX, ev.clientY);
                    if (c) onCellClick(c, boardIdle, "mouse");
                  }}
                  style={{
                    left: Math.round(q.x),
                    top: Math.round(q.y - v.altoFigura * 1.02),
                  }}
                >
                  <span className="cc-intencion-texto">{m.texto}</span>
                  {m.letal !== "no" && <Icono id="ui.recurso.muerte" size={12} />}
                  {m.letal === "posible" && <span aria-hidden="true">?</span>}
                </span>
              );
            })}
          </div>
        )}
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
        {/* D-6: el golpe previsto sobre la barra de vida de cada unidad afectada (y de la tuya, el contraataque):
            tramo sólido = daño seguro, rayado = posible; calavera si la derriba seguro y calavera con «?» si solo
            puede. A tamaño fijo con cualquier zoom, encima de la barra del tablero. */}
        {barrasPrev.length > 0 && (
          <div className="cc-prev-capa" data-testid="cc-prev-capa">
            {barrasPrev.map((b) => {
              const q = v.barra(b.unitId);
              if (!q) return null;
              const ancho = Math.max(72, Math.round(q.ancho));
              return (
                <div
                  key={b.unitId}
                  className={`cc-prev${b.unitId === activeId ? " cc-prev--propia" : ""}`}
                  data-testid="prevision-barra"
                  data-unidad={b.unitId}
                  data-seguro={b.seguroPv}
                  data-posible={b.posiblePv}
                  data-letal={b.letal}
                  data-cura={b.cura ? "true" : "false"}
                  data-diferido={b.diferidoUt ?? ""}
                  data-contraataque={b.unitId === activeId ? "true" : "false"}
                  style={{ left: Math.round(q.x), top: Math.round(q.y), width: ancho }}
                >
                  <span className="cc-prev-pista">
                    <TramosPrevistos p={b} />
                  </span>
                  {b.letal !== "no" && <MarcaLetal letal={b.letal} size={18} />}
                  {b.diferidoUt !== null && (
                    <span className="cc-prev-diferido" data-testid="prevision-diferido">
                      <Icono id="ui.tiempo.carga" size={12} /> UT {b.diferidoUt}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {forecast && cajaObjetivo && (
          <Bocadillo
            unidad={cajaObjetivo}
            ancho={v.ancho}
            alto={v.alto}
            className={verDetalle ? "cc-bocadillo--detalle" : ""}
          >
            {(() => {
              // D-8: cifra principal clara (lo normal, o un solo número sin banda) con el icono de físico o mágico.
              const g = forecast.prevision.objetivo;
              if (!g) return null;
              const tipo = g.cura
                ? "cura"
                : g.max <= 0
                  ? "estado"
                  : forecast.kind === "hechizo"
                    ? "magico"
                    : "fisico";
              return (
                <p
                  className="cc-bocadillo-resumen"
                  data-testid="cc-bocadillo-cifra"
                  data-tipo={tipo}
                  aria-hidden="true"
                >
                  <Icono id={ICONO_DANO[tipo]} size={18} />
                  {
                    tipo === "estado"
                      ? (g.estados[0]?.nombre ?? "sin daño")
                      : cifraRecortada(g) /* ola 3.1 */
                  }
                  {tipo !== "estado" && <small>PV</small>}
                </p>
              );
            })()}
            <ForecastPanel
              forecast={forecast}
              hint=""
              nombres={nombres}
              ahora={state.time}
              detalle={verDetalle}
            />
          </Bocadillo>
        )}
        {/* A-09 (DEC-100): quién amenaza la casilla señalada, cuándo actúa y cuánto quitaría. */}
        {peligro &&
          (() => {
            const q = v.aPantalla(peligro.celda);
            const caja = {
              x: q.x - v.medioAncho,
              y: q.y - v.altoFigura,
              w: v.medioAncho * 2,
              h: v.altoFigura + 16,
            };
            return (
              <Bocadillo
                unidad={caja}
                ancho={v.ancho}
                alto={v.alto}
                className="cc-peligro-info"
                testId="peligro-casilla"
              >
                <div
                  className="cc-peligro-detalle"
                  data-celda={`${peligro.celda[0]},${peligro.celda[1]}`}
                  data-amenazas={peligro.filas.length}
                  data-defensor={peligro.defensorId ?? ""}
                >
                  {terrenoPeligro && (
                    <p
                      className="cc-casilla-terreno"
                      data-testid="peligro-terreno"
                      data-terreno={terrenoPeligro.id}
                    >
                      <strong>{terrenoPeligro.nombre}.</strong> {terrenoPeligro.efecto}
                    </p>
                  )}
                  <p className="cc-peligro-titulo">
                    <Icono id="ui.combate.peligro" size={14} />
                    {peligro.filas.length === 0
                      ? "Nadie llega aquí"
                      : peligro.defensor
                        ? `Peligro para ${peligro.defensor}`
                        : "Peligro en esta casilla"}
                  </p>
                  {peligro.filas.length > 0 && (
                    <ol className="cc-peligro-lista">
                      {peligro.filas.map((f) => (
                        <li
                          key={f.unitId}
                          data-testid="peligro-fila"
                          data-unidad={f.unitId}
                          data-rel={f.rel}
                          data-puesto={f.puesto}
                          data-cifra={f.cifra ?? ""}
                          data-letal={f.letal}
                        >
                          <strong>{f.nombre}</strong> · {f.cuando}
                          {!f.ahora && !f.enCola ? " tras moverse" : ""}
                          {f.cifra !== null && (
                            <span className="cc-peligro-cifra"> · −{f.cifra} PV</span>
                          )}
                          {f.letal !== "no" && (
                            <span className="cc-peligro-letal">
                              {" "}
                              <Icono id="ui.recurso.muerte" size={12} />
                              {f.letal === "posible" ? "?" : ""}
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </Bocadillo>
            );
          })()}
        {/* A-12 (ola 6): qué hace el terreno de la casilla señalada (árbol, roca…). */}
        {terrenoSenalado &&
          (() => {
            const q = v.aPantalla(terrenoSenalado.celda);
            const caja = {
              x: q.x - v.medioAncho,
              y: q.y - v.altoFigura,
              w: v.medioAncho * 2,
              h: v.altoFigura + 16,
            };
            const t = terrenoSenalado.t;
            return (
              <Bocadillo
                unidad={caja}
                ancho={v.ancho}
                alto={v.alto}
                className="cc-casilla-info"
                testId="casilla-terreno"
              >
                <div
                  className="cc-casilla-detalle"
                  data-terreno={t.id}
                  data-coste={t.coste}
                  data-transitable={t.transitable ? "true" : "false"}
                >
                  <p className="cc-casilla-titulo">{t.nombre}</p>
                  <p>{t.efecto}</p>
                  <p className="cc-casilla-nota">{t.nota}</p>
                </div>
              </Bocadillo>
            );
          })()}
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
              onShown={onShown}
              guideCells={guideCells}
              avisos={avisosVis}
              cursor={cursor}
              foco={active?.alive ? active.pos : null}
              superposicion={superposicion}
              ventanas={VENTANAS_FIJAS}
              {...(frameColor !== undefined ? { frameColor } : {})}
            />
          </div>
          {/* Chip superior: cabecera del modo (La Senda: día con barra de tramos, provisiones, sello…) y turno. */}
          <div className="combate-cabeza cc-chip c-ventana c-ventana--oscura" ref={chip}>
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
              {/* A-14 (ola 6): el motivo en palabras; el código del núcleo, solo en data-motivo. */}
              <strong>No se puede:</strong> {textoRechazo(rejection.reason, rejection.message)}
              <button type="button" onClick={dismissRejection} aria-label="Cerrar aviso">
                ×
              </button>
            </div>
          )}
          {/* Columna izquierda fija: menú de acciones y, debajo, la ventana de la unidad señalada (o la activa). */}
          <div className="cc-izquierda" data-testid="cc-izquierda">
            {/* DEC-086 (modificada, ver cabecera): menú de acciones fijo, encima de la unidad señalada. */}
            <div
              className={`cc-menu${myTurn ? "" : " cc-menu--espera"}`}
              data-testid="combate-botonera"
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
                objetivoId={objetivoMenu}
                fuentes={fuentes}
              />
              <CostBar view={costView} />
            </div>
            <aside className="combate-izq cc-unidad">
              <PanelUnidad
                state={state}
                catalog={catalog}
                unitId={panelUnit}
                esActiva={panelUnit === activeId}
                ladoArriba={ladoArriba}
                onFicha={openSheet}
                prevision={barrasPrev.find((b) => b.unitId === panelUnit) ?? null}
                // D-8: las armas de la unidad activa, contra la señalada; las de otra unidad, contra la activa.
                objetivoId={panelUnit === activeId ? objetivoMenu : activeId}
                fuentes={fuentes}
              />
            </aside>
          </div>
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
            <CombatLog lines={log} ladoPropio={ladoArriba} onHover={setHoverUnit} />
          </div>
          <aside className="combate-der cc-der">
            {guide}
            {parte && myTurn && boardIdle && state.status === "playing" && (
              <ParteTurnoRival parte={parte} propios={controlled} onCerrar={() => setParte(null)} />
            )}
            {forecast === null && !(parte && myTurn && !targeting) && (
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
            {/* D-8: el desglose completo del golpe es opcional (el bocadillo no recibe el ratón: tecla D o este botón). */}
            {targeting && (
              <button
                type="button"
                className="cc-detalle-boton"
                data-testid="pronostico-detalle-boton"
                aria-pressed={verDetalle}
                aria-keyshortcuts="D"
                title="Enseña en el pronóstico todos los sumandos del golpe (tecla D)"
                onClick={() => setVerDetalle((x) => !x)}
              >
                <Icono id="ui.accion.info" size={14} /> Detalle del golpe (D)
              </button>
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
              {(leyendaAbierta || showThreat) && (
                <LeyendaTablero
                  peligro={showThreat}
                  terrenos={terrenosLeyenda}
                  {...(participacion ? { participacion: participacion.regla } : {})}
                />
              )}
            </div>
            {extraPanel}
          </aside>
        </div>
        {/* Columna derecha: botón «Ajustes» arriba e iniciativa en vertical (+0 a +30) con la sombra de la acción. */}
        <div className="cc-columna c-ventana">
          {/* DEC-121: «Ajustes» y «Peligro», juntos; en pantallas bajas, en una sola fila. */}
          <div className="cc-columna-botones">
            <button
              type="button"
              className="cc-ajustes-boton"
              data-testid="ajustes-abrir"
              aria-haspopup="dialog"
              aria-expanded={ajustesAbierto}
              title="Ajustes de la partida"
              onClick={() => setAjustesAbierto(true)}
            >
              <Icono id="ui.accion.ajustes" size={20} />
              <span>Ajustes</span>
            </button>
            {/* A-09 (DEC-100, propuesta): la zona de peligro sale de «Ajustes» a la vista, con su atajo P. */}
            <button
              type="button"
              className={`cc-peligro-boton conmutador${showThreat ? " cc-peligro-boton--activa" : ""}`}
              data-testid="zona-peligro"
              aria-pressed={showThreat}
              aria-keyshortcuts="P"
              data-casillas={threat ? threat.now.length + threat.afterMove.length : 0}
              title="Zona de peligro: casillas que el rival puede golpear; señala una para ver quién, cuándo y cuánto (tecla P)"
              onClick={() => setShowThreat((x) => !x)}
            >
              <Icono id="ui.combate.peligro" size={18} />
              <span>Peligro (P)</span>
            </button>
          </div>
          <div className="combate-tl cc-iniciativa">
            {/* P-14 (DEC-102, propuesta): cola de turnos en lugar de la regla de +0 a +30. */}
            <Timeline
              state={state}
              catalog={catalog}
              ladoArriba={ladoArriba}
              onHover={setHoverUnit}
              ghost={ghost}
              ghostLabel={costView?.label ?? forecast?.actionName ?? null}
              avisos={avisosVis}
              intenciones={intencionPorUnidad}
              marcas={marcaPorRival}
              {...(participacion ? { participacion } : {})}
            />
          </div>
        </div>
      </div>
      {/* EXP-CARTUCHO: menú «Ajustes» de la partida con los conmutadores (antes sobre la iniciativa). */}
      <Popup
        titulo="Ajustes de la partida"
        abierto={ajustesAbierto}
        onCerrar={() => setAjustesAbierto(false)}
        ancho={340}
        testId="ajustes-menu"
      >
        <div className="cc-ajustes">
          <div className="barra-tablero-vivo">
            {options.modo !== "senda" && (
              <div className="cc-ajustes-fila">
                <BotonLeyenda
                  onAbrir={() => {
                    setAjustesAbierto(false);
                    setLeyendaPedida((n) => n + 1);
                  }}
                />
                <span aria-hidden="true">Leyenda de iconos (H)</span>
              </div>
            )}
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
          </div>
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
          />
        </div>
      </Popup>
      {options.modo !== "senda" && <LeyendaCombate pedida={leyendaPedida} />}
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

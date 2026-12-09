/**
 * Monta el tablero Phaser dentro de React y le pasa eventos, resaltados y hover.
 * DEC-077: el tablero va dentro de su marco (borde oscuro, filete `frameColor` y esquinas doradas).
 * DEC-077 (U2-01): capa de avisos: insignia con su texto (`Ayuda`) sobre cada unidad marcada.
 * DEC-077 (U3-01): cursor de casilla del teclado (marco sobre la casilla elegida con las flechas).
 * DEC-084: tablero más grande: lienzo de casillas de `TESELA_COMBATE` px escalado por la CSS al hueco
 * disponible, con la proporción del mapa (`--tablero-ratio`).
 * EXP-CARTUCHO (DEC-086): el tablero ocupa todo el escenario y se ve a través de una cámara (`camara.ts`): zoom con
 * la rueda y los botones, desplazamiento arrastrando, encuadre inicial centrado en la acción y seguimiento de la
 * unidad activa. `superposicion` pinta encima, en coordenadas del escenario, lo que va junto a una casilla
 * (bocadillo del pronóstico, líneas de apoyo; el menú de acciones ya va fijo fuera de la cámara, DEC-086 modificada).
 * Ola 1 de feedback (D-6, A-08, P-11), OPCIONAL y hoy sin activar (nadie pasa `ventanas`; ver el informe de la ola: rompía
 * los E2E que pulsan casillas de las esquinas): la cámara encuadra y sigue a la unidad activa dentro de la ZONA ÚTIL del
 * escenario, la que no tapan las ventanas fijas (`ventanas`: cabecera, menú de acciones y ventana de la unidad,
 * registro), para que barras, rótulos y auras no queden debajo; y no cambia de foco mientras el tablero anima un
 * lote de eventos (lo que se está viendo no se va de la vista a mitad).
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { Cell } from "@perfectday/rules-core";
import { Board, type PasoMostrado } from "../board/Board";
import { makeProjection, type ProjectionKind } from "../board/projection";
import type { Region } from "../board/arteTablero"; // EXP-ARTE
import { sound } from "../audio/player";
import type { SoundId } from "../audio/recipes";
import { soundFor } from "../audio/soundMap";
import type { Feedback } from "../game/feedback";
import type { Highlights } from "../game/selection";
import type { ThreatZone } from "../game/threat";
import type { GameConnection } from "../net/GameConnection";
import { Ayuda } from "./base/Ayuda";
import { Icono } from "./base/Icono";
import { ICONO_AVISO, type AvisoUnidad } from "./combate/avisos";
import {
  acotar,
  encuadre,
  enfocar,
  zoomEn,
  CAMARA_INICIAL,
  type Camara,
  type Caja,
} from "./combate/camara"; // EXP-CARTUCHO

/** EXP-CARTUCHO: lo que necesita quien pinta encima del tablero junto a una casilla. */
export interface VistaCamara {
  /** Punto del escenario (px desde su esquina superior izquierda) del centro de la casilla, a ras de suelo. */
  aPantalla(c: Cell): { x: number; y: number };
  /** Alto de una figura de pie, en px de pantalla con el zoom actual. */
  readonly altoFigura: number;
  /** Medio ancho de una casilla, en px de pantalla. */
  readonly medioAncho: number;
  readonly ancho: number;
  readonly alto: number;
  /**
   * D-6: centro y tamaño (px del escenario) de la barra de vida de una unidad en el tablero, para pintar encima la
   * previsión del golpe; null si la unidad no está en el tablero (o aún no se ha montado).
   */
  barra(unitId: string): { x: number; y: number; ancho: number; alto: number } | null;
  /** D-5 (DEC-098): casilla bajo un punto de la ventana (clientX, clientY); null fuera del tablero. */
  celdaEnCliente(x: number, y: number): Cell | null;
}

declare global {
  interface Window {
    /** Gancho para E2E y depuración: dónde está cada casilla en la página. */
    __pdTablero?: {
      cellToClient(x: number, y: number): { x: number; y: number };
      /** DEC-077: pinta unos resaltados dados (E2E de las capas: varias capas en una captura). */
      resaltar?(h: Highlights): void;
      /** DEC-084: pinta durante un rato el efecto de apoyo de un golpe (E2E: captura del efecto). */
      apoyo?(a: {
        atacante: string;
        defensor: string;
        ofensivos: readonly string[];
        defensivos: readonly string[];
      }): void;
    };
    /** DEC-039: sprite que declara cada unidad (null = el de su unidad o clase; E2E). */
    __pdSprites?: () => Record<string, string | null>;
    /** DEC-077: sprite con el que se pinta de verdad cada unidad (nunca null; E2E). */
    __pdFiguras?: () => Record<string, string>;
    /** DEC-077: unidades con insignia de preparación (E2E). */
    __pdPreparando?: () => readonly string[];
    /** P-08: unidades con la etiqueta del id visible en el tablero (E2E: debe quedar vacío). */
    __pdEtiquetas?: () => readonly string[];
    /** P-02: marca de la unidad activa (flecha y anillo) en el tablero (E2E). */
    __pdMarcaActiva?: () => {
      readonly unidad: string;
      readonly flecha: { readonly x: number; readonly y: number };
      readonly pies: { readonly x: number; readonly y: number };
      readonly anillo: { readonly ancho: number; readonly alto: number };
      readonly animada: boolean;
    } | null;
    /** DEC-084: unidades con insignia de apoyo y quién apoyó en cada golpe (E2E). */
    __pdApoyos?: () => {
      readonly apoyadas: Readonly<Record<string, number>>;
      readonly golpes: readonly {
        readonly atacante: string;
        readonly defensor: string;
        readonly ofensivos: readonly string[];
        readonly defensivos: readonly string[];
      }[];
    };
    /** D-6: barra de vida de cada unidad del tablero: PV, tono («completa» o «herida») y color (E2E). */
    __pdBarras?: () => Readonly<
      Record<
        string,
        {
          readonly pv: number;
          readonly maxPv: number;
          readonly tono: string;
          readonly color: number;
        }
      >
    >;
    /** A-08, P-11: rótulos flotantes mostrados en el tablero (E2E). */
    __pdRotulos?: () => readonly {
      readonly tipo: string;
      readonly unitId: string;
      readonly texto: string;
      readonly detalle?: string;
      readonly stateId?: string;
    }[];
    /** P-11: ataques preparados que el tablero enseña cargando, con las casillas marcadas (E2E). */
    __pdCargas?: () => readonly {
      readonly attackerId: string;
      readonly targetId: string;
      readonly actionId: string;
      readonly ut: number;
      readonly celdas: readonly Cell[];
    }[];
    /** DEC-042: respuestas a golpes mostradas en el tablero (E2E). */
    __pdGolpes?: () => readonly Feedback[];
    /** EXP-ARTE: región, textura PNG y aro de cada unidad, obstáculos y texturas fallidas del tablero (E2E). */
    __pdArte?: () => {
      readonly region: string;
      readonly unidades: Readonly<
        Record<string, { readonly sprite: string | null; readonly aro: string | null }>
      >;
      readonly obstaculos: readonly (string | null)[];
      readonly fallidas: readonly string[];
      readonly tapadas: readonly string[];
      readonly translucidos: number;
    };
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
  /** EXP-ARTE: región que viste el tablero (La Senda: la del acto); por defecto, La Marca. */
  readonly region?: Region;
  /** DEC-053: `pointerType` («touch», «mouse»…) para el doble toque del pronóstico en táctil. */
  readonly onCellClick: (cell: Cell, boardIdle: boolean, pointerType?: string) => void;
  /** DEC-048: casilla bajo el puntero, para el pronóstico de combate. */
  readonly onCellHover?: (cell: Cell | null) => void;
  readonly onIdleChange: (idle: boolean) => void;
  /**
   * A-02 (DEC-099, propuesta): cada evento en cuanto se ha animado y el estado de cada lote al terminarlo, para que
   * la pantalla muestre el estado que se ve (reproducción sincronizada).
   */
  readonly onShown?: (paso: PasoMostrado) => void;
  /** DEC-052: casillas objetivo del paso del tutorial (marco pulsante); omitido = ninguna. */
  readonly guideCells?: readonly Cell[];
  /** DEC-077: color del filete del marco; por defecto, el acento. */
  readonly frameColor?: string;
  /** DEC-077 (U2-01): unidades marcadas con su aviso (ya filtradas con `avisosVisibles`). */
  readonly avisos?: readonly AvisoUnidad[];
  /** DEC-077 (U3-01): casilla del cursor de teclado; omitido o null = sin cursor. */
  readonly cursor?: Cell | null;
  /** EXP-CARTUCHO: casilla de la unidad activa (la cámara la sigue si sale de la vista). */
  readonly foco?: Cell | null;
  /** EXP-CARTUCHO: capa encima del tablero, en coordenadas del escenario. */
  readonly superposicion?: (v: VistaCamara) => ReactNode;
  /**
   * Selectores CSS de las ventanas fijas que tapan el escenario por cada lado (se buscan en `.cc-escena`). La
   * cámara encuadra y sigue a la activa en lo que queda libre. Omitido: todo el escenario es útil.
   */
  readonly ventanas?: {
    readonly arriba?: string;
    readonly izquierda?: string;
    readonly abajo?: string;
  };
}

const NO_CELLS: readonly Cell[] = [];
/** DEC-084: lado de casilla del lienzo del combate (px); la CSS lo escala al hueco del tablero. */
export const TESELA_COMBATE = 72;
const SIN_AVISOS: readonly AvisoUnidad[] = [];

export function BoardView(props: Props) {
  const { connection, highlights, hoverUnit, threat, animSpeed, vista, region } = props;
  const guideCells = props.guideCells ?? NO_CELLS;
  const avisos = props.avisos ?? SIN_AVISOS;
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<Board | null>(null);
  const [idle, setIdle] = useState(true);
  const handlers = useRef(props);
  handlers.current = props;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const state = connection.getState();
    const projection = makeProjection(
      vista,
      { cols: state.map.width, rows: state.map.height },
      TESELA_COMBATE,
    );
    const b = new Board(el, {
      projection,
      catalog: connection.catalog,
      state,
      animSpeed,
      ...(region ? { region } : {}), // EXP-ARTE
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
        // A-01 (DEC-099): mientras el tablero anima, la IA local espera (aviso síncrono: antes de que la conexión
        // programe la siguiente jugada).
        connection.setVistaOcupada?.(!i);
        setIdle(i);
        handlers.current.onIdleChange(i);
      },
    });
    board.current = b;
    window.__pdTablero = {
      cellToClient: (x, y) => b.cellToClient([x, y]),
      resaltar: (h) => b.setHighlights(h),
      apoyo: (a) => b.mostrarApoyo(a),
    };
    window.__pdSprites = () => b.sprites();
    window.__pdFiguras = () => b.figuras();
    window.__pdPreparando = () => b.preparando();
    window.__pdMarcaActiva = () => b.marcaActiva(); // P-02
    window.__pdEtiquetas = () => b.etiquetasVisibles(); // P-08
    window.__pdApoyos = () => b.apoyos();
    window.__pdGolpes = () => b.feedbackShown();
    window.__pdBarras = () => b.barras(); // D-6
    window.__pdRotulos = () => b.rotulosMostrados(); // A-08, P-11
    window.__pdCargas = () => b.cargas(); // P-11
    window.__pdArte = () => ({
      region: region ?? "marca",
      unidades: b.arteUnidades(),
      ...b.arteTerreno(),
    });
    window.__pdSonido = () => ({
      silenciado: sound.muted,
      contexto: sound.hasContext,
      pedidos: sound.requested(),
    });
    const off = connection.subscribe((u) => {
      const paso = (p: PasoMostrado) => handlers.current.onShown?.(p); // A-02
      if (u.kind === "events") b.playEvents(u.events, u.state, paso);
      else if (u.kind === "snapshot") b.showState(u.state, paso);
    });
    return () => {
      off();
      connection.setVistaOcupada?.(false); // A-01: sin tablero, la IA no espera a nadie
      delete window.__pdTablero;
      delete window.__pdSprites;
      delete window.__pdFiguras;
      delete window.__pdPreparando;
      delete window.__pdMarcaActiva;
      delete window.__pdEtiquetas;
      delete window.__pdApoyos;
      delete window.__pdGolpes;
      delete window.__pdBarras;
      delete window.__pdRotulos;
      delete window.__pdCargas;
      delete window.__pdArte;
      delete window.__pdSonido;
      b.destroy();
      board.current = null;
    };
  }, [connection, animSpeed, vista, region]);

  useEffect(() => board.current?.setHighlights(highlights), [highlights]);
  useEffect(() => board.current?.setHoverUnit(hoverUnit), [hoverUnit]);
  useEffect(() => board.current?.setThreat(threat), [threat]);
  useEffect(
    () => board.current?.setGuideCells(guideCells),
    [guideCells, connection, animSpeed, vista],
  );

  // DEC-077 (U2-01): la capa de avisos va sobre el lienzo; dentro, cada insignia en porcentaje de su casilla.
  // EXP-CARTUCHO: el lienzo llena el «mundo» de la cámara, así que la capa es `inset: 0` del mundo.
  const cursor = props.cursor ?? null;
  const hayAvisos = avisos.length > 0;
  const proj = useMemo(() => {
    const st = connection.getState();
    return makeProjection(vista, { cols: st.map.width, rows: st.map.height }, TESELA_COMBATE);
  }, [connection, vista]);

  // ---- EXP-CARTUCHO: cámara -------------------------------------------------------------------
  const visor = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Camara>(CAMARA_INICIAL);
  const camRef = useRef(cam);
  camRef.current = cam;
  const mundo = { w: proj.width, h: proj.height };
  const iso = proj.kind === "isometrica";
  // Zona útil: el escenario menos lo que tapan las ventanas fijas. `margen` va en un ref para que un cambio de
  // alto de la cabecera no vuelva a encuadrar (se perdería el zoom del jugador); `medido` avisa de la primera medida.
  const ventanas = props.ventanas;
  const margen = useRef({ izq: 0, arr: 0, aba: 0 });
  const [medido, setMedido] = useState(0);
  useEffect(() => {
    const el = visor.current;
    if (!el || !ventanas) return;
    const raiz: ParentNode = el.closest(".cc-escena") ?? document;
    const piezas = [ventanas.arriba, ventanas.izquierda, ventanas.abajo].map((sel) =>
      sel ? raiz.querySelector(sel) : null,
    );
    const medir = () => {
      const base = el.getBoundingClientRect();
      const [arriba, izquierda, abajo] = piezas.map((p) => p?.getBoundingClientRect() ?? null);
      // Nunca más del 45 % del escenario por lado: en una ventana diminuta manda el tablero.
      const tope = (v: number, total: number) => Math.round(Math.max(0, Math.min(v, total * 0.45)));
      const m = {
        arr: arriba ? tope(arriba.bottom - base.top, base.height) : 0,
        izq: izquierda ? tope(izquierda.right - base.left, base.width) : 0,
        aba: abajo ? tope(base.bottom - abajo.top, base.height) : 0,
      };
      const antes = margen.current;
      margen.current = m;
      // Solo un cambio grande (la primera medida, otra disposición) vuelve a encuadrar.
      if (
        Math.abs(m.arr - antes.arr) > 40 ||
        Math.abs(m.izq - antes.izq) > 40 ||
        Math.abs(m.aba - antes.aba) > 40
      )
        setMedido((n) => n + 1);
      else margen.current = { ...m };
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    for (const p of piezas) if (p) ro.observe(p);
    return () => ro.disconnect();
  }, [ventanas?.arriba, ventanas?.izquierda, ventanas?.abajo]);
  /** Zona útil del escenario (px): origen y tamaño. */
  const util = () => {
    const m = margen.current;
    return {
      x: m.izq,
      y: m.arr,
      t: { w: Math.max(160, tam.w - m.izq), h: Math.max(120, tam.h - m.arr - m.aba) },
    };
  };
  /** Aplica una operación de cámara pensada para un escenario del tamaño de la zona útil. */
  const enUtil = (c: Camara, fn: (c: Camara, t: { w: number; h: number }) => Camara): Camara => {
    const u = util();
    const r = fn({ ...c, x: c.x - u.x, y: c.y - u.y }, u.t);
    // Si el mundo cabe entero en el escenario, se sigue viendo entero (como siempre): solo se arrima a la zona útil
    // lo que se pueda sin sacarlo del escenario. Si no cabe, manda la zona útil.
    const eje = (pos: number, origen: number, utilTam: number, total: number, mundoPx: number) =>
      mundoPx <= total
        ? Math.min(Math.max(origen + (utilTam - mundoPx) / 2, 0), total - mundoPx)
        : pos + origen;
    return {
      s: r.s,
      x: eje(r.x, u.x, u.t.w, tam.w, mundo.w * r.s),
      y: eje(r.y, u.y, u.t.h, tam.h, mundo.h * r.s),
    };
  };
  /** Caja (mundo) de lo que ocupa cada unidad viva: su casilla y la figura de pie. */
  const cajaAccion = useCallback((): Caja => {
    const st = connection.getState();
    const vivas = Object.values(st.units).filter((u) => u.alive);
    const alto = iso ? proj.unit * 1.4 : proj.unit * 0.5;
    const pts = vivas.map((u) => proj.cellToWorld(u.pos));
    if (pts.length === 0) return { x0: 0, y0: 0, x1: proj.width, y1: proj.height };
    const m = proj.unit * 1.1;
    return {
      x0: Math.min(...pts.map((p) => p.x)) - m,
      x1: Math.max(...pts.map((p) => p.x)) + m,
      y0: Math.min(...pts.map((p) => p.y)) - alto - m * 0.5,
      y1: Math.max(...pts.map((p) => p.y)) + m * 0.6,
    };
  }, [connection, proj, iso]);
  const encuadrar = useCallback(() => {
    if (tam.w === 0) return;
    const st = connection.getState();
    const act = st.active ? st.units[st.active.unitId] : undefined;
    const foco = act ? proj.cellToWorld(act.pos) : null;
    // Sin ventanas fijas declaradas, el encuadre de siempre.
    if (!ventanas) {
      setCam(encuadre(cajaAccion(), mundo, tam, proj.unit * 2, foco));
      return;
    }
    // La escala es la de siempre (la del escenario entero: el zoom no cambia por las ventanas fijas); lo que
    // cambia es dónde se centra: la acción (o la activa, si no cabe) en el centro de la zona útil.
    const caja = cajaAccion();
    const s = encuadre(caja, mundo, tam, proj.unit * 2, foco).s;
    const u = util();
    // Si la acción entera cabe en el escenario (aunque no en la zona útil), se sigue viendo entera: se arrima a
    // la zona útil sin sacar ninguna unidad del escenario. Si no cabe, se centra la activa en la zona útil.
    const cabe = (caja.x1 - caja.x0) * s <= tam.w && (caja.y1 - caja.y0) * s <= tam.h;
    const centro =
      !cabe && foco ? foco : { x: (caja.x0 + caja.x1) / 2, y: (caja.y0 + caja.y1) / 2 };
    const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
    const x0 = u.x + u.t.w / 2 - centro.x * s;
    const y0 = u.y + u.t.h / 2 - centro.y * s;
    setCam(
      enUtil(
        {
          s,
          x: cabe ? entre(x0, tam.w - caja.x1 * s, -caja.x0 * s) : x0,
          y: cabe ? entre(y0, tam.h - caja.y1 * s, -caja.y0 * s) : y0,
        },
        (q, t) => acotar(q, t, mundo),
      ),
    );
    // `medido`: al conocer las ventanas fijas se encuadra de nuevo en la zona útil.
  }, [tam, cajaAccion, connection, proj, medido]);
  // Tamaño del escenario.
  useEffect(() => {
    const el = visor.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      setTam((t) =>
        t.w === Math.round(r.width) && t.h === Math.round(r.height)
          ? t
          : { w: Math.round(r.width), h: Math.round(r.height) },
      );
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Encuadre inicial (y al cambiar el tamaño del escenario o la partida).
  useEffect(() => {
    encuadrar();
  }, [encuadrar]);
  // Seguimiento de la unidad activa: si sale de la zona central, la cámara la centra. Se ajusta durante el
  // render y no en un useEffect: con la IA a velocidad 0 las activaciones se encadenan y un setState tras cada
  // commit supera el límite de actualizaciones anidadas de React (TC-301, como la selección en MatchScreen).
  const foco = props.foco ?? null;
  const focoKey = foco ? `${foco[0]},${foco[1]}|${tam.w}x${tam.h}` : "";
  const [focoVisto, setFocoVisto] = useState(focoKey);
  // Mientras el tablero anima un lote de eventos, el foco espera: lo que se está viendo (un golpe, un estado que
  // se aplica, un ataque preparado que descarga) no se va de la vista porque ya le toque a otra unidad.
  if (focoVisto !== focoKey && (idle || !ventanas)) {
    setFocoVisto(focoKey);
    if (foco && tam.w > 0) {
      const p = proj.cellToWorld(foco);
      const sig = enUtil(cam, (c, t) => enfocar(c, p, t, mundo));
      if (sig.x !== cam.x || sig.y !== cam.y || sig.s !== cam.s) setCam(sig);
    }
  }
  // Rueda: zoom alrededor del puntero (listener no pasivo para poder cancelar el desplazamiento de la página).
  useEffect(() => {
    const el = visor.current;
    if (!el) return;
    const onWheel = (ev: WheelEvent) => {
      const t = ev.target as Element | null;
      if (t && !t.closest(".camara-mundo") && t !== el) return;
      ev.preventDefault();
      const r = el.getBoundingClientRect();
      const f = Math.exp(-Math.max(-120, Math.min(120, ev.deltaY)) * 0.0015);
      const m = margen.current;
      const ancla = { x: ev.clientX - r.left - m.izq, y: ev.clientY - r.top - m.arr };
      setCam((c) => enUtil(c, (q, t) => zoomEn(q, f, ancla, t, mundo)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [tam, proj]);
  // Arrastre: pasado el umbral, desplaza la cámara (y el tablero no recibe el clic al soltar).
  const arrastre = useRef<{
    x: number;
    y: number;
    cam: Camara;
    id: number;
    activo: boolean;
  } | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const onPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (ev.button > 1) return;
    const t = ev.target as Element;
    if (!t.closest(".camara-mundo")) return;
    arrastre.current = {
      x: ev.clientX,
      y: ev.clientY,
      cam: camRef.current,
      id: ev.pointerId,
      activo: false,
    };
  };
  const onPointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current;
    if (!a || a.id !== ev.pointerId) return;
    const dx = ev.clientX - a.x;
    const dy = ev.clientY - a.y;
    if (!a.activo) {
      if (Math.hypot(dx, dy) <= 6) return;
      a.activo = true;
      setArrastrando(true);
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
    }
    setCam(enUtil({ ...a.cam, x: a.cam.x + dx, y: a.cam.y + dy }, (q, t) => acotar(q, t, mundo)));
  };
  const soltar = (ev: React.PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current;
    if (!a || a.id !== ev.pointerId) return;
    arrastre.current = null;
    if (a.activo) {
      setArrastrando(false);
      ev.currentTarget.releasePointerCapture?.(ev.pointerId);
    }
  };
  const zoomBoton = (f: number) =>
    setCam((c) => enUtil(c, (q, t) => zoomEn(q, f, { x: t.w / 2, y: t.h / 2 }, t, mundo)));
  const { hw: medioMundo } = useMemo(() => {
    const pts = proj.cellPolygon([0, 0]);
    const xs = pts.map((p) => p.x);
    return { hw: (Math.max(...xs) - Math.min(...xs)) / 2 };
  }, [proj]);
  const vistaCamara: VistaCamara = {
    aPantalla: (c) => {
      const w = proj.cellToWorld(c);
      return { x: cam.x + w.x * cam.s, y: cam.y + w.y * cam.s };
    },
    altoFigura: (iso ? proj.unit * 1.15 : proj.unit * 0.5) * cam.s,
    medioAncho: medioMundo * cam.s,
    ancho: tam.w,
    alto: tam.h,
    // D-6: la barra de vida del tablero, llevada al escenario con la cámara actual.
    barra: (unitId) => {
      const w = board.current?.barraDe(unitId);
      return w
        ? {
            x: cam.x + w.x * cam.s,
            y: cam.y + w.y * cam.s,
            ancho: w.ancho * cam.s,
            alto: w.alto * cam.s,
          }
        : null;
    },
    celdaEnCliente: (x, y) => board.current?.cellAtClient(x, y) ?? null,
  };

  const filete = props.frameColor;
  // DEC-084: la proporción del lienzo fija el tamaño del marco desde la CSS (sin esperar a Phaser).
  const estilo = {
    "--tablero-ratio": (proj.width / proj.height).toFixed(4),
    ...(filete ? { "--marco-filete": filete } : {}),
  } as CSSProperties;
  return (
    <div
      className={`marco-tablero camara${arrastrando ? " camara--arrastrando" : ""}`}
      data-filete={filete ?? "acento"}
      data-testid="camara"
      data-zoom={cam.s.toFixed(3)}
      style={estilo}
      ref={visor}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={soltar}
      onPointerCancel={soltar}
    >
      <span className="marco-esquina marco-esquina--no" aria-hidden="true" />
      <span className="marco-esquina marco-esquina--ne" aria-hidden="true" />
      <span className="marco-esquina marco-esquina--so" aria-hidden="true" />
      <span className="marco-esquina marco-esquina--se" aria-hidden="true" />
      <div
        className="camara-mundo"
        style={{
          width: proj.width,
          height: proj.height,
          transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`,
        }}
      >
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
        {cursor !== null && (
          <div className="capa-avisos capa-cursor" aria-hidden="true">
            {(() => {
              const w = proj.cellToWorld(cursor);
              const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
              if (proj.kind === "isometrica") {
                // EXP-ISO: el cursor de teclado es el rombo de la casilla (SVG en coordenadas de mundo).
                const pts = proj
                  .cellPolygon(cursor)
                  .map((p) => `${p.x},${p.y}`)
                  .join(" ");
                return (
                  <svg
                    className="cursor-teclado-iso"
                    data-testid="cursor-teclado"
                    data-pos={JSON.stringify(cursor)}
                    viewBox={`0 0 ${proj.width} ${proj.height}`}
                    preserveAspectRatio="none"
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                  >
                    <polygon points={pts} fill="none" stroke="#07080c" strokeWidth={7} />
                    <polygon points={pts} fill="none" stroke="#e8c547" strokeWidth={4} />
                  </svg>
                );
              }
              return (
                <span
                  className="cursor-teclado"
                  data-testid="cursor-teclado"
                  data-pos={JSON.stringify(cursor)}
                  style={{
                    left: pct(w.x - proj.unit * 0.45, proj.width),
                    top: pct(w.y - proj.unit * 0.45, proj.height),
                    width: pct(proj.unit * 0.9, proj.width),
                    height: pct(proj.unit * 0.9, proj.height),
                  }}
                />
              );
            })()}
          </div>
        )}
        {hayAvisos && idle && (
          <div className="capa-avisos">
            {avisos.map((a) => {
              const w = proj.cellToWorld(a.pos);
              const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
              return (
                <span
                  key={a.unitId}
                  className="capa-aviso-pos"
                  style={{
                    left: pct(w.x + proj.unit * 0.3, proj.width),
                    top: pct(w.y - proj.unit * 0.42, proj.height),
                  }}
                >
                  <Ayuda titulo={a.texto}>
                    <span
                      className="capa-aviso"
                      data-testid="capa-aviso"
                      data-unidad={a.unitId}
                      data-pos={JSON.stringify(a.pos)}
                      onClick={() =>
                        handlers.current.onCellClick(a.pos, board.current?.idle ?? true, "mouse")
                      }
                    >
                      <Icono id={ICONO_AVISO} size={14} />
                    </span>
                  </Ayuda>
                </span>
              );
            })}
          </div>
        )}
      </div>
      {props.superposicion?.(vistaCamara)}
      <div className="camara-mandos" role="group" aria-label="Cámara del tablero">
        <button
          type="button"
          data-testid="camara-acercar"
          aria-label="Acercar"
          title="Acercar (rueda del ratón)"
          onClick={() => zoomBoton(1.25)}
        >
          <Icono id="ui.accion.mas" size={16} />
        </button>
        <button
          type="button"
          data-testid="camara-alejar"
          aria-label="Alejar"
          title="Alejar (rueda del ratón)"
          onClick={() => zoomBoton(0.8)}
        >
          <Icono id="ui.accion.menos" size={16} />
        </button>
        <button
          type="button"
          data-testid="camara-encuadrar"
          aria-label="Encuadrar la acción"
          title="Encuadrar la acción (arrastra el tablero para desplazarlo)"
          onClick={encuadrar}
        >
          <Icono id="ui.combate.alcance" size={16} />
        </button>
      </div>
    </div>
  );
}

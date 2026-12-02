/**
 * EXP-CARTUCHO, carril B (DEC-086 regla 2, DEC-087; mockup cartucho-v3/04-despliegue): tablero del despliegue en
 * isométrico, un bloque flotante cuyos bordes delanteros caen en un cortado infinito, con la zona propia en azul y
 * la del rival en rojo, las unidades como sprites de cuerpo entero y la cámara del combate (`ui/combate/camara.ts`:
 * encuadre, rueda para el zoom y arrastre). Las casillas de la zona propia son botones (Tabulador, Intro, Espacio).
 * Solo presentación: las casillas válidas salen de `deployableCells` (la misma que valida el núcleo).
 *
 * EXP-ARTE (DEC-089): con los assets aprobados, cada casilla es la loseta en rombo de la región del acto
 * (`loseta-<región>-suelo-a|b`, alternas) y los árboles y rocas son `obstaculo-<región>-alto|roca`, a la misma escala
 * que los sprites. Sin assets, el terreno procedural de siempre.
 */
import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import type { GameMap, Unit } from "@perfectday/content";
import type { Cell } from "@perfectday/rules-core";
import { isometrica } from "../../board/projection";
import { acotar, escalaTodo, zoomEn, type Camara } from "../combate/camara";
import { SpriteUnidad } from "../cartucho";
import { Arbol, DefsIso, Meseta, pts, rombo, Rocas, tono } from "./isoSvg";
import { arteImagen } from "../../art/assets";
import { useArte } from "../cartucho/Arte";

const TILE = 76;
const SUELO: Readonly<Record<string, number>> = {
  "terrain.grass": 0x6fae3e,
  "terrain.tree": 0x5e9b36,
  "terrain.rock": 0x9c9481,
};

export interface PiezaTablero {
  readonly key: string;
  readonly cell: Cell;
  readonly unit: Pick<Unit, "spriteId" | "classId">;
  readonly unitId: string;
  readonly nombre: string;
  /** Etiqueta sobre la cabeza (A1, B2…). */
  readonly marca: string;
  readonly bando: "compania" | "rival";
  /** PV / máximo (0..1) para la barrita; null sin barra. */
  readonly vida: number | null;
}

interface Props {
  readonly mapa: GameMap;
  /** Casillas de la zona propia (válidas para desplegar). */
  readonly zona: readonly Cell[];
  /** Casillas de la zona del rival (o sus casillas reales si despliega fuera de su zona). */
  readonly zonaRival: readonly Cell[];
  readonly piezas: readonly PiezaTablero[];
  readonly senalada: string | null;
  /** El despliegue es el automático (las piezas propias son una vista previa). */
  readonly automatico: boolean;
  readonly onPieza: (key: string) => void;
  readonly onCasilla: (cell: Cell) => void;
  /** Menú contextual junto a la pieza señalada (posición de pantalla la pone este componente). */
  readonly menu?: ReactNode;
  readonly etiquetaCasilla: (cell: Cell) => string;
  /** Región del acto (`marca`, `paso`, `ciudadela`): losetas y obstáculos de su bioma (DEC-089). */
  readonly region?: string;
}

/** Escala de los obstáculos: algo menor que la de las piezas, para que no tapen el tablero (DEC-086 regla 2). */
const ESCALA_OBSTACULO = (TILE * 0.7) / 96;

const k = (c: readonly [number, number]) => `${c[0]},${c[1]}`;

export function TableroDespliegue({
  mapa,
  zona,
  zonaRival,
  piezas,
  senalada,
  automatico,
  onPieza,
  onCasilla,
  menu,
  etiquetaCasilla,
  region = "marca",
}: Props) {
  // DEC-089: losetas y obstáculos de la región, si sus imágenes están y cargan (hooks siempre en el mismo orden).
  const losetaA = useArte(`loseta-${region}-suelo-a`);
  const obstAlto = useArte(`obstaculo-${region}-alto`);
  const obstRoca = useArte(`obstaculo-${region}-roca`);
  const conLosetas = losetaA && arteImagen(`loseta-${region}-suelo-b`, "rombo") !== undefined;
  const conObstaculos = obstAlto && obstRoca;
  const proj = isometrica({ cols: mapa.width, rows: mapa.height }, TILE, {
    top: TILE * 0.9,
    relief: TILE * 1.6,
  });
  const hw = TILE / 2;
  const hh = TILE / 4;
  const mundo = { w: proj.width, h: proj.height };
  const escenario = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ w: 1200, h: 620 });
  // La cámara elegida vale para el tamaño de escenario con que se eligió; si cambia, se vuelve a encuadrar.
  const [camara, setCamara] = useState<{ readonly c: Camara; readonly t: string } | null>(null);
  const clave = `${tam.w}x${tam.h}`;
  const setCam = (x: Camara | null) => setCamara(x ? { c: x, t: clave } : null);
  const arrastre = useRef<{ x: number; y: number; cx: number; cy: number; movido: boolean } | null>(
    null,
  );
  useLayoutEffect(() => {
    const el = escenario.current;
    if (!el) return;
    const medir = () => setTam({ w: el.clientWidth || 1200, h: el.clientHeight || 620 });
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Encuadre inicial: el bloque entero, dejando aire arriba y abajo para las ventanas flotantes.
  const encuadre = (): Camara => {
    const s = escalaTodo(mundo, { w: tam.w * 0.94, h: tam.h * 0.78 });
    return acotar(
      { s, x: (tam.w - mundo.w * s) / 2, y: tam.h * 0.13 + (tam.h * 0.78 - mundo.h * s) / 2 },
      tam,
      mundo,
    );
  };
  const c = camara && camara.t === clave ? camara.c : encuadre();

  const enZona = new Set(zona.map(k));
  const enRival = new Set(zonaRival.map(k));
  const ocupada = new Map(piezas.map((p) => [k(p.cell), p]));
  const celdas = mapa.terrain.flatMap((fila, y) =>
    fila.map((t, x) => ({
      c: proj.cellToWorld([x, y]),
      k: y * 97 + x,
      color: tono(SUELO[t] ?? 0x8a8a8a, (x + y) % 2 === 0 ? -0.1 : -0.16),
    })),
  );
  const adornos = mapa.terrain.flatMap((fila, y) =>
    fila.flatMap((t, x) =>
      t === "terrain.tree" || t === "terrain.rock"
        ? [{ t, x, y, c: proj.cellToWorld([x, y]) }]
        : [],
    ),
  );
  const pantalla = (p: { x: number; y: number }) => ({ x: c.x + p.x * c.s, y: c.y + p.y * c.s });
  const sel = piezas.find((p) => p.key === senalada);
  const selPant = sel ? pantalla(proj.cellToWorld(sel.cell)) : null;

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setCam(
      zoomEn(
        c,
        e.deltaY < 0 ? 1.12 : 1 / 1.12,
        { x: e.clientX - r.left, y: e.clientY - r.top },
        tam,
        mundo,
      ),
    );
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    arrastre.current = { x: e.clientX, y: e.clientY, cx: c.x, cy: c.y, movido: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    const dy = e.clientY - a.y;
    if (!a.movido && Math.hypot(dx, dy) < 6) return;
    a.movido = true;
    setCam(acotar({ s: c.s, x: a.cx + dx, y: a.cy + dy }, tam, mundo));
  };
  const onUp = () => {
    // El clic que sigue a un arrastre no cuenta (se limpia en el siguiente ciclo).
    const a = arrastre.current;
    setTimeout(() => {
      if (arrastre.current === a) arrastre.current = null;
    }, 0);
  };
  const clicValido = () => !arrastre.current?.movido;

  return (
    <div
      ref={escenario}
      className="cdp-tablero"
      data-testid="senda-casillas"
      data-automatico={automatico ? "true" : "false"}
      data-zoom={c.s.toFixed(2)}
      onWheel={onWheel}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
    >
      <div
        className="cdp-mundo"
        style={{
          width: mundo.w,
          height: mundo.h,
          transform: `translate(${c.x}px, ${c.y}px) scale(${c.s})`,
        }}
      >
        <svg
          className="senda-casillas-svg cdp-svg"
          width={mundo.w}
          height={mundo.h}
          style={{ width: mundo.w, height: mundo.h }}
          viewBox={`0 0 ${mundo.w} ${mundo.h}`}
          role="group"
          aria-label={`Casillas de ${mapa.name}`}
        >
          <DefsIso id="cdp" />
          <Meseta celdas={celdas} hw={hw} hh={hh} caida={proj.relief} id="cdp" color={0x6fae3e} />
          {conLosetas &&
            celdas.map(({ c: w, k: n }) => {
              const img = arteImagen(`loseta-${region}-suelo-${n % 3 === 0 ? "b" : "a"}`, "rombo");
              return img ? (
                <image
                  key={`l${n}`}
                  href={img.src}
                  x={w.x - hw}
                  y={w.y - hh}
                  width={hw * 2}
                  height={hh * 2}
                  className="cdp-loseta"
                  preserveAspectRatio="none"
                />
              ) : null;
            })}
          {mapa.terrain.map((fila, y) =>
            fila.map((t, x) => {
              const cell: Cell = [x, y];
              const z = enZona.has(k(cell));
              const r = enRival.has(k(cell));
              const q = ocupada.get(k(cell));
              const muro = t === "terrain.tree" || t === "terrain.rock";
              const boton = z
                ? {
                    role: "button",
                    tabIndex: 0,
                    "aria-label": etiquetaCasilla(cell),
                    onKeyDown: (ev: KeyboardEvent<SVGGElement>) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        onCasilla(cell);
                      }
                    },
                  }
                : {};
              return (
                <g
                  key={k(cell)}
                  data-testid={`senda-casilla-${x}-${y}`}
                  data-zona={z ? "A" : r ? "B" : ""}
                  data-unidad={q && q.bando === "compania" ? q.key : ""}
                  data-rival={q && q.bando === "rival" ? q.marca.slice(1) : ""}
                  className={`senda-casilla cdp-casilla${z ? " senda-casilla-zona cdp-casilla--zona" : ""}${r ? " senda-casilla-rival cdp-casilla--rival" : ""}${muro ? " senda-casilla-muro" : ""}`}
                  onClick={() => clicValido() && onCasilla(cell)}
                  {...boton}
                >
                  <polygon points={pts(rombo(proj.cellToWorld(cell), hw - 1, hh - 0.5))} />
                </g>
              );
            }),
          )}
          {adornos
            .sort((a, b) => a.c.y - b.c.y)
            .map((a) => {
              const obst = conObstaculos
                ? arteImagen(`obstaculo-${region}-${a.t === "terrain.tree" ? "alto" : "roca"}`)
                : undefined;
              if (obst) {
                const w = obst.w * ESCALA_OBSTACULO;
                const h = obst.h * ESCALA_OBSTACULO;
                return (
                  <image
                    key={`${a.x}-${a.y}`}
                    href={obst.src}
                    x={a.c.x - w / 2}
                    y={a.c.y + hh * 0.45 - h}
                    width={w}
                    height={h}
                    className="cdp-obstaculo"
                    data-objeto={`obstaculo-${region}`}
                  />
                );
              }
              return a.t === "terrain.tree" ? (
                <Arbol key={`${a.x}-${a.y}`} c={a.c} hw={hw} k={a.x * 7 + a.y} />
              ) : (
                <Rocas key={`${a.x}-${a.y}`} c={a.c} hw={hw} k={a.x * 7 + a.y} />
              );
            })}
        </svg>
        {[...piezas]
          .sort((a, b) => a.cell[0] + a.cell[1] - (b.cell[0] + b.cell[1]))
          .map((p) => {
            const w = proj.cellToWorld(p.cell);
            const propia = p.bando === "compania";
            const contenido = (
              <>
                <span className={`cdp-marca cdp-marca--${p.bando}`}>{p.marca}</span>
                <SpriteUnidad
                  unit={p.unit}
                  unitId={p.unitId}
                  size={Math.round(TILE * 1.1)}
                  bando={p.bando}
                  espejo={!propia}
                  apagado={false}
                />
                {p.vida !== null && (
                  <span className="cdp-vida">
                    <i style={{ width: `${Math.round(p.vida * 100)}%` }} />
                  </span>
                )}
              </>
            );
            return propia ? (
              <button
                key={p.key}
                type="button"
                className={`cdp-pieza cdp-pieza--${p.bando}${senalada === p.key ? " cdp-pieza--senalada" : ""}${automatico ? " cdp-pieza--auto" : ""}`}
                style={{ left: w.x, top: w.y, zIndex: 10 + p.cell[0] + p.cell[1] }}
                data-testid={`senda-colocar-${p.key}`}
                data-colocada={automatico ? "" : `${p.cell[0]},${p.cell[1]}`}
                data-casilla={`${p.cell[0]},${p.cell[1]}`}
                aria-pressed={senalada === p.key}
                aria-label={`${p.nombre} en la casilla ${p.cell[0]},${p.cell[1]}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (clicValido()) onPieza(p.key);
                }}
              >
                {contenido}
              </button>
            ) : (
              <span
                key={p.key}
                className="cdp-pieza cdp-pieza--rival"
                style={{ left: w.x, top: w.y, zIndex: 10 + p.cell[0] + p.cell[1] }}
                data-testid={`senda-pieza-rival-${p.key}`}
                role="img"
                aria-label={`${p.nombre} (${p.marca})`}
              >
                {contenido}
              </span>
            );
          })}
      </div>
      {menu && selPant && (
        <div
          className="cdp-menu-ancla"
          style={{ left: selPant.x + TILE * 0.5 * c.s + 10, top: selPant.y - TILE * 0.9 * c.s }}
        >
          {menu}
        </div>
      )}
      <div className="cdp-zoom">
        <button
          type="button"
          aria-label="Acercar"
          onClick={() => setCam(zoomEn(c, 1.25, { x: tam.w / 2, y: tam.h / 2 }, tam, mundo))}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Alejar"
          onClick={() => setCam(zoomEn(c, 1 / 1.25, { x: tam.w / 2, y: tam.h / 2 }, tam, mundo))}
        >
          −
        </button>
        <button type="button" aria-label="Encuadrar el tablero" onClick={() => setCam(null)}>
          ⌂
        </button>
      </div>
    </div>
  );
}

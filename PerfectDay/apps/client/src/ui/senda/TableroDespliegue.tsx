/**
 * EXP-CARTUCHO, carril B (DEC-086 regla 2, DEC-087; mockup cartucho-v3/04-despliegue): tablero del despliegue en
 * isométrico, un bloque flotante cuyos bordes delanteros caen en un cortado infinito, con la zona propia en azul y
 * la del rival en rojo, las unidades como sprites de cuerpo entero y la cámara del combate (`ui/combate/camara.ts`:
 * encuadre, rueda para el zoom y arrastre). Las casillas de la zona propia son botones (Tabulador, Intro, Espacio).
 * Solo presentación: las casillas válidas salen de `deployableCells` (la misma que valida el núcleo).
 * EXP-ARTE, carril T (DEC-087, DEC-089, DEC-090): con los assets aprobados, el mismo diorama que el combate: suelo de
 * losetas y cortado de la región (`SueloArteSvg`), unidades con su sprite PNG a escala real y los pies en el centro
 * del rombo, aro de veteranía según el rango, y obstáculos de pie con volumen, ordenados en profundidad con las
 * unidades (el que tapa a una unidad se aclara). Lo que no cargue vuelve al arte procedural (DEC-039).
 */
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import type { GameMap, Unit } from "@perfectday/content";
import type { Cell } from "@perfectday/rules-core";
import { isometrica, makeProjection } from "../../board/projection";
import { spriteImagen } from "../../art/assets"; // DEC-089
import {
  ANCLA,
  anclaObstaculo,
  aroDe,
  escalaAro,
  escalaObstaculo,
  imagenAro,
  imagenObjeto,
  obstaculoDe,
  REGION_POR_DEFECTO,
  type Region,
} from "../../board/arteTablero"; // EXP-ARTE
import { haySueloArte, SueloArteSvg } from "./sueloArteSvg"; // EXP-ARTE
import "./tablero-arte.css"; // EXP-ARTE
import { acotar, escalaTodo, zoomEn, type Camara } from "../combate/camara";
import { SpriteUnidad } from "../cartucho";
import { colocarMenuDespliegue, type Area } from "./menuDespliegue"; // P-01
import { Arbol, DefsIso, Meseta, pts, rombo, Rocas, tono } from "./isoSvg";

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
  /** Código de la pieza en la partida (A1, B2…). P-08: ya no se pinta; solo va en atributos `data-*`. */
  readonly marca: string;
  readonly bando: "compania" | "rival";
  /** PV / máximo (0..1) para la barrita; null sin barra. */
  readonly vida: number | null;
  /** EXP-ARTE (DEC-090): rango de la unidad (1–6) para su aro de veteranía; omitido = sin aro. */
  readonly rango?: number;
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
  /** EXP-ARTE: región de la parada (La Marca, El Paso, La Ciudadela) que viste el tablero. */
  readonly region?: Region;
}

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
  region = REGION_POR_DEFECTO,
}: Props) {
  // EXP-ARTE: imágenes que han fallado al cargar (su pieza vuelve al procedural).
  const [fallos, setFallos] = useState<ReadonlySet<string>>(() => new Set());
  const fallo = (clave: string) => setFallos((f) => (f.has(clave) ? f : new Set([...f, clave])));
  const conArte =
    haySueloArte(region) &&
    ![...fallos].some((f) => f.startsWith("loseta-") || f.startsWith("cortado-"));
  // EXP-ARTE: con los assets, la misma proyección que el combate (rombo de 128 px: losetas a la mitad exacta y
  // sprites y obstáculos a escala real); sin ellos, la del arte procedural.
  const proj = conArte
    ? makeProjection("isometrica", { cols: mapa.width, rows: mapa.height })
    : isometrica({ cols: mapa.width, rows: mapa.height }, TILE, {
        top: TILE * 0.9,
        relief: TILE * 1.6,
      });
  const tile = conArte ? (proj.width / (mapa.width + mapa.height)) * 2 : TILE;
  const hw = tile / 2;
  const hh = tile / 4;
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
  // EXP-ARTE: con los assets, el encuadre deja fuera la parte baja del cortado (es fondo que se funde): el bloque
  // sale más grande y las unidades se leen mejor.
  const visible = { w: mundo.w, h: mundo.h - (conArte ? proj.relief * 0.7 : 0) };
  const encuadre = (): Camara => {
    const s = escalaTodo(visible, { w: tam.w * 0.94, h: tam.h * 0.78 });
    return acotar(
      { s, x: (tam.w - mundo.w * s) / 2, y: tam.h * 0.13 + (tam.h * 0.78 - visible.h * s) / 2 },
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
  // EXP-ARTE: obstáculos con su asset (de pie, con volumen) y sprites PNG de las piezas.
  const pies = Math.round(hh * ANCLA.pies);
  const obstaculos = conArte
    ? adornos.flatMap((a) => {
        const id = obstaculoDe(region, a.t);
        const im = id && !fallos.has(id) ? imagenObjeto(id) : undefined;
        if (!id || !im) return [];
        const esc = escalaObstaculo(id);
        const base = anclaObstaculo(id, hh);
        return [{ ...a, id, im, esc, base, w: im.w * esc, h: im.h * esc }];
      })
    : [];
  const conAsset = new Set(obstaculos.map((o) => `${o.x},${o.y}`));
  const arteDe = (p: PiezaTablero) => {
    if (!conArte) return undefined;
    const im = spriteImagen(p.unitId, p.unit.classId, p.bando === "compania" ? "azul" : "rojo");
    return im && !fallos.has(im.src) ? im : undefined;
  };
  // Un obstáculo DELANTE de una pieza que le cubre más de medio cuerpo la tapa: se aclara y la pieza se remarca
  // con su silueta de bando (sin «árboles fantasma»: solo los que tapan de verdad).
  const tapadas = new Set<string>();
  const tapan = new Set<string>();
  for (const o of obstaculos)
    for (const p of piezas) {
      const im = arteDe(p);
      if (!im || proj.depth([o.x, o.y]) <= proj.depth(p.cell)) continue;
      const w = proj.cellToWorld(p.cell);
      const cima = o.c.y + o.base - o.h * 0.95;
      if (Math.abs(o.c.x - w.x) < o.w * 0.42 && cima < w.y + pies - im.h * 0.5) {
        tapadas.add(p.key);
        tapan.add(`${o.x},${o.y}`);
      }
    }
  const z = (cell: Cell, k: number) => 10 + proj.depth(cell) * 2 + k;
  const pantalla = (p: { x: number; y: number }) => ({ x: c.x + p.x * c.s, y: c.y + p.y * c.s });
  const sel = piezas.find((p) => p.key === senalada);
  const selPant = sel ? pantalla(proj.cellToWorld(sel.cell)) : null;
  // P-01: el menú sale de lo más bajo y a la derecha de la casilla de la pieza y se despliega hacia abajo; si no cabe
  // en lo visible (el tablero recortado a la ventana), se recoloca sin salirse. Se mide tras pintarlo.
  const menuRef = useRef<HTMLDivElement>(null);
  const [medidas, setMedidas] = useState<{
    readonly menu: { readonly w: number; readonly h: number };
    readonly area: Area;
  } | null>(null);
  const hayMenu = !!menu && !!selPant;
  useLayoutEffect(() => {
    const el = menuRef.current;
    const tab = escenario.current;
    if (!hayMenu || !el || !tab) return;
    const r = tab.getBoundingClientRect();
    const sig = {
      menu: { w: el.offsetWidth, h: el.offsetHeight },
      area: {
        x0: Math.max(0, -r.left),
        y0: Math.max(0, -r.top),
        x1: Math.min(tam.w, window.innerWidth - r.left),
        y1: Math.min(tam.h, window.innerHeight - r.top),
      },
    };
    setMedidas((m) => (JSON.stringify(m) === JSON.stringify(sig) ? m : sig));
  });
  const posMenu = selPant
    ? colocarMenuDespliegue(
        {
          izquierda: selPant.x - hw * c.s,
          derecha: selPant.x + hw * c.s,
          abajo: selPant.y + hh * c.s,
        },
        medidas?.menu ?? { w: 190, h: 190 },
        medidas?.area ?? { x0: 0, y0: 0, x1: tam.w, y1: tam.h },
      )
    : null;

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
      data-region={region}
      data-arte={conArte ? "true" : "false"}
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
          {conArte ? (
            <SueloArteSvg mapa={mapa} proj={proj} region={region} id="cdp" onFallo={fallo} />
          ) : (
            <Meseta celdas={celdas} hw={hw} hh={hh} caida={proj.relief} id="cdp" color={0x6fae3e} />
          )}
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
            .filter((a) => !conAsset.has(`${a.x},${a.y}`))
            .sort((a, b) => a.c.y - b.c.y)
            .map((a) =>
              a.t === "terrain.tree" ? (
                <Arbol key={`${a.x}-${a.y}`} c={a.c} hw={hw} k={a.x * 7 + a.y} />
              ) : (
                <Rocas key={`${a.x}-${a.y}`} c={a.c} hw={hw} k={a.x * 7 + a.y} />
              ),
            )}
        </svg>
        {obstaculos.map((o) => (
          <img
            key={`o-${o.x}-${o.y}`}
            className={`cdp-obstaculo${tapan.has(`${o.x},${o.y}`) ? " cdp-obstaculo--tapa" : ""}${enZona.has(k([o.x, o.y])) || enRival.has(k([o.x, o.y])) ? " cdp-obstaculo--capa" : ""}`}
            src={o.im.src}
            width={o.w}
            height={o.h}
            alt=""
            aria-hidden="true"
            data-obstaculo={o.id}
            data-casilla={`${o.x},${o.y}`}
            style={{
              left: Math.round(o.c.x),
              top: Math.round(o.c.y + o.base),
              zIndex: z([o.x, o.y], 0),
              transform: `translate(-50%, -100%)${(o.x * 7 + o.y * 3) % 2 ? " scaleX(-1)" : ""}`,
            }}
            onError={() => fallo(o.id)}
          />
        ))}
        {[...piezas]
          .sort((a, b) => a.cell[0] + a.cell[1] - (b.cell[0] + b.cell[1]))
          .map((p) => {
            const w = proj.cellToWorld(p.cell);
            const propia = p.bando === "compania";
            const im = arteDe(p);
            const aro = im ? imagenAro(p.rango) : undefined;
            const contenido = im ? (
              <>
                <span className={`cdp-base cdp-base--${p.bando}`} />
                {aro && (
                  <img
                    className="cdp-aro"
                    src={aro.src}
                    width={aro.w * escalaAro(im.w)}
                    height={aro.h * escalaAro(im.w)}
                    alt=""
                    data-aro={aroDe(p.rango)}
                  />
                )}
                <img
                  className={`cdp-arte-sprite${propia ? "" : " cdp-arte-sprite--espejo"}`}
                  src={im.src}
                  width={im.w}
                  height={im.h}
                  alt=""
                  onError={() => fallo(im.src)}
                />
                {p.vida !== null && (
                  <span className="cdp-vida">
                    <i style={{ width: `${Math.round(p.vida * 100)}%` }} />
                  </span>
                )}
              </>
            ) : (
              <>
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
            const pos: CSSProperties = im
              ? { left: w.x, top: w.y + pies, zIndex: z(p.cell, 1) }
              : { left: w.x, top: w.y, zIndex: 10 + p.cell[0] + p.cell[1] };
            const arte = im ? " cdp-pieza--arte" : "";
            const silueta =
              im && tapadas.has(p.key) ? (
                <img
                  key={`s-${p.key}`}
                  className={`cdp-silueta cdp-silueta--${p.bando}${propia ? "" : " cdp-arte-sprite--espejo"}`}
                  src={im.src}
                  width={im.w}
                  height={im.h}
                  alt=""
                  aria-hidden="true"
                  data-tapada={p.key}
                  style={{ left: w.x, top: w.y + pies }}
                />
              ) : null;
            return [
              propia ? (
                <button
                  key={p.key}
                  type="button"
                  className={`cdp-pieza cdp-pieza--${p.bando}${arte}${senalada === p.key ? " cdp-pieza--senalada" : ""}${automatico ? " cdp-pieza--auto" : ""}`}
                  style={pos}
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
                  className={`cdp-pieza cdp-pieza--rival${arte}`}
                  style={pos}
                  data-testid={`senda-pieza-rival-${p.key}`}
                  role="img"
                  aria-label={p.nombre}
                  data-marca={p.marca}
                >
                  {contenido}
                </span>
              ),
              silueta,
            ];
          })}
      </div>
      {menu && posMenu && (
        <div
          ref={menuRef}
          className="cdp-menu-ancla"
          data-testid="cdp-menu-ancla"
          data-lado={posMenu.lado}
          data-subido={posMenu.subido ? "true" : "false"}
          style={{ left: posMenu.x, top: posMenu.y }}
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

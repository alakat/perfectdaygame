/**
 * Mapa del acto y pantalla de descansar (ESP-011 §5.5 y §5.8; BRIEF-C, C2-01). El acto es un grafo de paradas con
 * un icono por tipo; pulsar una parada la selecciona y el panel de detalle enseña lo que da `arrivals()`: tramos de
 * marcha, llegada, luz con su efecto por unidad (`Llegada.ajustes`), riesgo y, en combate, la plantilla del rival
 * con sus asaltos y sus avisos (`Llegada.rival`). «Marchar» confirma. El cliente no calcula tramos, costes ni curas:
 * la cabecera marca dónde se acabaría (`llegada`). DEC-060, DEC-065, DEC-079.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  arrivals,
  clockParts,
  deadline,
  deadlineReinforcements,
  effectiveConfig,
  utPerStretch,
  restOptions,
  slotAt,
  unitMaxPv,
  type Llegada,
  type OpcionDescanso,
  type Parada,
  type RunState,
  type SendaCtx,
  type TipoDescanso,
  type TipoParada,
} from "@perfectday/senda";
import { ayudaDe, ICONO_PARADA } from "../../game/ayuda";
import {
  FRANJA_TEXTO,
  formatFranja,
  formatMomento,
  formatTramos,
  LUZ_TEXTO,
  motivoTexto,
  pct,
} from "../../game/senda/format";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import { BarraTramos, BotonCartucho, Flotante, SpriteUnidad, Ventana } from "../cartucho";
import { Ajustes, AsaltosRival, AvisosRival, ChipModificador, IconoLuz } from "./comun";
import { ConfirmarMarchaNoche } from "./ConfirmarMarchaNoche"; // P-10
import { AvisosMarcha } from "./AvisosMarcha"; // Ola 4, A-17
import { DiaPerfecto } from "./DiaPerfecto"; // Ola 4, A-18
import { EnciclopediaSenda } from "./EnciclopediaSenda"; // Ola 4, A-22
import { Arbol, Bloque, DefsIso, Meseta, pts, rejilla, Rocas, ruido, tono } from "./isoSvg";
import { arteImagen } from "../../art/assets";
import { EscenaFondo, Objeto, useArte } from "../cartucho/Arte";
import "./cartucho-senda-b.css"; // EXP-CARTUCHO carril B (DEC-086)

export const TIPO_TEXTO: Readonly<Record<TipoParada, string>> = {
  batalla: "Batalla",
  elite: "Élite",
  jefe: "Jefe del acto",
  encrucijada: "Encrucijada",
  campamento: "Campamento",
  mercado: "Mercado",
};
/** Icono de cada tipo de parada (id `ui.*` de la biblioteca de arte; BRIEF-C, C1-01). */
export const TIPO_ICONO: Readonly<Record<TipoParada, string>> = ICONO_PARADA;

type EstadoParada = "visitada" | "actual" | "elegible" | "futura";

/** Por qué no se puede elegir una parada (solo explica: qué paradas son elegibles lo dice `arrivals()`). */
function motivoParada(p: Parada, actual: Parada | null, estado: EstadoParada): string | null {
  if (estado === "elegible") return null;
  if (estado === "actual") return "Aquí estás.";
  if (estado === "visitada") return "Ya la has superado.";
  if (!actual || actual.acto !== p.acto)
    return "Aún no se puede llegar: está más adelante en el acto.";
  if (p.etapa <= actual.etapa) return "Quedó atrás: la senda solo avanza.";
  if (p.etapa === actual.etapa + 1) return motivoTexto("PARADA_NO_CONECTADA");
  return "Aún no se puede llegar: está a más de una marcha.";
}

interface MapaProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (paradaId: string) => void;
  readonly onDescansar: () => void;
  /** Reloj de llegada que se previsualiza en la cabecera (undefined: ninguno). */
  readonly onPrevisualizar?: (reloj: number | undefined) => void;
  /** Abre la ficha de una unidad de la compañía. */
  readonly onFicha?: (key: string) => void;
  /** Abre la ficha de una unidad rival (arquetipo y rango). */
  readonly onFichaRival?: (unitId: string, rank: number) => void;
}

interface Punto {
  readonly x: number;
  readonly y: number;
}
interface Camino {
  readonly id: string;
  readonly de: Punto;
  readonly a: Punto;
  readonly tramos: number;
  readonly abierto: boolean;
  /** Ya recorrido (EXP-CARTUCHO: se apaga). */
  readonly recorrido: boolean;
}

// EXP-CARTUCHO (DEC-086, mockup cartucho-v3/03-mapa-a): grafo minimalista sobre un relieve isométrico oscuro y
// apagado. Las paradas son iconos sobre pedestales; las elegibles brillan; lo recorrido se apaga.
const COL = 190;
const FILA = 118;
const MARGEN_X = 110;
/** DEC-084: alto del mapa según las filas que usa el acto (antes, siempre tres): sin franjas vacías. */
const altoMapa = (filas: number) => Math.max(2, filas) * FILA + 190;
/**
 * DEC-123 (ola 7): un acto de más de `COLUMNAS_SIN_DESPLAZAR` columnas no se encoge para caber: el mapa se dibuja a
 * `ESCALA_LARGO` (o menos, si no cabe en alto) y se desplaza en horizontal dentro de su escenario.
 */
const COLUMNAS_SIN_DESPLAZAR = 7;
const ESCALA_LARGO = 0.82;
/** Fracción del ancho visible a la que queda la parada actual al abrir el mapa. */
const POSICION_ACTUAL = 0.3;
/** Semiejes de las losas del relieve y del pedestal de una parada. */
const HW = 30;
const HH = 15;
const PEDESTAL = { hw: 30, hh: 15, alto: 12 };

/** Distancia de `p` al segmento a–b. */
function aSegmento(p: Punto, a: Punto, b: Punto): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Curva de un camino (tangentes horizontales) y punto en `t`. */
const curva = (c: Camino) => {
  const dx = (c.a.x - c.de.x) / 2;
  return {
    d: `M${c.de.x},${c.de.y} C${c.de.x + dx},${c.de.y} ${c.a.x - dx},${c.a.y} ${c.a.x},${c.a.y}`,
    en: (t: number): Punto => {
      const u = 1 - t;
      const x =
        u * u * u * c.de.x +
        3 * u * u * t * (c.de.x + dx) +
        3 * u * t * t * (c.a.x - dx) +
        t ** 3 * c.a.x;
      const y =
        u * u * u * c.de.y + 3 * u * u * t * c.de.y + 3 * u * t * t * c.a.y + t ** 3 * c.a.y;
      return { x, y };
    },
  };
};

/** Marcas de un camino: un punto por tramo de marcha a lo largo de la curva (ESP-011 §5.5). */
function Pastilla({ c }: { c: Camino }) {
  const k = curva(c);
  return (
    <g className="senda-pastilla cm-marcas" data-marcas={c.tramos}>
      {Array.from({ length: c.tramos }, (_, i) => {
        const p = k.en(0.3 + (0.4 * (i + 0.5)) / c.tramos);
        return <circle key={i} className="senda-pastilla-marca cm-marca" cx={p.x} cy={p.y} r={5} />;
      })}
    </g>
  );
}

/** Relieve del acto: losas oscuras alrededor del grafo, con cortado infinito y algún árbol o roca apagados. */
function Relieve({
  ancho,
  alto,
  puntos,
  caminos,
}: {
  ancho: number;
  alto: number;
  puntos: readonly Punto[];
  caminos: readonly Camino[];
}) {
  const celdas = rejilla(10, 40, ancho - 10, alto - 70, HW, HH).flatMap(({ c, i, j }) => {
    const d = Math.min(
      ...puntos.map((p) => Math.hypot((p.x - c.x) * 0.8, p.y - c.y)),
      ...caminos.map((k) => aSegmento(c, k.de, k.a)),
    );
    const r = 70 + 46 * ruido(i, j, 7);
    if (d > r) return [];
    const k = i * 31 + j;
    return [{ c, k, color: tono(0x3b5a2c, -0.05 - 0.18 * ruido(i, j, 3)) }];
  });
  const adornos = celdas.filter(
    ({ c, k }) =>
      ruido(k, 1, 9) > 0.86 &&
      puntos.every((p) => Math.hypot(p.x - c.x, p.y - c.y) > 70) &&
      caminos.every((x) => aSegmento(c, x.de, x.a) > 26),
  );
  return (
    <g className="cm-relieve" aria-hidden="true">
      {[0.12, 0.36, 0.62, 0.85].map((f, i) => {
        const x = ancho * f;
        const h = 60 + 40 * ruido(i, 2, 5);
        return (
          <polygon
            key={i}
            className="cm-monte"
            points={pts([
              { x: x - 160, y: 70 },
              { x: x - 30, y: 70 - h },
              { x: x, y: 70 - h + 14 },
              { x: x + 40, y: 70 - h - 10 },
              { x: x + 170, y: 70 },
            ])}
          />
        );
      })}
      <Meseta
        celdas={celdas}
        hw={HW}
        hh={HH}
        caida={150}
        id="cm"
        color={0x3b5a2c}
        hierba={0x355226}
      />
      {adornos.map(({ c, k }) =>
        ruido(k, 4, 4) > 0.5 ? (
          <Arbol key={`a${k}`} c={c} hw={HW} k={k} apagado={-0.45} />
        ) : (
          <Rocas key={`r${k}`} c={c} hw={HW} k={k} apagado={-0.45} />
        ),
      )}
    </g>
  );
}

/**
 * EXP-ARTE (DEC-089): relieve del acto con la escena aprobada de su región (`escena-mapa-<acto>`): una isla flotante
 * cuya pradera vacía (un rombo de 1190×355 px centrado en (800, 522) de la imagen) se escala para que el grafo quepa
 * dentro, con su vacío oscuro alrededor. Sin escena, el relieve procedural.
 */
const ISLA = { cx: 800, cy: 522, ancho: 1190 };

function RelieveEscena({
  id,
  ancho,
  medio,
  respaldo,
}: {
  id: string;
  ancho: number;
  medio: number;
  respaldo: ReactNode;
}) {
  const img = arteImagen(id);
  const disponible = useArte(id);
  if (!img || !disponible) return <>{respaldo}</>;
  const k = (ancho * 1.25) / ISLA.ancho;
  return (
    <image
      href={img.src}
      x={ancho / 2 - ISLA.cx * k}
      y={medio - ISLA.cy * k}
      width={img.w * k}
      height={img.h * k}
      className="cm-escena"
      data-escena={id}
      preserveAspectRatio="none"
    />
  );
}

/** Peana de piedra de una parada (`objeto-peana-parada`), centrada en su cara de arriba; si falta, el bloque. */
function PeanaParada({
  c,
  hw,
  className,
  respaldo,
}: {
  c: Punto;
  hw: number;
  className?: string;
  respaldo: ReactNode;
}) {
  const img = arteImagen("objeto-peana-parada");
  const disponible = useArte("objeto-peana-parada");
  if (!img || !disponible) return <>{respaldo}</>;
  const w = hw * 2.6;
  const h = (w * img.h) / img.w;
  return (
    <image
      href={img.src}
      x={c.x - w / 2}
      y={c.y - h * 0.34}
      width={w}
      height={h}
      className={["cm-peana", className].filter(Boolean).join(" ")}
      data-objeto="objeto-peana-parada"
    />
  );
}

/** Mapa del acto en curso (ESP-008 §5; ESP-011 §5.5): grafo, ventana de la parada elegida y lista de compañía. */
export function Mapa({
  ctx,
  run,
  onElegir,
  onDescansar,
  onPrevisualizar,
  onFicha,
  onFichaRival,
}: MapaProps) {
  const llegadas = arrivals(ctx, run);
  const config = effectiveConfig(ctx, run.ascension);
  const [elegida, setElegida] = useState<string | null>(null);
  const desplaza = useRef<HTMLDivElement>(null);
  // DEC-123: en un acto largo, la ventana de la parada sale hacia donde hay sitio en lo que se ve, no en el acto.
  const [ladoVisible, setLadoVisible] = useState<"izq" | "der" | null>(null);
  const [verCompania, setVerCompania] = useState(false);
  const [reglas, setReglas] = useState(false); // Ola 4, A-22
  // Marcha que empieza de noche (con riesgo de mal encuentro): se confirma antes de marchar. P-10: la confirmación
  // sale junto al botón «Marchar» que la abrió (`ancla`), no debajo del mapa.
  const [nocturna, setNocturna] = useState<{
    readonly llegada: Llegada;
    readonly ancla: HTMLElement | null;
  } | null>(null);
  const porId = new Map(llegadas.map((l) => [l.paradaId, l]));
  const marchar = (paradaId: string, ancla?: HTMLElement) => {
    const l = porId.get(paradaId);
    if (l && l.riesgo > 0) setNocturna({ llegada: l, ancla: ancla ?? null });
    else onElegir(paradaId);
  };
  const ver = (l: Llegada | undefined) => onPrevisualizar?.(l?.reloj);
  const seleccionar = (id: string) => {
    setElegida(id);
    setLadoVisible(centrar(id));
    setNocturna(null); // P-10: la confirmación era de la parada anterior
    ver(porId.get(id));
  };
  const actualId = run.visitadas[run.visitadas.length - 1] ?? null;
  const actual = actualId ? (run.paradas[actualId] ?? null) : null;
  // El acto que se ve es el de las paradas elegibles (tras vencer a un jefe, el siguiente).
  const actoNum =
    (llegadas[0] ? run.paradas[llegadas[0].paradaId]?.acto : undefined) ?? actual?.acto ?? 1;
  const acto = ctx.config.actos[actoNum - 1];
  const paradas = Object.values(run.paradas)
    .filter((p) => p.acto === actoNum)
    .sort((a, b) => a.etapa - b.etapa || a.id.localeCompare(b.id));
  const actualEnActo = actual && actual.acto === actoNum ? actual : null;
  const estado = (p: Parada): EstadoParada =>
    p.id === actualId
      ? "actual"
      : porId.has(p.id)
        ? "elegible"
        : run.visitadas.includes(p.id)
          ? "visitada"
          : "futura";

  // Columnas: entrada al acto y una por etapa (el jefe ocupa la última); filas centradas en cada etapa.
  const etapas = Math.max(1, ...paradas.map((p) => p.etapa));
  const ancho = COL * etapas + MARGEN_X * 2;
  const filasMax = Math.max(
    1,
    ...Array.from({ length: etapas }, (_, k) => paradas.filter((p) => p.etapa === k + 1).length),
  );
  const ALTO = altoMapa(filasMax);
  const medio = ALTO / 2 + 10;
  const pos = new Map<string, Punto>();
  for (let e = 1; e <= etapas; e++) {
    const fila = paradas.filter((p) => p.etapa === e);
    fila.forEach((p, i) => {
      // Ligera deriva isométrica: cada fila baja un poco hacia la derecha.
      pos.set(p.id, {
        x: MARGEN_X + COL * e + (i - (fila.length - 1) / 2) * 18,
        y: medio + (i - (fila.length - 1) / 2) * FILA,
      });
    });
  }
  const entrada = { x: MARGEN_X - 20, y: medio };
  // La entrada al acto sale del inicio (o del jefe del acto anterior); el resto, de parada a parada.
  const caminos: Camino[] = [];
  for (const p of paradas) {
    const a = pos.get(p.id);
    if (!a) continue;
    if (p.entrada !== null)
      caminos.push({
        id: `entrada-${p.id}`,
        de: entrada,
        a,
        tramos: p.entrada,
        abierto: porId.has(p.id) && !actualEnActo,
        recorrido: actualEnActo !== null && run.visitadas.includes(p.id),
      });
    for (const c of p.siguientes) {
      const b = pos.get(c.a);
      if (b)
        caminos.push({
          id: `${p.id}-${c.a}`,
          de: a,
          a: b,
          tramos: c.tramos,
          abierto: p.id === actualId && porId.has(c.a),
          recorrido: run.visitadas.includes(p.id) && run.visitadas.includes(c.a),
        });
    }
  }
  const franja = slotAt(config, run.reloj);
  const reloj = clockParts(config, run.reloj);
  const lider = run.compania[0];
  const liderDef = lider ? ctx.catalog.units[lider.unitId] : undefined;
  const sel = elegida ? (run.paradas[elegida] ?? null) : null;
  const selPos = sel ? pos.get(sel.id) : undefined;
  // Ventana al lado de la parada (no tapa las otras elegibles, que están en la misma columna): a la derecha en la
  // primera mitad del mapa, a la izquierda en la segunda.
  const largo = etapas + 1 > COLUMNAS_SIN_DESPLAZAR;
  const lado =
    largo && ladoVisible ? ladoVisible : selPos && selPos.x / ancho > 0.55 ? "izq" : "der";
  /** Px de contenido de un punto del mapa y caja visible del desplazamiento (null si no hay que desplazar). */
  const geometria = (x: number) => {
    const el = desplaza.current;
    if (!largo || !el || el.scrollWidth <= el.clientWidth) return null;
    return { el, px: (x / ancho) * el.scrollWidth, max: el.scrollWidth - el.clientWidth };
  };
  /** Centra la parada en lo que se ve y dice a qué lado cabe su ventana. */
  function centrar(id: string): "izq" | "der" | null {
    const q = pos.get(id);
    const g = q ? geometria(q.x) : null;
    if (!q || !g) return null;
    const destino = Math.max(0, Math.min(g.max, g.px - g.el.clientWidth / 2));
    g.el.scrollTo?.({ left: destino, behavior: "smooth" });
    return (g.px - destino) / g.el.clientWidth > 0.55 ? "izq" : "der";
  }
  // Al abrir el mapa o al cambiar de parada o de acto, la parada actual (o la entrada) queda a la vista.
  const xActual = (actualEnActo ? pos.get(actualEnActo.id)?.x : undefined) ?? entrada.x;
  useEffect(() => {
    const g = geometria(xActual);
    if (g)
      g.el.scrollLeft = Math.max(0, Math.min(g.max, g.px - g.el.clientWidth * POSICION_ACTUAL));
  }, [actoNum, actualId, largo]);

  return (
    <main
      className="senda-mapa cm-mapa"
      data-testid="senda-mapa"
      data-franja={franja}
      data-acto={actoNum}
    >
      <div className="c-escenario cm-escenario">
        <div
          ref={desplaza}
          className={`cm-desplaza${largo ? " cm-desplaza--largo" : ""}`}
          data-testid="senda-mapa-desplaza"
          data-largo={largo ? "true" : "false"}
        >
          <div
            className="cm-mundo"
            style={{
              aspectRatio: `${ancho} / ${ALTO}`,
              width: largo
                ? `calc(min(${Math.round(ALTO * ESCALA_LARGO)}px, 100vh - 290px) * ${(ancho / ALTO).toFixed(3)})`
                : `min(100%, calc((100vh - 260px) * ${(ancho / ALTO).toFixed(3)}))`,
            }}
          >
            <svg
              className="senda-mapa-svg cm-svg"
              data-testid="senda-mapa-svg"
              viewBox={`0 0 ${ancho} ${ALTO}`}
              role="group"
              aria-label={`Mapa de ${acto?.name ?? "la senda"}`}
            >
              <DefsIso id="cm" />
              <RelieveEscena
                id={`escena-mapa-${acto?.id ?? "marca"}`} // DEC-089: la escena de la región del acto
                ancho={ancho}
                medio={medio}
                respaldo={
                  <Relieve
                    ancho={ancho}
                    alto={ALTO}
                    puntos={[entrada, ...pos.values()]}
                    caminos={caminos}
                  />
                }
              />
              {caminos.map((c) => (
                <g
                  key={`c-${c.id}`}
                  className={`cm-camino${c.abierto ? " cm-camino--abierto senda-camino-abierto" : ""}${c.recorrido ? " cm-camino--recorrido" : ""}`}
                  data-testid={`senda-camino-${c.id}`}
                  data-tramos={c.tramos}
                >
                  <title>{formatTramos(c.tramos)} de marcha</title>
                  <path d={curva(c).d} className="cm-camino-borde" />
                  <path d={curva(c).d} className="senda-camino cm-camino-trazo" />
                  <Pastilla c={c} />
                </g>
              ))}
              <g data-testid="senda-nodo-entrada" className="cm-nodo cm-nodo--entrada">
                <PeanaParada
                  c={{ x: entrada.x, y: entrada.y + 6 }}
                  hw={PEDESTAL.hw * 0.8}
                  respaldo={
                    <Bloque
                      c={{ x: entrada.x, y: entrada.y + 6 }}
                      hw={PEDESTAL.hw * 0.8}
                      hh={PEDESTAL.hh * 0.8}
                      alto={PEDESTAL.alto}
                      color={0x6c6a75}
                    />
                  }
                />
                <Placa
                  x={entrada.x}
                  y={entrada.y + 40}
                  texto={actoNum === 1 ? "Inicio" : "Entrada"}
                />
                {!actualEnActo && liderDef && lider && (
                  <EstasAqui x={entrada.x} y={entrada.y} def={liderDef} unitId={lider.unitId} />
                )}
              </g>
              {paradas.map((p) => {
                const q = pos.get(p.id);
                if (!q) return null;
                const e = estado(p);
                const l = porId.get(p.id);
                const motivo = motivoParada(p, actualEnActo, e);
                const etiqueta = `${TIPO_TEXTO[p.tipo]} (etapa ${p.etapa})${
                  l
                    ? `: llegarías el ${formatFranja(config, l.reloj).toLowerCase()}`
                    : `. ${motivo ?? ""}`
                }`;
                const grande = p.tipo === "jefe" ? 1.35 : 1;
                return (
                  <g
                    key={p.id}
                    className={`senda-nodo cm-nodo cm-nodo--${e} senda-nodo-${e}${elegida === p.id ? " cm-nodo--elegida senda-nodo--elegida" : ""}`}
                    data-testid={`senda-nodo-${p.id}`}
                    data-estado={e}
                    data-tipo={p.tipo}
                    data-elegida={elegida === p.id ? "true" : "false"}
                    role="button"
                    tabIndex={0}
                    aria-label={etiqueta}
                    aria-pressed={elegida === p.id}
                    onClick={() => seleccionar(p.id)}
                    onMouseEnter={() => l && ver(l)}
                    onMouseLeave={() => ver(elegida ? porId.get(elegida) : undefined)}
                    onFocus={() => l && ver(l)}
                    onBlur={() => ver(elegida ? porId.get(elegida) : undefined)}
                    onKeyDown={(ev: KeyboardEvent<SVGGElement>) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        seleccionar(p.id);
                      }
                    }}
                  >
                    <title>{l ? etiqueta : (motivo ?? etiqueta)}</title>
                    {e === "elegible" && (
                      <ellipse
                        cx={q.x}
                        cy={q.y + 6}
                        rx={PEDESTAL.hw * grande + 12}
                        ry={PEDESTAL.hh * grande + 7}
                        className="senda-nodo-latido cm-latido"
                      />
                    )}
                    <PeanaParada
                      c={{ x: q.x, y: q.y + 6 }}
                      hw={PEDESTAL.hw * grande}
                      className="cm-pedestal"
                      respaldo={
                        <Bloque
                          c={{ x: q.x, y: q.y + 6 }}
                          hw={PEDESTAL.hw * grande}
                          hh={PEDESTAL.hh * grande}
                          alto={PEDESTAL.alto}
                          color={e === "visitada" ? 0x55535c : 0x8a8794}
                          className="cm-pedestal"
                        />
                      }
                    />
                    <foreignObject
                      x={q.x - 24 * grande}
                      y={q.y - 44 * grande}
                      width={48 * grande}
                      height={48 * grande}
                    >
                      <Icono
                        id={TIPO_ICONO[p.tipo]}
                        size={Math.round(46 * grande)}
                        className="senda-nodo-icono cm-icono"
                      />
                    </foreignObject>
                    <Placa
                      x={q.x}
                      y={q.y + 30 + (grande - 1) * 20}
                      texto={TIPO_TEXTO[p.tipo]}
                      clase={`cm-placa--${e}`}
                    />
                    {l && (
                      <text x={q.x} y={q.y - 52 * grande} className="senda-nodo-llegada cm-llegada">
                        {formatFranja(config, l.reloj)}
                      </text>
                    )}
                    {e === "actual" && liderDef && lider && (
                      <EstasAqui x={q.x} y={q.y} def={liderDef} unitId={lider.unitId} />
                    )}
                  </g>
                );
              })}
            </svg>
            {sel && selPos && (
              <div
                className={`cm-ancla cm-ancla--${lado}`}
                style={{ left: `${(selPos.x / ancho) * 100}%`, top: `${(selPos.y / ALTO) * 100}%` }}
              >
                <DetalleParada
                  ctx={ctx}
                  run={run}
                  parada={sel}
                  llegada={porId.get(sel.id)}
                  motivo={motivoParada(sel, actualEnActo, estado(sel))}
                  estado={estado(sel)}
                  onMarchar={marchar}
                  onFichaRival={onFichaRival}
                  onCerrar={() => {
                    setElegida(null);
                    setLadoVisible(null);
                    setNocturna(null); // P-10: sin la ventana de la parada no queda botón al que anclarse
                    ver(undefined);
                  }}
                />
              </div>
            )}
          </div>
        </div>
        <Flotante esquina="sup-izq" variante="oscura" className="cm-acto">
          <h2 data-testid="senda-acto" data-acto={actoNum}>
            {acto?.name ?? `Acto ${actoNum}`}
          </h2>
          <p className="senda-nota" data-testid="senda-mapa-dia" data-dia={reloj.dia}>
            Acto {actoNum} de {ctx.config.actos.length} · día {reloj.dia} · {FRANJA_TEXTO[franja]}
          </p>
          {/* Ola 4, A-18: progreso del día perfecto a la vista donde se decide la marcha. */}
          <DiaPerfecto ctx={ctx} run={run} />
        </Flotante>
        {!sel && (
          <p className="cm-pista senda-nota" data-testid="senda-mapa-detalle">
            Pulsa una parada que brille para ver qué te espera.
          </p>
        )}
        <div className="cm-botonera">
          <BotonCartucho
            icono="ui.recurso.compania"
            data-testid="senda-compania-abrir"
            aria-expanded={verCompania}
            onClick={() => setVerCompania((v) => !v)}
          >
            Compañía ({run.compania.length})
          </BotonCartucho>
          <BotonCartucho
            icono="ui.tiempo.descanso"
            data-testid="senda-descansar"
            disabled={run.descansoUsado}
            onClick={onDescansar}
          >
            Descansar antes de marchar
          </BotonCartucho>
          {/* Ola 4, A-22: las reglas de La Senda (enciclopedia), desde la propia senda. */}
          <BotonCartucho
            icono="ui.senda.ensenanza"
            data-testid="senda-abrir-reglas"
            onClick={() => setReglas(true)}
          >
            Reglas
          </BotonCartucho>
          <EnciclopediaSenda
            config={config}
            utPorTramo={utPerStretch(ctx, run)}
            abierto={reglas}
            onCerrar={() => setReglas(false)}
          />
          {run.descansoUsado && (
            <span className="senda-nota cm-nota" data-testid="senda-descanso-usado">
              {motivoTexto("DESCANSO_USADO")}
            </span>
          )}
        </div>
        {verCompania && (
          <TiraCompania
            ctx={ctx}
            run={run}
            onFicha={onFicha}
            onCerrar={() => setVerCompania(false)}
          />
        )}
      </div>
      {nocturna && (
        <ConfirmarMarchaNoche
          config={config}
          llegada={nocturna.llegada}
          ancla={nocturna.ancla}
          onMarchar={() => {
            setNocturna(null);
            onElegir(nocturna.llegada.paradaId);
          }}
          onEsperar={() => {
            nocturna.ancla?.focus();
            setNocturna(null);
          }}
        />
      )}
    </main>
  );
}

/** Placa del nombre de una parada (marco dorado, letra pixelada). */
function Placa({ x, y, texto, clase }: { x: number; y: number; texto: string; clase?: string }) {
  const w = texto.length * 9 + 22;
  return (
    <g className={`cm-placa ${clase ?? ""}`}>
      <rect x={x - w / 2} y={y - 12} width={w} height={24} />
      <text x={x} y={y + 5} className="senda-nodo-texto">
        {texto}
      </text>
    </g>
  );
}

/** Marca de la parada actual: el sprite del líder de la compañía sobre el pedestal y «Estás aquí». */
function EstasAqui({
  x,
  y,
  def,
  unitId,
}: {
  x: number;
  y: number;
  def: Parameters<typeof SpriteUnidad>[0]["unit"];
  unitId: string;
}) {
  return (
    <g className="senda-estas-aqui cm-estas-aqui" data-testid="senda-estas-aqui">
      <foreignObject x={x + 8} y={y - 62} width={52} height={52}>
        <SpriteUnidad unit={def} unitId={unitId} size={52} bando="compania" />
      </foreignObject>
      <Placa x={x + 34} y={y - 74} texto="Estás aquí" clase="cm-placa--aqui" />
    </g>
  );
}

/**
 * Ventana de la parada seleccionada (ESP-011 §5.5), flotante sobre la parada: tipo, rival con sus sprites, unidades
 * y asaltos, tramos de marcha en barra, día y franja de llegada y «Marchar». Debajo, plegado, el efecto de la luz
 * en cada unidad, el riesgo y qué ofrece. Si la parada no es elegible, explica por qué.
 */
function DetalleParada({
  ctx,
  run,
  parada,
  llegada: l,
  motivo,
  estado,
  onMarchar,
  onFichaRival,
  onCerrar,
}: {
  ctx: SendaCtx;
  run: RunState;
  parada: Parada;
  llegada: Llegada | undefined;
  motivo: string | null;
  estado: EstadoParada | null;
  onMarchar: (paradaId: string, ancla?: HTMLElement) => void;
  onFichaRival: ((unitId: string, rank: number) => void) | undefined;
  onCerrar: () => void;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  const porFranja = config.reloj.tramosPorFranja;
  return (
    <Ventana
      como="aside"
      className="senda-mapa-detalle cm-detalle"
      data-testid="senda-mapa-detalle"
      data-parada={parada.id}
      data-tipo={parada.tipo}
      data-estado={estado ?? ""}
      titulo={
        <>
          <Icono id={TIPO_ICONO[parada.tipo]} size={22} /> {TIPO_TEXTO[parada.tipo]}
          <span className="senda-nota"> · etapa {parada.etapa}</span>
        </>
      }
      acciones={
        <button
          type="button"
          className="c-boton--plano cm-cerrar"
          aria-label="Cerrar"
          onClick={onCerrar}
        >
          <Icono id="ui.accion.cerrar" size={14} />
        </button>
      }
    >
      {!l ? (
        <>
          <p className="senda-aviso" data-testid={`senda-parada-motivo-${parada.id}`}>
            {motivo}
          </p>
          <p className="senda-nota" data-testid="senda-detalle-ofrece">
            {ayudaDe(TIPO_ICONO[parada.tipo]).texto}
          </p>
        </>
      ) : (
        <>
          {l.rival && (
            <section className="senda-detalle-rival cm-rival" data-testid="senda-detalle-rival">
              <h4>
                <span data-testid="senda-detalle-plantilla" data-plantilla={l.rival.plantillaId}>
                  {l.rival.name}
                </span>
              </h4>
              <AsaltosRival
                ctx={ctx}
                rival={l.rival}
                testid="senda-detalle-asaltos"
                {...(onFichaRival ? { onFicha: onFichaRival } : {})}
              />
              <p
                className="cm-cifras"
                data-testid="senda-detalle-rival-numero"
                data-unidades={l.rival.asaltos.reduce((n, a) => n + a.units.length, 0)}
                data-asaltos={l.rival.asaltos.length}
              >
                <Icono id="ui.recurso.compania" size={16} />{" "}
                {l.rival.asaltos.reduce((n, a) => n + a.units.length, 0)} unidades ·{" "}
                {l.rival.asaltos.length === 1
                  ? "un asalto"
                  : `${l.rival.asaltos.length} asaltos encadenados: los PV y las bajas se arrastran`}
              </p>
              <AvisosRival ctx={ctx} rival={l.rival} testid="senda-detalle-avisos" />
              {/* A-06: el modificador de la batalla, a la vista antes de marchar (lo da `arrivals`). */}
              <ChipModificador
                config={config}
                id={l.modificador}
                testid="senda-detalle-modificador"
              />
            </section>
          )}
          <p
            className="senda-llegada cm-llegada-linea"
            data-testid={`senda-llegada-${parada.id}`}
            data-tramos={l.tramos}
            data-reloj={l.reloj}
            data-franja={l.franja}
            data-luz={l.luz}
            data-riesgo={l.riesgo}
          >
            <BarraTramos
              total={Math.max(l.tramos, porFranja)}
              actual={0}
              llegada={l.tramos}
              etiqueta={`Marcha de ${formatTramos(l.tramos)}`}
              className="cm-barra"
            />
            <span>
              Marcha de {formatTramos(l.tramos)} · llegarías el{" "}
              {formatFranja(config, l.reloj).toLowerCase()} · <IconoLuz luz={l.luz} /> luz de{" "}
              {LUZ_TEXTO[l.luz]}
            </span>
            <span className="pd-sr">({formatMomento(config, l.reloj)})</span>
          </p>
          {l.refuerzosPlazo > 0 && (
            <p
              className="senda-aviso"
              data-testid={`senda-llegada-recargo-${parada.id}`}
              data-refuerzos={l.refuerzosPlazo}
            >
              <Icono id="ui.tiempo.plazo" size={16} /> Plazo vencido: el rival trae{" "}
              {l.refuerzosPlazo} {l.refuerzosPlazo === 1 ? "refuerzo" : "refuerzos"}
            </p>
          )}
          {l.riesgo > 0 && (
            <p
              className="senda-aviso"
              data-testid={`senda-llegada-riesgo-${parada.id}`}
              data-riesgo={l.riesgo}
            >
              <Icono id="ui.senda.malencuentro" size={16} /> Marcha nocturna: riesgo de mal
              encuentro {pct(l.riesgo)}
            </p>
          )}
          {/* Ola 4, A-17: días que se cierran, vigilia y penalizaciones de la llegada, antes de marchar. */}
          <AvisosMarcha ctx={ctx} run={run} llegada={l} />
          <BotonCartucho
            variante="principal"
            className="senda-principal cm-marchar"
            data-testid="senda-marchar"
            onClick={(e) => onMarchar(parada.id, e.currentTarget)} // P-10: el botón ancla la confirmación
          >
            Marchar
            <span className="pd-sr"> a {TIPO_TEXTO[parada.tipo].toLowerCase()}</span>
          </BotonCartucho>
          <details className="cm-mas">
            <summary>Qué ofrece y efecto de la luz en tu compañía</summary>
            <p className="senda-nota" data-testid="senda-detalle-ofrece">
              {ayudaDe(TIPO_ICONO[parada.tipo]).texto}
            </p>
            <ul className="senda-detalle-ajustes cm-ajustes" data-testid="senda-detalle-ajustes">
              {run.compania.map((u) => {
                const def = ctx.catalog.units[u.unitId];
                return (
                  <li key={u.key} data-testid={`senda-detalle-ajustes-${u.key}`}>
                    {def && <SpriteUnidad unit={def} unitId={u.unitId} size={26} />}{" "}
                    <strong>{u.nombre}</strong>:{" "}
                    <Ajustes
                      lista={l.ajustes[u.key] ?? []}
                      testid={`senda-ajustes-llegada-${u.key}`}
                      vacio="sin cambios"
                    />
                  </li>
                );
              })}
            </ul>
          </details>
        </>
      )}
    </Ventana>
  );
}

/**
 * Compañía (ESP-011 §5.5) en una ventana que se abre con «Compañía (N)»: una tarjeta por unidad con su sprite, PV,
 * Experiencia y estado; pulsarla abre su ficha. Debajo, las plazas de despliegue.
 */
function TiraCompania({
  ctx,
  run,
  onFicha,
  onCerrar,
}: {
  ctx: SendaCtx;
  run: RunState;
  onFicha: ((key: string) => void) | undefined;
  onCerrar: () => void;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  return (
    <Flotante
      esquina="inf-izq"
      className="senda-tira cm-compania"
      data-testid="senda-tira-compania"
      titulo={`Compañía (${run.compania.length})`}
      acciones={
        <button
          type="button"
          className="c-boton--plano cm-cerrar"
          aria-label="Cerrar la compañía"
          data-testid="senda-compania-cerrar"
          onClick={onCerrar}
        >
          <Icono id="ui.accion.cerrar" size={14} />
        </button>
      }
    >
      <ul className="senda-tira-tarjetas cm-tarjetas">
        {run.compania.map((u) => {
          const def = ctx.catalog.units[u.unitId];
          const max = unitMaxPv(ctx, run, u.key);
          const afl = u.aflicciones
            .map((a) => config.aflicciones.lista.find((x) => x.id === a.id)?.name ?? a.id)
            .join(", ");
          return (
            <li key={u.key}>
              <button
                type="button"
                className="senda-tira-tarjeta cm-tarjeta"
                data-testid={`senda-tarjeta-${u.key}`}
                aria-label={`Ficha de ${u.nombre}`}
                disabled={!onFicha}
                onClick={() => onFicha?.(u.key)}
              >
                {def && (
                  <SpriteUnidad
                    unit={def}
                    unitId={u.unitId}
                    size={48}
                    bando="compania"
                    rango={u.rank} // DEC-090
                  />
                )}
                <span className="senda-tira-datos">
                  <strong>{u.nombre}</strong>
                  <span className="senda-nota">
                    {def?.name ?? u.unitId} · R{u.rank}
                  </span>
                  <span>
                    <Icono id="ui.recurso.pv" size={14} /> {u.pv}/{max}{" "}
                    <Icono id="ui.recurso.exp" size={14} /> {u.experiencia}
                  </span>
                  {afl && (
                    <span className="senda-etiqueta-aviso">
                      <Icono id="ui.recurso.afliccion" size={14} /> {afl}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="senda-tira-pie" data-testid="senda-tira-plazas" data-plazas={run.plazas}>
        <Icono id="ui.recurso.plaza" size={18} /> Plazas de despliegue: {run.plazas} de{" "}
        {config.compania.plazasMax}
      </p>
    </Flotante>
  );
}

/** Qué es cada descanso, con los tramos de la configuración efectiva (no hay números escritos aquí). */
function descansoEfecto(ctx: SendaCtx, run: RunState, d: TipoDescanso): string {
  const c = effectiveConfig(ctx, run.ascension).descansos;
  if (d === "alto") return `Un alto de ${formatTramos(c.alto.tramos)}`;
  return `Acampar hasta el siguiente ${d === "acamparAlba" ? "alba" : "ocaso"}`;
}

/** Icono de cada descanso (EXP-CARTUCHO: taza para el alto, tienda para acampar, hoguera para la vigilia). */
const ICONO_DESCANSO: Readonly<Record<TipoDescanso, string>> = {
  alto: "ui.tiempo.descanso",
  acamparAlba: "ui.senda.campamento",
  acamparOcaso: "ui.senda.campamento",
};

interface TarjetaDescansoProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly o: OpcionDescanso;
  /** Prefijo de los data-testid: «senda-descanso» en el mapa, «senda-campamento» en un campamento. */
  readonly prefijo: string;
  /** Líneas propias del lugar (en un campamento: qué aflicciones quita). */
  readonly extra?: ReactNode;
  readonly onElegir: (descanso: TipoDescanso) => void;
  /** Reloj al que se llegaría, para la cabecera (undefined: ninguno). */
  readonly onPrevisualizar?: ((reloj: number | undefined) => void) | undefined;
  /** Segmentos de la barra de tramos (EXP-CARTUCHO): la del descanso más largo, para comparar a simple vista. */
  readonly escala?: number;
}

/**
 * Un descanso con su coste, el tramo en que termina, lo que cura, la vigilia y el riesgo (ESP-008 §8.3; ESP-011 §5.8;
 * BRIEF-C, C2-08): una marca por tramo que consume y cuántos tramos de plazo quedarían. Si haría vencer el plazo, lo
 * avisa en rojo con los refuerzos (`deadlineReinforcements`) y pide confirmación. DEC-065, DEC-079.
 * EXP-CARTUCHO (mockup cartucho-v2/10-descanso-a): ventana con icono, «N tramos · cura · precio» y barra de tramos.
 */
export function TarjetaDescanso({
  ctx,
  run,
  o,
  prefijo,
  extra,
  onElegir,
  onPrevisualizar,
  escala,
}: TarjetaDescansoProps) {
  const [confirmando, setConfirmando] = useState(false);
  const config = effectiveConfig(ctx, run.ascension);
  const plazo = deadline(ctx, run);
  const quedarian = plazo - o.hasta;
  const vence = quedarian < 0 && plazo - run.reloj >= 0;
  const refuerzos = vence ? deadlineReinforcements(ctx, run, o.hasta) : 0;
  const total = Math.max(escala ?? o.coste.tramos, o.coste.tramos);
  return (
    <li
      className={`senda-tarjeta senda-descanso cd-opcion${vence ? " senda-descanso--vence" : ""}${o.disponible ? "" : " cd-opcion--apagada"}`}
      onMouseEnter={() => onPrevisualizar?.(o.hasta)}
      onMouseLeave={() => onPrevisualizar?.(undefined)}
      onFocus={() => onPrevisualizar?.(o.hasta)}
      onBlur={() => onPrevisualizar?.(undefined)}
      data-testid={`${prefijo}-ficha-${o.descanso}`}
      data-coste={o.coste.provisiones}
      data-hasta={o.hasta}
      data-tramos={o.coste.tramos}
      data-cura={o.cura}
      data-pagado={o.pagado ? "true" : "false"}
      data-riesgo={o.riesgo}
      data-plazo={quedarian}
      data-vence={vence ? "true" : "false"}
    >
      <span className="cd-icono" aria-hidden="true">
        <Icono id={ICONO_DESCANSO[o.descanso]} size={44} />
      </span>
      <div className="cd-cuerpo">
        <h3>{o.texto}</h3>
        <p className="cd-resumen">
          {formatTramos(o.coste.tramos)} · cura {o.cura > 0 ? pct(o.cura) : "nada"} ·{" "}
          <Icono id="ui.recurso.prov" size={16} /> {o.coste.provisiones}
        </p>
        <span
          className="senda-marcas cd-marcas"
          data-testid={`${prefijo}-marcas-${o.descanso}`}
          data-marcas={o.coste.tramos}
          role="img"
          aria-label={`Consume ${formatTramos(o.coste.tramos)}`}
        >
          {Array.from({ length: o.coste.tramos }, (_, i) => (
            <span key={i} className="senda-marca" />
          ))}
          {Array.from({ length: total - o.coste.tramos }, (_, i) => (
            <span key={`v${i}`} className="cd-marca-vacia" />
          ))}
        </span>
        {extra && <ul className="cd-extra">{extra}</ul>}
        {vence && (
          <p
            className="senda-aviso senda-empeora cd-vence"
            role="alert"
            data-testid={`${prefijo}-vence-${o.descanso}`}
            data-refuerzos={refuerzos}
          >
            El plazo vencería: los rivales traerán {refuerzos}{" "}
            {refuerzos === 1 ? "refuerzo" : "refuerzos"}.
          </p>
        )}
        <details className="cd-mas">
          <summary>{descansoEfecto(ctx, run, o.descanso)}</summary>
          <ul>
            <li>
              Coste:{" "}
              {o.pagado ? (
                `${o.coste.provisiones} provisiones`
              ) : (
                <strong className="senda-aviso" data-testid={`${prefijo}-sin-cura-${o.descanso}`}>
                  sin provisiones: no cura (harían falta {o.coste.provisiones})
                </strong>
              )}
            </li>
            <li data-testid={`${prefijo}-hasta-${o.descanso}`}>
              <Icono id="ui.tiempo.descanso" size={16} /> Dura {formatTramos(o.coste.tramos)}: hasta
              el {formatMomento(config, o.hasta).toLowerCase()}
            </li>
            <li>Cura: {o.cura > 0 ? `${pct(o.cura)} de los PV de cada unidad` : "nada"}</li>
            {o.comoAlto && (
              <li data-testid={`${prefijo}-como-alto-${o.descanso}`}>
                Dura poco: cuenta como un alto (no termina la vigilia)
              </li>
            )}
            {o.terminaVigilia && (
              <li data-testid={`${prefijo}-termina-vigilia-${o.descanso}`}>Termina la vigilia</li>
            )}
            {o.riesgo > 0 && (
              <li data-testid={`${prefijo}-riesgo-${o.descanso}`}>
                Riesgo de mal encuentro al raso: {pct(o.riesgo)}
              </li>
            )}
            <li data-testid={`${prefijo}-plazo-${o.descanso}`}>
              <Icono id="ui.tiempo.plazo" size={16} />{" "}
              {quedarian >= 0
                ? `Quedarían ${formatTramos(quedarian)} de plazo`
                : `Acabaría ${formatTramos(-quedarian)} después del plazo`}
            </li>
          </ul>
        </details>
        {!o.disponible && <p className="senda-nota">{motivoTexto(o.motivo)}</p>}
      </div>
      <button
        type="button"
        className={`cd-elegir${vence ? " c-boton--peligro" : " c-boton--principal"}`}
        data-testid={`${prefijo}-${o.descanso}`}
        disabled={!o.disponible}
        onClick={() => (vence ? setConfirmando(true) : onElegir(o.descanso))}
      >
        {o.texto}
      </button>
      <Popup
        titulo="¿Descansar aunque venza el plazo?"
        abierto={confirmando}
        onCerrar={() => setConfirmando(false)}
        testId={`${prefijo}-confirmar-${o.descanso}`}
      >
        <p className="senda-empeora">
          Acabarías el {formatMomento(config, o.hasta).toLowerCase()}, {formatTramos(-quedarian)}{" "}
          después del plazo: los rivales traerán {refuerzos}{" "}
          {refuerzos === 1 ? "refuerzo" : "refuerzos"}.
        </p>
        <div className="botones">
          <button
            type="button"
            className="senda-principal"
            data-testid={`${prefijo}-confirmar-si-${o.descanso}`}
            onClick={() => {
              setConfirmando(false);
              onElegir(o.descanso);
            }}
          >
            Descansar igualmente
          </button>
          <button
            type="button"
            data-testid={`${prefijo}-confirmar-no-${o.descanso}`}
            onClick={() => setConfirmando(false)}
          >
            No
          </button>
        </div>
      </Popup>
    </li>
  );
}

/**
 * EXP-CARTUCHO (DEC-086, DEC-087; mockup cartucho-v2/10-descanso-a): escena de la hoguera, un claro isométrico
 * flotante con cortado infinito y las unidades de la compañía, cada una con su sprite, sentadas en troncos alrededor
 * del fuego. Es la propia compañía, no una imagen fija: cambia con quién la forma.
 *
 * EXP-ARTE (DEC-089): con los assets aprobados, el cielo es `escena-campamento`, la hoguera y las tiendas son
 * `objeto-hoguera` y `objeto-tienda`, y cada unidad se sienta en el suelo con su sprite en pose «sentado» (sin
 * troncos). Sin assets, todo procedural como antes.
 */
export function Hoguera({
  ctx,
  run,
  noche,
}: {
  ctx: SendaCtx;
  run: RunState;
  /** Luz de noche (cielo con luna); si no, crepúsculo. */
  noche: boolean;
}) {
  const W = 640;
  const H = 470;
  const hw = 34;
  const hh = 17;
  const centro = { x: W / 2, y: 250 };
  const N = 5; // radio del claro en casillas
  const celdas: { c: { x: number; y: number }; k: number; color: number }[] = [];
  for (let i = -N; i <= N; i++)
    for (let j = -N; j <= N; j++) {
      if (Math.abs(i) + Math.abs(j) > N + 1) continue;
      const c = { x: centro.x + (i - j) * hw, y: centro.y + (i + j) * hh };
      const k = (i + 20) * 41 + j + 20;
      celdas.push({ c, k, color: tono(0x5b8f34, -0.08 - 0.14 * ruido(i, j, 3)) });
    }
  const unidades = run.compania.slice(0, 10);
  const conArte = useArte("objeto-hoguera"); // DEC-089
  const tiendas = [
    { x: centro.x - 150, y: centro.y - 95 },
    { x: centro.x + 140, y: centro.y - 85 },
  ];
  const enPct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const n = Math.max(1, unidades.length);
  const sitios = unidades.map((u, i) => {
    const a = Math.PI * 0.5 + (i * 2 * Math.PI) / n + 0.3;
    return { u, x: centro.x + Math.cos(a) * 150, y: centro.y + Math.sin(a) * 78 };
  });
  return (
    <div
      className="cd-escena c-escenario"
      data-testid="senda-hoguera"
      data-unidades={unidades.length}
      role="img"
      aria-label={`La compañía descansa junto a la hoguera: ${unidades.map((u) => u.nombre).join(", ")}`}
    >
      {conArte && <EscenaFondo id="escena-campamento" className="cd-cielo" />}
      <svg viewBox={`0 0 ${W} ${H}`} className="cd-svg" aria-hidden="true">
        <DefsIso id="cd" />
        <defs>
          <radialGradient id="cd-luz">
            <stop offset="0" stopColor="#ffb347" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
        </defs>
        {noche && !conArte && <circle cx={W * 0.78} cy={56} r={22} className="cd-luna" />}
        {Array.from({ length: conArte ? 0 : 24 }, (_, i) => (
          <rect
            key={i}
            x={ruido(i, 1, 1) * W}
            y={ruido(i, 2, 2) * 120}
            width={2}
            height={2}
            className="cd-estrella"
          />
        ))}
        <Meseta celdas={celdas} hw={hw} hh={hh} caida={140} id="cd" color={0x5b8f34} />
        <ellipse cx={centro.x} cy={centro.y} rx={190} ry={100} fill="url(#cd-luz)" />
        {/* Tiendas al fondo */}
        {(conArte ? [] : tiendas).map((t, i) => (
          <g key={i} className="cd-tienda">
            <polygon
              points={pts([
                { x: t.x - 52, y: t.y + 18 },
                { x: t.x, y: t.y - 46 },
                { x: t.x + 6, y: t.y + 30 },
              ])}
              fill="#c9ad7a"
            />
            <polygon
              points={pts([
                { x: t.x, y: t.y - 46 },
                { x: t.x + 50, y: t.y + 12 },
                { x: t.x + 6, y: t.y + 30 },
              ])}
              fill="#8f7650"
            />
            <polygon
              points={pts([
                { x: t.x - 4, y: t.y + 24 },
                { x: t.x + 2, y: t.y - 12 },
                { x: t.x + 12, y: t.y + 22 },
              ])}
              fill="#3a2a18"
            />
          </g>
        ))}
        {[
          { x: centro.x - 250, y: centro.y - 10 },
          { x: centro.x + 245, y: centro.y + 5 },
          { x: centro.x - 60, y: centro.y - 150 },
          { x: centro.x + 70, y: centro.y + 160 },
        ].map((p, i) => (
          <Arbol key={i} c={p} hw={hw * 1.3} k={i + 3} apagado={-0.25} />
        ))}
        <Rocas c={{ x: centro.x - 205, y: centro.y + 95 }} hw={hw} k={5} />
        {/* Troncos donde se sientan (solo el respaldo procedural: los sprites sentados van en el suelo) */}
        {(conArte ? [] : sitios).map((s, i) => (
          <Bloque key={i} c={{ x: s.x, y: s.y + 4 }} hw={18} hh={9} alto={8} color={0x7a5230} />
        ))}
        {/* La hoguera */}
        <g className="cd-fuego" display={conArte ? "none" : undefined}>
          <Rocas c={{ x: centro.x, y: centro.y + 8 }} hw={22} k={9} />
          <polygon
            className="cd-llama cd-llama--1"
            points={pts([
              { x: centro.x - 16, y: centro.y + 4 },
              { x: centro.x - 4, y: centro.y - 44 },
              { x: centro.x + 4, y: centro.y - 18 },
              { x: centro.x + 12, y: centro.y - 34 },
              { x: centro.x + 16, y: centro.y + 4 },
            ])}
          />
          <polygon
            className="cd-llama cd-llama--2"
            points={pts([
              { x: centro.x - 8, y: centro.y + 2 },
              { x: centro.x, y: centro.y - 26 },
              { x: centro.x + 9, y: centro.y + 2 },
            ])}
          />
        </g>
      </svg>
      {conArte && (
        <>
          {tiendas.map((t, i) => (
            <span
              key={`t${i}`}
              className="cd-objeto cd-objeto--tienda"
              style={{ ...enPct(t.x + 6, t.y + 30), zIndex: Math.round(t.y) }}
            >
              <Objeto
                id="objeto-tienda"
                escala={0.75}
                className={i === 1 ? "cd-espejo" : undefined}
              />
            </span>
          ))}
          <span
            className="cd-objeto cd-objeto--hoguera"
            style={{ ...enPct(centro.x, centro.y + 14), zIndex: Math.round(centro.y) }}
          >
            <Objeto id="objeto-hoguera" escala={1} />
          </span>
        </>
      )}
      {sitios.map(({ u, x, y }) => {
        const def = ctx.catalog.units[u.unitId];
        if (!def) return null;
        return (
          <span
            key={u.key}
            className={`cd-unidad${conArte ? " cd-unidad--sentada" : ""}`}
            style={{ ...enPct(x, y), zIndex: Math.round(y) }}
            data-testid={`senda-hoguera-${u.key}`}
          >
            <SpriteUnidad
              unit={def}
              unitId={u.unitId}
              size={conArte ? 72 : 64}
              pose="sentado" // DEC-089: la compañía sentada alrededor del fuego
              proporcional={conArte}
              espejo={x > centro.x}
            />
          </span>
        );
      })}
    </div>
  );
}

/**
 * EXP-CARTUCHO: disposición común del descanso (mapa y campamento): la hoguera a la izquierda y, a la derecha, las
 * opciones en columna, la línea «Acabarías el…» del descanso señalado, el plazo y las acciones secundarias.
 */
export function PantallaDescanso({
  ctx,
  run,
  testid,
  clase,
  titulo,
  intro,
  opciones,
  secundarias,
  pie,
  senalado,
  datos,
}: {
  ctx: SendaCtx;
  run: RunState;
  testid: string;
  clase: string;
  titulo: ReactNode;
  intro: ReactNode;
  opciones: ReactNode;
  secundarias?: ReactNode;
  pie?: ReactNode;
  /** Reloj al que se llegaría con el descanso señalado. */
  senalado: number | undefined;
  datos?: Record<string, string>;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  const plazo = deadline(ctx, run) - run.reloj;
  return (
    <main className={`${clase} cd-pantalla`} data-testid={testid} {...datos}>
      <Hoguera ctx={ctx} run={run} noche={slotAt(config, run.reloj) === "noche"} />
      <section className="cd-columna">
        <h2 className="cd-titulo">{titulo}</h2>
        <p className="senda-nota cd-intro">{intro}</p>
        <ul className="senda-lista cd-opciones">{opciones}</ul>
        <p className="cd-acabarias" aria-live="polite" data-testid="senda-descanso-acabarias">
          {senalado !== undefined
            ? `Acabarías el ${formatMomento(config, senalado).toLowerCase()}`
            : plazo >= 0
              ? `Plazo: quedan ${formatTramos(plazo)}`
              : `Plazo vencido hace ${formatTramos(-plazo)}`}
        </p>
        {secundarias && <div className="cd-secundarias">{secundarias}</div>}
        {pie}
      </section>
    </main>
  );
}

interface DescansarProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (descanso: TipoDescanso) => void;
  readonly onVolver: () => void;
  readonly onPrevisualizar?: (reloj: number | undefined) => void;
}

export function Descansar({ ctx, run, onElegir, onVolver, onPrevisualizar }: DescansarProps) {
  const opciones = restOptions(ctx, run);
  const [senalado, setSenalado] = useState<number | undefined>(undefined);
  const escala = Math.max(...opciones.map((o) => o.coste.tramos));
  return (
    <PantallaDescanso
      ctx={ctx}
      run={run}
      testid="senda-descansar-pantalla"
      clase="senda-descansar"
      titulo="Descansar"
      intro="Un descanso antes de cada marcha. Acampar cura más y termina la vigilia; un alto no."
      senalado={senalado}
      opciones={opciones.map((o) => (
        <TarjetaDescanso
          key={o.descanso}
          ctx={ctx}
          run={run}
          o={o}
          prefijo="senda-descanso"
          escala={escala}
          onElegir={onElegir}
          onPrevisualizar={(r) => {
            setSenalado(r);
            onPrevisualizar?.(r);
          }}
        />
      ))}
      pie={
        <BotonCartucho
          icono="ui.accion.flecha"
          data-testid="senda-descansar-volver"
          onClick={onVolver}
          className="cd-volver"
        >
          Volver al mapa sin descansar
        </BotonCartucho>
      }
    />
  );
}

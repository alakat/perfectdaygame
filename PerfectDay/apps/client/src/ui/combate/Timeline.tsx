/**
 * Línea de tiempo horizontal del combate (DEC-077; ESP-011 §5.1; HU-060): encima del tablero; DEC-084: a
 * todo el ancho de la ventana y más baja. Eje en UT relativas a «ahora» (+0 a +30), dos carriles (arriba el bando local), fichas
 * con retrato y número de orden, grupos de misma UT lado a lado dentro de un corchete, bandas de los
 * ataques preparados y el fantasma de la línea de tiempo predictiva (DEC-048). Sustituye a la pila
 * vertical; conserva sus `data-testid` (`pila`, `pila-activa`, `pila-entrada`, `pila-fantasma`).
 * DEC-077 (U2-01): la ficha de una unidad marcada en `avisos` lleva la insignia de aviso y su texto.
 * DEC-077 (U3-01; ESP-011 §7): las fichas forman una lista ordenada accesible («Orden 4: Goliat B1 rival,
 * ataque preparado, impacta en UT 14 sobre Elvira A1») que el tabulador recorre en orden de actuación.
 * EXP-CARTUCHO (DEC-086, regla 5): con `vertical`, la misma línea de tiempo en columna (la iniciativa a la
 * derecha del tablero): eje de +0 (arriba) a +30 (abajo) en el centro sin rótulo «UT», la compañía a su izquierda
 * y los rivales a su derecha, fichas con el sprite, corchete hueco, banda de ataque preparado y la sombra de la
 * línea de tiempo predictiva; «más tarde», al pie. Mismo modelo (`timelineModel`) y mismos `data-testid`.
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Catalog, Side } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import {
  ANULA_PREPARADO,
  dentroDe,
  listaAccesibleTL,
  timelineModel,
  type BandaTL,
  type FantasmaEntrada,
  type FichaTL,
  type TimelineModel,
} from "../../game/timeline";
import { unitLabel } from "../../game/combatLog";
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { Retrato } from "../base/Retrato";
import { ICONO_AVISO, type AvisoUnidad } from "./avisos";
import type { IntencionVista } from "../../game/intenciones"; // D-5, DEC-098

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  /** Bando del carril de arriba (el del jugador local; en hot-seat, el A). */
  readonly ladoArriba: Side;
  readonly onHover: (unitId: string | null) => void;
  /** DEC-048: puesto previsto de la unidad activa tras la acción previsualizada. */
  readonly ghost?: FantasmaEntrada | null;
  readonly ghostLabel?: string | null;
  /** DEC-077 (U2-01): unidades marcadas con su aviso (ya filtradas con `avisosVisibles`). */
  readonly avisos?: readonly AvisoUnidad[];
  /** EXP-CARTUCHO: columna vertical (el eje baja de +0 a +30). */
  readonly vertical?: boolean;
  /** D-5 (DEC-098): intención de cada rival de la IA (por id de unidad); vacío contra personas. */
  readonly intenciones?: ReadonlyMap<string, IntencionVista>;
}

/**
 * Medidas en píxeles (la geometría en UT la resuelve el modelo). DEC-084: línea de tiempo más baja (fichas de
 * 26 px, carriles de 30 y eje de 14) y a todo el ancho de la ventana; «más tarde» en dos columnas.
 */
const FICHA_H = 26;
const CARRIL_H = 30;
const EJE_H = 14;
const PAD = 10;
const TARDE = 170;
/** EXP-CARTUCHO: medidas de la columna vertical (fichas con sprite más grandes; eje con las cifras dentro). */
const FICHA_V = 38;
const CARRIL_V = 50;
const EJE_V = 40;
/** EXP-CARTUCHO: alto de «más tarde» al pie de la columna vertical (título y dos filas). */
const TARDE_V = 14 + 2 * 24 + 8;
const COLUMNAS_TARDE_V = 4;
const COL_TARDE_V = 34;
let FICHA = FICHA_H;
let CARRIL = CARRIL_H;
let EJE = EJE_H;
/** «Más tarde»: alto del título y de cada fila (ficha mini de 22 px y 2 de separación), en dos columnas. */
const altoArea = () => CARRIL * 2 + EJE;
const TITULO_TARDE = 14;
const FILA_TARDE = 24;
const COLUMNAS_TARDE = 2;
const COL_TARDE = Math.floor((TARDE - 12) / COLUMNAS_TARDE);
/** Posición (izquierda relativa a «más tarde» y alto) de la entrada `k` de «más tarde». */
let enTardeEn = (k: number) => ({
  dx: (k % COLUMNAS_TARDE) * COL_TARDE,
  top: TITULO_TARDE + Math.floor(k / COLUMNAS_TARDE) * FILA_TARDE,
});
const enTardeH = enTardeEn;
const enTardeV = (k: number) => ({
  dx: (k % COLUMNAS_TARDE_V) * COL_TARDE_V,
  top: TITULO_TARDE + Math.floor(k / COLUMNAS_TARDE_V) * FILA_TARDE,
});

const TIPO_TEXTO = {
  activa: "Actúa ahora",
  activacion: "Activación",
  "ataque-preparado": "Ataque preparado",
  tick: "Efecto de estado",
  "fin-estado": "Fin de estado",
} as const;

/** Ancho de la línea de tiempo antes de medirla (render en el servidor y primer pintado). */
export const ANCHO_INICIAL_TL = 560;

/**
 * Geometría de la línea de tiempo para un ancho en px: zona del eje, px por UT y ancho de ficha y separación en UT
 * (las opciones con que se llama a `timelineModel`). El área del eje mide 30 UT más una ficha.
 */
export function geometriaTL(ancho: number, vertical = false) {
  const zona = ancho - PAD * 2 - (vertical ? TARDE_V : TARDE);
  const ppu = Math.max(4, (zona - FICHA) / 30);
  return { zona, ppu, anchoFicha: FICHA / ppu, separacion: 8 / ppu };
}

const bandoDe = (lado: Side, arriba: Side) => (lado === arriba ? "compania" : "rival");

export function Timeline({
  state,
  catalog,
  ladoArriba,
  onHover,
  ghost,
  ghostLabel,
  avisos,
  vertical = false,
  intenciones,
}: Props) {
  // EXP-CARTUCHO: las medidas dependen de la orientación (los componentes de la línea de tiempo las leen).
  FICHA = vertical ? FICHA_V : FICHA_H;
  CARRIL = vertical ? CARRIL_V : CARRIL_H;
  EJE = vertical ? EJE_V : EJE_H;
  enTardeEn = vertical ? enTardeV : enTardeH;
  /** Estilo de posición: `main` a lo largo del eje y `cross` a través (en vertical se intercambian). */
  const P = (main: number | string, cross: number | string) =>
    vertical ? { top: main, left: cross } : { left: main, top: cross };
  const S = (largo: number, grueso: number) =>
    vertical ? { height: largo, width: grueso } : { width: largo, height: grueso };
  const pt = (main: number, cross: number) => (vertical ? `${cross},${main}` : `${main},${cross}`);
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(ANCHO_INICIAL_TL);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      setAncho(Math.max(240, Math.round(vertical ? r.height : r.width)));
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vertical]);

  const { zona, ppu, anchoFicha, separacion } = geometriaTL(ancho, vertical);
  const m = useMemo(
    () => timelineModel(state, catalog, ghost ?? null, { ladoArriba, anchoFicha, separacion }),
    [state, catalog, ghost, ladoArriba, anchoFicha, separacion],
  );
  const px = (ut: number) => Math.round(ut * ppu);
  const unidadesPendientes = JSON.stringify([...new Set(state.stack.map((a) => a.unitId))]);
  const carrilTop = (c: "arriba" | "abajo") =>
    c === "arriba" ? CARRIL - FICHA - 4 : CARRIL + EJE + 4;
  const enGrupo = new Map<string, readonly string[]>();
  for (const g of m.grupos) for (const id of g.fichas) enGrupo.set(id, g.fichas);
  const avisoDe = new Map((avisos ?? []).map((a) => [a.unitId, a.texto]));
  const porId = new Map([...m.fichas, ...m.masTarde].map((f) => [f.id, f]));
  // U3-01: lista ordenada accesible (misma fuente que el modelo) y colocación de «más tarde».
  const ordenadas = [...m.fichas, ...m.masTarde].sort((a, b) => a.orden - b.orden);
  const textoDe = new Map(listaAccesibleTL(m, state, avisoDe).map((e) => [e.id, e.texto]));
  const tardeIdx = new Map(m.masTarde.map((f, k) => [f.id, k]));
  const filasTarde = m.masTarde.length + (m.fantasma && m.fantasma.x === null ? 1 : 0);
  const altoTarde = vertical
    ? TARDE_V
    : Math.max(altoArea(), 4 + TITULO_TARDE + Math.ceil(filasTarde / COLUMNAS_TARDE) * FILA_TARDE);

  return (
    <section
      className="tl"
      data-testid="pila"
      data-unidades-pendientes={unidadesPendientes}
      data-ahora={m.ahora}
      data-terminada={m.terminada ? "true" : "false"}
      aria-label={`Línea de tiempo: ahora es la UT ${m.ahora}`}
      data-orientacion={vertical ? "vertical" : "horizontal"}
      ref={caja}
      style={vertical ? { width: altoArea() + 8 } : { height: altoTarde + 10 }}
    >
      <div className="tl-area" style={{ ...P(PAD, vertical ? 4 : 4), ...S(zona, altoArea()) }}>
        <div className="tl-carril tl-carril--arriba" style={S(zona, CARRIL)} />
        <div className="tl-eje" data-testid="tl-eje" style={{ ...P(0, CARRIL), ...S(zona, EJE) }}>
          {Array.from({ length: 31 }, (_, k) => (
            <span
              key={k}
              className={`tl-marca${k % 5 === 0 ? " tl-marca--cifra" : ""}`}
              style={vertical ? { top: px(k) } : { left: px(k) }}
              data-rel={k}
            >
              {k % 5 === 0 && <span className="tl-cifra">+{k}</span>}
            </span>
          ))}
        </div>
        <div
          className="tl-carril tl-carril--abajo"
          style={{ ...P(0, CARRIL + EJE), ...S(zona, CARRIL) }}
        />
        <svg
          className="tl-lineas"
          width={vertical ? altoArea() : zona}
          height={vertical ? zona : altoArea()}
          aria-hidden="true"
        >
          {m.grupos.map((g) => {
            const top = carrilTop(g.carril);
            const y0 = g.carril === "arriba" ? top + FICHA + 2 : top - 2;
            const y1 = g.carril === "arriba" ? CARRIL : CARRIL + EJE;
            return (
              <polyline
                key={`tallo-${g.carril}-${g.ut}`}
                className="tl-tallo"
                points={`${pt(px(g.x) + 3, y0)} ${pt(px(g.x) + 3, (y0 + y1) / 2)} ${pt(px(g.rel), (y0 + y1) / 2)} ${pt(px(g.rel), y1)}`}
              />
            );
          })}
          {m.fichas
            .filter((f) => f.desplazada && !enGrupo.has(f.id))
            .map((f) => {
              const top = carrilTop(f.carril);
              const y0 = f.carril === "arriba" ? top + FICHA : top;
              const y1 = f.carril === "arriba" ? CARRIL : CARRIL + EJE;
              return (
                <line
                  key={`guia-${f.id}`}
                  className="tl-guia"
                  x1={vertical ? y0 : px(f.x ?? 0) + 4}
                  y1={vertical ? px(f.x ?? 0) + 4 : y0}
                  x2={vertical ? y1 : px(f.rel)}
                  y2={vertical ? px(f.rel) : y1}
                />
              );
            })}
        </svg>
        {m.bandas.map((b) => (
          <Banda key={b.id} b={b} px={px} state={state} vertical={vertical} onHover={onHover} />
        ))}
        {m.grupos.map((g) => (
          <span
            key={`grupo-${g.carril}-${g.ut}`}
            className="tl-grupo"
            data-testid="tl-grupo"
            data-ut={g.ut}
            data-rel={g.rel}
            data-carril={g.carril}
            data-fichas={g.fichas.length}
            style={{
              ...P(px(g.x) - 3, carrilTop(g.carril) - 3),
              ...S(px(g.ancho) + 6, FICHA + 6),
            }}
          />
        ))}
        {m.fantasma && m.fantasma.x !== null && (
          <div
            className="tl-pos tl-pos--fantasma"
            style={P(px(m.fantasma.x), carrilTop(m.fantasma.carril))}
          >
            <Fantasma
              m={m}
              catalog={catalog}
              state={state}
              arriba={ladoArriba}
              label={ghostLabel}
            />
          </div>
        )}
      </div>
      {/* U3-01: todas las fichas (eje y «más tarde») en una sola lista ordenada, en orden de actuación:
          el lector de pantalla la lee como lista y el tabulador la recorre en ese orden. */}
      <ol className="tl-lista" aria-label="Orden de actuación" data-testid="tl-lista">
        {ordenadas.map((f) => {
          const k = tardeIdx.get(f.id);
          const enTarde = k !== undefined;
          return (
            <li
              key={f.id}
              className={`tl-pos${enTarde ? " tl-tarde" : ""}`}
              data-testid="tl-lista-entrada"
              data-orden={f.orden}
              data-ficha={f.id}
              data-unidad={f.unitId} // P-08: el nombre ya no lleva el código; el id va aquí
              style={
                enTarde
                  ? vertical
                    ? {
                        top: `calc(100% - ${TARDE_V - 4 - enTardeEn(k).top}px)`,
                        left: 6 + enTardeEn(k).dx,
                      }
                    : {
                        left: `calc(100% - ${TARDE - 6 - enTardeEn(k).dx}px)`,
                        top: 6 + enTardeEn(k).top,
                      }
                  : P(PAD + px(f.x ?? 0), 4 + carrilTop(f.carril))
              }
              onMouseEnter={() => onHover(f.unitId)}
              onMouseLeave={() => onHover(null)}
            >
              <Ficha
                vertical={vertical}
                f={f}
                m={m}
                intencion={
                  f.tipo === "activa" || f.tipo === "activacion"
                    ? intenciones?.get(f.unitId)
                    : undefined
                }
                texto={textoDe.get(f.id) ?? f.etiqueta}
                arriba={ladoArriba}
                catalog={catalog}
                state={state}
                aviso={avisoDe.get(f.unitId)}
                comparte={
                  enTarde
                    ? []
                    : (enGrupo.get(f.id) ?? [])
                        .filter((id) => id !== f.id)
                        .map((id) => porId.get(id)?.etiqueta ?? id)
                }
                mini={enTarde}
              />
            </li>
          );
        })}
      </ol>
      <div
        className="tl-mas-tarde"
        data-testid="tl-mas-tarde"
        data-fichas={m.masTarde.length}
        style={vertical ? { height: TARDE_V - 4 } : { width: TARDE - 6, height: altoTarde }}
      >
        <span className="tl-mas-tarde-titulo">más tarde</span>
        {m.fantasma && m.fantasma.x === null && (
          <div
            className="tl-tarde tl-tarde--fantasma"
            style={{
              top: 2 + enTardeEn(m.masTarde.length).top,
              left: 4 + enTardeEn(m.masTarde.length).dx,
            }}
          >
            <Fantasma
              m={m}
              catalog={catalog}
              state={state}
              arriba={ladoArriba}
              label={ghostLabel}
              mini
            />
          </div>
        )}
      </div>
      {m.terminada && (
        <p className="tl-aviso" data-testid="tl-vacia">
          Partida terminada.
        </p>
      )}
      {!m.terminada && m.fichas.length + m.masTarde.length === 0 && (
        <p className="tl-aviso" data-testid="tl-vacia">
          No hay sucesos pendientes.
        </p>
      )}
    </section>
  );
}

function Ficha({
  vertical = false,
  f,
  m,
  texto,
  arriba,
  catalog,
  state,
  comparte,
  aviso,
  mini = false,
  intencion,
}: {
  readonly vertical?: boolean;
  /** D-5 (DEC-098): lo que hará esta unidad de la IA en la activación de la ficha. */
  readonly intencion?: IntencionVista | undefined;
  readonly f: FichaTL;
  readonly m: TimelineModel;
  /** Frase de la lista accesible (U3-01): título del tooltip y nombre accesible de la ficha. */
  readonly texto: string;
  readonly arriba: Side;
  readonly catalog: Catalog;
  readonly state: MatchState;
  readonly comparte: readonly string[];
  readonly aviso?: string | undefined;
  readonly mini?: boolean;
}) {
  const def = catalog.units[f.catalogId] ?? { classId: "" };
  const objetivo = f.objetivoCatalogId ? catalog.units[f.objetivoCatalogId] : undefined;
  const banda =
    f.tipo === "ataque-preparado" ? m.bandas.find((b) => b.id === `banda-${f.id}`) : undefined;
  const cuando = f.tipo === "activa" ? "ahora (+0)" : dentroDe(f.rel);
  const size = mini ? 20 : FICHA - 4;
  // D-5: solo la PRÓXIMA activación de la unidad lleva su intención (es la que se ha planificado).
  const proxima =
    !!intencion &&
    (f.tipo === "activa" ||
      !m.fichas
        .concat(m.masTarde)
        .some((o) => o.unitId === f.unitId && o.tipo === "activacion" && o.orden < f.orden));
  const int = proxima ? intencion : undefined;
  const objInt = int?.objetivoId ? state.units[int.objetivoId] : undefined;
  const defObjInt = objInt ? catalog.units[objInt.unitId] : undefined;
  return (
    <Ayuda
      titulo={int ? `${texto}. Intención: ${int.texto}` : texto}
      lado={vertical ? "izquierda" : f.carril === "arriba" ? "arriba" : "abajo"}
      contenido={
        <span className="tl-ayuda">
          <span>
            Orden {f.orden} · {TIPO_TEXTO[f.tipo]} · {cuando}
          </span>
          {f.tipo !== "activa" && f.tipo !== "activacion" && <span>{f.detalle}</span>}
          {aviso && <span className="tl-ayuda-aviso">Aviso: {aviso}</span>}
          {int && (
            <span className="tl-ayuda-intencion" data-testid="tl-ayuda-intencion">
              Intención: {int.texto}
            </span>
          )}
          {comparte.length > 0 && <span>Mismo momento que {comparte.join(", ")}</span>}
          {banda && (
            <>
              <span>
                Empezó a prepararse en la UT {banda.inicio}
                {banda.naceAntes ? ` (hace ${m.ahora - banda.inicio} UT)` : ""}; impacta en la UT{" "}
                {banda.impacto} ({dentroDe(banda.impacto - m.ahora)})
                {f.objetivoId ? ` sobre ${unitLabel(state, f.objetivoId)}` : ""}.
              </span>
              <span>{ANULA_PREPARADO}</span>
            </>
          )}
        </span>
      }
    >
      <div
        className={`tl-ficha tl-ficha--${f.tipo} bando-${f.lado}${mini ? " tl-ficha--mini" : ""}${f.desplazada ? " tl-ficha--desplazada" : ""}`}
        data-testid={f.tipo === "activa" ? "pila-activa" : "pila-entrada"}
        data-tipo={f.tipo}
        data-unidad={f.unitId}
        data-orden={f.orden}
        data-indice={f.indice}
        data-ut={f.ut}
        data-rel={f.rel}
        data-carril={f.carril}
        data-objetivo={f.objetivoId ?? undefined}
      >
        <Retrato unit={def} unitId={f.catalogId} bando={bandoDe(f.lado, arriba)} size={size} />
        <span className="tl-orden" aria-hidden="true">
          {f.orden}
        </span>
        {f.tipo === "ataque-preparado" && objetivo && f.objetivoCatalogId && f.objetivoId && (
          <span className="tl-objetivo" aria-hidden="true">
            <Retrato
              unit={objetivo}
              unitId={f.objetivoCatalogId}
              bando={bandoDe(state.units[f.objetivoId]?.side ?? "A", arriba)}
              size={mini ? 10 : 13}
            />
          </span>
        )}
        {(f.tipo === "tick" || f.tipo === "fin-estado") && (
          <span className="tl-insignia" aria-hidden="true">
            <Icono id="ui.recurso.afliccion" size={12} />
          </span>
        )}
        {int && (int.tipo === "golpe" || int.tipo === "cura" || int.tipo === "hechizo") && (
          // D-5 (DEC-098): a quién irá y cuánto le quitará (o curará), sobre la ficha.
          <span
            className={`tl-intencion tl-intencion--${int.tipo}${int.letal !== "no" ? ` tl-intencion--letal-${int.letal}` : ""}`}
            data-testid="tl-intencion"
            data-unidad={f.unitId}
            data-objetivo={int.objetivoId ?? ""}
            data-cifra={int.cifra ?? ""}
            data-letal={int.letal}
            aria-hidden="true"
          >
            {objInt && defObjInt && (
              <Retrato
                unit={defObjInt}
                unitId={objInt.unitId}
                bando={bandoDe(objInt.side, arriba)}
                size={mini ? 10 : 14}
              />
            )}
            {int.cifra && (
              <span className="tl-intencion-cifra">
                {int.tipo === "cura" ? "+" : "−"}
                {int.cifra}
              </span>
            )}
            {int.letal !== "no" && <Icono id="ui.recurso.muerte" size={11} />}
          </span>
        )}
        {aviso && (
          <span
            className="tl-aviso"
            data-testid="tl-aviso"
            data-unidad={f.unitId}
            aria-hidden="true"
          >
            <Icono id={ICONO_AVISO} size={12} />
          </span>
        )}
        {mini && <span className="tl-tarde-rel">+{f.rel}</span>}
        {/* Texto de la ficha (oculto a la vista): los mismos datos que la pila del núcleo. */}
        <span className="tl-texto">
          <span className="pila-icono" aria-hidden="true">
            {f.glifo}
          </span>
          <span className="pila-nombre">{f.etiqueta}</span>
          <span className="pila-detalle">{f.detalle}</span>
          <span className="pila-ut">UT {f.ut}</span>
        </span>
      </div>
    </Ayuda>
  );
}

function Fantasma({
  m,
  catalog,
  state,
  arriba,
  label,
  mini = false,
}: {
  readonly m: TimelineModel;
  readonly catalog: Catalog;
  readonly state: MatchState;
  readonly arriba: Side;
  readonly label?: string | null | undefined;
  readonly mini?: boolean;
}) {
  const g = m.fantasma;
  if (!g) return null;
  const def = catalog.units[g.catalogId] ?? { classId: "" };
  return (
    <div
      className={`tl-ficha tl-fantasma bando-${g.lado}${mini ? " tl-ficha--mini" : ""}`}
      data-testid="pila-fantasma"
      data-unidad={g.unitId}
      data-ut={g.ut}
      data-rel={g.rel}
      data-indice={g.indice}
      data-puesto={g.puesto}
      data-de={g.de}
      data-fuera-de-vista={g.x === null ? "true" : "false"}
      title={`${label ? `Tras ${label}` : "Previsto"}: ${unitLabel(state, g.unitId)} actuará ${dentroDe(g.rel)}, puesto ${g.puesto} de ${g.de}`}
    >
      <Retrato
        unit={def}
        unitId={g.catalogId}
        bando={bandoDe(g.lado, arriba)}
        size={mini ? 20 : FICHA - 4}
        apagado
      />
      {mini && <span className="tl-tarde-rel">+{g.rel}</span>}
    </div>
  );
}

function Banda({
  b,
  px,
  state,
  vertical = false,
  onHover,
}: {
  readonly b: BandaTL;
  readonly px: (ut: number) => number;
  readonly state: MatchState;
  readonly vertical?: boolean;
  /** P-11: señalar la banda señala en el tablero a quien carga (su aura y su enlace con el objetivo se refuerzan). */
  readonly onHover?: ((unitId: string | null) => void) | undefined;
}) {
  const top = b.carril === "arriba" ? CARRIL - 7 : CARRIL + EJE + 1;
  const ancho = Math.max(4, px(b.hasta) - px(b.desde));
  // EXP-CARTUCHO: en vertical la banda es una franja ancha pegada al eje, con el rótulo «Ataque preparado».
  const pos = vertical
    ? {
        top: px(b.desde),
        height: ancho,
        left: b.carril === "arriba" ? CARRIL - 12 : CARRIL + EJE + 1,
      }
    : { left: px(b.desde), width: ancho, top };
  return (
    <div
      className={`tl-banda${b.fantasma ? " tl-banda--fantasma" : ""}${b.naceAntes ? " tl-banda--antes" : ""}`}
      data-testid={b.fantasma ? "tl-banda-fantasma" : "tl-banda"}
      data-unidad={b.unitId}
      data-inicio={b.inicio}
      data-impacto={b.impacto}
      data-objetivo={b.objetivoId ?? undefined}
      style={pos}
      onMouseEnter={onHover && !b.fantasma ? () => onHover(b.unitId) : undefined}
      onMouseLeave={onHover && !b.fantasma ? () => onHover(null) : undefined}
      title={
        b.fantasma
          ? `Preparación prevista: impactaría en la UT ${b.impacto}`
          : `${unitLabel(state, b.unitId)} prepara ${b.arma}: impacta en la UT ${b.impacto}`
      }
      aria-hidden="true"
    >
      {!b.naceAntes && (
        <span className="tl-banda-inicio">
          <Icono id="ui.tiempo.carga" size={12} />
        </span>
      )}
      {!b.sigue && (
        <span className="tl-banda-impacto">
          <Icono id="ui.tiempo.impacto" size={14} />
        </span>
      )}
    </div>
  );
}

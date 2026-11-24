/**
 * Línea de tiempo horizontal del combate (DEC-077; ESP-011 §5.1; HU-060): encima del tablero; DEC-084: a
 * todo el ancho de la ventana y más baja. Eje en UT relativas a «ahora» (+0 a +30), dos carriles (arriba el bando local), fichas
 * con retrato y número de orden, grupos de misma UT lado a lado dentro de un corchete, bandas de los
 * ataques preparados y el fantasma de la línea de tiempo predictiva (DEC-048). Sustituye a la pila
 * vertical; conserva sus `data-testid` (`pila`, `pila-activa`, `pila-entrada`, `pila-fantasma`).
 * DEC-077 (U2-01): la ficha de una unidad marcada en `avisos` lleva la insignia de aviso y su texto.
 * DEC-077 (U3-01; ESP-011 §7): las fichas forman una lista ordenada accesible («Orden 4: Goliat B1 rival,
 * ataque preparado, impacta en UT 14 sobre Elvira A1») que el tabulador recorre en orden de actuación.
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
}

/**
 * Medidas en píxeles (la geometría en UT la resuelve el modelo). DEC-084: línea de tiempo más baja (fichas de
 * 26 px, carriles de 30 y eje de 14) y a todo el ancho de la ventana; «más tarde» en dos columnas.
 */
const FICHA = 26;
const CARRIL = 30;
const EJE = 14;
const PAD = 10;
const TARDE = 170;
const ALTO = CARRIL * 2 + EJE;
/** «Más tarde»: alto del título y de cada fila (ficha mini de 22 px y 2 de separación), en dos columnas. */
const TITULO_TARDE = 14;
const FILA_TARDE = 24;
const COLUMNAS_TARDE = 2;
const COL_TARDE = Math.floor((TARDE - 12) / COLUMNAS_TARDE);
/** Posición (izquierda relativa a «más tarde» y alto) de la entrada `k` de «más tarde». */
const enTardeEn = (k: number) => ({
  dx: (k % COLUMNAS_TARDE) * COL_TARDE,
  top: TITULO_TARDE + Math.floor(k / COLUMNAS_TARDE) * FILA_TARDE,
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
export function geometriaTL(ancho: number) {
  const zona = ancho - PAD * 2 - TARDE;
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
}: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(ANCHO_INICIAL_TL);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setAncho(Math.max(240, Math.round(el.getBoundingClientRect().width)));
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { zona, ppu, anchoFicha, separacion } = geometriaTL(ancho);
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
  const altoTarde = Math.max(
    ALTO,
    4 + TITULO_TARDE + Math.ceil(filasTarde / COLUMNAS_TARDE) * FILA_TARDE,
  );

  return (
    <section
      className="tl"
      data-testid="pila"
      data-unidades-pendientes={unidadesPendientes}
      data-ahora={m.ahora}
      data-terminada={m.terminada ? "true" : "false"}
      aria-label={`Línea de tiempo: ahora es la UT ${m.ahora}`}
      ref={caja}
      style={{ height: altoTarde + 10 }}
    >
      <div className="tl-area" style={{ left: PAD, width: zona, height: ALTO }}>
        <div className="tl-carril tl-carril--arriba" style={{ height: CARRIL }} />
        <div className="tl-eje" data-testid="tl-eje" style={{ top: CARRIL, height: EJE }}>
          {Array.from({ length: 31 }, (_, k) => (
            <span
              key={k}
              className={`tl-marca${k % 5 === 0 ? " tl-marca--cifra" : ""}`}
              style={{ left: px(k) }}
              data-rel={k}
            >
              {k % 5 === 0 && <span className="tl-cifra">+{k}</span>}
            </span>
          ))}
        </div>
        <div className="tl-carril tl-carril--abajo" style={{ top: CARRIL + EJE, height: CARRIL }} />
        <svg className="tl-lineas" width={zona} height={ALTO} aria-hidden="true">
          {m.grupos.map((g) => {
            const top = carrilTop(g.carril);
            const y0 = g.carril === "arriba" ? top + FICHA + 2 : top - 2;
            const y1 = g.carril === "arriba" ? CARRIL : CARRIL + EJE;
            return (
              <polyline
                key={`tallo-${g.carril}-${g.ut}`}
                className="tl-tallo"
                points={`${px(g.x) + 3},${y0} ${px(g.x) + 3},${(y0 + y1) / 2} ${px(g.rel)},${(y0 + y1) / 2} ${px(g.rel)},${y1}`}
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
                  x1={px(f.x ?? 0) + 4}
                  y1={y0}
                  x2={px(f.rel)}
                  y2={y1}
                />
              );
            })}
        </svg>
        {m.bandas.map((b) => (
          <Banda key={b.id} b={b} px={px} state={state} />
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
              left: px(g.x) - 3,
              top: carrilTop(g.carril) - 3,
              width: px(g.ancho) + 6,
              height: FICHA + 6,
            }}
          />
        ))}
        {m.fantasma && m.fantasma.x !== null && (
          <div
            className="tl-pos tl-pos--fantasma"
            style={{ left: px(m.fantasma.x), top: carrilTop(m.fantasma.carril) }}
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
              style={
                enTarde
                  ? {
                      left: `calc(100% - ${TARDE - 6 - enTardeEn(k).dx}px)`,
                      top: 6 + enTardeEn(k).top,
                    }
                  : { left: PAD + px(f.x ?? 0), top: 4 + carrilTop(f.carril) }
              }
              onMouseEnter={() => onHover(f.unitId)}
              onMouseLeave={() => onHover(null)}
            >
              <Ficha
                f={f}
                m={m}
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
        style={{ width: TARDE - 6, height: altoTarde }}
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
  f,
  m,
  texto,
  arriba,
  catalog,
  state,
  comparte,
  aviso,
  mini = false,
}: {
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
  return (
    <Ayuda
      titulo={texto}
      lado={f.carril === "arriba" ? "arriba" : "abajo"}
      contenido={
        <span className="tl-ayuda">
          <span>
            Orden {f.orden} · {TIPO_TEXTO[f.tipo]} · {cuando}
          </span>
          {f.tipo !== "activa" && f.tipo !== "activacion" && <span>{f.detalle}</span>}
          {aviso && <span className="tl-ayuda-aviso">Aviso: {aviso}</span>}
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
}: {
  readonly b: BandaTL;
  readonly px: (ut: number) => number;
  readonly state: MatchState;
}) {
  const top = b.carril === "arriba" ? CARRIL - 7 : CARRIL + EJE + 1;
  const ancho = Math.max(4, px(b.hasta) - px(b.desde));
  return (
    <div
      className={`tl-banda${b.fantasma ? " tl-banda--fantasma" : ""}${b.naceAntes ? " tl-banda--antes" : ""}`}
      data-testid={b.fantasma ? "tl-banda-fantasma" : "tl-banda"}
      data-unidad={b.unitId}
      data-inicio={b.inicio}
      data-impacto={b.impacto}
      data-objetivo={b.objetivoId ?? undefined}
      style={{ left: px(b.desde), width: ancho, top }}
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

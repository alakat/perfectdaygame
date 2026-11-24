/**
 * Mapa del acto y pantalla de descansar (ESP-011 §5.5 y §5.8; BRIEF-C, C2-01). El acto es un grafo de paradas con
 * un icono por tipo; pulsar una parada la selecciona y el panel de detalle enseña lo que da `arrivals()`: tramos de
 * marcha, llegada, luz con su efecto por unidad (`Llegada.ajustes`), riesgo y, en combate, la plantilla del rival
 * con sus asaltos y sus avisos (`Llegada.rival`). «Marchar» confirma. El cliente no calcula tramos, costes ni curas:
 * la cabecera marca dónde se acabaría (`llegada`). DEC-060, DEC-065, DEC-079.
 */
import { useState, type KeyboardEvent, type ReactNode } from "react";
import {
  arrivals,
  clockParts,
  deadline,
  deadlineReinforcements,
  effectiveConfig,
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
import { Retrato } from "../base/Retrato";
import { Ajustes, AsaltosRival, AvisosRival, IconoLuz } from "./comun";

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
}

const COL = 132;
const FILA = 84;
/** DEC-084: alto del mapa según las filas que usa el acto (antes, siempre tres): sin franjas vacías. */
const altoMapa = (filas: number) => Math.max(2, filas) * FILA + 96;
const RADIO = 22;
/** Ancho de la marca de un tramo en la pastilla de un camino. */
const MARCA = 7;

/** Pastilla de un camino: una marca por tramo de marcha (ESP-011 §5.5). */
function Pastilla({ c }: { c: Camino }) {
  const cx = (c.de.x + c.a.x) / 2;
  const cy = (c.de.y + c.a.y) / 2;
  const ancho = c.tramos * (MARCA + 2) + 6;
  return (
    <g className="senda-pastilla" data-marcas={c.tramos}>
      <rect x={cx - ancho / 2} y={cy - 7} width={ancho} height={14} rx={7} />
      {Array.from({ length: c.tramos }, (_, i) => (
        <rect
          key={i}
          className="senda-pastilla-marca"
          x={cx - ancho / 2 + 4 + i * (MARCA + 2)}
          y={cy - 4}
          width={MARCA}
          height={8}
          rx={1}
        />
      ))}
    </g>
  );
}

/** Mapa del acto en curso (ESP-008 §5; ESP-011 §5.5): grafo, panel de la parada elegida y tira de compañía. */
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
  // Marcha que empieza de noche (con riesgo de mal encuentro): se confirma antes de marchar.
  const [nocturna, setNocturna] = useState<Llegada | null>(null);
  const porId = new Map(llegadas.map((l) => [l.paradaId, l]));
  const marchar = (paradaId: string) => {
    const l = porId.get(paradaId);
    if (l && l.riesgo > 0) setNocturna(l);
    else onElegir(paradaId);
  };
  const ver = (l: Llegada | undefined) => onPrevisualizar?.(l?.reloj);
  const seleccionar = (id: string) => {
    setElegida(id);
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
  const ancho = COL * (etapas + 1) + 60;
  const filasMax = Math.max(
    1,
    ...Array.from({ length: etapas }, (_, k) => paradas.filter((p) => p.etapa === k + 1).length),
  );
  const ALTO = altoMapa(filasMax);
  const pos = new Map<string, Punto>();
  for (let e = 1; e <= etapas; e++) {
    const fila = paradas.filter((p) => p.etapa === e);
    fila.forEach((p, i) => {
      pos.set(p.id, { x: 50 + COL * e, y: ALTO / 2 + (i - (fila.length - 1) / 2) * FILA });
    });
  }
  const entrada = { x: 50, y: ALTO / 2 };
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
        });
    }
  }
  const franja = slotAt(config, run.reloj);
  const reloj = clockParts(config, run.reloj);
  const lider = run.compania[0];
  const liderDef = lider ? ctx.catalog.units[lider.unitId] : undefined;
  const sel = elegida ? (run.paradas[elegida] ?? null) : null;

  return (
    <main className="senda-mapa" data-testid="senda-mapa" data-franja={franja} data-acto={actoNum}>
      <h2 data-testid="senda-acto" data-acto={actoNum}>
        {acto?.name ?? `Acto ${actoNum}`}
      </h2>
      <p className="senda-nota" data-testid="senda-mapa-dia" data-dia={reloj.dia}>
        Acto {actoNum} de {ctx.config.actos.length} · día {reloj.dia} · franja{" "}
        {FRANJA_TEXTO[franja]}
      </p>
      <div className="senda-mapa-cuerpo">
        <div className="senda-mapa-marco">
          <svg
            className="senda-mapa-svg"
            data-testid="senda-mapa-svg"
            viewBox={`0 0 ${ancho} ${ALTO}`}
            role="group"
            aria-label={`Mapa de ${acto?.name ?? "la senda"}`}
          >
            {caminos.map((c) => (
              <g key={`c-${c.id}`} data-testid={`senda-camino-${c.id}`} data-tramos={c.tramos}>
                <title>{formatTramos(c.tramos)} de marcha</title>
                <line
                  x1={c.de.x}
                  y1={c.de.y}
                  x2={c.a.x}
                  y2={c.a.y}
                  className={c.abierto ? "senda-camino senda-camino-abierto" : "senda-camino"}
                />
                <Pastilla c={c} />
              </g>
            ))}
            <g data-testid="senda-nodo-entrada">
              <circle cx={entrada.x} cy={entrada.y} r={10} className="senda-nodo-inicio" />
              <text x={entrada.x} y={entrada.y + 30} className="senda-nodo-texto">
                {actoNum === 1 ? "Inicio" : "Entrada"}
              </text>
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
              return (
                <g
                  key={p.id}
                  className={`senda-nodo senda-nodo-${e}${elegida === p.id ? " senda-nodo--elegida" : ""}`}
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
                    <circle cx={q.x} cy={q.y} r={RADIO + 5} className="senda-nodo-latido" />
                  )}
                  <circle cx={q.x} cy={q.y} r={RADIO} />
                  <foreignObject x={q.x - 15} y={q.y - 15} width={30} height={30}>
                    <Icono id={TIPO_ICONO[p.tipo]} size={30} className="senda-nodo-icono" />
                  </foreignObject>
                  <text x={q.x} y={q.y + RADIO + 16} className="senda-nodo-texto">
                    {TIPO_TEXTO[p.tipo]}
                  </text>
                  {l && (
                    <text x={q.x} y={q.y - RADIO - 8} className="senda-nodo-llegada">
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
        </div>
        <DetalleParada
          ctx={ctx}
          run={run}
          parada={sel}
          llegada={sel ? porId.get(sel.id) : undefined}
          motivo={sel ? motivoParada(sel, actualEnActo, estado(sel)) : null}
          estado={sel ? estado(sel) : null}
          onMarchar={marchar}
          onFichaRival={onFichaRival}
        />
      </div>
      {nocturna && (
        <div
          className="senda-dialogo"
          role="alertdialog"
          aria-label="Marchar de noche"
          data-testid="senda-marcha-noche"
          data-parada={nocturna.paradaId}
          data-riesgo={nocturna.riesgo}
        >
          <p>
            <IconoLuz luz="noche" /> La marcha empieza de noche: riesgo de mal encuentro{" "}
            {pct(nocturna.riesgo)}. Llegarías el{" "}
            {formatFranja(config, nocturna.reloj).toLowerCase()}.
          </p>
          <div className="botones">
            <button
              type="button"
              className="senda-principal"
              data-testid="senda-marcha-noche-confirmar"
              onClick={() => {
                setNocturna(null);
                onElegir(nocturna.paradaId);
              }}
            >
              Marchar igualmente
            </button>
            <button
              type="button"
              data-testid="senda-marcha-noche-cancelar"
              onClick={() => setNocturna(null)}
            >
              Esperar
            </button>
          </div>
        </div>
      )}
      <TiraCompania ctx={ctx} run={run} onFicha={onFicha}>
        <button
          type="button"
          data-testid="senda-descansar"
          disabled={run.descansoUsado}
          onClick={onDescansar}
        >
          <Icono id="ui.tiempo.descanso" size={18} /> Descansar antes de marchar
        </button>
        {run.descansoUsado && (
          <p className="senda-nota" data-testid="senda-descanso-usado">
            {motivoTexto("DESCANSO_USADO")}
          </p>
        )}
      </TiraCompania>
    </main>
  );
}

/** Marca de la parada actual: el retrato de la compañía y «Estás aquí». */
function EstasAqui({
  x,
  y,
  def,
  unitId,
}: {
  x: number;
  y: number;
  def: Parameters<typeof Retrato>[0]["unit"];
  unitId: string;
}) {
  return (
    <g className="senda-estas-aqui" data-testid="senda-estas-aqui">
      <foreignObject x={x - 18} y={y - RADIO - 46} width={36} height={36}>
        <Retrato unit={def} unitId={unitId} bando="compania" size={34} />
      </foreignObject>
      <text x={x} y={y - RADIO - 50} className="senda-estas-aqui-texto">
        Estás aquí
      </text>
    </g>
  );
}

/**
 * Panel de la parada seleccionada (ESP-011 §5.5): tipo, tramos de marcha, día y franja de llegada, efecto de la luz
 * en cada unidad, riesgo, qué ofrece y, en combate, la plantilla del rival con sus asaltos y sus avisos. Si la
 * parada no es elegible, explica por qué.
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
}: {
  ctx: SendaCtx;
  run: RunState;
  parada: Parada | null;
  llegada: Llegada | undefined;
  motivo: string | null;
  estado: EstadoParada | null;
  onMarchar: (paradaId: string) => void;
  onFichaRival: ((unitId: string, rank: number) => void) | undefined;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  if (!parada)
    return (
      <aside className="senda-mapa-detalle senda-tarjeta" data-testid="senda-mapa-detalle">
        <p className="senda-nota">
          Pulsa una parada para ver qué te espera: cuánto se tarda, con qué luz llegarías y a quién
          te enfrentarías.
        </p>
      </aside>
    );
  return (
    <aside
      className="senda-mapa-detalle senda-tarjeta"
      data-testid="senda-mapa-detalle"
      data-parada={parada.id}
      data-tipo={parada.tipo}
      data-estado={estado ?? ""}
    >
      <h3>
        <Icono id={TIPO_ICONO[parada.tipo]} size={28} /> {TIPO_TEXTO[parada.tipo]}
        <span className="senda-nota"> · etapa {parada.etapa}</span>
      </h3>
      <p className="senda-nota" data-testid="senda-detalle-ofrece">
        {ayudaDe(TIPO_ICONO[parada.tipo]).texto}
      </p>
      {!l ? (
        <p className="senda-aviso" data-testid={`senda-parada-motivo-${parada.id}`}>
          {motivo}
        </p>
      ) : (
        <>
          <p
            className="senda-llegada"
            data-testid={`senda-llegada-${parada.id}`}
            data-tramos={l.tramos}
            data-reloj={l.reloj}
            data-franja={l.franja}
            data-luz={l.luz}
            data-riesgo={l.riesgo}
          >
            <Icono id="ui.tiempo.tramo" size={16} /> Marcha de {formatTramos(l.tramos)} · llegarías
            el {formatFranja(config, l.reloj).toLowerCase()} ({formatMomento(config, l.reloj)}) ·{" "}
            <IconoLuz luz={l.luz} /> luz de {LUZ_TEXTO[l.luz]}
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
          <h4>Efecto de la luz de {LUZ_TEXTO[l.luz]} en tu compañía</h4>
          <ul className="senda-detalle-ajustes" data-testid="senda-detalle-ajustes">
            {run.compania.map((u) => {
              const def = ctx.catalog.units[u.unitId];
              return (
                <li key={u.key} data-testid={`senda-detalle-ajustes-${u.key}`}>
                  {def && <Retrato unit={def} unitId={u.unitId} bando="compania" size={28} />}{" "}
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
          {l.rival && (
            <section className="senda-detalle-rival" data-testid="senda-detalle-rival">
              <h4>
                Rival:{" "}
                <span data-testid="senda-detalle-plantilla" data-plantilla={l.rival.plantillaId}>
                  {l.rival.name}
                </span>
              </h4>
              <p
                className="senda-nota"
                data-testid="senda-detalle-rival-numero"
                data-unidades={l.rival.asaltos.reduce((n, a) => n + a.units.length, 0)}
                data-asaltos={l.rival.asaltos.length}
              >
                {l.rival.asaltos.length === 1
                  ? "Un asalto"
                  : `${l.rival.asaltos.length} asaltos encadenados: los PV y las bajas se arrastran`}
              </p>
              <AsaltosRival
                ctx={ctx}
                rival={l.rival}
                testid="senda-detalle-asaltos"
                {...(onFichaRival ? { onFicha: onFichaRival } : {})}
              />
              <AvisosRival ctx={ctx} rival={l.rival} testid="senda-detalle-avisos" />
            </section>
          )}
          <button
            type="button"
            className="senda-principal"
            data-testid="senda-marchar"
            onClick={() => onMarchar(parada.id)}
          >
            Marchar a {TIPO_TEXTO[parada.tipo].toLowerCase()}
          </button>
        </>
      )}
    </aside>
  );
}

/**
 * Tira de la compañía bajo el mapa (ESP-011 §5.5): una tarjeta por unidad con retrato, PV, Experiencia y estado;
 * pulsarla abre su ficha. Debajo, las plazas de despliegue y el acceso al descanso.
 */
function TiraCompania({
  ctx,
  run,
  onFicha,
  children,
}: {
  ctx: SendaCtx;
  run: RunState;
  onFicha: ((key: string) => void) | undefined;
  children: ReactNode;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  return (
    <section className="senda-tira" data-testid="senda-tira-compania">
      <ul className="senda-tira-tarjetas">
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
                className="senda-tira-tarjeta"
                data-testid={`senda-tarjeta-${u.key}`}
                aria-label={`Ficha de ${u.nombre}`}
                disabled={!onFicha}
                onClick={() => onFicha?.(u.key)}
              >
                {def && <Retrato unit={def} unitId={u.unitId} bando="compania" size={44} />}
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
      <div className="senda-tira-pie">
        <span data-testid="senda-tira-plazas" data-plazas={run.plazas}>
          <Icono id="ui.recurso.plaza" size={18} /> Plazas de despliegue: {run.plazas} de{" "}
          {config.compania.plazasMax}
        </span>
        {children}
      </div>
    </section>
  );
}

/** Qué es cada descanso, con los tramos de la configuración efectiva (no hay números escritos aquí). */
function descansoEfecto(ctx: SendaCtx, run: RunState, d: TipoDescanso): string {
  const c = effectiveConfig(ctx, run.ascension).descansos;
  if (d === "alto") return `Un alto de ${formatTramos(c.alto.tramos)}`;
  return `Acampar hasta el siguiente ${d === "acamparAlba" ? "alba" : "ocaso"}`;
}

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
}

/**
 * Un descanso con su coste, el tramo en que termina, lo que cura, la vigilia y el riesgo (ESP-008 §8.3; ESP-011 §5.8;
 * BRIEF-C, C2-08): una marca por tramo que consume y cuántos tramos de plazo quedarían. Si haría vencer el plazo, lo
 * avisa en rojo con los refuerzos (`deadlineReinforcements`) y pide confirmación. DEC-065, DEC-079.
 */
export function TarjetaDescanso({
  ctx,
  run,
  o,
  prefijo,
  extra,
  onElegir,
  onPrevisualizar,
}: TarjetaDescansoProps) {
  const [confirmando, setConfirmando] = useState(false);
  const config = effectiveConfig(ctx, run.ascension);
  const plazo = deadline(ctx, run);
  const quedarian = plazo - o.hasta;
  const vence = quedarian < 0 && plazo - run.reloj >= 0;
  const refuerzos = vence ? deadlineReinforcements(ctx, run, o.hasta) : 0;
  return (
    <li
      className={`senda-tarjeta senda-descanso${vence ? " senda-descanso--vence" : ""}`}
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
      <h3>
        <Icono id="ui.tiempo.descanso" size={20} /> {o.texto}
      </h3>
      <p>{descansoEfecto(ctx, run, o.descanso)}.</p>
      <span
        className="senda-marcas"
        data-testid={`${prefijo}-marcas-${o.descanso}`}
        data-marcas={o.coste.tramos}
        role="img"
        aria-label={`Consume ${formatTramos(o.coste.tramos)}`}
      >
        {Array.from({ length: o.coste.tramos }, (_, i) => (
          <span key={i} className="senda-marca" />
        ))}
      </span>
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
          <Icono id="ui.tiempo.descanso" size={16} /> Dura {formatTramos(o.coste.tramos)}: hasta el{" "}
          {formatMomento(config, o.hasta).toLowerCase()}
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
        {extra}
      </ul>
      {vence && (
        <p
          className="senda-aviso senda-empeora"
          role="alert"
          data-testid={`${prefijo}-vence-${o.descanso}`}
          data-refuerzos={refuerzos}
        >
          Este descanso hace vencer el plazo: los rivales traerán {refuerzos}{" "}
          {refuerzos === 1 ? "refuerzo" : "refuerzos"}.
        </p>
      )}
      <button
        type="button"
        data-testid={`${prefijo}-${o.descanso}`}
        disabled={!o.disponible}
        onClick={() => (vence ? setConfirmando(true) : onElegir(o.descanso))}
      >
        {o.texto}
      </button>
      {!o.disponible && <p className="senda-nota">{motivoTexto(o.motivo)}</p>}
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

interface DescansarProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (descanso: TipoDescanso) => void;
  readonly onVolver: () => void;
  readonly onPrevisualizar?: (reloj: number | undefined) => void;
}

export function Descansar({ ctx, run, onElegir, onVolver, onPrevisualizar }: DescansarProps) {
  const opciones = restOptions(ctx, run);
  return (
    <main className="senda-descansar" data-testid="senda-descansar-pantalla">
      <h2>Descansar</h2>
      <p>Un descanso antes de cada marcha. Acampar cura más y termina la vigilia; un alto no.</p>
      <ul className="senda-lista">
        {opciones.map((o) => (
          <TarjetaDescanso
            key={o.descanso}
            ctx={ctx}
            run={run}
            o={o}
            prefijo="senda-descanso"
            onElegir={onElegir}
            onPrevisualizar={onPrevisualizar}
          />
        ))}
      </ul>
      <button type="button" data-testid="senda-descansar-volver" onClick={onVolver}>
        Volver al mapa sin descansar
      </button>
    </main>
  );
}

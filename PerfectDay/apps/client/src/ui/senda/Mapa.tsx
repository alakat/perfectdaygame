/**
 * Mapa ramificado del acto y pantalla de descansar (ESP-008 §7, §8.3 y §11.1). Las llegadas salen de
 * `arrivals()` y los descansos de `restOptions()`: el cliente no calcula horas, costes ni curas. DEC-055, DEC-060.
 */
import type { KeyboardEvent, ReactNode } from "react";
import {
  arrivals,
  clockParts,
  effectiveConfig,
  restOptions,
  slotAt,
  type OpcionDescanso,
  type Parada,
  type RunState,
  type SendaCtx,
  type TipoDescanso,
  type TipoParada,
} from "@perfectday/senda";
import {
  FRANJA_TEXTO,
  formatDuracion,
  formatHora,
  formatReloj,
  LUZ_ICONO,
  LUZ_TEXTO,
  motivoTexto,
  pct,
} from "../../game/senda/format";

export const TIPO_TEXTO: Readonly<Record<TipoParada, string>> = {
  batalla: "Batalla",
  elite: "Élite",
  jefe: "Jefe del acto",
  encrucijada: "Encrucijada",
  campamento: "Campamento",
  mercado: "Mercado",
};
export const TIPO_ICONO: Readonly<Record<TipoParada, string>> = {
  batalla: "⚔",
  elite: "★",
  jefe: "♛",
  encrucijada: "?",
  campamento: "⛺",
  mercado: "⚖",
};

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
}

interface Punto {
  readonly x: number;
  readonly y: number;
}
interface Camino {
  readonly id: string;
  readonly de: Punto;
  readonly a: Punto;
  readonly minutos: number;
  readonly abierto: boolean;
}

const COL = 112;
const FILA = 64;
const ALTO = 3 * FILA + 56;

/** Mapa ramificado del acto en curso (ESP-008 §5): paradas por etapa, caminos con su marcha y llegadas. */
export function Mapa({ ctx, run, onElegir, onDescansar }: MapaProps) {
  const llegadas = arrivals(ctx, run);
  const porId = new Map(llegadas.map((l) => [l.paradaId, l]));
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
  const ancho = COL * (etapas + 1) + 40;
  const pos = new Map<string, Punto>();
  for (let e = 1; e <= etapas; e++) {
    const fila = paradas.filter((p) => p.etapa === e);
    fila.forEach((p, i) => {
      pos.set(p.id, { x: 30 + COL * e, y: ALTO / 2 + (i - (fila.length - 1) / 2) * FILA });
    });
  }
  const entrada = { x: 30, y: ALTO / 2 };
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
        minutos: p.entrada,
        abierto: porId.has(p.id) && !actualEnActo,
      });
    for (const c of p.siguientes) {
      const b = pos.get(c.a);
      if (b)
        caminos.push({
          id: `${p.id}-${c.a}`,
          de: a,
          a: b,
          minutos: c.minutos,
          abierto: p.id === actualId && porId.has(c.a),
        });
    }
  }
  const franja = slotAt(ctx.config, run.reloj);
  const reloj = clockParts(run.reloj);

  return (
    <main className="senda-mapa" data-testid="senda-mapa" data-franja={franja} data-acto={actoNum}>
      <h2 data-testid="senda-acto" data-acto={actoNum}>
        {acto?.name ?? `Acto ${actoNum}`}
      </h2>
      <p className="senda-nota" data-testid="senda-mapa-dia" data-dia={reloj.dia}>
        Acto {actoNum} de {ctx.config.actos.length} · día {reloj.dia} · franja{" "}
        {FRANJA_TEXTO[franja]}
      </p>
      <div className="senda-mapa-marco">
        <svg
          className="senda-mapa-svg"
          data-testid="senda-mapa-svg"
          viewBox={`0 0 ${ancho} ${ALTO}`}
          role="img"
          aria-label={`Mapa de ${acto?.name ?? "la senda"}`}
        >
          {caminos.map((c) => (
            <g key={`c-${c.id}`} data-testid={`senda-camino-${c.id}`} data-minutos={c.minutos}>
              <line
                x1={c.de.x}
                y1={c.de.y}
                x2={c.a.x}
                y2={c.a.y}
                className={c.abierto ? "senda-camino senda-camino-abierto" : "senda-camino"}
              />
              <text
                x={(c.de.x + c.a.x) / 2}
                y={(c.de.y + c.a.y) / 2 - 4}
                className="senda-camino-texto"
              >
                {formatDuracion(c.minutos)}
              </text>
            </g>
          ))}
          <circle cx={entrada.x} cy={entrada.y} r={8} className="senda-nodo-inicio" />
          <text x={entrada.x} y={entrada.y + 24} className="senda-nodo-texto">
            {actoNum === 1 ? "Inicio" : "Entrada"}
          </text>
          {paradas.map((p) => {
            const q = pos.get(p.id);
            if (!q) return null;
            const e = estado(p);
            const l = porId.get(p.id);
            return (
              <g
                key={p.id}
                className={`senda-nodo senda-nodo-${e}`}
                data-testid={`senda-nodo-${p.id}`}
                data-estado={e}
                data-tipo={p.tipo}
                {...(l
                  ? {
                      role: "button",
                      tabIndex: 0,
                      "aria-label": `Marchar a ${TIPO_TEXTO[p.tipo]} (etapa ${p.etapa})`,
                      onClick: () => onElegir(p.id),
                      onKeyDown: (ev: KeyboardEvent<SVGGElement>) => {
                        if (ev.key === "Enter" || ev.key === " ") {
                          ev.preventDefault();
                          onElegir(p.id);
                        }
                      },
                    }
                  : {})}
              >
                <circle cx={q.x} cy={q.y} r={14} />
                <text x={q.x} y={q.y + 5} className="senda-nodo-icono">
                  {TIPO_ICONO[p.tipo]}
                </text>
                <text x={q.x} y={q.y + 27} className="senda-nodo-texto">
                  {TIPO_TEXTO[p.tipo]}
                </text>
                {l && (
                  <text x={q.x} y={q.y - 19} className="senda-nodo-llegada">
                    {formatHora(l.reloj)} {LUZ_ICONO[l.luz]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <ol className="senda-paradas">
        {paradas.map((p) => {
          const e = estado(p);
          const l = porId.get(p.id);
          const motivo = motivoParada(p, actualEnActo, e);
          return (
            <li key={p.id} data-estado={e} className={`senda-parada senda-parada-${e}`}>
              <button
                type="button"
                data-testid={`senda-parada-${p.id}`}
                data-estado={e}
                data-tipo={p.tipo}
                disabled={e !== "elegible"}
                onClick={() => onElegir(p.id)}
              >
                {TIPO_ICONO[p.tipo]} Etapa {p.etapa}: {TIPO_TEXTO[p.tipo]}
                {e === "actual" && " (aquí estás)"}
                {e === "visitada" && " (superada)"}
              </button>
              {motivo && e !== "actual" && (
                <span className="senda-nota" data-testid={`senda-parada-motivo-${p.id}`}>
                  {" "}
                  {motivo}
                </span>
              )}
              {l && (
                <p
                  className="senda-llegada"
                  data-testid={`senda-llegada-${p.id}`}
                  data-minutos={l.minutos}
                  data-reloj={l.reloj}
                  data-franja={l.franja}
                  data-luz={l.luz}
                  data-riesgo={l.riesgo}
                >
                  Marcha de {formatDuracion(l.minutos)} · llegarías el{" "}
                  {formatReloj(l.reloj).toLowerCase()} · franja {FRANJA_TEXTO[l.franja]} ·{" "}
                  {LUZ_ICONO[l.luz]} luz de {LUZ_TEXTO[l.luz]}
                  {l.recargoPlazo > 0 && (
                    <span className="senda-aviso" data-testid={`senda-llegada-recargo-${p.id}`}>
                      {" "}
                      · recargo del plazo +{pct(l.recargoPlazo)}
                    </span>
                  )}
                  {l.riesgo > 0 && (
                    <span
                      className="senda-aviso"
                      data-testid={`senda-llegada-riesgo-${p.id}`}
                      data-riesgo={l.riesgo}
                    >
                      {" "}
                      · marcha nocturna: riesgo de mal encuentro {pct(l.riesgo)}
                    </span>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        data-testid="senda-descansar"
        disabled={run.descansoUsado}
        onClick={onDescansar}
      >
        Descansar antes de marchar
      </button>
      {run.descansoUsado && (
        <p className="senda-nota" data-testid="senda-descanso-usado">
          {motivoTexto("DESCANSO_USADO")}
        </p>
      )}
    </main>
  );
}

/** Qué es cada descanso, con las horas de la configuración efectiva (no hay números escritos aquí). */
function descansoEfecto(ctx: SendaCtx, run: RunState, d: TipoDescanso): string {
  const c = effectiveConfig(ctx, run.ascension).descansos;
  if (d === "alto") return `Un alto de ${formatDuracion(c.alto.minutos)}`;
  const h = d === "acamparAlba" ? c.acampar.hastaAlba : c.acampar.hastaOcaso;
  return `Acampar hasta las ${formatHora(h)} siguientes`;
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
}

/** Un descanso con su coste, la hora a la que termina, lo que cura, la vigilia y el riesgo (ESP-008 §8.3). */
export function TarjetaDescanso({ ctx, run, o, prefijo, extra, onElegir }: TarjetaDescansoProps) {
  return (
    <li
      className="senda-tarjeta"
      data-testid={`${prefijo}-ficha-${o.descanso}`}
      data-coste={o.coste.provisiones}
      data-hasta={o.hasta}
      data-cura={o.cura}
      data-pagado={o.pagado ? "true" : "false"}
      data-riesgo={o.riesgo}
    >
      <h3>{o.texto}</h3>
      <p>{descansoEfecto(ctx, run, o.descanso)}.</p>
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
        <li>
          Termina el {formatReloj(o.hasta).toLowerCase()} (dura {formatDuracion(o.coste.minutos)})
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
        {extra}
      </ul>
      <button
        type="button"
        data-testid={`${prefijo}-${o.descanso}`}
        disabled={!o.disponible}
        onClick={() => onElegir(o.descanso)}
      >
        {o.texto}
      </button>
      {!o.disponible && <p className="senda-nota">{motivoTexto(o.motivo)}</p>}
    </li>
  );
}

interface DescansarProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (descanso: TipoDescanso) => void;
  readonly onVolver: () => void;
}

export function Descansar({ ctx, run, onElegir, onVolver }: DescansarProps) {
  const opciones = restOptions(ctx, run);
  return (
    <main className="senda-descansar" data-testid="senda-descansar-pantalla">
      <h2>Descansar</h2>
      <p>
        Un descanso por tramo, antes de emprender la marcha. Acampar cura más y termina la vigilia;
        un alto no.
      </p>
      <ul className="senda-lista">
        {opciones.map((o) => (
          <TarjetaDescanso
            key={o.descanso}
            ctx={ctx}
            run={run}
            o={o}
            prefijo="senda-descanso"
            onElegir={onElegir}
          />
        ))}
      </ul>
      <button type="button" data-testid="senda-descansar-volver" onClick={onVolver}>
        Volver al mapa sin descansar
      </button>
    </main>
  );
}

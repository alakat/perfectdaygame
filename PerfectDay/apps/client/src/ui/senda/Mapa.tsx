/**
 * Mapa del acto (lineal en R1) y pantalla de descansar (ESP-008 §7, §8.3 y §11.1). Las llegadas salen de
 * `arrivals()` y los descansos de `restOptions()`: el cliente no calcula horas, costes ni curas. DEC-055, DEC-060.
 */
import {
  arrivals,
  effectiveConfig,
  restOptions,
  slotAt,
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

const TIPO_TEXTO: Readonly<Record<TipoParada, string>> = {
  batalla: "Batalla",
  elite: "Élite",
  jefe: "Jefe del acto",
  encrucijada: "Encrucijada",
  campamento: "Campamento",
  mercado: "Mercado",
};
const TIPO_ICONO: Readonly<Record<TipoParada, string>> = {
  batalla: "⚔",
  elite: "★",
  jefe: "♛",
  encrucijada: "?",
  campamento: "⛺",
  mercado: "⚖",
};

type EstadoParada = "visitada" | "actual" | "elegible" | "futura";

/** Duración base de la marcha que entra en `p` (la del camino desde la anterior o la de entrada al acto). */
function marchaBase(run: RunState, p: Parada): number | null {
  if (p.entrada !== null) return p.entrada;
  for (const q of Object.values(run.paradas)) {
    const c = q.siguientes.find((x) => x.a === p.id);
    if (c) return c.minutos;
  }
  return null;
}

interface MapaProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (paradaId: string) => void;
  readonly onDescansar: () => void;
}

export function Mapa({ ctx, run, onElegir, onDescansar }: MapaProps) {
  const llegadas = arrivals(ctx, run);
  const porId = new Map(llegadas.map((l) => [l.paradaId, l]));
  const actualId = run.visitadas[run.visitadas.length - 1] ?? null;
  const actoNum =
    (actualId ? run.paradas[actualId]?.acto : undefined) ??
    (llegadas[0] ? run.paradas[llegadas[0].paradaId]?.acto : undefined) ??
    1;
  const acto = ctx.config.actos[actoNum - 1];
  const paradas = Object.values(run.paradas)
    .filter((p) => p.acto === actoNum)
    .sort((a, b) => a.etapa - b.etapa || a.id.localeCompare(b.id));
  const estado = (p: Parada): EstadoParada =>
    p.id === actualId
      ? "actual"
      : porId.has(p.id)
        ? "elegible"
        : run.visitadas.includes(p.id)
          ? "visitada"
          : "futura";

  // SVG lineal: el inicio del acto y una parada por etapa.
  const paso = 100;
  const ancho = paso * paradas.length + 40;
  const x = (i: number) => 20 + paso * i;
  const franja = slotAt(ctx.config, run.reloj);

  return (
    <main className="senda-mapa" data-testid="senda-mapa" data-franja={franja}>
      <h2 data-testid="senda-acto">{acto?.name ?? `Acto ${actoNum}`}</h2>
      <svg
        className="senda-mapa-svg"
        viewBox={`0 0 ${ancho} 90`}
        role="img"
        aria-label={`Mapa de ${acto?.name ?? "la senda"}`}
      >
        {paradas.map((p, i) => {
          const base = marchaBase(run, p);
          return (
            <g key={`c-${p.id}`}>
              <line x1={x(i)} y1={40} x2={x(i + 1)} y2={40} className="senda-camino" />
              {base !== null && (
                <text x={(x(i) + x(i + 1)) / 2} y={30} className="senda-camino-texto">
                  {formatDuracion(base)}
                </text>
              )}
            </g>
          );
        })}
        <circle cx={x(0)} cy={40} r={8} className="senda-nodo-inicio" />
        <text x={x(0)} y={68} className="senda-nodo-texto">
          Inicio
        </text>
        {paradas.map((p, i) => (
          <g key={p.id} className={`senda-nodo senda-nodo-${estado(p)}`}>
            <circle cx={x(i + 1)} cy={40} r={14} />
            <text x={x(i + 1)} y={45} className="senda-nodo-icono">
              {TIPO_ICONO[p.tipo]}
            </text>
            <text x={x(i + 1)} y={72} className="senda-nodo-texto">
              {TIPO_TEXTO[p.tipo]}
            </text>
          </g>
        ))}
      </svg>
      <ol className="senda-paradas">
        {paradas.map((p) => {
          const e = estado(p);
          const l = porId.get(p.id);
          return (
            <li key={p.id} data-estado={e} className={`senda-parada senda-parada-${e}`}>
              <button
                type="button"
                data-testid={`senda-parada-${p.id}`}
                data-estado={e}
                disabled={e !== "elegible"}
                onClick={() => onElegir(p.id)}
              >
                {TIPO_ICONO[p.tipo]} Etapa {p.etapa}: {TIPO_TEXTO[p.tipo]}
                {e === "actual" && " (aquí estás)"}
                {e === "visitada" && " (superada)"}
              </button>
              {l && (
                <p
                  className="senda-llegada"
                  data-testid={`senda-llegada-${p.id}`}
                  data-minutos={l.minutos}
                  data-reloj={l.reloj}
                  data-franja={l.franja}
                  data-luz={l.luz}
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
                  {l.riesgo > 0 && <> · riesgo de mal encuentro {pct(l.riesgo)}</>}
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
          <li
            key={o.descanso}
            className="senda-tarjeta"
            data-testid={`senda-descanso-ficha-${o.descanso}`}
            data-coste={o.coste.provisiones}
            data-hasta={o.hasta}
            data-cura={o.cura}
            data-pagado={o.pagado ? "true" : "false"}
          >
            <h3>{o.texto}</h3>
            <p>{descansoEfecto(ctx, run, o.descanso)}.</p>
            <ul>
              <li>
                Coste:{" "}
                {o.pagado ? (
                  `${o.coste.provisiones} provisiones`
                ) : (
                  <strong
                    className="senda-aviso"
                    data-testid={`senda-descanso-sin-cura-${o.descanso}`}
                  >
                    sin provisiones: no cura (harían falta {o.coste.provisiones})
                  </strong>
                )}
              </li>
              <li>
                Termina el {formatReloj(o.hasta).toLowerCase()} (dura{" "}
                {formatDuracion(o.coste.minutos)})
              </li>
              <li>Cura: {o.cura > 0 ? `${pct(o.cura)} de los PV de cada unidad` : "nada"}</li>
              {o.comoAlto && (
                <li data-testid={`senda-descanso-como-alto-${o.descanso}`}>
                  Dura poco: cuenta como un alto (no termina la vigilia)
                </li>
              )}
              {o.terminaVigilia && (
                <li data-testid={`senda-descanso-termina-vigilia-${o.descanso}`}>
                  Termina la vigilia
                </li>
              )}
              {o.riesgo > 0 && <li>Riesgo de mal encuentro al raso: {pct(o.riesgo)}</li>}
            </ul>
            <button
              type="button"
              data-testid={`senda-descanso-${o.descanso}`}
              disabled={!o.disponible}
              onClick={() => onElegir(o.descanso)}
            >
              {o.texto}
            </button>
            {!o.disponible && <p className="senda-nota">{motivoTexto(o.motivo)}</p>}
          </li>
        ))}
      </ul>
      <button type="button" data-testid="senda-descansar-volver" onClick={onVolver}>
        Volver al mapa sin descansar
      </button>
    </main>
  );
}

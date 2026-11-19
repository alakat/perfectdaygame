/**
 * Botín, ascenso y fin de la senda (ESP-008 §8.2, §6.4 y §10.1). Las opciones, los atributos ofrecidos y la
 * puntuación salen del núcleo (`pendiente` y `runScore`). DEC-054, DEC-056.
 */
import { useState } from "react";
import type { Attr } from "@perfectday/content";
import { deadline, runScore, type RunState, type SendaCtx } from "@perfectday/senda";
import { ATTR_TEXTO, formatDuracion, formatReloj, motivoTexto } from "../../game/senda/format";

interface BotinProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (opcionId: string, unidad?: string) => void;
}

export function Botin({ ctx, run, onElegir }: BotinProps) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const p = run.pendiente;
  if (p?.fase !== "botin") return null;
  return (
    <main className="senda-botin" data-testid="senda-botin">
      <h2>Botín</h2>
      <p>Elige una de las opciones.</p>
      <ul className="senda-lista">
        {p.opciones.map((o, i) => {
          const def = ctx.config.botin.tabla.find((t) => t.id === o.id);
          return (
            <li
              key={o.id}
              className="senda-tarjeta"
              data-testid={`senda-botin-ficha-${i}`}
              data-opcion={o.id}
            >
              <h3>{o.texto}</h3>
              {def && <p>{def.description}</p>}
              <p className="senda-nota">
                Coste:{" "}
                {o.coste.provisiones === 0 && o.coste.minutos === 0
                  ? "ninguno"
                  : [
                      o.coste.provisiones > 0 ? `${o.coste.provisiones} provisiones` : null,
                      o.coste.minutos > 0 ? formatDuracion(o.coste.minutos) : null,
                    ]
                      .filter(Boolean)
                      .join(" y ")}
              </p>
              <button
                type="button"
                data-testid={`senda-botin-${i}`}
                data-opcion={o.id}
                disabled={!o.disponible}
                onClick={() => (o.pideUnidad ? setPidiendo(o.id) : onElegir(o.id))}
              >
                {o.pideUnidad ? "Elegir unidad…" : "Elegir"}
              </button>
              {!o.disponible && <p className="senda-nota">{motivoTexto(o.motivo)}</p>}
              {pidiendo === o.id && (
                <div className="botones" data-testid={`senda-botin-unidades-${i}`}>
                  {run.compania.map((u) => (
                    <button
                      key={u.key}
                      type="button"
                      data-testid={`senda-botin-unidad-${u.key}`}
                      onClick={() => onElegir(o.id, u.key)}
                    >
                      {u.nombre}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}

interface AscensoProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (unidad: string, attr: Attr) => void;
}

export function Ascenso({ ctx, run, onElegir }: AscensoProps) {
  const p = run.pendiente;
  if (p?.fase !== "ascenso") return null;
  const u = run.compania.find((x) => x.key === p.unidad);
  if (!u) return null;
  return (
    <main
      className="senda-ascenso"
      data-testid="senda-ascenso"
      data-unidad={u.key}
      data-punto={p.punto}
      data-puntos={p.puntos}
    >
      <h2>
        {u.nombre} asciende a rango {p.rangoNuevo}
      </h2>
      <p>
        {ctx.catalog.units[u.unitId]?.name ?? u.unitId} · punto {p.punto} de {p.puntos}: elige qué
        atributo sube.
      </p>
      <div className="botones">
        {p.opciones.map((a) => (
          <button
            key={a}
            type="button"
            data-testid={`senda-ascenso-${a}`}
            data-valor={u.attrs[a]}
            onClick={() => onElegir(u.key, a)}
          >
            {ATTR_TEXTO[a]}: {u.attrs[a]} → {u.attrs[a] + 1}
          </button>
        ))}
      </div>
    </main>
  );
}

const RESULTADO_TEXTO = {
  victoria: "Victoria: has vencido al jefe",
  derrota: "Derrota",
  abandono: "Senda abandonada",
  en_curso: "En curso",
} as const;

const CONCEPTO_TEXTO: Readonly<Record<string, string>> = {
  batalla: "Batallas ganadas",
  elite: "Élites vencidas",
  jefe: "Jefes vencidos",
  diaPerfecto: "Días perfectos",
  horaDeMargen: "Horas de margen antes del plazo",
  unidadViva: "Unidades vivas",
  cicatriz: "Cicatrices",
  maldicion: "Maldiciones",
  muerte: "Muertes",
};

interface FinProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onOtra: () => void;
  readonly onSalir: () => void;
}

export function FinSenda({ ctx, run, onOtra, onSalir }: FinProps) {
  const score = runScore(ctx, run);
  const margen = deadline(ctx, run) - run.reloj;
  return (
    <main className="senda-fin" data-testid="senda-fin" data-resultado={run.resultado}>
      <h2 data-testid="senda-fin-resultado">{RESULTADO_TEXTO[run.resultado]}</h2>
      <p data-testid="senda-fin-reloj" data-reloj={run.reloj}>
        Terminó el {formatReloj(run.reloj).toLowerCase()} ·{" "}
        {margen >= 0
          ? `${formatDuracion(margen)} antes del plazo`
          : `${formatDuracion(-margen)} después del plazo`}{" "}
        · horas de margen que puntúan: {score.horasDeMargen}
      </p>
      <table className="senda-puntos" data-testid="senda-puntuacion">
        <thead>
          <tr>
            <th scope="col">Concepto</th>
            <th scope="col">Cantidad</th>
            <th scope="col">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {score.lineas.map((l) => (
            <tr
              key={l.concepto}
              data-testid={`senda-puntos-${l.concepto}`}
              data-cantidad={l.cantidad}
              data-puntos={l.puntos}
            >
              <th scope="row">{CONCEPTO_TEXTO[l.concepto] ?? l.concepto}</th>
              <td>{l.cantidad}</td>
              <td>{l.puntos}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td />
            <td data-testid="senda-puntos-total" data-total={score.total}>
              {score.total}
            </td>
          </tr>
        </tfoot>
      </table>
      {score.sendaPerfecta && <p data-testid="senda-perfecta">¡Senda perfecta!</p>}
      <div className="botones">
        <button type="button" className="senda-principal" data-testid="senda-otra" onClick={onOtra}>
          Otra senda
        </button>
        <button type="button" data-testid="senda-fin-salir" onClick={onSalir}>
          Volver al inicio
        </button>
      </div>
    </main>
  );
}

/**
 * Cabecera fija de La Senda (ESP-008 §7 y §11.3): arco de 24 horas con el sol o la luna, día y hora, franja y
 * luz, plazo, horas sin acampar y vigilia, provisiones, compañía resumida y «Abandonar». Todo sale del núcleo
 * (`clockParts`, `slotAt`, `lightAt`, `deadline`, `deadlineSurcharge`, `awakeMinutes`, `inVigil`). DEC-055, DEC-059.
 */
import { useState } from "react";
import {
  awakeMinutes,
  clockParts,
  deadline,
  deadlineSurcharge,
  effectiveConfig,
  inVigil,
  lightAt,
  slotAt,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import {
  FRANJA_TEXTO,
  formatDuracion,
  formatReloj,
  LUZ_ICONO,
  LUZ_TEXTO,
  pct,
} from "../../game/senda/format";
import { ReliquiasCabecera } from "./Compania";

const DIA = 1440;

/** Arco de 24 horas: de las 00:00 (izquierda) a las 24:00 (derecha), con el astro en la hora actual. */
export function ArcoDelDia({ ctx, reloj }: { ctx: SendaCtx; reloj: number }) {
  const franja = slotAt(ctx.config, reloj);
  const astro = franja === "noche" ? "luna" : "sol";
  const t = (((reloj % DIA) + DIA) % DIA) / DIA;
  const ang = Math.PI * (1 - t);
  const cx = 60 + 50 * Math.cos(ang);
  const cy = 56 - 44 * Math.sin(ang);
  return (
    <svg
      className="senda-arco"
      data-testid="senda-arco"
      data-astro={astro}
      data-fraccion={t.toFixed(4)}
      viewBox="0 0 120 64"
      role="img"
      aria-label={`${astro === "luna" ? "Luna" : "Sol"} a las ${formatReloj(reloj).split(" · ")[1]}`}
    >
      <path d="M10 56 A50 44 0 0 1 110 56" className="senda-arco-camino" />
      <line x1="4" y1="56" x2="116" y2="56" className="senda-arco-horizonte" />
      {astro === "sol" ? (
        <circle cx={cx} cy={cy} r="7" className="senda-astro-sol" />
      ) : (
        <path
          d={`M${cx + 3} ${cy - 7} a7 7 0 1 0 0 14 a5.5 5.5 0 1 1 0 -14 z`}
          className="senda-astro-luna"
        />
      )}
    </svg>
  );
}

interface Props {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly sinGuardado: boolean;
  /** null: no se puede abandonar (senda terminada). */
  readonly onAbandonar: (() => void) | null;
  /** Abre la ficha de una unidad de la compañía. */
  readonly onFicha?: (key: string) => void;
}

export function Cabecera({ ctx, run, sinGuardado, onAbandonar, onFicha }: Props) {
  const config = effectiveConfig(ctx, run.ascension);
  const { dia, hora, minuto } = clockParts(run.reloj);
  const franja = slotAt(config, run.reloj);
  const luz = lightAt(config, run.reloj);
  const margen = deadline(ctx, run) - run.reloj;
  const recargo = deadlineSurcharge(ctx, run);
  const despierto = awakeMinutes(run);
  const vigilia = inVigil(ctx, run);
  const afl = config.aflicciones.lista.find((a) => a.id === config.reloj.vigilia.afliccion);
  const [copiada, setCopiada] = useState<boolean | null>(null);

  const copiar = () => {
    try {
      void navigator.clipboard
        .writeText(String(run.seed))
        .then(() => setCopiada(true))
        .catch(() => setCopiada(false));
    } catch {
      setCopiada(false);
    }
  };

  return (
    <header className="senda-cabecera" data-testid="senda-cabecera" data-franja={franja}>
      <div className="senda-cabecera-reloj">
        <ArcoDelDia ctx={ctx} reloj={run.reloj} />
        <div>
          <strong
            data-testid="senda-reloj"
            data-reloj={run.reloj}
            data-dia={dia}
            data-hora={hora}
            data-minuto={minuto}
          >
            {formatReloj(run.reloj)}
          </strong>
          <br />
          <span data-testid="senda-franja" data-franja={franja}>
            Franja: {FRANJA_TEXTO[franja]}
          </span>{" "}
          ·{" "}
          <span data-testid="senda-luz" data-luz={luz}>
            {LUZ_ICONO[luz]} luz de {LUZ_TEXTO[luz]}
          </span>
        </div>
      </div>
      <ul className="senda-cabecera-datos">
        <li
          data-testid="senda-plazo"
          data-minutos={margen}
          data-vencido={margen < 0 ? "true" : "false"}
          data-recargo={recargo}
          className={margen < 0 ? "senda-aviso" : undefined}
        >
          {margen >= 0
            ? `Plazo: quedan ${formatDuracion(margen)}`
            : `Plazo vencido hace ${formatDuracion(-margen)} · recargo del plazo +${pct(recargo)}`}
        </li>
        <li data-testid="senda-despierto" data-minutos={despierto}>
          Sin acampar: {formatDuracion(despierto)}
        </li>
        {vigilia && (
          <li className="senda-aviso" data-testid="senda-vigilia">
            Vigilia: más de {config.reloj.vigilia.horas} h sin acampar · toda la compañía sufre{" "}
            {afl?.name ?? config.reloj.vigilia.afliccion}
            {afl ? ` (${afl.description.split(".")[0]})` : ""}
          </li>
        )}
        {run.ascension > 0 && (
          <li data-testid="senda-ascension-actual" data-nivel={run.ascension}>
            {config.ascensiones.find((a) => a.nivel === run.ascension)?.name ??
              `Ascensión ${run.ascension}`}
          </li>
        )}
        {run.dia !== null && (
          <li data-testid="senda-dia-actual" data-dia={run.dia}>
            Senda del día {run.dia}
          </li>
        )}
        <li data-testid="senda-provisiones" data-valor={run.provisiones}>
          Provisiones: {run.provisiones}
        </li>
        <li>
          Semilla <code data-testid="senda-semilla-actual">{run.seed}</code>{" "}
          <button type="button" data-testid="senda-copiar-semilla" onClick={copiar}>
            Copiar
          </button>
          {copiada === true && <span data-testid="senda-semilla-copiada"> copiada</span>}
          {copiada === false && (
            <span data-testid="senda-semilla-no-copiada"> no se pudo copiar: anótala</span>
          )}
        </li>
      </ul>
      <ul className="senda-compania-resumen" data-testid="senda-compania-resumen">
        {run.compania.map((u) => (
          <li
            key={u.key}
            data-testid={`senda-unidad-${u.key}`}
            data-pv={u.pv}
            data-pv-max={unitMaxPv(ctx, run, u.key)}
            data-rango={u.rank}
          >
            <strong>{u.nombre}</strong> {ctx.catalog.units[u.unitId]?.name ?? u.unitId} · R{u.rank}{" "}
            · PV {u.pv}/{unitMaxPv(ctx, run, u.key)}
            {u.galones > 0 && ` · ${u.galones} ${u.galones === 1 ? "galón" : "galones"}`}
            {u.cicatrices.length > 0 &&
              ` · ${u.cicatrices.length} ${u.cicatrices.length === 1 ? "cicatriz" : "cicatrices"}`}
            {vigilia && afl && (
              <span className="senda-etiqueta-aviso" data-testid={`senda-agotamiento-${u.key}`}>
                {" "}
                {afl.name}
              </span>
            )}
            {u.aflicciones.length > 0 && (
              <span
                className="senda-etiqueta-aviso"
                data-testid={`senda-aflicciones-${u.key}`}
                data-cantidad={u.aflicciones.length}
              >
                {" "}
                ·{" "}
                {u.aflicciones
                  .map((a) => config.aflicciones.lista.find((x) => x.id === a.id)?.name ?? a.id)
                  .join(", ")}
              </span>
            )}
            {onFicha && (
              <>
                {" "}
                <button
                  type="button"
                  className="senda-enlace"
                  data-testid={`senda-ficha-abrir-${u.key}`}
                  aria-label={`Ficha de ${u.nombre}`}
                  onClick={() => onFicha(u.key)}
                >
                  Ficha
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <ReliquiasCabecera ctx={ctx} run={run} />
      <div className="senda-cabecera-acciones">
        {sinGuardado && (
          <span className="senda-aviso" role="status" data-testid="senda-sin-guardado">
            No se está guardando: si cierras la página, perderás la senda.
          </span>
        )}
        {onAbandonar && (
          <button type="button" data-testid="senda-abandonar" onClick={onAbandonar}>
            Abandonar
          </button>
        )}
      </div>
    </header>
  );
}

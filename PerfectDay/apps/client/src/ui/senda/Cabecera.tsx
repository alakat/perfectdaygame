/**
 * Cabecera fija de La Senda (ESP-011 §5.3): reloj por franjas y tramos, plazo, vela de la vigilia, provisiones,
 * plazas de despliegue, sello del modo, compañía resumida, reliquias, leyenda y «Abandonar». Todo sale del núcleo
 * (`clockParts`, `slotAt`, `lightAt`, `deadline`, `deadlineReinforcements`, `awakeStretches`, `inVigil`). Sin
 * reloj de horas. DEC-065, DEC-079, DEC-080.
 */
import { useState } from "react";
import {
  awakeStretches,
  clockParts,
  deadline,
  deadlineReinforcements,
  effectiveConfig,
  inVigil,
  lightAt,
  slotAt,
  unitMaxPv,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { FRANJA_TEXTO, formatMomento, formatTramos, LUZ_TEXTO } from "../../game/senda/format";
import { Icono } from "../base/Icono";
import { BotonLeyenda, Leyenda, useLeyenda } from "../base/Leyenda";
import { IconoLuz, RelojTramos, SelloModo } from "./comun";
import { ReliquiasCabecera } from "./Compania";
import { PopupReliquia } from "./Reliquias";

/** Tramos sin acampar a partir de los que la vela de la vigilia avisa (aviso de interfaz, no regla). */
export const AVISO_VIGILIA = 5;

interface Props {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly sinGuardado: boolean;
  /** null: no se puede abandonar (senda terminada). */
  readonly onAbandonar: (() => void) | null;
  /** Abre la ficha de una unidad de la compañía. */
  readonly onFicha?: (key: string) => void;
  /** Reloj de llegada que se está previsualizando (marcha o descanso), tal como lo da el núcleo. */
  readonly llegada?: number | undefined;
  /** Abre el inventario de reliquias, pactos y maldiciones (C2-03). */
  readonly onInventario?: () => void;
}

export function Cabecera({
  ctx,
  run,
  sinGuardado,
  onAbandonar,
  onFicha,
  llegada,
  onInventario,
}: Props) {
  const config = effectiveConfig(ctx, run.ascension);
  const { dia, tramo } = clockParts(config, run.reloj);
  const franja = slotAt(config, run.reloj);
  const luz = lightAt(config, run.reloj);
  const margen = deadline(ctx, run) - run.reloj;
  const refuerzos = deadlineReinforcements(ctx, run);
  const despierto = awakeStretches(run);
  const vigilia = inVigil(ctx, run);
  const tramosVigilia = config.reloj.vigilia.tramos;
  const faltan = tramosVigilia - despierto;
  const leyenda = useLeyenda();
  const afl = config.aflicciones.lista.find((a) => a.id === config.reloj.vigilia.afliccion);
  const [copiada, setCopiada] = useState<boolean | null>(null);
  // C2-09: la reliquia pulsada en la cabecera abre su detalle.
  const [detalle, setDetalle] = useState<string | null>(null);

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
        <RelojTramos config={config} reloj={run.reloj} llegada={llegada} />
        <div>
          <strong
            data-testid="senda-reloj"
            data-reloj={run.reloj}
            data-dia={dia}
            data-franja={franja}
            data-tramo={tramo}
          >
            {formatMomento(config, run.reloj)}
          </strong>
          <br />
          <span data-testid="senda-franja" data-franja={franja}>
            Franja: {FRANJA_TEXTO[franja]}
          </span>{" "}
          ·{" "}
          <span data-testid="senda-luz" data-luz={luz}>
            <IconoLuz luz={luz} /> luz de {LUZ_TEXTO[luz]}
          </span>
        </div>
      </div>
      <ul className="senda-cabecera-datos">
        <li
          data-testid="senda-plazo"
          data-tramos={margen}
          data-vencido={margen < 0 ? "true" : "false"}
          data-refuerzos={refuerzos}
          className={margen < 0 ? "senda-plazo senda-plazo--vencido senda-aviso" : "senda-plazo"}
        >
          <Icono id="ui.tiempo.plazo" size={18} />
          {margen >= 0
            ? `Plazo: quedan ${formatTramos(margen)}`
            : `Plazo vencido: los rivales traen ${refuerzos} ${refuerzos === 1 ? "refuerzo" : "refuerzos"}`}
        </li>
        <li
          data-testid="senda-despierto"
          data-tramos={despierto}
          data-maximo={tramosVigilia}
          data-aviso={!vigilia && faltan <= AVISO_VIGILIA ? "true" : "false"}
          className={!vigilia && faltan <= AVISO_VIGILIA ? "senda-aviso" : undefined}
        >
          <Icono id="ui.tiempo.vigilia" size={18} />
          Sin acampar: {despierto} de {tramosVigilia}
          {!vigilia && faltan <= AVISO_VIGILIA && (
            <span data-testid="senda-vigilia-cerca" data-faltan={faltan}>
              {" "}
              ·{" "}
              {faltan <= 0
                ? "la vigilia empieza ya"
                : `faltan ${formatTramos(faltan)} para la vigilia`}
              : acampa pronto
            </span>
          )}
        </li>
        {vigilia && (
          <li className="senda-aviso" data-testid="senda-vigilia">
            Vigilia: más de {formatTramos(tramosVigilia)} sin acampar · toda la compañía sufre{" "}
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
          <Icono id="ui.recurso.prov" size={18} />
          Provisiones: {run.provisiones}
        </li>
        <li
          data-testid="senda-plazas"
          data-plazas={run.plazas}
          data-maximo={config.compania.plazasMax}
        >
          <Icono id="ui.recurso.plaza" size={18} />
          Plazas: {run.plazas}/{config.compania.plazasMax}
        </li>
        <li>
          <SelloModo muertePermanente={run.muertePermanente} />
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
            {u.experiencia > 0 && ` · ${u.experiencia} de Experiencia`}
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
      <ReliquiasCabecera ctx={ctx} run={run} onDetalle={setDetalle} />
      {detalle && (
        <PopupReliquia ctx={ctx} run={run} id={detalle} onCerrar={() => setDetalle(null)} />
      )}
      <div className="senda-cabecera-acciones">
        {onInventario && (
          <button type="button" data-testid="senda-abrir-inventario" onClick={onInventario}>
            <Icono id="ui.senda.reliquia" size={18} /> Inventario de reliquias
          </button>
        )}
        <BotonLeyenda onAbrir={leyenda.abrir} />
        <Leyenda abierta={leyenda.abierta} onCerrar={leyenda.cerrar} />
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

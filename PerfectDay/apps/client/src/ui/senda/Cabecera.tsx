/**
 * Cabecera fija de La Senda (ESP-011 §5.3): reloj por franjas y tramos, plazo, vela de la vigilia, provisiones,
 * plazas de despliegue, sello del modo, compañía resumida, reliquias, leyenda y «Abandonar». Todo sale del núcleo
 * (`clockParts`, `slotAt`, `lightAt`, `deadline`, `deadlineReinforcements`, `awakeStretches`, `inVigil`). Sin
 * reloj de horas. DEC-065, DEC-079, DEC-080. DEC-084: una línea fina con iconos y cifras; el texto completo de
 * cada dato va en su tooltip y, oculto a la vista, para el lector de pantalla. P-07: cada dato lleva un popup con su
 * explicación (qué es, para qué sirve y cómo cambia; `explicacionesCabecera`) al pasar el ratón, enfocarlo o tocarlo;
 * sustituye al tooltip nativo y el resumen de la cifra queda en `data-resumen` y en la primera línea del popup.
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
import { explicacionesCabecera } from "../../game/senda/recursos";
import { Icono } from "../base/Icono";
import { Retrato } from "../base/Retrato"; // DEC-121
import { BotonLeyenda, Leyenda, useLeyenda } from "../base/Leyenda";
import { ChipModificador, IconoLuz, RelojTramos, SelloModo } from "./comun";
import { ExplicacionDato } from "./ExplicacionRecurso";
import { ReliquiasCabecera } from "./Compania";
import { COLOR_VIDA_CSS, tonoVida } from "../../game/prevision"; // D-6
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

  const ex = explicacionesCabecera(config); // P-07
  const momento = formatMomento(config, run.reloj);
  const corte = momento.lastIndexOf(" · tramo");
  const momentoVisible = corte >= 0 ? momento.slice(0, corte) : momento;
  const momentoTramo = corte >= 0 ? momento.slice(corte) : "";
  const textoPlazo =
    margen >= 0
      ? `Plazo: quedan ${formatTramos(margen)}`
      : `Plazo vencido: los rivales traen ${refuerzos} ${refuerzos === 1 ? "refuerzo" : "refuerzos"}`;
  const avisoVela = !vigilia && faltan <= AVISO_VIGILIA;
  const textoVela = `Sin acampar: ${despierto} de ${tramosVigilia}`;
  const textoCerca = !avisoVela
    ? ""
    : `${faltan <= 0 ? "la vigilia empieza ya" : `faltan ${formatTramos(faltan)} para la vigilia`}: acampa pronto`;
  return (
    <header
      className="senda-cabecera senda-cabecera--compacta"
      data-testid="senda-cabecera"
      data-franja={franja}
    >
      {/* DEC-084: cabecera de una línea fina con iconos; cada dato lleva su texto completo para el lector de
          pantalla y en su tooltip. */}
      <div
        className="senda-cabecera-reloj"
        data-resumen={`${formatMomento(config, run.reloj)} · franja ${FRANJA_TEXTO[franja]} · luz de ${LUZ_TEXTO[luz]}`}
      >
        <ExplicacionDato
          recurso="reloj"
          explicacion={ex.reloj}
          resumen={`${formatMomento(config, run.reloj)} · franja ${FRANJA_TEXTO[franja]}`}
        >
          <RelojTramos config={config} reloj={run.reloj} llegada={llegada} compacto />
          <strong
            data-testid="senda-reloj"
            data-reloj={run.reloj}
            data-dia={dia}
            data-franja={franja}
            data-tramo={tramo}
          >
            {/* EXP-CARTUCHO (DEC-086, regla 4): a la vista, «Día N · franja» y la barra de tramos; «tramo K»,
              solo para el lector de pantalla. */}
            {momentoVisible}
            <span className="pd-sr">{momentoTramo}</span>
          </strong>
          <span className="pd-sr" data-testid="senda-franja" data-franja={franja}>
            Franja: {FRANJA_TEXTO[franja]}
          </span>
        </ExplicacionDato>
        <span data-testid="senda-luz" data-luz={luz}>
          <ExplicacionDato
            recurso="luz"
            explicacion={ex.luz}
            resumen={`Ahora, luz de ${LUZ_TEXTO[luz]}`}
          >
            <IconoLuz luz={luz} />
            <span className="pd-sr"> luz de {LUZ_TEXTO[luz]}</span>
          </ExplicacionDato>
        </span>
      </div>
      <ul className="senda-cabecera-datos">
        <li
          data-testid="senda-plazo"
          data-tramos={margen}
          data-vencido={margen < 0 ? "true" : "false"}
          data-refuerzos={refuerzos}
          className={margen < 0 ? "senda-plazo senda-plazo--vencido senda-aviso" : "senda-plazo"}
          data-resumen={textoPlazo}
        >
          <ExplicacionDato recurso="plazo" explicacion={ex.plazo} resumen={textoPlazo}>
            <Icono id="ui.tiempo.plazo" size={16} />
            {margen >= 0 ? (
              <>
                <span className="pd-sr">Plazo: quedan </span>
                {margen}
                <span className="pd-sr">{formatTramos(margen).slice(String(margen).length)}</span>
              </>
            ) : (
              <>
                <span className="pd-sr">Plazo vencido: los rivales traen </span>
                <span className="senda-plazo-refuerzos">{refuerzos}</span>
                <span className="pd-sr"> {refuerzos === 1 ? "refuerzo" : "refuerzos"}</span>
              </>
            )}
          </ExplicacionDato>
        </li>
        <li
          data-testid="senda-despierto"
          data-tramos={despierto}
          data-maximo={tramosVigilia}
          data-aviso={avisoVela ? "true" : "false"}
          className={avisoVela ? "senda-aviso" : undefined}
          data-resumen={avisoVela ? `${textoVela} · ${textoCerca}` : textoVela}
        >
          <ExplicacionDato
            recurso="sinAcampar"
            explicacion={ex.sinAcampar}
            resumen={avisoVela ? `${textoVela} · ${textoCerca}` : textoVela}
          >
            <Icono id="ui.tiempo.vigilia" size={16} />
            <span className="pd-sr">Sin acampar: </span>
            {despierto}
            <span className="pd-sr"> de </span>
            <span aria-hidden="true">/</span>
            {tramosVigilia}
            {avisoVela && (
              <span className="pd-sr" data-testid="senda-vigilia-cerca" data-faltan={faltan}>
                {" "}
                · {textoCerca}
              </span>
            )}
          </ExplicacionDato>
        </li>
        {vigilia && (
          <li
            className="senda-aviso"
            data-testid="senda-vigilia"
            data-resumen={`Vigilia: toda la compañía sufre ${afl?.name ?? config.reloj.vigilia.afliccion}`}
          >
            <ExplicacionDato
              recurso="vigilia"
              explicacion={ex.vigilia}
              resumen={`Vigilia: toda la compañía sufre ${afl?.name ?? config.reloj.vigilia.afliccion}`}
            >
              <Icono id="ui.combate.peligro" size={16} /> Vigilia
              <span className="pd-sr">
                : más de {formatTramos(tramosVigilia)} sin acampar · toda la compañía sufre{" "}
                {afl?.name ?? config.reloj.vigilia.afliccion}
                {afl ? ` (${afl.description.split(".")[0]})` : ""}
              </span>
            </ExplicacionDato>
          </li>
        )}
        {/* A-06: modificador ya fijado (por un encuentro) para la próxima batalla. */}
        {run.modificadorSiguiente !== null && (
          <li data-testid="senda-proxima-batalla" data-modificador={run.modificadorSiguiente}>
            <ChipModificador
              config={config}
              id={run.modificadorSiguiente}
              testid="senda-proxima-batalla-chip"
              prefijo="Próxima batalla: "
              compacto
            />
          </li>
        )}
        {run.ascension > 0 && (
          <li data-testid="senda-ascension-actual" data-nivel={run.ascension}>
            <ExplicacionDato
              recurso="ascension"
              explicacion={ex.ascension}
              resumen={`Ascensión ${run.ascension}: ${
                config.ascensiones.find((a) => a.nivel === run.ascension)?.name ??
                `nivel ${run.ascension}`
              }`}
            >
              {config.ascensiones.find((a) => a.nivel === run.ascension)?.name ??
                `Ascensión ${run.ascension}`}
            </ExplicacionDato>
          </li>
        )}
        {run.dia !== null && (
          <li
            data-testid="senda-dia-actual"
            data-dia={run.dia}
            data-resumen={`Senda del día ${run.dia}`}
          >
            <ExplicacionDato
              recurso="sendaDelDia"
              explicacion={ex.sendaDelDia}
              resumen={`Senda del día ${run.dia}`}
            >
              <span className="pd-sr">Senda del día </span>
              {run.dia}
            </ExplicacionDato>
          </li>
        )}
        <li
          data-testid="senda-provisiones"
          data-valor={run.provisiones}
          data-resumen={`Provisiones: ${run.provisiones}`}
        >
          <ExplicacionDato
            recurso="provisiones"
            explicacion={ex.provisiones}
            resumen={`Provisiones: ${run.provisiones}`}
          >
            <Icono id="ui.recurso.prov" size={16} />
            <span className="pd-sr">Provisiones: </span>
            {run.provisiones}
          </ExplicacionDato>
        </li>
        <li
          data-testid="senda-plazas"
          data-plazas={run.plazas}
          data-maximo={config.compania.plazasMax}
          data-resumen={`Plazas de despliegue: ${run.plazas} de ${config.compania.plazasMax}`}
        >
          <ExplicacionDato
            recurso="plazas"
            explicacion={ex.plazas}
            resumen={`Plazas de despliegue: ${run.plazas} de ${config.compania.plazasMax}`}
          >
            <Icono id="ui.recurso.plaza" size={16} />
            <span className="pd-sr">Plazas: </span>
            {run.plazas}/{config.compania.plazasMax}
          </ExplicacionDato>
        </li>
        <li className="senda-cabecera-sello">
          <ExplicacionDato
            recurso="modo"
            explicacion={ex.modo}
            resumen={run.muertePermanente ? "Con muerte permanente" : "Modo clásico"}
          >
            <SelloModo muertePermanente={run.muertePermanente} />
          </ExplicacionDato>
        </li>
        <li className="senda-cabecera-semilla" data-resumen={`Semilla ${run.seed}`}>
          <ExplicacionDato
            recurso="semilla"
            explicacion={ex.semilla}
            resumen={`Semilla ${run.seed}`}
          >
            <span className="pd-sr">Semilla </span>
            <code className="pd-sr" data-testid="senda-semilla-actual">
              {run.seed}
            </code>{" "}
            <button
              type="button"
              data-testid="senda-copiar-semilla"
              onClick={copiar}
              aria-label={`Copiar la semilla ${run.seed}`}
            >
              <Icono id="ui.accion.copiar" size={16} />
              <span className="pd-sr">Copiar</span>
            </button>
            {copiada === true && <span data-testid="senda-semilla-copiada"> copiada</span>}
            {copiada === false && (
              <span data-testid="senda-semilla-no-copiada"> no se pudo copiar: anótala</span>
            )}
          </ExplicacionDato>
        </li>
      </ul>
      <ul className="senda-compania-resumen" data-testid="senda-compania-resumen">
        {run.compania.map((u) => {
          const max = unitMaxPv(ctx, run, u.key);
          const def = ctx.catalog.units[u.unitId];
          return (
            <li
              key={u.key}
              data-testid={`senda-unidad-${u.key}`}
              data-pv={u.pv}
              data-pv-max={max}
              data-rango={u.rank}
              data-resumen={`${u.nombre} · ${def?.name ?? u.unitId} · rango ${u.rank} · PV ${u.pv}/${max}${u.experiencia > 0 ? ` · ${u.experiencia} de Experiencia` : ""}`}
            >
              <ExplicacionDato
                recurso="compania"
                explicacion={ex.compania}
                resumen={`${u.nombre} · ${def?.name ?? u.unitId} · rango ${u.rank} · PV ${u.pv}/${max}${u.experiencia > 0 ? ` · ${u.experiencia} de Experiencia` : ""}`}
              >
                {/* DEC-121: en plena batalla, el sprite (DEC-087) en lugar del nombre, para que quepa en una fila. */}
                {def && (
                  <span className="senda-resumen-retrato">
                    <Retrato unit={def} unitId={u.unitId} bando="compania" size={24} />
                  </span>
                )}
                <strong className="senda-resumen-nombre">{u.nombre}</strong>
                <span className="pd-sr">
                  {" "}
                  {def?.name ?? u.unitId} · R{u.rank} · PV {u.pv}/{max}
                  {u.experiencia > 0 && ` · ${u.experiencia} de Experiencia`}
                  {u.cicatrices.length > 0 &&
                    ` · ${u.cicatrices.length} ${u.cicatrices.length === 1 ? "cicatriz" : "cicatrices"}`}
                </span>
                <span
                  className="senda-resumen-pv"
                  aria-hidden="true"
                  // Regla de Miki (D-6): verde solo con la vida completa; roja en cuanto falta algo.
                  data-tono={tonoVida(u.pv, max)}
                  style={{
                    ["--pv" as string]: `${Math.round((u.pv / Math.max(1, max)) * 100)}%`,
                    ["--pv-color" as string]: COLOR_VIDA_CSS[tonoVida(u.pv, max)],
                  }}
                />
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
                    title={u.aflicciones
                      .map((a) => config.aflicciones.lista.find((x) => x.id === a.id)?.name ?? a.id)
                      .join(", ")}
                  >
                    <Icono id="ui.recurso.afliccion" size={14} />
                    <span className="pd-sr">
                      {" "}
                      ·{" "}
                      {u.aflicciones
                        .map(
                          (a) => config.aflicciones.lista.find((x) => x.id === a.id)?.name ?? a.id,
                        )
                        .join(", ")}
                    </span>
                  </span>
                )}
                {onFicha && (
                  <button
                    type="button"
                    className="senda-enlace senda-resumen-ficha"
                    data-testid={`senda-ficha-abrir-${u.key}`}
                    aria-label={`Ficha de ${u.nombre}`}
                    onClick={() => onFicha(u.key)}
                  >
                    <Icono id="ui.accion.info" size={14} />
                    <span className="pd-sr">Ficha</span>
                  </button>
                )}
              </ExplicacionDato>
            </li>
          );
        })}
      </ul>
      <ReliquiasCabecera ctx={ctx} run={run} onDetalle={setDetalle} />
      {detalle && (
        <PopupReliquia ctx={ctx} run={run} id={detalle} onCerrar={() => setDetalle(null)} />
      )}
      <div className="senda-cabecera-acciones">
        {onInventario && (
          <button
            type="button"
            data-testid="senda-abrir-inventario"
            onClick={onInventario}
            title="Inventario de reliquias"
          >
            <Icono id="ui.senda.reliquia" size={16} />
            <span className="pd-sr"> Inventario de reliquias</span>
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

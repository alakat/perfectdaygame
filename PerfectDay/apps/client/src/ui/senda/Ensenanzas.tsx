/**
 * Enseñanzas en botín, mercado y encrucijadas (ESP-008 §6.5 y §7.4): qué se aprende, su efecto con cada luz si es
 * de luz, y a qué unidad se enseña. Las unidades válidas salen de `legalActions()`; las demás se ven desactivadas con
 * su motivo (una quinta acción no se puede aprender). DEC-057, DEC-059.
 */
import { rivalCatalog } from "@perfectday/senda";
import type { RunState, SendaConfig, SendaCtx, TipoEnsenanza } from "@perfectday/senda";
import {
  accionesDe,
  describirEnsenanza,
  efectoPorLuz,
  ensenanzaDeLuz,
  esEnsenanzaDeRival,
  numerosEnsenanza,
} from "../../game/senda/ensenanzas";
import { motivoTexto } from "../../game/senda/format";
import { explicarApoyoId } from "../../game/apoyos"; // DEC-084
import { Icono } from "../base/Icono";
import { IconoLuz } from "./comun";

/**
 * Qué enseña una opción o un artículo, con el efecto de cada luz si es una enseñanza de luz y sus números si no lo
 * es. Una enseñanza de rival (BRIEF-C, C3-05) se marca como tal; `llevaba` es el «Lo llevaba: …» de su opción.
 */
export function DetalleEnsenanza({
  ctx,
  config,
  tipo,
  id,
  testid,
  llevaba,
}: {
  ctx: SendaCtx;
  config: SendaConfig;
  tipo: TipoEnsenanza;
  id: string;
  testid: string;
  llevaba?: string;
}) {
  const luz = ensenanzaDeLuz(config, id);
  const deRival = esEnsenanzaDeRival(config, id);
  const numeros = luz ? "" : numerosEnsenanza(ctx, id);
  // DEC-084: un apoyo explica qué da, a quién y cuándo.
  const apoyo = tipo === "apoyo" ? explicarApoyoId(rivalCatalog(ctx), luz?.baseId ?? id) : null;
  return (
    <div
      className="senda-ensenanza"
      data-testid={testid}
      data-ensenanza={id}
      data-tipo={tipo}
      data-rival={deRival ? "true" : "false"}
    >
      {deRival && (
        <p className="senda-ensenanza-rival" data-testid={`${testid}-rival`}>
          <Icono id="ui.senda.asalto" size={16} /> Enseñanza de rival:{" "}
          {llevaba || "la llevaba un rival vencido en esta senda."}
        </p>
      )}
      <p>
        Enseña <strong>{describirEnsenanza(ctx, config, tipo, id)}</strong>
        {tipo === "apoyo"
          ? ": un apoyo nuevo sustituye al que tuviera la unidad."
          : `: una acción más (máximo ${config.ensenanzas.accionesMax} por unidad).`}
      </p>
      {numeros && (
        <p className="senda-nota" data-testid={`${testid}-numeros`} data-numeros={numeros}>
          {numeros}
        </p>
      )}
      {tipo === "apoyo" && apoyo && (
        <p className="senda-nota" data-testid={`${testid}-apoyo-efecto`}>
          {apoyo.texto}
        </p>
      )}
      {luz && (
        <>
          <p className="senda-nota">{luz.description}</p>
          <ul data-testid={`${testid}-luces`}>
            {efectoPorLuz(ctx, luz, config).map((x) => (
              <li
                key={x.luz}
                data-testid={`${testid}-luz-${x.luz}`}
                data-cambia={x.cambia ? "true" : "false"}
              >
                <IconoLuz luz={x.luz} /> {x.texto}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * Botones para elegir la unidad que aprende. Las de `validas` (de legalActions) se pueden pulsar; las demás se ven
 * desactivadas con su motivo y su cuenta de acciones.
 */
export function ElegirAprendiz({
  ctx,
  run,
  config,
  tipo,
  validas,
  testid,
  elegida,
  onElegir,
}: {
  ctx: SendaCtx;
  run: RunState;
  config: SendaConfig;
  tipo: TipoEnsenanza;
  validas: readonly string[];
  /** Prefijo: cada botón es `${testid}-${key}`. */
  testid: string;
  /** Unidad ya elegida (se marca como pulsada); sin ella, cada botón elige directamente. */
  elegida?: string | null;
  onElegir: (key: string) => void;
}) {
  const max = config.ensenanzas.accionesMax;
  return (
    <div className="botones" data-testid={`${testid}-elegir`}>
      {run.compania.map((u) => {
        const ok = validas.includes(u.key);
        const n = accionesDe(ctx, u);
        return (
          <span key={u.key} className="senda-aprendiz">
            <button
              type="button"
              data-testid={`${testid}-${u.key}`}
              data-acciones={n}
              disabled={!ok}
              {...(elegida !== undefined ? { "aria-pressed": elegida === u.key } : {})}
              onClick={() => onElegir(u.key)}
            >
              {u.nombre} ({tipo === "apoyo" ? "apoyo" : `${n}/${max} acciones`})
            </button>
            {!ok && (
              <small
                className="senda-nota"
                data-testid={`${testid}-motivo-${u.key}`}
                data-motivo={tipo === "apoyo" ? "" : "ACCIONES_MAXIMAS"}
              >
                {" "}
                {tipo === "apoyo" ? "No puede aprenderla." : motivoTexto("ACCIONES_MAXIMAS")}
              </small>
            )}
          </span>
        );
      })}
    </div>
  );
}

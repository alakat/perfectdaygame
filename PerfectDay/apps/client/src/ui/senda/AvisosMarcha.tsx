/**
 * Ola 4, A-17 (DEC-112 propuesta): lo que trae una marcha, a la vista ANTES de marchar y anclado al detalle de la
 * parada (patrones «previsión desde el núcleo», «nada importante en un desplegable cerrado» y «avisos anclados»):
 * los días que se cierran por el camino y si serán perfectos, si empieza la vigilia y qué unidades llegan con
 * atributos de menos (luz, vigilia…). Todo sale del núcleo (`previewMarch`, `Llegada.ajustes`): aquí solo se pinta.
 */
import {
  effectiveConfig,
  previewMarch,
  type Llegada,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { Icono } from "../base/Icono";
import { Ajustes } from "./comun";
import { textosAvisosMarcha } from "../../game/senda/avisosMarcha";
import "./ola4-senda.css";

export function AvisosMarcha({
  ctx,
  run,
  llegada: l,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly llegada: Llegada;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  const p = previewMarch(ctx, run, l.tramos);
  const t = textosAvisosMarcha(config, p);
  const negativos = run.compania
    .map((u) => ({ u, lista: (l.ajustes[u.key] ?? []).filter((a) => a.delta < 0) }))
    .filter((x) => x.lista.length > 0);
  if (t.cierres.length === 0 && !t.vigilia && negativos.length === 0) return null;
  return (
    <ul className="o4-avisos-marcha" data-testid={`senda-avisos-marcha-${l.paradaId}`}>
      {t.cierres.map((c) => (
        <li
          key={c.dia}
          className={c.perfecto ? "o4-aviso--bueno" : "o4-aviso--malo"}
          data-testid={`senda-llegada-cierre-${l.paradaId}-${c.dia}`}
          data-perfecto={c.perfecto ? "true" : "false"}
        >
          <Icono id="ui.tiempo.alba" size={16} /> {c.texto}
        </li>
      ))}
      {t.vigilia && (
        <li className="o4-aviso--malo" data-testid={`senda-llegada-vigilia-${l.paradaId}`}>
          <Icono id="ui.tiempo.vigilia" size={16} /> {t.vigilia}
        </li>
      )}
      {negativos.length > 0 && (
        <li className="o4-aviso--malo" data-testid={`senda-llegada-penalizaciones-${l.paradaId}`}>
          <Icono id="ui.recurso.afliccion" size={16} /> Llegarían con menos:
          <ul className="o4-avisos-unidades">
            {negativos.map(({ u, lista }) => (
              <li key={u.key}>
                <strong>{u.nombre}</strong>{" "}
                <Ajustes lista={lista} testid={`senda-llegada-negativos-${u.key}`} />
              </li>
            ))}
          </ul>
        </li>
      )}
    </ul>
  );
}

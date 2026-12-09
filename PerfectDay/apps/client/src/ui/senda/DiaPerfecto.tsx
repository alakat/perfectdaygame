/**
 * Ola 4, A-18 (DEC-112 propuesta): progreso del día perfecto a la vista fuera del parte de batalla, en la placa del
 * acto del mapa (donde se decide la marcha). «Día perfecto 1/2» con su explicación al pasar el ratón o enfocar;
 * en verde si ya se cumple y tachado si ya no se puede (demasiadas bajas). Lo calcula el núcleo
 * (`perfectDayProgress`, DEC-079); el texto de la explicación sale de la configuración (`explicacionesCabecera`).
 */
import {
  effectiveConfig,
  perfectDayProgress,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { explicacionesCabecera } from "../../game/senda/recursos";
import { Icono } from "../base/Icono";
import { ExplicacionDato } from "./ExplicacionRecurso";
import "./ola4-senda.css";

export function DiaPerfecto({ ctx, run }: { readonly ctx: SendaCtx; readonly run: RunState }) {
  const p = perfectDayProgress(ctx, run);
  const explicacion = explicacionesCabecera(effectiveConfig(ctx, run.ascension)).diaPerfecto;
  const estado = p.conseguido ? "conseguido" : p.posible ? "en-curso" : "perdido";
  const resumen = p.conseguido
    ? `Día perfecto conseguido: ${p.batallas} de ${p.objetivo} batallas`
    : p.posible
      ? `Día perfecto: ${p.batallas} de ${p.objetivo} batallas${
          p.maxBajas > 0 ? `, ${p.bajas} de ${p.maxBajas} bajas` : ", sin bajas"
        }`
      : `Día perfecto perdido hoy: ${p.bajas} ${p.bajas === 1 ? "baja" : "bajas"}`;
  return (
    <p
      className={`senda-nota o4-dia-perfecto o4-dia-perfecto--${estado}`}
      data-testid="senda-dia-perfecto"
      data-batallas={p.batallas}
      data-objetivo={p.objetivo}
      data-bajas={p.bajas}
      data-estado={estado}
      data-resumen={resumen}
    >
      <ExplicacionDato recurso="diaPerfecto" explicacion={explicacion} resumen={resumen}>
        <Icono id="ui.tiempo.alba" size={16} /> {resumen}
      </ExplicacionDato>
    </p>
  );
}

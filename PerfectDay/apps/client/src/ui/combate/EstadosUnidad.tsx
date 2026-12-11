/**
 * P-09: iconos de los estados alterados de una unidad. Cada icono abre, al pasar el ratón, enfocarlo o tocarlo, un
 * popup (`Ayuda`) con el nombre, el efecto con su valor y la duración restante. Con `max`, los que no caben se
 * resumen en una ficha «+N» cuyo popup lista el resto. Los datos llegan ya hechos de `game/estados.ts` (DEC-079).
 * El popup va en `position: fixed` (`Ayuda fijo`): ni la ventana de la unidad ni la cámara del tablero lo recortan.
 */
import { resumenEstados, textoDuracion, textoEstado, type EstadoVisible } from "../../game/estados";
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";

function Detalle({ e }: { readonly e: EstadoVisible }) {
  return (
    <span className="est-detalle">
      {e.efectos.map((t) => (
        <span key={t} className={`est-efecto est-efecto--${e.tono}`}>
          {t}
        </span>
      ))}
      <span className="est-duracion">{textoDuracion(e)}</span>
      {e.proximoTickUt !== null && (
        <span className="est-proximo">Próximo efecto en {e.proximoTickUt} UT</span>
      )}
    </span>
  );
}

export function EstadosUnidad({
  unitId,
  estados,
  max,
  size = 18,
  lado = "arriba",
  className,
  conNombre = false,
}: {
  readonly unitId: string;
  readonly estados: readonly EstadoVisible[];
  /** Iconos como máximo; omitido = todos. */
  readonly max?: number;
  readonly size?: number;
  readonly lado?: "arriba" | "abajo" | "izquierda" | "derecha";
  readonly className?: string;
  /** Ventana de la unidad: junto al icono, el nombre y las UT que le quedan. */
  readonly conNombre?: boolean;
}) {
  if (estados.length === 0) return null;
  const { visibles, resto } = resumenEstados(estados, max ?? estados.length);
  const ocultos = estados.slice(visibles.length);
  return (
    <span
      className={["est-fila", className].filter(Boolean).join(" ")}
      data-testid="estados-unidad"
      data-unidad={unitId}
      data-estados={estados.map((e) => e.stateId).join(",")}
      role="list"
      aria-label="Estados alterados"
    >
      {visibles.map((e) => (
        <span key={e.instanceId} role="listitem" className="est-item">
          <Ayuda titulo={e.nombre} contenido={<Detalle e={e} />} lado={lado} fijo>
            <span
              className={`est-icono est-icono--${e.tono}`}
              data-testid="estado-icono"
              data-unidad={unitId}
              data-estado={e.stateId}
              data-restante={e.restanteUt}
              aria-label={textoEstado(e)}
            >
              <Icono id={e.icono} size={size} />
              {conNombre && (
                <span className="est-nombre">
                  {e.nombre} <span className="est-ut">{e.restanteUt} UT</span>
                </span>
              )}
            </span>
          </Ayuda>
        </span>
      ))}
      {resto > 0 && (
        <span role="listitem" className="est-item">
          <Ayuda
            titulo={`${resto} estado${resto === 1 ? "" : "s"} más`}
            lado={lado}
            fijo
            contenido={
              <span className="est-detalle">
                {ocultos.map((e) => (
                  <span key={e.instanceId} className="est-mas-linea">
                    <strong>{e.nombre}</strong>: {e.efectos.join("; ")} · {e.restanteUt} UT
                  </span>
                ))}
              </span>
            }
          >
            <span
              className="est-mas"
              data-testid="estados-mas"
              data-unidad={unitId}
              data-resto={resto}
              aria-label={ocultos.map(textoEstado).join(" ")}
            >
              +{resto}
            </span>
          </Ayuda>
        </span>
      )}
    </span>
  );
}

/**
 * P-17: estados alterados escritos en claro (icono, nombre, efecto con su valor, duración y próximo efecto), para la
 * ficha de la unidad (popup del combate y ficha de La Senda abierta desde la batalla). Sin popup: todo a la vista.
 */
export function EstadosLista({
  unitId,
  estados,
  titulo = "Estados alterados",
}: {
  readonly unitId: string;
  readonly estados: readonly EstadoVisible[];
  readonly titulo?: string;
}) {
  if (estados.length === 0) return null;
  return (
    <section
      className="est-lista"
      data-testid="estados-lista"
      data-unidad={unitId}
      data-estados={estados.map((e) => e.stateId).join(",")}
    >
      <h4>{titulo}</h4>
      <ul>
        {estados.map((e) => (
          <li
            key={e.instanceId}
            className={`est-lista-item est-lista-item--${e.tono}`}
            data-testid="estados-lista-item"
            data-estado={e.stateId}
            data-restante={e.restanteUt}
          >
            <span className={`est-icono est-icono--${e.tono}`} aria-hidden="true">
              <Icono id={e.icono} size={22} />
            </span>
            <span className="est-lista-texto">
              <strong>{e.nombre}</strong>
              <Detalle e={e} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

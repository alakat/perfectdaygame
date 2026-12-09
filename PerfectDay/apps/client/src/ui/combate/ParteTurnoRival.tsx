/**
 * A-01 (DEC-099, propuesta): parte del turno rival. Ventana compacta en la columna derecha (no tapa el tablero ni
 * los títulos): una línea por unidad rival que actuó y, debajo, lo que pasó entre medias y quién cayó. Se cierra
 * con «×», con Escape o en cuanto el jugador actúa; no se va sola con un temporizador (Miki: los partes que tapan
 * unos segundos molestan). Con muchas líneas enseña las primeras y remite al registro.
 */
import { useEffect } from "react";
import type { Side } from "@perfectday/content";
import { fraseAccion, type ParteRival } from "../../game/parteRival";
import { Icono } from "../base/Icono";

/** Líneas como mucho a la vista; el resto, en el registro de combate. */
export const MAX_LINEAS_PARTE = 5;

export function ParteTurnoRival({
  parte,
  propios,
  onCerrar,
}: {
  readonly parte: ParteRival;
  readonly propios: readonly Side[];
  readonly onCerrar: () => void;
}) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onCerrar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCerrar]);
  const lineas = [
    ...parte.acciones.map((a) => ({
      key: `a-${a.unitId}-${parte.acciones.indexOf(a)}`,
      texto: fraseAccion(a),
      unidad: a.unitId,
      tipo: "accion" as const,
    })),
    ...parte.sucesos.map((s, i) => ({ key: `s-${i}`, texto: s.texto, unidad: "", tipo: s.tipo })),
  ];
  const vistas = lineas.slice(0, MAX_LINEAS_PARTE);
  const resto = lineas.length - vistas.length;
  const caidosPropios = parte.caidos.filter((c) => c.lado !== null && propios.includes(c.lado));
  const caidosRivales = parte.caidos.filter((c) => c.lado === null || !propios.includes(c.lado));
  return (
    <section
      className="cc-parte c-ventana c-ventana--oscura"
      data-testid="parte-rival"
      data-acciones={parte.acciones.length}
      data-pv-perdidos={parte.pvPerdidos}
      role="status"
      aria-label="Parte del turno rival"
    >
      <header className="cc-parte-cabeza">
        <Icono id="ui.combate.espada" size={14} />
        <strong>Turno rival</strong>
        {parte.pvPerdidos > 0 && (
          <span className="cc-parte-pv" data-testid="parte-rival-pv">
            −{parte.pvPerdidos} PV
          </span>
        )}
        <button
          type="button"
          className="cc-parte-cerrar"
          data-testid="parte-rival-cerrar"
          aria-label="Cerrar el parte del turno rival (Escape)"
          title="Cerrar (Escape)"
          onClick={onCerrar}
        >
          ×
        </button>
      </header>
      <ul className="cc-parte-lista">
        {vistas.map((l) => (
          <li
            key={l.key}
            className={`cc-parte-linea cc-parte-linea--${l.tipo}`}
            data-testid="parte-rival-linea"
            data-unidad={l.unidad}
          >
            {l.texto}
          </li>
        ))}
        {resto > 0 && (
          <li className="cc-parte-linea cc-parte-mas" data-testid="parte-rival-mas">
            y {resto} más en el registro
          </li>
        )}
      </ul>
      {(caidosPropios.length > 0 || caidosRivales.length > 0) && (
        <p className="cc-parte-caidos" data-testid="parte-rival-caidos">
          <Icono id="ui.recurso.muerte" size={12} />
          {caidosPropios.length > 0 && (
            <span className="cc-parte-caidos--propios">
              Caen de los tuyos: {caidosPropios.map((c) => c.nombre).join(", ")}
            </span>
          )}
          {caidosRivales.length > 0 && (
            <span className="cc-parte-caidos--rivales">
              {caidosPropios.length > 0 ? " · " : ""}Caen rivales:{" "}
              {caidosRivales.map((c) => c.nombre).join(", ")}
            </span>
          )}
        </p>
      )}
    </section>
  );
}

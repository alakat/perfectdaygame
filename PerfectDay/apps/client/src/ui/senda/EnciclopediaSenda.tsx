/**
 * Ola 4, A-22 (DEC-117 propuesta): las reglas de La Senda en un solo sitio. `ReglasSendaVista` pinta las entradas
 * (índice + texto) y la usan la pestaña «La Senda» de la enciclopedia y el popup `EnciclopediaSenda`, que se abre
 * desde la senda («popup de explicación único»). Los textos los genera `reglasSenda` con la configuración efectiva:
 * aquí no hay cifras escritas a mano.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { SendaConfig } from "@perfectday/content";
import {
  buscarReglas,
  reglasSenda,
  type IdReglaSenda,
  type ReglaSenda,
} from "../../game/senda/reglasSenda";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import "./ola4-enciclopedia-senda.css";

export function ReglasSendaVista({
  reglas,
  busqueda = "",
  inicial,
}: {
  readonly reglas: readonly ReglaSenda[];
  /** Filtra por título o texto (sin acentos ni mayúsculas). */
  readonly busqueda?: string;
  /** Entrada que se enseña destacada y a la vista al abrir. */
  readonly inicial?: IdReglaSenda | undefined;
}) {
  const [foco, setFoco] = useState<IdReglaSenda | null>(inicial ?? null);
  const visibles = useMemo(() => buscarReglas(reglas, busqueda), [reglas, busqueda]);
  const refs = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    if (foco) refs.current.get(foco)?.scrollIntoView?.({ block: "start" });
  }, [foco]);
  if (visibles.length === 0)
    return (
      <p className="aviso" role="status" data-testid="reglas-senda-sin-resultados">
        Ninguna regla de La Senda habla de eso. Prueba con otra palabra.
      </p>
    );
  return (
    <div className="rs" data-testid="reglas-senda" data-resultados={visibles.length}>
      <nav className="rs-indice" aria-label="Reglas de La Senda">
        {visibles.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`rs-indice-boton${foco === r.id ? " rs-indice-boton--activo" : ""}`}
            aria-current={foco === r.id ? "true" : undefined}
            data-testid={`reglas-senda-ir-${r.id}`}
            onClick={() => setFoco(r.id)}
          >
            <Icono id={r.icono} size={16} /> {r.titulo}
          </button>
        ))}
      </nav>
      <div className="rs-entradas">
        {visibles.map((r) => (
          <article
            key={r.id}
            ref={(el) => {
              if (el) refs.current.set(r.id, el);
              else refs.current.delete(r.id);
            }}
            className={`rs-entrada${foco === r.id ? " rs-entrada--destacada" : ""}`}
            data-testid={`reglas-senda-${r.id}`}
            data-destacada={foco === r.id ? "true" : "false"}
          >
            <h3>
              <Icono id={r.icono} size={22} /> {r.titulo}
            </h3>
            {r.parrafos.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </article>
        ))}
      </div>
    </div>
  );
}

export interface EnciclopediaSendaProps {
  /** Configuración EFECTIVA de la senda (`effectiveConfig(ctx, run.ascension)`). */
  readonly config: SendaConfig;
  /** UT por tramo efectivas de la senda (`utPerStretch(ctx, run)`, con reliquias). */
  readonly utPorTramo?: number;
  /** Entrada que se abre destacada (p. ej. "vigilia" desde el aviso de vigilia). */
  readonly inicial?: IdReglaSenda;
  readonly abierto: boolean;
  readonly onCerrar: () => void;
}

/** Popup único de explicación de La Senda, con buscador e índice. */
export function EnciclopediaSenda({
  config,
  utPorTramo,
  inicial,
  abierto,
  onCerrar,
}: EnciclopediaSendaProps) {
  const [q, setQ] = useState("");
  const reglas = useMemo(
    () => reglasSenda(config, utPorTramo !== undefined ? { utPorTramo } : {}),
    [config, utPorTramo],
  );
  return (
    <Popup
      titulo="Reglas de La Senda"
      abierto={abierto}
      onCerrar={onCerrar}
      testId="enciclopedia-senda"
    >
      <label className="rs-buscador">
        Buscar{" "}
        <input
          type="search"
          value={q}
          placeholder="p. ej. vigilia, cicatriz, relevo"
          data-testid="enciclopedia-senda-buscar"
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <ReglasSendaVista reglas={reglas} busqueda={q} inicial={inicial} />
    </Popup>
  );
}

/**
 * Historial de publicaciones del lobby (DEC-041): quién ha publicado qué unidad, con qué armas, hechizos y
 * apoyos nuevos, y una breve descripción de cada cosa. Lee GET /units/history (público, DEC-016).
 */
import { useCallback, useEffect, useState } from "react";
import type { Publication, PublicationItem } from "@perfectday/protocol";
import type { UnitsApi } from "../../net/api";

interface Props {
  readonly api: Pick<UnitsApi, "unitHistory">;
  readonly limit?: number;
}

/** Longitud de la descripción breve; la completa queda en el `title`. */
export const BRIEF_MAX = 120;

export function brief(text: string, max = BRIEF_MAX): string {
  const t = text.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

const KIND_LABEL: Record<PublicationItem["kind"], string> = {
  unit: "Unidad",
  weapon: "Arma nueva",
  spell: "Hechizo nuevo",
  support: "Apoyo nuevo",
};

export function PublicationHistory({ api, limit = 20 }: Props) {
  const [items, setItems] = useState<Publication[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.unitHistory(limit).then(
      (h) => {
        setItems(h);
        setError(null);
      },
      (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
    );
  }, [api, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="panel historial" data-testid="historial">
      <div className="historial-cabecera">
        <h2>Historial de publicaciones</h2>
        <button type="button" className="mini" data-testid="historial-recargar" onClick={load}>
          Actualizar
        </button>
      </div>
      {error && (
        <p className="aviso-error" role="alert" data-testid="historial-error">
          No se pudo cargar el historial: {error}
        </p>
      )}
      {items === null && !error && <p>Cargando historial…</p>}
      {items?.length === 0 && (
        <p data-testid="historial-vacio">Nadie ha publicado todavía ninguna unidad.</p>
      )}
      <ol className="historial-lista">
        {(items ?? []).map((p) => {
          const [unit, ...rest] = p.items;
          return (
            <li
              key={`${p.unitId}@${p.version}`}
              data-testid="historial-entrada"
              data-unidad={p.unitId}
              data-version={p.version}
              data-autor={p.authorAlias}
            >
              <div>
                <strong>{p.authorAlias}</strong> {p.version === 1 ? "publicó" : "actualizó"}{" "}
                <strong>{unit?.name}</strong> (v{p.version}) ·{" "}
                <time dateTime={p.createdAt}>{new Date(p.createdAt).toLocaleString("es-ES")}</time>
              </div>
              {unit?.description && (
                <p className="nota" title={unit.description}>
                  {brief(unit.description)}
                </p>
              )}
              {rest.length > 0 && (
                <ul>
                  {rest.map((it) => (
                    <li key={it.id} data-testid="historial-item" data-tipo={it.kind}>
                      {KIND_LABEL[it.kind]}: <strong>{it.name}</strong>
                      {it.description ? (
                        <span title={it.description}> — {brief(it.description)}</span>
                      ) : (
                        <span className="nota"> — sin descripción</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

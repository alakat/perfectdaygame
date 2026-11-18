/**
 * Unidades más usadas (Ola 1, DEC-047): las unidades publicadas que más se llevan a partidas en línea, con su
 * autor, como reconocimiento a quien las creó. Lee GET /units/popular (pública, DEC-016).
 */
import { useCallback, useEffect, useState } from "react";
import type { PopularUnit } from "@perfectday/protocol";
import type { UnitsApi } from "../../net/api";

interface Props {
  readonly api: Pick<UnitsApi, "popularUnits">;
  readonly limit?: number;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function PopularUnits({ api, limit = 10 }: Props) {
  const [items, setItems] = useState<PopularUnit[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.popularUnits(limit).then(
      (p) => {
        setItems(p);
        setError(null);
      },
      (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
    );
  }, [api, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section className="panel populares" data-testid="unidades-populares">
      <div className="clasificacion-cabecera">
        <h2>Unidades más usadas</h2>
        <button type="button" className="mini" data-testid="populares-recargar" onClick={load}>
          Actualizar
        </button>
      </div>
      {error && (
        <p className="aviso-error" role="alert" data-testid="populares-error">
          No se pudieron cargar las unidades más usadas: {error}
        </p>
      )}
      {items === null && !error && <p>Cargando unidades…</p>}
      {items?.length === 0 && (
        <p data-testid="populares-vacio">
          Ninguna unidad publicada se ha llevado todavía a una partida en línea.
        </p>
      )}
      <ol className="populares-lista">
        {(items ?? []).map((u) => (
          <li
            key={u.unitId}
            data-testid="popular-entrada"
            data-unidad={u.unitId}
            data-autor={u.authorAlias}
            data-partidas={u.matches}
            data-jugadores={u.players}
          >
            <strong>{u.name}</strong> (v{u.version}) de <strong>{u.authorAlias}</strong>
            <span className="nota">
              {" "}
              — {plural(u.matches, "partida", "partidas")},{" "}
              {plural(u.players, "jugador distinto", "jugadores distintos")}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

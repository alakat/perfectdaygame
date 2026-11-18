/**
 * Clasificación del lobby (Ola 1, DEC-046): los primeros por puntuación Elo, con la fila propia resaltada, y la
 * variación de la última partida puntuada («+16», «−12») como aviso al volver al lobby. Lee GET /ranking (pública)
 * y GET /ranking/me (con sesión).
 */
import { useCallback, useEffect, useState } from "react";
import { formatEloDelta, type Me, type MyRanking, type RankingEntry } from "@perfectday/protocol";
import type { RankingApi } from "../../net/api";

interface Props {
  readonly api: RankingApi;
  readonly me: Me;
  readonly limit?: number;
}

const RESULT_LABEL: Record<NonNullable<MyRanking["last"]>["result"], string> = {
  victoria: "Victoria",
  derrota: "Derrota",
  empate: "Empate",
};

export function RankingPanel({ api, me, limit = 20 }: Props) {
  const [rows, setRows] = useState<RankingEntry[] | null>(null);
  const [mine, setMine] = useState<MyRanking | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([api.ranking(limit), api.myRanking()]).then(
      ([r, m]) => {
        setRows(r);
        setMine(m);
        setError(null);
      },
      (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
    );
  }, [api, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const alias = mine?.alias ?? me.alias;
  const inTop = rows?.some((r) => r.alias === alias) ?? false;
  const last = mine?.last ?? null;
  const sign = last ? (last.delta > 0 ? "sube" : last.delta < 0 ? "baja" : "igual") : "igual";

  return (
    <section className="panel clasificacion" data-testid="clasificacion">
      <div className="clasificacion-cabecera">
        <h2>Clasificación</h2>
        <button type="button" className="mini" data-testid="clasificacion-recargar" onClick={load}>
          Actualizar
        </button>
      </div>
      {error && (
        <p className="aviso-error" role="alert" data-testid="clasificacion-error">
          No se pudo cargar la clasificación: {error}
        </p>
      )}
      {rows === null && !error && <p>Cargando clasificación…</p>}
      {last && (
        <p
          className={`aviso clasificacion-variacion ${sign}`}
          role="status"
          data-testid="clasificacion-variacion"
          data-variacion={last.delta}
          data-resultado={last.result}
        >
          Tu última partida puntuada: {RESULT_LABEL[last.result]},{" "}
          <strong>{formatEloDelta(last.delta)}</strong> puntos (ahora {last.rating}).
        </p>
      )}
      {rows?.length === 0 && (
        <p data-testid="clasificacion-vacia">
          Todavía no se ha jugado ninguna partida puntuada. Las partidas en línea contra otra
          persona puntúan; contra la IA, no.
        </p>
      )}
      {rows && rows.length > 0 && (
        <table className="clasificacion-tabla">
          <thead>
            <tr>
              <th>Posición</th>
              <th>Jugador</th>
              <th>Puntuación</th>
              <th>Victorias</th>
              <th>Derrotas</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.position}
                className={r.alias === alias ? "propia" : undefined}
                data-testid="clasificacion-fila"
                data-alias={r.alias}
                data-propia={r.alias === alias ? "true" : "false"}
              >
                <td>{r.position}</td>
                <td>{r.alias}</td>
                <td data-testid="clasificacion-puntuacion">{r.rating}</td>
                <td>{r.wins}</td>
                <td>{r.losses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {mine && !inTop && (
        <p
          className="clasificacion-propia propia"
          data-testid="clasificacion-propia"
          data-puntuacion={mine.rating}
        >
          {mine.position === null ? (
            <>
              <strong>{mine.alias}</strong>: {mine.rating} puntos. Aún no has jugado ninguna partida
              puntuada.
            </>
          ) : (
            <>
              Tu posición: <strong>{mine.position}</strong> · <strong>{mine.alias}</strong> ·{" "}
              {mine.rating} puntos · {mine.wins} victorias · {mine.losses} derrotas
            </>
          )}
        </p>
      )}
    </section>
  );
}

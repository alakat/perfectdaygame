/** Pila de activación visible (HU-032): unidad activa + los 5 próximos sucesos; hover → tablero. */
import type { Catalog } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import { unitLabel } from "../game/combatLog";
import type { TimelineForecast } from "../game/forecast";
import { nextEntries } from "../game/stackView";

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly onHover: (unitId: string | null) => void;
  /** DEC-048: puesto previsto de la unidad activa tras la acción previsualizada (fila fantasma). */
  readonly ghost?: TimelineForecast | null;
  readonly ghostLabel?: string | null;
}

const KIND_TEXT = {
  activacion: "Activación",
  "ataque-preparado": "Ataque preparado",
  tick: "Efecto de estado",
  "fin-estado": "Fin de estado",
} as const;

const VISIBLE = 5;

export function ActivationStack({ state, catalog, onHover, ghost, ghostLabel }: Props) {
  const entries = nextEntries(state, catalog, VISIBLE);
  const active = state.active;
  // DEC-048: la fila fantasma se intercala en su puesto; si cae más allá de lo visible, va al final.
  const ghostAt = ghost ? Math.min(ghost.index, entries.length) : -1;
  const ghostRow = ghost && (
    <li
      key="fantasma"
      className={`pila-entrada pila-fantasma bando-${state.units[ghost.unitId]?.side ?? ""}`}
      data-testid="pila-fantasma"
      data-unidad={ghost.unitId}
      data-ut={ghost.nextUt}
      data-indice={ghost.index}
      data-puesto={ghost.place}
      data-de={ghost.of}
      data-fuera-de-vista={ghost.index > entries.length ? "true" : "false"}
      title="Dónde quedará la unidad activa tras la acción previsualizada"
    >
      <span className="pila-icono" aria-hidden="true">
        {ghost.index > entries.length ? "…" : "▷"}
      </span>
      <span className="pila-nombre">{unitLabel(state, ghost.unitId)}</span>
      <span className="pila-detalle">
        {ghostLabel ? `tras ${ghostLabel}` : "previsto"} · puesto {ghost.place} de {ghost.of}
      </span>
      <span className="pila-ut">UT {ghost.nextUt}</span>
    </li>
  );
  return (
    <section
      className="panel"
      data-testid="pila"
      data-unidades-pendientes={JSON.stringify([...new Set(state.stack.map((a) => a.unitId))])}
    >
      <h2>Pila de activación</h2>
      {active && (
        <p
          className="pila-activa"
          data-testid="pila-activa"
          data-unidad={active.unitId}
          onMouseEnter={() => onHover(active.unitId)}
          onMouseLeave={() => onHover(null)}
        >
          ▶ Ahora: {unitLabel(state, active.unitId)} (UT {active.startedAt})
        </p>
      )}
      <ol className="pila-lista">
        {entries.flatMap((e, i) => {
          const side = state.units[e.unitId]?.side ?? "";
          return [
            i === ghostAt ? ghostRow : null,
            <li
              key={e.id}
              className={`pila-entrada tipo-${e.kind} bando-${side}`}
              data-testid="pila-entrada"
              data-tipo={e.kind}
              data-unidad={e.unitId}
              onMouseEnter={() => onHover(e.unitId)}
              onMouseLeave={() => onHover(null)}
              title={KIND_TEXT[e.kind]}
            >
              <span className="pila-icono" aria-label={KIND_TEXT[e.kind]}>
                {e.icon}
              </span>
              <span className="pila-nombre">{e.label}</span>
              <span className="pila-detalle">{e.detail}</span>
              <span className="pila-ut">UT {e.ut}</span>
            </li>,
          ];
        })}
        {ghostAt === entries.length ? ghostRow : null}
        {/* DEC-053: hueco de la fila fantasma: la pila mide lo mismo con o sin ella. */}
        {!ghost && entries.length > 0 && (
          <li className="pila-entrada pila-hueco" data-testid="pila-hueco" aria-hidden="true">
            <span className="pila-icono">▷</span>
            <span className="pila-nombre">—</span>
            <span className="pila-detalle">—</span>
            <span className="pila-ut">UT 0</span>
          </li>
        )}
      </ol>
      {entries.length === 0 && !ghost && <p>No hay sucesos pendientes.</p>}
    </section>
  );
}

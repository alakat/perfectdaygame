/** Pila de activación visible (HU-032): unidad activa + los 5 próximos sucesos; hover → tablero. */
import type { Catalog } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import { unitLabel } from "../game/combatLog";
import { nextEntries } from "../game/stackView";

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly onHover: (unitId: string | null) => void;
}

const KIND_TEXT = {
  activacion: "Activación",
  "ataque-preparado": "Ataque preparado",
  tick: "Efecto de estado",
  "fin-estado": "Fin de estado",
} as const;

export function ActivationStack({ state, catalog, onHover }: Props) {
  const entries = nextEntries(state, catalog, 5);
  const active = state.active;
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
        {entries.map((e) => {
          const side = state.units[e.unitId]?.side ?? "";
          return (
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
            </li>
          );
        })}
      </ol>
      {entries.length === 0 && <p>No hay sucesos pendientes.</p>}
    </section>
  );
}

/**
 * Indicador de coste mínimo en vivo (ESP-004 §5, HU-018): desglose de costBreakdown de
 * packages/content (la misma implementación que el servidor, DEC-038) y, si llega, el mínimo que
 * calcula el servidor al validar.
 */
import { ATTRS, type Catalog, type UnitBundleInput } from "@perfectday/content";
import { actionName, editorCost } from "../../editor/draft";

interface Props {
  readonly catalog: Catalog;
  readonly bundle: UnitBundleInput;
  /** Coste mínimo según POST /units/validate (null si aún no hay respuesta válida). */
  readonly serverMinCost: number | null;
  readonly onAdjust: (minCost: number) => void;
}

export function CostPanel({ catalog, bundle, serverMinCost, onAdjust }: Props) {
  const c = editorCost(catalog, bundle);
  const baseCost = bundle.unit.baseCost;
  if (!c.ok)
    return (
      <section className="panel coste-minimo" data-testid="coste-minimo" data-valor="">
        <h3>Coste mínimo</h3>
        <p className="aviso">Corrige los campos marcados para calcularlo.</p>
      </section>
    );
  const min = Math.max(c.minCost, serverMinCost ?? 0);
  const short = Number.isFinite(baseCost) && baseCost < min;
  const b = c.breakdown;
  return (
    <section
      className={`panel coste-minimo${short ? " insuficiente" : ""}`}
      data-testid="coste-minimo"
      data-valor={c.minCost}
      data-servidor={serverMinCost ?? ""}
    >
      <h3>Coste mínimo</h3>
      <p className="coste-total">
        <strong data-testid="coste-minimo-total">{c.minCost}</strong> puntos
        {serverMinCost !== null && (
          <small data-testid="coste-minimo-servidor"> · servidor: {serverMinCost}</small>
        )}{" "}
        · coste base declarado <strong>{Number.isFinite(baseCost) ? baseCost : "?"}</strong>
      </p>
      {short && (
        <p className="aviso-error" data-testid="coste-insuficiente">
          El coste base debe ser al menos {min}.{" "}
          <button
            type="button"
            className="mini"
            data-testid="ajustar-coste"
            onClick={() => onAdjust(min)}
          >
            Ajustar al mínimo
          </button>
        </p>
      )}
      <table className="desglose" data-testid="desglose-coste">
        <tbody>
          <tr>
            <th>Base</th>
            <td>{b.base}</td>
          </tr>
          {ATTRS.map((a) => (
            <tr key={a}>
              <th>{a}</th>
              <td>{b.attrs[a]}</td>
            </tr>
          ))}
          {b.actions.map((a, i) => (
            <tr key={`${a.id}-${i}`}>
              <th>
                Acción {i + 1}: {actionName(catalog, bundle, a.id)}
              </th>
              <td>{a.cost}</td>
            </tr>
          ))}
          {b.counterAction && (
            <tr>
              <th>Contraataque: {actionName(catalog, bundle, b.counterAction.id)}</th>
              <td>{b.counterAction.cost}</td>
            </tr>
          )}
          {b.support && (
            <tr>
              <th>Apoyo: {actionName(catalog, bundle, b.support.id)}</th>
              <td>{b.support.cost}</td>
            </tr>
          )}
          <tr className="total">
            <th>Total</th>
            <td>{b.total}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

/** Calculadora de daño esperado frente a una unidad de referencia elegible (ESP-004 §5). */
import { useState } from "react";
import type { Attrs, Catalog } from "@perfectday/content";
import { expectedStrike, type StrikeLike } from "../../editor/preview";

interface Props {
  readonly catalog: Catalog;
  readonly strike: StrikeLike;
  readonly attacker: Attrs;
  readonly testId: string;
}

const pv = (n: number) => (Math.round(n * 10) / 10).toLocaleString("es-ES");
const pct = (n: number) => `${Math.round(n * 100)} %`;

export function DamageCalculator({ catalog, strike, attacker, testId }: Props) {
  const units = Object.values(catalog.units).sort((a, b) => a.name.localeCompare(b.name));
  const [refId, setRefId] = useState(
    units.find((u) => u.id === "unit.soldier")?.id ?? units[0]?.id ?? "",
  );
  const [distance, setDistance] = useState(0);
  const ref = catalog.units[refId];
  const numeric = [strike.strength, ...Object.values(strike.hit), ...Object.values(strike.damage)];
  if (numeric.some((v) => typeof v === "number" && !Number.isFinite(v)))
    return <p className="aviso">Completa los campos numéricos del arma para calcular el daño.</p>;
  const r = ref
    ? expectedStrike(strike, attacker, ref.baseAttrs, catalog.rules.damageScale, distance)
    : null;
  return (
    <div className="calculadora" data-testid={testId}>
      <label>
        Unidad de referencia{" "}
        <select
          data-testid={`${testId}-referencia`}
          value={refId}
          onChange={(e) => setRefId(e.target.value)}
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
              {u.authorAlias ? ` (${u.authorAlias})` : ""}
            </option>
          ))}
        </select>
      </label>{" "}
      <label>
        Distancia al centro del área{" "}
        <input
          type="number"
          min={0}
          max={10}
          value={distance}
          data-testid={`${testId}-distancia`}
          onChange={(e) => setDistance(Math.max(0, Number(e.target.value) || 0))}
        />
      </label>
      {r && ref && (
        <table className="calculadora-tabla">
          <tbody>
            <tr>
              <th>Daño esperado por golpe</th>
              <td data-testid={`${testId}-esperado`} data-valor={r.expected.toFixed(2)}>
                {pv(r.expected)} PV
              </td>
            </tr>
            <tr>
              <th>Mínimo / máximo</th>
              <td>
                {pv(r.min)} / {pv(r.max)} PV
              </td>
            </tr>
            <tr>
              <th>Crítico / roce</th>
              <td>
                {pct(r.critP)} / {pct(r.weakP)}
              </td>
            </tr>
            <tr>
              <th>PV de {ref.name} (rango 1)</th>
              <td>{r.targetPv}</td>
            </tr>
            <tr>
              <th>Golpes medios para derribarlo</th>
              <td data-testid={`${testId}-golpes`}>{r.hitsToKill ?? "nunca"}</td>
            </tr>
          </tbody>
        </table>
      )}
      <p className="nota">
        Atacante: los atributos base del borrador (rango 1). Media sobre las tiradas de impacto y
        crítico con las fórmulas del núcleo de reglas.
      </p>
    </div>
  );
}

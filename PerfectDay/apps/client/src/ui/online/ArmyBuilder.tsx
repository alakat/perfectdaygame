/**
 * Composición del ejército (HU-027): catálogo, rangos, coste en puntos previsualizado y errores de
 * composición con armyPreview (el servidor decide al recibir submitArmy). En F4 el catálogo es el
 * vigente del servidor y cada unidad muestra su autor y su versión (DEC-016, ESP-006 §4).
 */
import { useMemo, useState } from "react";
import type { Catalog } from "@perfectday/content";
import type { Army, ArmyRules } from "@perfectday/protocol";
import { previewArmy, unitCost } from "../../game/armyPreview";

export const RANK_NAME: Readonly<Record<number, string>> = {
  1: "Soldado raso",
  2: "Sargento",
  3: "Centurión",
  4: "Capitán",
  5: "Héroe",
  6: "Héroe legendario",
};

interface Props {
  readonly catalog: Catalog;
  readonly rules: ArmyRules;
  /** Ejército ya aceptado por el servidor (se puede reenviar uno distinto mientras dure la fase). */
  readonly submitted: Army | null;
  readonly submittedCost: number | null;
  readonly onSubmit: (army: Army) => void;
}

export function ArmyBuilder({ catalog, rules, submitted, submittedCost, onSubmit }: Props) {
  const [units, setUnits] = useState<Army["units"]>(submitted?.units ?? []);
  const [rank, setRank] = useState(1);
  const army: Army = { units };
  const preview = useMemo(() => previewArmy({ units }, rules, catalog), [units, rules, catalog]);
  const catalogUnits = Object.values(catalog.units).sort((a, b) => a.name.localeCompare(b.name));
  const ranks = catalog.ranks.map((r) => r.rank);
  const pct = Math.min(100, (preview.cost / Math.max(1, rules.budget)) * 100);

  return (
    <section className="panel ejercito" data-testid="ejercito">
      <h2>Compón tu ejército</h2>
      <p className="reglas" data-testid="reglas-ejercito">
        Presupuesto {rules.budget} puntos · de {rules.minUnits} a {rules.maxUnits} unidades · como
        mucho {rules.maxHeroes} héroe(s) (rango {rules.heroRankFrom}+)
        {rules.maxPerClass !== null && ` · máximo ${rules.maxPerClass} por clase`}
      </p>
      <div className="ejercito-columnas">
        <div>
          <h3>Catálogo</h3>
          <label>
            Rango al añadir{" "}
            <select
              data-testid="rango-nuevo"
              value={rank}
              onChange={(e) => setRank(Number(e.target.value))}
            >
              {ranks.map((r) => (
                <option key={r} value={r}>
                  {r} · {RANK_NAME[r] ?? ""}
                </option>
              ))}
            </select>
          </label>
          <ul className="catalogo" data-testid="catalogo">
            {catalogUnits.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  data-testid={`anadir-${u.id}`}
                  onClick={() => setUnits((xs) => [...xs, { unitId: u.id, rank }])}
                  title={u.description}
                >
                  + {u.name}
                </button>{" "}
                <span className="coste">{unitCost(catalog, u.id, rank) ?? "?"} pts</span>{" "}
                <span
                  className="autoria"
                  data-testid={`autor-${u.id}`}
                  data-autor={u.authorAlias ?? "PerfectDay"}
                  data-version={u.version}
                >
                  {u.authorAlias ?? "PerfectDay"} · v{u.version}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Tu ejército</h3>
          <ol className="mi-ejercito" data-testid="mi-ejercito">
            {units.map((e, i) => (
              <li key={i} data-testid="unidad-ejercito" data-unidad={e.unitId} data-rango={e.rank}>
                {catalog.units[e.unitId]?.name ?? e.unitId}{" "}
                <select
                  aria-label="Rango"
                  data-testid={`rango-${i}`}
                  value={e.rank}
                  onChange={(ev) =>
                    setUnits((xs) =>
                      xs.map((x, k) => (k === i ? { ...x, rank: Number(ev.target.value) } : x)),
                    )
                  }
                >
                  {ranks.map((r) => (
                    <option key={r} value={r}>
                      {r} · {RANK_NAME[r] ?? ""}
                    </option>
                  ))}
                </select>{" "}
                <span className="coste">{preview.unitCosts[i]} pts</span>{" "}
                <button
                  type="button"
                  className="mini"
                  data-testid={`quitar-${i}`}
                  onClick={() => setUnits((xs) => xs.filter((_, k) => k !== i))}
                  aria-label="Quitar"
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
          {units.length === 0 && <p>Añade unidades desde el catálogo.</p>}
          <div className="presupuesto">
            <div className="presupuesto-pista">
              <span
                className={preview.cost > rules.budget ? "excedido" : undefined}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p
              data-testid="coste-ejercito"
              data-coste={preview.cost}
              data-presupuesto={rules.budget}
            >
              Coste: <strong>{preview.cost}</strong> / {rules.budget} puntos · {preview.heroes}{" "}
              héroe(s)
            </p>
          </div>
          {preview.errors.length > 0 && units.length > 0 && (
            <ul className="errores" data-testid="errores-ejercito">
              {preview.errors.map((e, i) => (
                <li key={i} data-testid="error-ejercito" data-codigo={e.code}>
                  {e.message}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            data-testid="enviar-ejercito"
            disabled={!preview.valid}
            onClick={() => onSubmit(army)}
          >
            {submitted ? "Enviar cambios" : "Confirmar ejército"}
          </button>
          {submitted && (
            <p className="ok" data-testid="ejercito-aceptado" data-coste={submittedCost ?? ""}>
              Ejército aceptado por el servidor: {submittedCost} puntos.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

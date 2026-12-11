/** Barra de coste en UT (HU-034): gastado, previsto por la acción señalada o seleccionada y máximo. */
import type { CostBarView } from "../game/costBar";
import { Icono } from "./base/Icono";

export function CostBar({ view }: { readonly view: CostBarView | null }) {
  if (!view) {
    return (
      <section className="panel barra-ut" data-testid="barra-ut" data-activa="false">
        <h2>
          <Icono id="ui.tiempo.ut" size={14} /> Coste en UT
        </h2>
        <p>Sin activación en curso</p>
      </section>
    );
  }
  const total = view.spent + (view.preview ?? 0);
  const scale = Math.max(view.max, total, 1);
  const pct = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
  return (
    <section
      className="panel barra-ut"
      data-testid="barra-ut"
      data-activa="true"
      data-unidad={view.unitId}
      data-inicio={view.startedAt}
      data-gastado={view.spent}
      data-previsto={view.preview ?? ""}
      data-maximo={view.max}
    >
      <h2>
        <Icono id="ui.tiempo.ut" size={14} /> Coste en UT
      </h2>
      <div
        className="barra-ut-pista"
        role="meter"
        aria-label="Tiempo de activación"
        aria-valuemin={0}
        aria-valuemax={scale}
        aria-valuenow={total}
      >
        <span className="barra-ut-gastado" style={{ width: pct(view.spent) }} />
        {view.preview !== null && (
          <span
            className="barra-ut-previsto"
            data-testid="barra-ut-previsto"
            style={{ left: pct(view.spent), width: pct(view.preview) }}
          />
        )}
      </div>
      <p
        className="barra-ut-texto"
        // DEC-121: en pantallas bajas la frase va en una línea; entera, en el tooltip.
        title={`Gastado ${view.spent} UT${view.preview !== null && view.label ? ` · ${view.label} +${view.preview} UT → ${total} UT${view.endsActivation ? " (cierra la activación)" : ""}` : ""} · máx. ${view.max} UT`}
      >
        <span data-testid="barra-ut-gastado">Gastado {view.spent} UT</span>
        {view.preview !== null && view.label && (
          <>
            {" "}
            · <strong>{view.label}</strong> +{view.preview} UT → {total} UT
            {view.endsActivation ? " (cierra la activación)" : ""}
          </>
        )}{" "}
        · máx. {view.max} UT
      </p>
    </section>
  );
}

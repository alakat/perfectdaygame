/** Rejilla 9×9 de previsualización de alcance y área (ESP-004 §5); clic = elegir objetivo. */
import { useState } from "react";
import type { Shape } from "@perfectday/content";
import type { Cell } from "@perfectday/rules-core";
import { GRID_SIZE, shapeGrid } from "../../editor/preview";

/** Forma del borrador (admite `exclude` ausente o undefined). */
interface ShapeLike {
  readonly kind: Shape["kind"];
  readonly min: number;
  readonly max: number;
  readonly exclude?: readonly (readonly [number, number])[] | undefined;
}

const toShape = (s: ShapeLike): Shape =>
  s.exclude
    ? { kind: s.kind, min: s.min, max: s.max, exclude: s.exclude }
    : { kind: s.kind, min: s.min, max: s.max };

interface Props {
  readonly reach: ShapeLike;
  readonly area?: ShapeLike | undefined;
  /** Prefijo de testid (p. ej. `rejilla-weapons[0]`). */
  readonly testId: string;
  /** Texto del alcance (alcance de arma, influencia de apoyo…). */
  readonly reachLabel?: string;
}

export function ShapeGridView({ reach, area, testId, reachLabel = "Alcance" }: Props) {
  const [target, setTarget] = useState<Cell | undefined>(undefined);
  const valid = Number.isInteger(reach.min) && Number.isInteger(reach.max);
  if (!valid) return <p className="aviso">Completa el alcance para previsualizarlo.</p>;
  const g = shapeGrid(toShape(reach), area && toShape(area), target);
  return (
    <div className="rejilla-bloque">
      <div
        className="rejilla"
        data-testid={testId}
        data-alcance={g.reachCount}
        data-area={g.areaCount}
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }}
      >
        {g.cells.map((c) => (
          <button
            type="button"
            key={`${c.x},${c.y}`}
            data-testid={`${testId}-${c.x}-${c.y}`}
            className={[
              "rejilla-celda",
              c.center ? "centro" : "",
              c.inReach ? "alcance" : "",
              c.inArea ? "area" : "",
              c.target ? "objetivo" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={`(${c.x - 4}, ${c.y - 4})`}
            onClick={() => setTarget([c.x, c.y])}
          >
            {c.center ? "U" : c.target ? "×" : ""}
          </button>
        ))}
      </div>
      <p className="rejilla-leyenda">
        <span className="muestra alcance" /> {reachLabel}: {g.reachCount} casillas{" "}
        {area !== undefined && (
          <>
            · <span className="muestra area" /> Área sobre el objetivo:{" "}
            {target
              ? g.targetInReach
                ? `${g.areaCount} casillas`
                : "objetivo fuera de alcance"
              : "haz clic en una casilla"}
          </>
        )}
        {g.clipped && <> · la forma sale de la rejilla 9×9 (se ve recortada)</>}
      </p>
    </div>
  );
}

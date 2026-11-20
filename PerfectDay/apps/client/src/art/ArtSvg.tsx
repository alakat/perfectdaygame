/**
 * Pinta una entrada de la biblioteca de sprites procedural en SVG (editor; DEC-039). Las entradas `ui`
 * (DEC-076) ignoran sus colores y usan uno solo, `color` (por defecto `currentColor`).
 */
import type { ArtEntry, DrawOp } from "./library";

const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

function shape(op: DrawOp, i: number, color: string | undefined) {
  const fill = (c: number) => color ?? hex(c);
  switch (op.op) {
    case "circle":
      return <circle key={i} cx={op.x} cy={op.y} r={op.r} fill={fill(op.fill)} />;
    case "rect":
      return <rect key={i} x={op.x} y={op.y} width={op.w} height={op.h} fill={fill(op.fill)} />;
    case "poly":
      return (
        <polygon
          key={i}
          points={op.pts.map(([x, y]) => `${x},${y}`).join(" ")}
          fill={fill(op.fill)}
        />
      );
    case "line":
      return (
        <line
          key={i}
          x1={op.x1}
          y1={op.y1}
          x2={op.x2}
          y2={op.y2}
          stroke={fill(op.color)}
          strokeWidth={op.width}
          strokeLinecap="round"
        />
      );
    case "path":
      return <path key={i} d={op.d} fill={fill(op.fill)} opacity={op.opacity} />;
  }
}

export function ArtSvg({
  entry,
  size = 48,
  background,
  color,
  title,
  className,
}: {
  readonly entry: ArtEntry;
  readonly size?: number;
  /** Color de fondo (p. ej. el del bando), o ninguno. */
  readonly background?: string | undefined;
  /** Solo entradas `ui`: color único del icono (por defecto `currentColor`). */
  readonly color?: string | undefined;
  /**
   * Texto accesible. Las entradas `ui` sin `title` son decorativas (`aria-hidden`); los sprites e iconos
   * de clase sin `title` conservan su nombre como etiqueta, como hasta ahora.
   */
  readonly title?: string | undefined;
  readonly className?: string | undefined;
}) {
  const ui = entry.kind === "ui";
  const label = title ?? (ui ? undefined : entry.name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="-1.1 -1.1 2.2 2.2"
      className={className}
      {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      data-arte={entry.id}
    >
      {title !== undefined && <title>{title}</title>}
      {background && <circle cx={0} cy={0} r={1.05} fill={background} />}
      {entry.ops.map((op, i) => shape(op, i, ui ? (color ?? "currentColor") : undefined))}
    </svg>
  );
}

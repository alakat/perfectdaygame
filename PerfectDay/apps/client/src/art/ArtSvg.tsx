/** Pinta una entrada de la biblioteca de sprites procedural en SVG (editor; DEC-039). */
import type { ArtEntry, DrawOp } from "./library";

const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

function shape(op: DrawOp, i: number) {
  switch (op.op) {
    case "circle":
      return <circle key={i} cx={op.x} cy={op.y} r={op.r} fill={hex(op.fill)} />;
    case "rect":
      return <rect key={i} x={op.x} y={op.y} width={op.w} height={op.h} fill={hex(op.fill)} />;
    case "poly":
      return (
        <polygon
          key={i}
          points={op.pts.map(([x, y]) => `${x},${y}`).join(" ")}
          fill={hex(op.fill)}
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
          stroke={hex(op.color)}
          strokeWidth={op.width}
          strokeLinecap="round"
        />
      );
  }
}

export function ArtSvg({
  entry,
  size = 48,
  background,
}: {
  readonly entry: ArtEntry;
  readonly size?: number;
  /** Color de fondo (p. ej. el del bando), o ninguno. */
  readonly background?: string | undefined;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-1.1 -1.1 2.2 2.2"
      role="img"
      aria-label={entry.name}
      data-arte={entry.id}
    >
      {background && <circle cx={0} cy={0} r={1.05} fill={background} />}
      {entry.ops.map(shape)}
    </svg>
  );
}

/**
 * Retrato de unidad (ESP-011 §3.1 y §3.3): su sprite (`spriteFor`, nunca vacío) dentro del marco de su
 * bando. Compañía: marco redondeado azul y base ovalada; rival: marco recto rojo y base en rombo.
 * EXP-CARTUCHO (DEC-086, DEC-087): el sprite de cuerpo entero se pinta pixelado con `SpriteUnidad`.
 * EXP-ARTE (DEC-089, DEC-090): la PNG aprobada en el color de su bando y, con `rango`, el aro de veteranía.
 */
import type { Unit } from "@perfectday/content";
import { spriteFor } from "../../art/library";
import { SpriteUnidad } from "../cartucho/SpriteUnidad"; // EXP-CARTUCHO (DEC-087)

export function Retrato({
  unit,
  unitId,
  bando,
  size = 56,
  apagado = false,
  etiqueta,
  rango,
}: {
  readonly unit: Pick<Unit, "spriteId" | "classId">;
  /** Id de catálogo: pásalo siempre que lo tengas (el druida tiene sprite por unidad). */
  readonly unitId?: string;
  readonly bando: "compania" | "rival";
  readonly size?: number;
  readonly apagado?: boolean;
  readonly etiqueta?: string;
  /** Rango 1–6 de una unidad: aro de veteranía bajo los pies (DEC-090). */
  readonly rango?: number;
}) {
  const entry = spriteFor(unit, unitId);
  return (
    <span
      className={`pd-retrato pd-retrato--${bando}${apagado ? " pd-retrato--apagado" : ""}`}
      style={{ width: size, height: size }}
      data-bando={bando}
      data-retrato={entry.id}
      data-apagado={apagado ? "true" : undefined}
      {...(etiqueta === undefined
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": etiqueta })}
    >
      <span className="pd-retrato-base" />
      <SpriteUnidad
        unit={unit}
        unitId={unitId}
        size={Math.round(size * 0.94)}
        resolucion={size >= 72 ? 40 : 32}
        color={bando === "rival" ? "rojo" : "azul"} // DEC-089
        rango={rango}
        className="pd-retrato-sprite"
      />
    </span>
  );
}

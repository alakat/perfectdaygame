/**
 * Retrato de unidad (ESP-011 §3.1 y §3.3): su sprite (`spriteFor`, nunca vacío) dentro del marco de su
 * bando. Compañía: marco redondeado azul y base ovalada; rival: marco recto rojo y base en rombo.
 */
import type { Unit } from "@perfectday/content";
import { spriteFor } from "../../art/library";
import { ArtSvg } from "../../art/ArtSvg";

export function Retrato({
  unit,
  unitId,
  bando,
  size = 56,
  apagado = false,
  etiqueta,
}: {
  readonly unit: Pick<Unit, "spriteId" | "classId">;
  /** Id de catálogo: pásalo siempre que lo tengas (el druida tiene sprite por unidad). */
  readonly unitId?: string;
  readonly bando: "compania" | "rival";
  readonly size?: number;
  readonly apagado?: boolean;
  readonly etiqueta?: string;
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
      <ArtSvg entry={entry} size={Math.round(size * 0.86)} className="pd-retrato-sprite" />
    </span>
  );
}

/**
 * EXP-CARTUCHO (DEC-086, DEC-087): sprite de cuerpo entero de una unidad, el mismo del tablero (`spriteFor`),
 * rasterizado a pocos píxeles (`art/pixel.ts`) y escalado con `image-rendering: pixelated`. Es la identidad de
 * la unidad en todas las pantallas: nunca un retrato de busto.
 */
import { useLayoutEffect, useRef } from "react";
import type { Unit } from "@perfectday/content";
import { spriteFor } from "../../art/library";
import { rasterizado } from "../../art/pixel";

export interface SpriteUnidadProps {
  /** Unidad de catálogo (basta `classId` y `spriteId`). */
  readonly unit: Pick<Unit, "spriteId" | "classId">;
  /** Id de catálogo: pásalo siempre que lo tengas (hay sprites por unidad). */
  readonly unitId?: string | undefined;
  /** Lado visible en px (el sprite es cuadrado). Por defecto 64. */
  readonly size?: number;
  /** Píxeles de arte por lado (24–40; menos = más «gordo»). Por defecto 32. */
  readonly resolucion?: number;
  /** Peana del bando bajo los pies (azul la compañía, roja la rival); omitido = sin peana. */
  readonly bando?: "compania" | "rival" | undefined;
  /** Apagado (caído, fantasma, no disponible). */
  readonly apagado?: boolean;
  /** Mirando a la izquierda (espejo). */
  readonly espejo?: boolean;
  /** Texto accesible; sin él, el sprite es decorativo. */
  readonly etiqueta?: string | undefined;
  readonly className?: string | undefined;
}

export function SpriteUnidad({
  unit,
  unitId,
  size = 64,
  resolucion = 32,
  bando,
  apagado = false,
  espejo = false,
  etiqueta,
  className,
}: SpriteUnidadProps) {
  const entry = spriteFor(unit, unitId);
  const lienzo = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = lienzo.current;
    const src = rasterizado(entry, resolucion);
    const ctx = c?.getContext("2d");
    if (!c || !src || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0);
  }, [entry, resolucion]);
  return (
    <span
      className={[
        "c-sprite",
        bando ? `c-sprite--${bando}` : "",
        apagado ? "c-sprite--apagado" : "",
        espejo ? "c-sprite--espejo" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ width: size, height: size }}
      data-sprite={entry.id}
      {...(etiqueta === undefined
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": etiqueta })}
    >
      {bando && <span className="c-sprite-peana" aria-hidden="true" />}
      <canvas ref={lienzo} width={resolucion} height={resolucion} data-arte={entry.id} />
    </span>
  );
}

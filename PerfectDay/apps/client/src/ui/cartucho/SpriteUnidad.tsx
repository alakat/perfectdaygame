/**
 * EXP-CARTUCHO (DEC-086, DEC-087): sprite de cuerpo entero de una unidad, el mismo del tablero. Es la identidad de
 * la unidad en todas las pantallas: nunca un retrato de busto.
 *
 * EXP-ARTE (DEC-089, DEC-090): pinta la PNG aprobada (`spriteImagen`) en su color de bando (azul la compañía,
 * rojo el rival; sin bando, azul), nítida y a escala entera cuando se puede, con el aro de veteranía bajo los pies
 * si se pasa `rango`. Si no hay asset para la unidad (o no carga), conserva el arte procedural de DEC-039
 * (`spriteFor` rasterizado a pocos píxeles) como respaldo.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { Unit } from "@perfectday/content";
import { spriteFor, type ArtEntry } from "../../art/library";
import { rasterizado } from "../../art/pixel";
import {
  aroImagen,
  spriteAssetId,
  spriteImagen,
  type BandoArte,
  type PoseArte,
} from "../../art/assets";
import { ALTO_REFERENCIA, escalaPixel } from "./Arte";

export interface SpriteUnidadProps {
  /** Unidad de catálogo (basta `classId` y `spriteId`). */
  readonly unit: Pick<Unit, "spriteId" | "classId">;
  /** Id de catálogo: pásalo siempre que lo tengas (hay sprites por unidad). */
  readonly unitId?: string | undefined;
  /** Lado visible en px (la caja es cuadrada). Por defecto 64. */
  readonly size?: number;
  /** Píxeles de arte por lado del respaldo procedural (24–40). Por defecto 32. */
  readonly resolucion?: number;
  /** Peana del bando bajo los pies (azul la compañía, roja la rival); omitido = sin peana. */
  readonly bando?: "compania" | "rival" | undefined;
  /** Color de la tela de bando (DEC-089); por defecto el de `bando` (sin bando, azul). */
  readonly color?: BandoArte | undefined;
  /** Pose del sprite: de pie o sentado (descanso). */
  readonly pose?: PoseArte;
  /** Rango 1–6: pinta el aro de veteranía bajo los pies (DEC-090) en lugar de la peana. */
  readonly rango?: number | undefined;
  /**
   * Respeta la altura relativa entre minis (`alto_final`): el Soldado (96) llena el alto de la caja y el resto
   * crece o encoge con él (los altos sobresalen por arriba). Úsalo cuando se ven varias unidades juntas.
   */
  readonly proporcional?: boolean;
  /** Apagado (caído, fantasma, no disponible). */
  readonly apagado?: boolean;
  /** Mirando a la izquierda (espejo). */
  readonly espejo?: boolean;
  /** Texto accesible; sin él, el sprite es decorativo. */
  readonly etiqueta?: string | undefined;
  readonly className?: string | undefined;
}

/** Respaldo procedural (DEC-039): el sprite vectorial rasterizado a pocos píxeles. */
function SpriteProcedural({ entry, resolucion }: { entry: ArtEntry; resolucion: number }) {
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
    <canvas
      ref={lienzo}
      width={resolucion}
      height={resolucion}
      className="c-sprite-lienzo"
      data-arte={entry.id}
    />
  );
}

export function SpriteUnidad({
  unit,
  unitId,
  size = 64,
  resolucion = 32,
  bando,
  color,
  pose = "idle",
  rango,
  proporcional = false,
  apagado = false,
  espejo = false,
  etiqueta,
  className,
}: SpriteUnidadProps) {
  const entry = spriteFor(unit, unitId);
  const tela: BandoArte = color ?? (bando === "rival" ? "rojo" : "azul"); // DEC-089
  const imagen = spriteImagen(unitId, unit.classId, tela, pose);
  const aro = rango !== undefined ? aroImagen(rango) : undefined; // DEC-090
  const [falla, setFalla] = useState<string | null>(null);
  const png = imagen && falla !== imagen.src ? imagen : undefined;

  let cuerpo;
  if (png) {
    // Proporcional: el Soldado (alto de referencia) mide `size`; si no, el sprite cabe entero en la caja.
    const reservaAro = aro ? aro.h / 2 : 0;
    const k = proporcional
      ? escalaPixel(size / ALTO_REFERENCIA)
      : escalaPixel(Math.min(size / png.w, size / (png.h + reservaAro)), true);
    const pie = aro ? Math.round(reservaAro * k) : bando ? Math.round(size * 0.07) : 0;
    cuerpo = (
      <>
        {aro && (
          <img
            src={aro.src}
            width={Math.round(aro.w * k)}
            height={Math.round(aro.h * k)}
            className="c-sprite-aro"
            alt=""
            aria-hidden="true"
            draggable={false}
            data-rango={Math.round(rango ?? 0)}
          />
        )}
        <img
          src={png.src}
          width={Math.round(png.w * k)}
          height={Math.round(png.h * k)}
          className="c-sprite-img"
          style={{ bottom: pie }}
          alt=""
          aria-hidden="true"
          draggable={false}
          data-arte={spriteAssetId(unitId, unit.classId)}
          onError={() => setFalla(png.src)}
        />
      </>
    );
  } else cuerpo = <SpriteProcedural entry={entry} resolucion={resolucion} />;

  return (
    <span
      className={[
        "c-sprite",
        png ? "c-sprite--png" : "c-sprite--procedural",
        bando ? `c-sprite--${bando}` : "",
        apagado ? "c-sprite--apagado" : "",
        espejo ? "c-sprite--espejo" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ width: size, height: size }}
      data-sprite={entry.id}
      data-tela={png ? tela : undefined}
      data-pose={png ? pose : undefined}
      data-rango={aro ? Math.round(rango ?? 0) : undefined}
      {...(etiqueta === undefined
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": etiqueta })}
    >
      {bando && !aro && <span className="c-sprite-peana" aria-hidden="true" />}
      {cuerpo}
    </span>
  );
}

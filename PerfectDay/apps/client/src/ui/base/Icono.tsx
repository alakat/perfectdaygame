/**
 * Icono de interfaz de la biblioteca procedural (DEC-076; ESP-011 §4). Decorativo por defecto; con
 * `etiqueta`, accesible (`role="img"`) y con `data-testid="icono-<id>"`. Un id desconocido pinta el
 * icono genérico de su grupo (ESP-011 §4, nota final) y lo marca con `data-generico`.
 *
 * EXP-ARTE (DEC-089): si hay icono de pixel art aprobado para el id (`iconoImagen`), se pinta esa PNG, nítida y
 * con un contorno claro para que los iconos oscuros se lean sobre el azul marino; el SVG procedural queda de
 * respaldo (sin asset o si la imagen no carga). La PNG ya es a color: `color` solo tiñe el respaldo.
 */
import { useState } from "react";
import { artById } from "../../art/library";
import { ArtSvg } from "../../art/ArtSvg";
import { iconoImagen } from "../../art/assets";
import { ayudaDe, ICONO_GENERICO } from "../../game/ayuda";

export function Icono({
  id,
  size = 24,
  color,
  etiqueta,
  className,
}: {
  readonly id: string;
  readonly size?: number;
  readonly color?: string;
  readonly etiqueta?: string;
  readonly className?: string;
}) {
  const png = iconoImagen(id); // DEC-089
  const [falla, setFalla] = useState<string | null>(null);
  const usaPng = png !== undefined && falla !== png.src;
  const propia = artById(id);
  const entry = propia ?? artById(ICONO_GENERICO[ayudaDe(id).grupo]);
  return (
    <span
      className={["pd-icono", usaPng ? "pd-icono--png" : "", className].filter(Boolean).join(" ")}
      data-testid={etiqueta === undefined ? undefined : `icono-${id}`}
      data-icono={id}
      data-generico={propia || usaPng ? undefined : "true"}
      data-png={usaPng ? "true" : undefined}
      style={color === undefined ? undefined : { color }}
    >
      {usaPng ? (
        <img
          src={png.src}
          width={size}
          height={size}
          className="pd-icono-png"
          data-arte={id}
          alt={etiqueta ?? ""}
          role={etiqueta === undefined ? undefined : "img"}
          aria-label={etiqueta}
          aria-hidden={etiqueta === undefined ? true : undefined}
          title={etiqueta}
          draggable={false}
          onError={() => setFalla(png.src)}
        />
      ) : (
        entry && <ArtSvg entry={entry} size={size} color={color} title={etiqueta} />
      )}
    </span>
  );
}

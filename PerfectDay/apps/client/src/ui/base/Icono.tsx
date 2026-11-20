/**
 * Icono de interfaz de la biblioteca procedural (DEC-076; ESP-011 §4). Decorativo por defecto; con
 * `etiqueta`, accesible (`role="img"`) y con `data-testid="icono-<id>"`. Un id desconocido pinta el
 * icono genérico de su grupo (ESP-011 §4, nota final) y lo marca con `data-generico`.
 */
import { artById } from "../../art/library";
import { ArtSvg } from "../../art/ArtSvg";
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
  const propia = artById(id);
  const entry = propia ?? artById(ICONO_GENERICO[ayudaDe(id).grupo]);
  return (
    <span
      className={["pd-icono", className].filter(Boolean).join(" ")}
      data-testid={etiqueta === undefined ? undefined : `icono-${id}`}
      data-icono={id}
      data-generico={propia ? undefined : "true"}
      style={color === undefined ? undefined : { color }}
    >
      {entry && <ArtSvg entry={entry} size={size} color={color} title={etiqueta} />}
    </span>
  );
}

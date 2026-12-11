/**
 * EXP-CARTUCHO (DEC-086): piezas pequeñas de la dirección «Cartucho isométrico»: botón, pestañas, barra de tramos
 * del día (regla 4: nunca «tramo N» a la vista) y sello de muerte permanente.
 */
import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { Icono } from "../base/Icono";

export interface BotonCartuchoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icono de la biblioteca (`ui.*`) a la izquierda del texto. */
  readonly icono?: string | undefined;
  /** `principal`: dorado (la decisión de la pantalla); `peligro`: rojo; `plano`: sin marco. */
  readonly variante?: "normal" | "principal" | "peligro" | "plano";
  /** Texto pequeño a la derecha (p. ej. el coste en UT o el precio). */
  readonly coste?: ReactNode;
}

/** Botón real (`<button>`) con el marco del cartucho; `.c-boton` sirve también sola en cualquier botón. */
export function BotonCartucho({
  icono,
  variante = "normal",
  coste,
  className,
  children,
  type = "button",
  ...rest
}: BotonCartuchoProps) {
  return (
    <button
      type={type}
      className={["c-boton", variante !== "normal" ? `c-boton--${variante}` : "", className]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {icono && <Icono id={icono} size={18} />}
      {children !== undefined && <span className="c-boton-texto">{children}</span>}
      {coste !== undefined && <span className="c-boton-coste">{coste}</span>}
    </button>
  );
}

export interface Pestana {
  readonly id: string;
  readonly texto: ReactNode;
  readonly icono?: string;
}

/** Pestañas accesibles (`role="tablist"`, flechas para cambiar). */
export function Pestanas({
  pestanas,
  activa,
  onCambiar,
  etiqueta,
  className,
}: {
  readonly pestanas: readonly Pestana[];
  readonly activa: string;
  readonly onCambiar: (id: string) => void;
  readonly etiqueta: string;
  readonly className?: string;
}) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = pestanas.findIndex((p) => p.id === activa);
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d || i < 0) return;
    e.preventDefault();
    const p = pestanas[(i + d + pestanas.length) % pestanas.length];
    if (p) onCambiar(p.id);
  };
  return (
    <div
      className={["c-pestanas", className].filter(Boolean).join(" ")}
      role="tablist"
      aria-label={etiqueta}
      onKeyDown={onKey}
    >
      {pestanas.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          className="c-pestana"
          aria-selected={p.id === activa}
          tabIndex={p.id === activa ? 0 : -1}
          onClick={() => onCambiar(p.id)}
        >
          {p.icono && <Icono id={p.icono} size={16} />}
          {p.texto}
        </button>
      ))}
    </div>
  );
}

/**
 * Barra de tramos de la franja (DEC-086, regla 4): `total` segmentos; los anteriores a `actual` gastados, el
 * actual con borde claro y los que quedan en `color`. `llegada` marca un segmento con borde discontinuo.
 * La cifra solo va en la etiqueta accesible.
 */
export function BarraTramos({
  total,
  actual,
  color = "var(--c-oro)",
  llegada,
  etiqueta,
  className,
}: {
  readonly total: number;
  /** Tramo en curso (1..total). */
  readonly actual: number;
  readonly color?: string;
  readonly llegada?: number | undefined;
  readonly etiqueta: string;
  readonly className?: string;
}) {
  return (
    <span
      className={["c-tramos", className].filter(Boolean).join(" ")}
      role="img"
      aria-label={etiqueta}
      title={etiqueta}
      style={{ color }}
      data-total={total}
      data-actual={actual}
    >
      {Array.from({ length: total }, (_, i) => i + 1).map((t) => (
        <i
          key={t}
          className={`c-tramo c-tramo--${t < actual ? "gastado" : t === actual ? "actual" : "queda"}${t === llegada ? " c-tramo--llegada" : ""}`}
        />
      ))}
    </span>
  );
}

/** Sello del modo: «Muerte permanente» (rojo, calavera) o «Sin muerte permanente» (apagado). */
export function SelloMuerte({
  permanente,
  compacto = false,
  testId,
}: {
  readonly permanente: boolean;
  /** Solo el icono a la vista (el texto, para el lector de pantalla y en el tooltip). */
  readonly compacto?: boolean;
  readonly testId?: string;
}) {
  const texto = permanente ? "Muerte permanente" : "Sin muerte permanente";
  return (
    <span
      className={`c-sello${permanente ? "" : " c-sello--clasico"}${compacto ? " c-sello--compacto" : ""}`}
      title={texto}
      data-testid={testId}
      data-modo={permanente ? "permanente" : "clasico"}
    >
      <Icono id="ui.recurso.muerte" size={18} />
      <span className={compacto ? "pd-sr" : "c-sello-texto"}>{texto}</span>
    </span>
  );
}

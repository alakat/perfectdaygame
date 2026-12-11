/**
 * EXP-CARTUCHO (DEC-086): ventana de marco azul marino con esquinas doradas, el contenedor de toda la interfaz
 * «Cartucho isométrico». El marco es solo CSS (`.c-ventana`): cualquier elemento puede llevarlo con la clase; este
 * componente añade el título en pestaña y el cuerpo. `Flotante` la coloca encima de un `.c-escenario`.
 */
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

export interface VentanaProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Título en la pestaña superior (tipografía pixelada); omitido = sin pestaña. */
  readonly titulo?: ReactNode;
  /** Contenido a la derecha del título (p. ej. botón de cerrar). */
  readonly acciones?: ReactNode;
  /** `oscura`: más transparente (sobre el tablero); `rival`: filete rojo; `aviso`: filete dorado. */
  readonly variante?: "normal" | "oscura" | "rival" | "aviso";
  /** Elemento HTML (por defecto `section`). */
  readonly como?: "section" | "div" | "aside" | "nav" | "header" | "footer";
  readonly children?: ReactNode;
}

export function Ventana({
  titulo,
  acciones,
  variante = "normal",
  como: Tag = "section",
  className,
  children,
  ...rest
}: VentanaProps) {
  return (
    <Tag
      className={["c-ventana", variante !== "normal" ? `c-ventana--${variante}` : "", className]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {(titulo !== undefined || acciones !== undefined) && (
        <header className="c-ventana-cabecera">
          {titulo !== undefined && <h2 className="c-ventana-titulo">{titulo}</h2>}
          {acciones}
        </header>
      )}
      <div className="c-ventana-cuerpo">{children}</div>
    </Tag>
  );
}

export type Esquina = "sup-izq" | "sup-der" | "inf-izq" | "inf-der" | "sup" | "inf";

export interface FlotanteProps extends VentanaProps {
  /** Esquina del `.c-escenario` donde se ancla; omitido = posición libre con `x`/`y`. */
  readonly esquina?: Esquina | undefined;
  /** Posición libre (px desde la esquina superior izquierda del escenario). */
  readonly x?: number | undefined;
  readonly y?: number | undefined;
}

/** Ventana flotante sobre el escenario (posición absoluta, sin desplazar el resto). */
export function Flotante({ esquina, x, y, className, style, ...rest }: FlotanteProps) {
  const pos: CSSProperties = esquina === undefined ? { left: x ?? 0, top: y ?? 0 } : {};
  return (
    <Ventana
      className={["c-flotante", esquina ? `c-flotante--${esquina}` : "", className]
        .filter(Boolean)
        .join(" ")}
      style={{ ...pos, ...style }}
      {...rest}
    />
  );
}

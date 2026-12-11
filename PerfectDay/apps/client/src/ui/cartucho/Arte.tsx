/**
 * EXP-ARTE (DEC-089): piezas comunes para pintar en las pantallas React los assets de pixel art aprobados
 * (`art/assets.ts`). Siempre nítidos (`image-rendering: pixelated`) y, si el asset no existe o no carga, con el
 * respaldo que diga quien llama (el arte procedural de DEC-039): nunca un hueco.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { arteImagen, type ImagenArte } from "../../art/assets";

/** Imágenes de arte que no cargaron en esta sesión (para no reintentarlas en cada pantalla). */
const fallidas = new Set<string>();

/**
 * ¿Se puede pintar el asset `id`? Sí si está en el manifiesto y su imagen no ha fallado al cargar. Las pantallas
 * que componen una escena con varias piezas lo usan para decidir entre los assets y el respaldo procedural entero
 * (no mezclar piezas sueltas de los dos estilos si una imagen no carga).
 */
export function useArte(id: string): boolean {
  const img = arteImagen(id);
  const src = img?.src;
  const [falla, setFalla] = useState(() => (src ? fallidas.has(src) : false));
  useEffect(() => {
    if (!src || fallidas.has(src) || typeof Image === "undefined") return;
    let vivo = true;
    const prueba = new Image();
    prueba.onerror = () => {
      fallidas.add(src);
      if (vivo) setFalla(true);
    };
    prueba.src = src;
    return () => {
      vivo = false;
    };
  }, [src]);
  return src !== undefined && !falla;
}

/** Alto de referencia de una mini (el Soldado, sprite ancla): el resto se mide contra él (`alto_final`). */
export const ALTO_REFERENCIA = 96;

/**
 * Escala de un pixel art para un tamaño deseado: se ajusta a un factor entero (o a ½) cuando está cerca, para
 * que cada píxel de arte ocupe los mismos píxeles de pantalla (DEC-089, regla de estilo 1). Con `soloAbajo`
 * nunca crece por encima de la deseada (para que quepa en su caja).
 */
export function escalaPixel(deseada: number, soloAbajo = false): number {
  if (!(deseada > 0)) return 1;
  if (deseada >= 1) {
    const entera = soloAbajo ? Math.floor(deseada) : Math.round(deseada);
    return Math.abs(deseada - entera) / deseada <= (soloAbajo ? 0.25 : 0.15) ? entera : deseada;
  }
  if (deseada >= 0.5 && deseada <= 0.58) return 0.5;
  return !soloAbajo && Math.abs(deseada - 0.5) <= 0.08 ? 0.5 : deseada;
}

export interface ImagenPixelProps {
  readonly imagen: ImagenArte | undefined;
  /** Factor sobre el tamaño natural (1 = un píxel de arte por píxel CSS). */
  readonly escala?: number;
  readonly className?: string | undefined;
  readonly style?: CSSProperties;
  /** Texto accesible; sin él, la imagen es decorativa. */
  readonly etiqueta?: string | undefined;
  /** Lo que se pinta si no hay imagen o no carga. */
  readonly respaldo?: ReactNode;
  readonly testId?: string | undefined;
  readonly datos?: Readonly<Record<string, string>>;
}

/** Una imagen de pixel art a escala (entera si se puede) con respaldo si falta o falla. */
export function ImagenPixel({
  imagen,
  escala = 1,
  className,
  style,
  etiqueta,
  respaldo = null,
  testId,
  datos,
}: ImagenPixelProps) {
  const [falla, setFalla] = useState<string | null>(null);
  if (!imagen || falla === imagen.src) return <>{respaldo}</>;
  return (
    <img
      src={imagen.src}
      width={Math.round(imagen.w * escala)}
      height={Math.round(imagen.h * escala)}
      className={["c-pixel-img", className].filter(Boolean).join(" ")}
      style={style}
      alt={etiqueta ?? ""}
      aria-hidden={etiqueta === undefined ? true : undefined}
      draggable={false}
      data-testid={testId}
      data-arte-png={imagen.src.replace(/^.*\//, "").replace(/\.png$/, "")}
      onError={() => setFalla(imagen.src)}
      {...datos}
    />
  );
}

/** Un objeto o escena del inventario por su id (`objeto-hoguera`, `escena-portada`…), con respaldo. */
export function Objeto({
  id,
  alto,
  ...resto
}: Omit<ImagenPixelProps, "imagen" | "escala"> & {
  readonly id: string;
  /** Alto deseado en px; sin él, tamaño natural. */
  readonly alto?: number;
  readonly escala?: number;
}) {
  const imagen = arteImagen(id);
  const escala = resto.escala ?? (alto && imagen ? escalaPixel(alto / imagen.h) : 1);
  return <ImagenPixel imagen={imagen} {...resto} escala={escala} datos={{ "data-objeto": id }} />;
}

export interface EscenaFondoProps {
  /** Id de la escena (`escena-portada`, `escena-mapa-marca`…). */
  readonly id: string;
  /** Atenuado bajo las ventanas (0 = la escena tal cual, 1 = negro): el fondo acompaña y no satura (DEC-086). */
  readonly atenuar?: number;
  /** Fijo a la ventana del navegador (portada) en lugar de llenar su contenedor. */
  readonly fijo?: boolean;
  /**
   * Punto de la imagen que se mantiene pegado al mismo punto del contenedor al recortar (0..1 en cada eje; por
   * defecto el centro). DEC-094: la pantalla de título ancla a la izquierda para que el menú caiga sobre la madera.
   */
  readonly ancla?: { readonly x: number; readonly y: number };
  /** Piezas colocadas sobre la escena en sus coordenadas (px de la imagen, 1600×900). */
  readonly children?: ReactNode;
  readonly className?: string;
  readonly testId?: string;
}

/**
 * Escena de fondo (DEC-089) que cubre su contenedor como `object-fit: cover`, con un lienzo del tamaño de la
 * imagen escalado a la vez: lo que se coloca dentro (sprites, objetos) en coordenadas de la imagen queda pegado a
 * su sitio del dibujo a cualquier tamaño de pantalla. Si la escena no existe, no pinta nada (el fondo oscuro del
 * cartucho hace de respaldo).
 */
export function EscenaFondo({
  id,
  atenuar = 0,
  fijo = false,
  ancla,
  children,
  className,
  testId,
}: EscenaFondoProps) {
  const ax = (ancla?.x ?? 0.5) * 100;
  const ay = (ancla?.y ?? 0.5) * 100;
  const imagen = arteImagen(id);
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  useLayoutEffect(() => {
    const c = caja.current;
    if (!c || !imagen) return;
    const medir = () => {
      const s = Math.max(c.clientWidth / imagen.w, c.clientHeight / imagen.h);
      // Escala entera si está cerca (siempre por arriba, para cubrir sin huecos).
      const e = Math.ceil(s);
      setEscala(s > 0 ? ((e - s) / s <= 0.12 ? e : s) : 1);
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(medir);
    o.observe(c);
    return () => o.disconnect();
  }, [imagen]);
  if (!imagen) return null;
  return (
    <div
      ref={caja}
      className={["c-escena-fondo", fijo ? "c-escena-fondo--fijo" : "", className]
        .filter(Boolean)
        .join(" ")}
      data-testid={testId}
      data-escena={id}
      aria-hidden="true"
    >
      <div
        className="c-escena-fondo-lienzo"
        style={{
          width: imagen.w,
          height: imagen.h,
          left: `${ax}%`,
          top: `${ay}%`,
          transformOrigin: `${ax}% ${ay}%`,
          transform: `translate(-${ax}%, -${ay}%) scale(${escala})`,
        }}
      >
        <ImagenPixel imagen={imagen} className="c-escena-fondo-img" />
        {children}
      </div>
      {atenuar > 0 && (
        <div className="c-escena-fondo-velo" style={{ opacity: Math.min(1, atenuar) }} />
      )}
    </div>
  );
}

/** Pieza colocada en una `EscenaFondo`: `x`, `y` es el punto de apoyo (pies) en px de la imagen. */
export function EnEscena({
  x,
  y,
  children,
  className,
  testId,
}: {
  readonly x: number;
  readonly y: number;
  readonly children: ReactNode;
  readonly className?: string;
  readonly testId?: string;
}) {
  return (
    <div
      className={["c-en-escena", className].filter(Boolean).join(" ")}
      style={{ left: x, top: y, zIndex: Math.round(y) }}
      data-testid={testId}
    >
      {children}
    </div>
  );
}

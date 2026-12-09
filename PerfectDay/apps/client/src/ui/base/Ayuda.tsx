/**
 * Tooltip de ayuda (DEC-078; ESP-011 §2 y §7): envuelve cualquier cosa y enseña título y texto al pasar
 * el ratón o al enfocar; se cierra con Escape. Con `id`, título y texto salen de la tabla única
 * (`ayudaDe`); `contenido` se añade debajo (por ejemplo, el desglose de un atributo).
 * P-09: en táctil se abre al tocar (el toque enfoca el ancla) y se cierra al tocar fuera (pierde el foco): el
 * `mouseleave` que el navegador emula tras el toque no lo cierra. Con `fijo`, el popup se coloca con `position: fixed`
 * junto al ancla y dentro de la ventana, para que no lo recorte un contenedor con desplazamiento (la ventana de la
 * unidad) ni la cámara del tablero.
 * A-10: dentro de `ContextoAyuda` (La Senda lo da con su configuración efectiva), los textos con cifras de reglas
 * se generan con ella (`ayudaDe(id, ctx)`).
 */
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ayudaDe, type CtxAyuda } from "../../game/ayuda";

/** A-10: configuración efectiva de la senda en curso para los textos de ayuda; null fuera de una senda. */
export const ContextoAyuda = createContext<CtxAyuda | null>(null);

const ENFOCABLES = new Set(["button", "a", "input", "select", "textarea"]);

/** El hijo ya recibe el foco por sí mismo: el envoltorio no añade otra parada de tabulador. */
function hijoEnfocable(children: ReactNode): boolean {
  const solo = Children.toArray(children);
  const c = solo[0];
  return (
    solo.length === 1 && isValidElement(c) && typeof c.type === "string" && ENFOCABLES.has(c.type)
  );
}

export function Ayuda({
  id,
  titulo,
  children,
  contenido,
  lado = "arriba",
  fijo = false,
}: {
  readonly id?: string;
  readonly titulo?: string;
  readonly children: ReactNode;
  readonly contenido?: ReactNode;
  readonly lado?: "arriba" | "abajo" | "izquierda" | "derecha";
  /** P-09: popup en `position: fixed` (no lo recortan contenedores con `overflow`). */
  readonly fijo?: boolean;
}) {
  const [abierta, setAbierta] = useState(false);
  const tipId = useId();
  const ctxAyuda = useContext(ContextoAyuda);
  const entrada = id === undefined ? undefined : ayudaDe(id, ctxAyuda);
  const nombre = titulo ?? entrada?.nombre ?? "";
  const texto = entrada?.texto ?? "";
  const propio = !hijoEnfocable(children);
  const tip = useRef<HTMLSpanElement>(null);
  const anclaRef = useRef<HTMLSpanElement>(null);
  /** P-09: el último puntero que entró fue un dedo (los eventos de ratón emulados no abren ni cierran). */
  const tactil = useRef(false);

  // El tooltip no se sale de la ventana: si asoma por un lado, se desplaza hacia dentro.
  useLayoutEffect(() => {
    const el = tip.current;
    if (!abierta || !el) return;
    if (fijo) {
      // P-09: junto al ancla, en coordenadas de la ventana, y sin salirse de ella.
      const ancla = anclaRef.current?.getBoundingClientRect();
      if (!ancla) return;
      Object.assign(el.style, {
        position: "fixed",
        right: "auto",
        bottom: "auto",
        transform: "none",
        marginLeft: "0px",
      });
      const { width: w, height: h } = el.getBoundingClientRect();
      const g = 6;
      const cx = ancla.left + ancla.width / 2 - w / 2;
      const cy = ancla.top + ancla.height / 2 - h / 2;
      const [x, y] =
        lado === "derecha"
          ? [ancla.right + g, cy]
          : lado === "izquierda"
            ? [ancla.left - g - w, cy]
            : lado === "abajo"
              ? [cx, ancla.bottom + g]
              : [cx, ancla.top - g - h];
      const m = 8;
      el.style.left = `${Math.round(Math.max(m, Math.min(x, window.innerWidth - m - w)))}px`;
      el.style.top = `${Math.round(Math.max(m, Math.min(y, window.innerHeight - m - h)))}px`;
      return;
    }
    el.style.marginLeft = "0px";
    const r = el.getBoundingClientRect();
    const margen = 8;
    const dx =
      r.left < margen
        ? margen - r.left
        : r.right > window.innerWidth - margen
          ? window.innerWidth - margen - r.right
          : 0;
    el.style.marginLeft = `${Math.round(dx)}px`;
  }, [abierta, fijo, lado]);

  // Escape cierra también el tooltip abierto con el ratón (sin foco dentro).
  useEffect(() => {
    if (!abierta) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setAbierta(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [abierta]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && abierta) {
      e.stopPropagation();
      setAbierta(false);
    }
  };

  const popup = (
    <span
      ref={tip}
      role="tooltip"
      id={tipId}
      className={`pd-ayuda pd-ayuda--${lado}${fijo ? " pd-ayuda--fijo" : ""}`}
      data-testid="ayuda"
    >
      {nombre && <strong className="pd-ayuda-titulo">{nombre}</strong>}
      {texto && <span className="pd-ayuda-texto">{texto}</span>}
      {contenido !== undefined && <span className="pd-ayuda-extra">{contenido}</span>}
    </span>
  );

  return (
    <span
      ref={anclaRef}
      className="pd-ayuda-ancla"
      data-ayuda-id={id}
      tabIndex={propio ? 0 : undefined}
      aria-label={propio && nombre ? nombre : undefined}
      aria-describedby={abierta ? tipId : undefined}
      onPointerEnter={(e) => {
        tactil.current = e.pointerType === "touch";
      }}
      onMouseEnter={() => {
        if (!tactil.current) setAbierta(true);
      }}
      onMouseLeave={() => {
        if (!tactil.current) setAbierta(false);
      }}
      onFocus={() => setAbierta(true)}
      onBlur={() => setAbierta(false)}
      onKeyDown={onKeyDown}
    >
      {children}
      {abierta &&
        // P-17: el popup fijo va al <body> (portal): dentro de una ventana con su propio apilamiento (columna
        // izquierda del combate) quedaba DEBAJO de la cabecera de la batalla y se cortaba su título.
        (fijo ? createPortal(popup, document.body) : popup)}
    </span>
  );
}

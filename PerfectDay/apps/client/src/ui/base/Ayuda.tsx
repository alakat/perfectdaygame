/**
 * Tooltip de ayuda (DEC-078; ESP-011 §2 y §7): envuelve cualquier cosa y enseña título y texto al pasar
 * el ratón o al enfocar; se cierra con Escape. Con `id`, título y texto salen de la tabla única
 * (`ayudaDe`); `contenido` se añade debajo (por ejemplo, el desglose de un atributo).
 */
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ayudaDe } from "../../game/ayuda";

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
}: {
  readonly id?: string;
  readonly titulo?: string;
  readonly children: ReactNode;
  readonly contenido?: ReactNode;
  readonly lado?: "arriba" | "abajo" | "izquierda" | "derecha";
}) {
  const [abierta, setAbierta] = useState(false);
  const tipId = useId();
  const entrada = id === undefined ? undefined : ayudaDe(id);
  const nombre = titulo ?? entrada?.nombre ?? "";
  const texto = entrada?.texto ?? "";
  const propio = !hijoEnfocable(children);
  const tip = useRef<HTMLSpanElement>(null);

  // El tooltip no se sale de la ventana: si asoma por un lado, se desplaza hacia dentro.
  useLayoutEffect(() => {
    const el = tip.current;
    if (!abierta || !el) return;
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
  }, [abierta]);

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

  return (
    <span
      className="pd-ayuda-ancla"
      data-ayuda-id={id}
      tabIndex={propio ? 0 : undefined}
      aria-label={propio && nombre ? nombre : undefined}
      aria-describedby={abierta ? tipId : undefined}
      onMouseEnter={() => setAbierta(true)}
      onMouseLeave={() => setAbierta(false)}
      onFocus={() => setAbierta(true)}
      onBlur={() => setAbierta(false)}
      onKeyDown={onKeyDown}
    >
      {children}
      {abierta && (
        <span
          ref={tip}
          role="tooltip"
          id={tipId}
          className={`pd-ayuda pd-ayuda--${lado}`}
          data-testid="ayuda"
        >
          {nombre && <strong className="pd-ayuda-titulo">{nombre}</strong>}
          {texto && <span className="pd-ayuda-texto">{texto}</span>}
          {contenido !== undefined && <span className="pd-ayuda-extra">{contenido}</span>}
        </span>
      )}
    </span>
  );
}

/**
 * Diálogo modal (DEC-078; ESP-011 §2 y §7): atrapa el foco, se cierra con Escape y con el aspa, y al
 * cerrarse devuelve el foco a donde estaba.
 */
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icono } from "./Icono";

const ENFOCABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Popup({
  titulo,
  abierto,
  onCerrar,
  children,
  ancho,
  testId = "popup",
}: {
  readonly titulo: string;
  readonly abierto: boolean;
  readonly onCerrar: () => void;
  readonly children: ReactNode;
  readonly ancho?: number;
  readonly testId?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const tituloId = useId();
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;

  // Al abrir: guarda el foco anterior y lo pone en el diálogo; al cerrar, lo devuelve.
  useEffect(() => {
    if (!abierto) return;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const primero = caja.current?.querySelector<HTMLElement>(ENFOCABLE);
    (primero ?? caja.current)?.focus();
    return () => {
      if (previo?.isConnected) previo.focus();
    };
  }, [abierto]);

  if (!abierto) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      cerrar.current();
      return;
    }
    if (e.key !== "Tab" || !caja.current) return;
    const items = [...caja.current.querySelectorAll<HTMLElement>(ENFOCABLE)];
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) {
      e.preventDefault();
      return;
    }
    const activo = document.activeElement;
    if (e.shiftKey && (activo === first || !caja.current.contains(activo))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (activo === last || !caja.current.contains(activo))) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="pd-popup-fondo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div
        ref={caja}
        className="pd-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        data-testid={testId}
        style={ancho === undefined ? undefined : { width: ancho }}
        onKeyDown={onKeyDown}
      >
        <header className="pd-popup-cabecera">
          <h2 id={tituloId} className="pd-popup-titulo">
            {titulo}
          </h2>
          <button
            type="button"
            className="pd-boton-icono"
            aria-label="Cerrar"
            data-testid="popup-cerrar"
            onClick={onCerrar}
          >
            <Icono id="ui.accion.cerrar" size={20} />
          </button>
        </header>
        <div className="pd-popup-cuerpo">{children}</div>
      </div>
    </div>
  );
}

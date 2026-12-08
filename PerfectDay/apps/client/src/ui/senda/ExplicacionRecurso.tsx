/**
 * P-07: envoltorio de un dato de la cabecera de La Senda que enseña su explicación (qué es, para qué sirve y cómo se
 * gana o se gasta) en un popup: al pasar el ratón, al enfocarlo con el teclado o al tocarlo en una pantalla táctil.
 * El texto vive siempre en el DOM (en un portal, oculto a la vista) y el dato lo enlaza con `aria-describedby` (el
 * lector de pantalla lo lee aunque el popup no esté abierto). Solo hay un popup abierto a la vez. El popup va en un portal con `position: fixed` y `useFlotante`
 * lo mantiene dentro de la ventana. Escape lo cierra; tocar fuera también. Sustituye al tooltip nativo (`title`)
 * que DEC-084 puso en cada dato: el resumen de la cifra pasa a ser la primera línea del popup.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ExplicacionRecurso, RecursoCabecera } from "../../game/senda/recursos";
import { useFlotante } from "./flotante";
import "./popups-senda.css";

/** Solo un popup de explicación abierto a la vez: el que se abre cierra el anterior (p. ej., el que dejó abierto el foco). */
let cerrarAbierto: (() => void) | null = null;

interface Props {
  readonly recurso: RecursoCabecera;
  readonly explicacion: ExplicacionRecurso;
  /** La cifra actual en una frase («Provisiones: 12»). */
  readonly resumen: string;
  readonly children: ReactNode;
}

export function ExplicacionDato({ recurso, explicacion, resumen, children }: Props) {
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [cerrado, setCerrado] = useState(false);
  const abierto = (hover || foco || tocado) && !cerrado;
  const id = useId();
  const ancla = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const tactil = useRef(false);
  const pos = useFlotante(ancla, pop, abierto, "abajo");

  useEffect(() => {
    if (!abierto) return;
    const cerrar = () => {
      setHover(false);
      setTocado(false);
      setCerrado(true);
    };
    if (cerrarAbierto && cerrarAbierto !== cerrar) cerrarAbierto();
    cerrarAbierto = cerrar;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCerrado(true);
        setTocado(false);
      }
    };
    // Táctil: tocar fuera del dato cierra el popup.
    const onFuera = (e: PointerEvent) => {
      if (ancla.current && e.target instanceof Node && !ancla.current.contains(e.target))
        setTocado(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onFuera);
    return () => {
      if (cerrarAbierto === cerrar) cerrarAbierto = null;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onFuera);
    };
  }, [abierto]);

  const contenido = (
    <>
      <strong className="sp-titulo">{explicacion.titulo}</strong>
      <span className="sp-resumen" data-testid="senda-explicacion-resumen">
        {resumen}
      </span>
      <span className="sp-linea">
        <b>Qué es.</b> {explicacion.que}
      </span>
      <span className="sp-linea">
        <b>Para qué sirve.</b> {explicacion.sirve}
      </span>
      <span className="sp-linea">
        <b>Cómo cambia.</b> {explicacion.cambia}
      </span>
    </>
  );

  return (
    <span
      ref={ancla}
      className="sp-dato"
      tabIndex={0}
      data-testid={`senda-explicacion-ancla-${recurso}`}
      data-abierta={abierto ? "true" : "false"}
      aria-describedby={id}
      onPointerDown={(e) => {
        tactil.current = e.pointerType === "touch";
      }}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") {
          setCerrado(false);
          setHover(true);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") setHover(false);
      }}
      onClick={(e) => {
        // Un toque abre o cierra el popup; los botones de dentro (copiar la semilla, abrir la ficha) van a lo suyo.
        if (!tactil.current || (e.target instanceof Element && e.target.closest("button"))) return;
        setCerrado(false);
        setTocado((v) => !v);
      }}
      onFocus={() => {
        // El foco que trae un toque no abre: el toque ya alterna el popup (si no, no se podría cerrar tocando).
        if (tactil.current) return;
        setCerrado(false);
        setFoco(true);
      }}
      onBlur={(e) => {
        if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))
          setFoco(false);
      }}
    >
      {children}
      {/* Fuera del dato (portal) para no ensuciar su texto; `aria-describedby` lo encuentra por id. */}
      {createPortal(
        <span id={id} className="pd-sr" data-testid={`senda-explicacion-texto-${recurso}`}>
          {explicacion.titulo}. {resumen}. Qué es: {explicacion.que} Para qué sirve:{" "}
          {explicacion.sirve} Cómo cambia: {explicacion.cambia}
        </span>,
        document.body,
      )}
      {abierto &&
        createPortal(
          <div
            ref={pop}
            className="sp-popup c-ventana"
            role="tooltip"
            aria-hidden="true"
            data-testid="senda-explicacion"
            data-recurso={recurso}
            data-lado={pos?.lado ?? ""}
            style={{
              left: pos?.left ?? 0,
              top: pos?.top ?? 0,
              visibility: pos ? "visible" : "hidden",
            }}
          >
            {contenido}
          </div>,
          document.body,
        )}
    </span>
  );
}

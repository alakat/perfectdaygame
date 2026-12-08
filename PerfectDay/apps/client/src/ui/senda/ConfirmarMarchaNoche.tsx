/**
 * P-10: confirmación de una marcha que empieza de noche, como widget emergente junto al botón «Marchar» que la abre.
 * Antes salía debajo del mapa y en pantallas bajas (1280×720, 1366×768) quedaba fuera de la vista y parecía un
 * fallo. Va en un portal con `position: fixed` y `useFlotante` la coloca a la derecha del botón (si no cabe, a la
 * izquierda, encima o debajo) y siempre dentro de la ventana. Al abrirse, el foco va a «Esperar» (la opción sin
 * riesgo); Escape espera y devuelve el foco a «Marchar». El riesgo y la llegada los da el núcleo (`arrivals`).
 * DEC-061 (mal encuentro), DEC-065, DEC-079.
 */
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Llegada, SendaConfig } from "@perfectday/senda";
import { formatFranja, pct } from "../../game/senda/format";
import { IconoLuz } from "./comun";
import { useFlotante } from "./flotante";
import "./popups-senda.css";

interface Props {
  readonly config: SendaConfig;
  readonly llegada: Llegada;
  /** Botón «Marchar» junto al que sale; sin él, se centra en la ventana. */
  readonly ancla: HTMLElement | null;
  readonly onMarchar: () => void;
  readonly onEsperar: () => void;
}

export function ConfirmarMarchaNoche({ config, llegada, ancla, onMarchar, onEsperar }: Props) {
  const pop = useRef<HTMLDivElement>(null);
  const esperar = useRef<HTMLButtonElement>(null);
  const pos = useFlotante(ancla, pop, true, "derecha");

  // El foco va a «Esperar» en cuanto el popup está colocado (antes es invisible y no admite el foco).
  const colocado = pos !== null || ancla === null;
  useEffect(() => {
    if (colocado) esperar.current?.focus();
  }, [colocado]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onEsperar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEsperar]);

  const sinAncla = ancla === null;
  return createPortal(
    <div
      ref={pop}
      className="smn-popup c-ventana senda-dialogo"
      role="alertdialog"
      aria-label="Marchar de noche"
      aria-describedby="senda-marcha-noche-texto"
      data-testid="senda-marcha-noche"
      data-parada={llegada.paradaId}
      data-riesgo={llegada.riesgo}
      data-lado={sinAncla ? "" : (pos?.lado ?? "")}
      style={
        sinAncla
          ? { left: "50%", top: "50%", transform: "translate(-50%, -50%)" }
          : { left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? "visible" : "hidden" }
      }
    >
      <h3>
        <IconoLuz luz="noche" /> Marchar de noche
      </h3>
      <p id="senda-marcha-noche-texto">
        La marcha empieza de noche: riesgo de mal encuentro {pct(llegada.riesgo)}. Llegarías el{" "}
        {formatFranja(config, llegada.reloj).toLowerCase()}.
      </p>
      <div className="botones">
        <button
          type="button"
          className="senda-principal c-boton c-boton--principal"
          data-testid="senda-marcha-noche-confirmar"
          onClick={onMarchar}
        >
          Marchar igualmente
        </button>
        <button
          ref={esperar}
          type="button"
          className="c-boton"
          data-testid="senda-marcha-noche-cancelar"
          onClick={onEsperar}
        >
          Esperar
        </button>
      </div>
    </div>,
    document.body,
  );
}

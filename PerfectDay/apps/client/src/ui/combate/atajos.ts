/**
 * Atajos de teclado de la pantalla de partida (DEC-077, U3-01; ESP-011 §7): H leyenda, F ficha de la
 * unidad activa, P zona de peligro, Z deshacer, Intro terminar, 1 a 6 acciones y flechas para el cursor
 * de casilla. Ninguno actúa escribiendo en un campo de texto (chat de partida, formularios) ni detrás de
 * un popup abierto.
 */

/** Tipos de `<input>` que no son campos de texto (en ellos una letra no se escribe). */
const NO_TEXTO = new Set(["button", "checkbox", "radio", "range", "submit", "reset", "color"]);

/** El foco está en un campo de texto: la tecla se escribe, no es un atajo. */
export function escribiendo(t: EventTarget | null): boolean {
  if (typeof HTMLElement === "undefined" || !(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  if (t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return true;
  return t instanceof HTMLInputElement && !NO_TEXTO.has(t.type);
}

/** El foco está dentro de un popup modal: sus teclas son suyas. */
function enPopup(t: EventTarget | null): boolean {
  return (
    typeof HTMLElement !== "undefined" &&
    t instanceof HTMLElement &&
    t.closest('[role="dialog"]') !== null
  );
}

/** Hay algún popup modal abierto en la página. */
function popupAbierto(): boolean {
  return typeof document !== "undefined" && document.querySelector('[aria-modal="true"]') !== null;
}

/** La tecla puede ser un atajo: sin modificadores, sin repetición, sin escribir y sin popup. */
export function atajoLibre(ev: KeyboardEvent): boolean {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || ev.defaultPrevented) return false;
  return !escribiendo(ev.target) && !enPopup(ev.target) && !popupAbierto();
}

/**
 * El foco está en un control que ya responde a Intro por sí mismo (botón, enlace, casilla…): Intro lo
 * pulsa a él y no es el atajo de terminar.
 */
export function controlConIntro(t: EventTarget | null): boolean {
  if (typeof HTMLElement === "undefined" || !(t instanceof HTMLElement)) return false;
  return t.closest('button, a[href], input, select, textarea, summary, [role="button"]') !== null;
}

/** Desplazamiento del cursor de casilla por flecha (ejes del mapa: x a la derecha, y hacia abajo). */
export const FLECHAS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

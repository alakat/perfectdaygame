/**
 * DEC-084: al empezar un combate la vista se centra en el tablero. Se toma el bloque que va de la línea de
 * tiempo al pie del tablero (línea de tiempo, botonera y tablero); si cabe en la ventana, se centra entero;
 * si no, se centra el tablero. Solo desplaza la página (nunca la mueve en horizontal).
 */

/** Desplazamiento vertical (scrollY) que centra el intervalo [arriba, abajo] (coordenadas de documento). */
export function desplazamientoCentrado(
  arriba: number,
  abajo: number,
  altoVentana: number,
  tablero: { readonly arriba: number; readonly abajo: number },
): number {
  const [a, b] = abajo - arriba <= altoVentana ? [arriba, abajo] : [tablero.arriba, tablero.abajo];
  return Math.max(0, Math.round((a + b) / 2 - altoVentana / 2));
}

export function centrarCombate(raiz: HTMLElement): void {
  const tl = raiz.querySelector(".combate-tl");
  const marco = raiz.querySelector(".marco-tablero");
  if (!marco) return;
  const y = window.scrollY;
  const m = marco.getBoundingClientRect();
  const t = tl ? tl.getBoundingClientRect() : m;
  const destino = desplazamientoCentrado(t.top + y, m.bottom + y, window.innerHeight, {
    arriba: m.top + y,
    abajo: m.bottom + y,
  });
  window.scrollTo({ top: destino, left: window.scrollX, behavior: "auto" });
  raiz.dataset["centrado"] = String(destino);
}

/** Marco del tablero (borde y relleno, arriba y abajo) y aire bajo el tablero, en px. */
const MARGEN_TABLERO = 24 + 16;

/**
 * Reserva en `--combate-fijo` el alto que ocupa en la ventana lo que hay entre el borde de arriba de la línea de
 * tiempo y el tablero (línea de tiempo, botonera y huecos), más el marco, para que el tablero use el resto
 * (DEC-084). La posición del tablero no depende de su tamaño, así que la medida es estable.
 */
export function reservarAlto(raiz: HTMLElement): void {
  const tl = raiz.querySelector(".combate-tl");
  const marco = raiz.querySelector(".marco-tablero");
  if (!tl || !marco) return;
  const encima = marco.getBoundingClientRect().top - tl.getBoundingClientRect().top;
  raiz.style.setProperty("--combate-fijo", `${Math.round(encima + MARGEN_TABLERO)}px`);
}

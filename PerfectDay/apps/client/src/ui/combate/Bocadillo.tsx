/**
 * D-8: bocadillo del pronóstico junto al objetivo, colocado para que SIEMPRE quepa en el escenario (también en
 * 1280×720) y no tape ni a la unidad señalada ni su barra de vida con la previsión (D-6), ni quede debajo de las
 * ventanas fijas (cabecera, menú de acciones y ventana de la unidad). Se mide tras pintarse y prueba, en orden,
 * encima, debajo, a la derecha y a la izquierda del objetivo; si ningún sitio queda limpio, elige el que menos tapa.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface Caja {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type LadoBocadillo = "arriba" | "abajo" | "derecha" | "izquierda";

const solape = (a: Caja, b: Caja): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const MARGEN = 4;

/**
 * Dónde va un bocadillo de `w`×`h` junto a una unidad (caja `unidad`) dentro de un escenario de `ancho`×`alto`,
 * evitando las cajas `fijas`. Función pura: la usa el componente y la prueban los unitarios.
 */
export function colocarBocadillo(
  tam: { readonly w: number; readonly h: number },
  unidad: Caja,
  escenario: { readonly ancho: number; readonly alto: number },
  fijas: readonly Caja[],
): { readonly left: number; readonly top: number; readonly lado: LadoBocadillo } {
  const { w, h } = tam;
  const cx = unidad.x + unidad.w / 2;
  const cy = unidad.y + unidad.h / 2;
  const acotar = (v: number, max: number) => Math.max(MARGEN, Math.min(v, max - MARGEN));
  const candidatos: { left: number; top: number; lado: LadoBocadillo }[] = [
    { lado: "arriba", left: cx - w / 2, top: unidad.y - 8 - h },
    { lado: "abajo", left: cx - w / 2, top: unidad.y + unidad.h + 8 },
    { lado: "derecha", left: unidad.x + unidad.w + 8, top: cy - h / 2 },
    { lado: "izquierda", left: unidad.x - 8 - w, top: cy - h / 2 },
  ];
  let mejor: { left: number; top: number; lado: LadoBocadillo } | null = null;
  let menor = Infinity;
  for (const c of candidatos) {
    const left = acotar(c.left, escenario.ancho - w);
    const top = acotar(c.top, escenario.alto - h);
    const caja = { x: left, y: top, w, h };
    // Tapar a la unidad señalada pesa más que tapar una ventana fija.
    const coste = solape(caja, unidad) * 4 + fijas.reduce((t, f) => t + solape(caja, f), 0);
    if (coste < menor) {
      menor = coste;
      mejor = { left: Math.round(left), top: Math.round(top), lado: c.lado };
    }
    if (coste === 0) break;
  }
  return mejor ?? { left: MARGEN, top: MARGEN, lado: "arriba" };
}

export function Bocadillo({
  unidad,
  ancho,
  alto,
  evitar = ".cc-chip, .cc-izquierda, .cc-registro",
  className = "",
  testId = "cc-bocadillo",
  children,
}: {
  /** `data-testid` (A-09: el detalle de la zona de peligro usa el mismo bocadillo con otro). */
  readonly testId?: string;
  /** Caja (px del escenario) de la unidad señalada con su barra de vida y sus marcas. */
  readonly unidad: Caja;
  /** Tamaño del escenario. */
  readonly ancho: number;
  readonly alto: number;
  /** Selector de las ventanas fijas que no debe tapar. */
  readonly evitar?: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; lado: LadoBocadillo } | null>(null);
  // Sin dependencias a propósito: el contenido cambia de alto con cada pronóstico y hay que volver a medir.
  useLayoutEffect(() => {
    const el = ref.current;
    const padre = el?.offsetParent;
    if (!el || !padre) return;
    const o = padre.getBoundingClientRect();
    const fijas: Caja[] = [];
    for (const f of (el.closest(".cc-escena") ?? document).querySelectorAll(evitar)) {
      const r = f.getBoundingClientRect();
      if (r.width > 0 && r.height > 0)
        fijas.push({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
    }
    const p = colocarBocadillo(
      { w: el.offsetWidth, h: el.offsetHeight },
      unidad,
      { ancho, alto },
      fijas,
    );
    setPos((q) => (q && q.left === p.left && q.top === p.top && q.lado === p.lado ? q : p));
  });
  return (
    <div
      ref={ref}
      className={`cc-bocadillo cc-bocadillo--medido ${className}`.trim()}
      data-testid={testId}
      data-lado={pos?.lado ?? ""}
      style={{
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        visibility: pos ? "visible" : "hidden",
      }}
    >
      {children}
    </div>
  );
}

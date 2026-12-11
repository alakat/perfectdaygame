/**
 * Colocación de los popups de La Senda junto a su ancla sin salirse nunca de la ventana (P-07: explicación de los
 * recursos de la cabecera; P-10: confirmación de marchar de noche junto a «Marchar»). `colocarJunto` es pura (la
 * prueban los unitarios); `useFlotante` la aplica con `position: fixed` y la recalcula al cambiar el tamaño de la
 * ventana, al desplazar la página y en cada fotograma mientras está abierta. Es geometría de interfaz, no reglas del juego.
 */
import { useLayoutEffect, useState, type RefObject } from "react";

export type LadoFlotante = "abajo" | "arriba" | "derecha" | "izquierda";

export interface CajaFlotante {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface Medida {
  readonly width: number;
  readonly height: number;
}

export interface PosicionFlotante {
  readonly left: number;
  readonly top: number;
  /** Lado en el que ha quedado respecto al ancla. */
  readonly lado: LadoFlotante;
}

const OPUESTO: Readonly<Record<LadoFlotante, LadoFlotante>> = {
  abajo: "arriba",
  arriba: "abajo",
  derecha: "izquierda",
  izquierda: "derecha",
};

/**
 * Posición (esquina superior izquierda, en coordenadas de la ventana) de un popup de tamaño `pop` junto a `ancla`.
 * Prueba el lado preferido, después el opuesto y después los otros dos; se queda con el primero en el que cabe
 * entero o, si no cabe en ninguno, con el que más espacio tiene. Al final lo encaja dentro de la ventana con
 * `margen` píxeles por cada lado (si el popup es mayor que la ventana, se pega al margen superior o izquierdo).
 */
export function colocarJunto(
  ancla: CajaFlotante,
  pop: Medida,
  vista: Medida,
  lado: LadoFlotante = "abajo",
  separacion = 6,
  margen = 8,
): PosicionFlotante {
  const derecha = ancla.left + ancla.width;
  const abajo = ancla.top + ancla.height;
  const espacio: Readonly<Record<LadoFlotante, number>> = {
    abajo: vista.height - margen - (abajo + separacion),
    arriba: ancla.top - separacion - margen,
    derecha: vista.width - margen - (derecha + separacion),
    izquierda: ancla.left - separacion - margen,
  };
  const necesita = (l: LadoFlotante) => (l === "abajo" || l === "arriba" ? pop.height : pop.width);
  const orden: readonly LadoFlotante[] = [
    lado,
    OPUESTO[lado],
    ...(lado === "abajo" || lado === "arriba"
      ? (["derecha", "izquierda"] as const)
      : (["abajo", "arriba"] as const)),
  ];
  const elegido =
    orden.find((l) => espacio[l] >= necesita(l)) ??
    [...orden].sort((a, b) => espacio[b] - necesita(b) - (espacio[a] - necesita(a)))[0] ??
    lado;
  let left: number;
  let top: number;
  if (elegido === "abajo" || elegido === "arriba") {
    left = ancla.left + ancla.width / 2 - pop.width / 2;
    top = elegido === "abajo" ? abajo + separacion : ancla.top - separacion - pop.height;
  } else {
    top = ancla.top + ancla.height / 2 - pop.height / 2;
    left = elegido === "derecha" ? derecha + separacion : ancla.left - separacion - pop.width;
  }
  const encaja = (v: number, tam: number, total: number) =>
    Math.max(margen, Math.min(v, total - margen - tam));
  return {
    left: Math.round(encaja(left, pop.width, vista.width)),
    top: Math.round(encaja(top, pop.height, vista.height)),
    lado: elegido,
  };
}

/**
 * Coloca `pop` (con `position: fixed`) junto a `ancla` mientras `abierto`; null hasta la primera medida, para que
 * el popup no parpadee en una posición equivocada (se pinta con `visibility: hidden` hasta entonces).
 */
export function useFlotante(
  ancla: RefObject<HTMLElement | null> | HTMLElement | null,
  pop: RefObject<HTMLElement | null>,
  abierto: boolean,
  lado: LadoFlotante = "abajo",
): PosicionFlotante | null {
  const [pos, setPos] = useState<PosicionFlotante | null>(null);
  useLayoutEffect(() => {
    if (!abierto) {
      setPos(null);
      return;
    }
    const medir = () => {
      const a = ancla instanceof HTMLElement ? ancla : (ancla?.current ?? null);
      const p = pop.current;
      if (!a || !p) return;
      const r = a.getBoundingClientRect();
      const nuevo = colocarJunto(
        { left: r.left, top: r.top, width: r.width, height: r.height },
        { width: p.offsetWidth, height: p.offsetHeight },
        { width: document.documentElement.clientWidth, height: window.innerHeight },
        lado,
      );
      setPos((v) =>
        v && v.left === nuevo.left && v.top === nuevo.top && v.lado === nuevo.lado ? v : nuevo,
      );
    };
    medir();
    // El ancla puede moverse sin que cambie la ventana (la ventana de la parada se recoloca, cargan fuentes o
    // imágenes): mientras el popup está abierto se vuelve a medir en cada fotograma (solo cambia el estado si se
    // ha movido).
    let raf = requestAnimationFrame(function bucle() {
      medir();
      raf = requestAnimationFrame(bucle);
    });
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [ancla, pop, abierto, lado]);
  return pos;
}

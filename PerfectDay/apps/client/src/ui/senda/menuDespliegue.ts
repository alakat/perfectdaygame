/**
 * P-01: dónde va el menú contextual de la pieza señalada en el despliegue. Sale de la esquina inferior derecha de su
 * casilla (lo más bajo y a la derecha de la unidad) y se despliega hacia abajo, para no tapar a la unidad ni a las
 * casillas de encima. Si no cabe en el área visible (el tablero recortado a la ventana), se recoloca sin salirse:
 * a la izquierda de la casilla si no cabe a la derecha, y subiendo lo justo si no cabe por abajo.
 * Lógica pura (px de pantalla relativos al tablero), probada en `apps/client/test/exp-cartucho-pendientes.test.ts`.
 */

export interface Area {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export interface CasillaEnPantalla {
  /** Vértice izquierdo del rombo (x). */
  readonly izquierda: number;
  /** Vértice derecho del rombo (x). */
  readonly derecha: number;
  /** Vértice inferior del rombo (y): lo más bajo de la casilla. */
  readonly abajo: number;
}

export interface PosicionMenu {
  /** Esquina superior izquierda del menú. */
  readonly x: number;
  readonly y: number;
  readonly lado: "derecha" | "izquierda";
  /** Se subió para no salirse por abajo (ya no arranca en lo más bajo de la casilla). */
  readonly subido: boolean;
}

/** Separación entre la casilla y el menú, y entre el menú y el borde del área. */
export const MARGEN_MENU = 6;

export function colocarMenuDespliegue(
  casilla: CasillaEnPantalla,
  menu: { readonly w: number; readonly h: number },
  area: Area,
  margen = MARGEN_MENU,
): PosicionMenu {
  const minX = area.x0 + margen;
  const maxX = area.x1 - margen - menu.w;
  const minY = area.y0 + margen;
  const maxY = area.y1 - margen - menu.h;
  const derecha = casilla.derecha + margen;
  const izquierda = casilla.izquierda - margen - menu.w;
  let lado: PosicionMenu["lado"] = "derecha";
  let x = derecha;
  if (derecha > maxX && izquierda >= minX) {
    lado = "izquierda";
    x = izquierda;
  }
  x = Math.max(minX, Math.min(x, Math.max(minX, maxX)));
  const deseada = casilla.abajo + margen;
  const y = Math.max(minY, Math.min(deseada, Math.max(minY, maxY)));
  return { x: Math.round(x), y: Math.round(y), lado, subido: y < deseada };
}

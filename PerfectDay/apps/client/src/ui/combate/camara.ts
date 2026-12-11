/**
 * EXP-CARTUCHO (DEC-086): cámara del tablero isométrico, que ocupa todo el escenario. Funciones puras sobre
 * `Camara` (escala `s` en px de pantalla por px de mundo y traslación `x`, `y` del origen del mundo en el
 * escenario). El zoom va de «todo el mapa» a 3 × y nunca baja de lo que hace legibles las unidades al encuadrar.
 */

export interface Camara {
  readonly s: number;
  readonly x: number;
  readonly y: number;
}

export interface Caja {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

interface Tam {
  readonly w: number;
  readonly h: number;
}

interface Punto {
  readonly x: number;
  readonly y: number;
}

export const CAMARA_INICIAL: Camara = { s: 1, x: 0, y: 0 };

/** Escala máxima (px de pantalla por px de mundo). */
export const ZOOM_MAX = 3;
/** Ancho mínimo en pantalla de una casilla (px) al encuadrar: por debajo, las unidades se ven diminutas. */
export const CASILLA_LEGIBLE = 104;

/** Escala con la que cabe el mundo entero en el escenario. */
export const escalaTodo = (mundo: Tam, tam: Tam) =>
  Math.min(tam.w / Math.max(1, mundo.w), tam.h / Math.max(1, mundo.h));

const limites = (mundo: Tam, tam: Tam) => {
  const min = Math.min(1, escalaTodo(mundo, tam) * 0.9);
  return { min, max: Math.max(min, ZOOM_MAX) };
};

/** Mantiene el centro del escenario dentro del mundo y la escala en sus límites. */
export function acotar(c: Camara, tam: Tam, mundo: Tam): Camara {
  const { min, max } = limites(mundo, tam);
  const s = Math.min(max, Math.max(min, c.s));
  const W = mundo.w * s;
  const H = mundo.h * s;
  // Si el mundo cabe, se centra; si no, el centro del escenario no sale del mundo.
  const x = W <= tam.w ? (tam.w - W) / 2 : Math.min(tam.w / 2, Math.max(tam.w / 2 - W, c.x));
  const y = H <= tam.h ? (tam.h - H) / 2 : Math.min(tam.h / 2, Math.max(tam.h / 2 - H, c.y));
  return { s, x, y };
}

/**
 * Encuadre de la acción: el mapa entero si así las casillas siguen casi legibles; si no, la caja de las unidades lo más grande que quepa, sin bajar de la escala que deja cada
 * casilla en `CASILLA_LEGIBLE` px (`anchoCasilla`: ancho de una casilla en px de mundo). Si a esa escala no
 * cabe, se centra en `foco` (la unidad activa).
 */
export function encuadre(
  caja: Caja,
  mundo: Tam,
  tam: Tam,
  anchoCasilla: number,
  foco: Punto | null,
): Camara {
  // Si el mapa entero cabe con casillas casi legibles, se ve entero (nada queda fuera del escenario).
  const todo = escalaTodo(mundo, tam);
  if (todo * anchoCasilla >= CASILLA_LEGIBLE) return acotar({ s: todo, x: 0, y: 0 }, tam, mundo);
  const bw = Math.max(1, caja.x1 - caja.x0);
  const bh = Math.max(1, caja.y1 - caja.y0);
  const cabe = Math.min(tam.w / bw, tam.h / bh);
  const legible = CASILLA_LEGIBLE / Math.max(1, anchoCasilla);
  const s = Math.min(1.6, Math.max(cabe, legible));
  const centro =
    s > cabe + 1e-6 && foco ? foco : { x: (caja.x0 + caja.x1) / 2, y: (caja.y0 + caja.y1) / 2 };
  return acotar({ s, x: tam.w / 2 - centro.x * s, y: tam.h / 2 - centro.y * s }, tam, mundo);
}

/** Si `p` (mundo) queda fuera de la zona central del escenario (márgenes del 18 %), la centra. */
export function enfocar(c: Camara, p: Punto, tam: Tam, mundo: Tam): Camara {
  const sx = c.x + p.x * c.s;
  const sy = c.y + p.y * c.s;
  const mx = tam.w * 0.18;
  const my = tam.h * 0.18;
  if (sx >= mx && sx <= tam.w - mx && sy >= my && sy <= tam.h - my) return c;
  return acotar({ s: c.s, x: tam.w / 2 - p.x * c.s, y: tam.h / 2 - p.y * c.s }, tam, mundo);
}

/** Zoom por `f` dejando fijo el punto `ancla` del escenario. */
export function zoomEn(c: Camara, f: number, ancla: Punto, tam: Tam, mundo: Tam): Camara {
  const { min, max } = limites(mundo, tam);
  const s = Math.min(max, Math.max(min, c.s * f));
  const k = s / c.s;
  return acotar(
    { s, x: ancla.x - (ancla.x - c.x) * k, y: ancla.y - (ancla.y - c.y) * k },
    tam,
    mundo,
  );
}

/**
 * Ancla del zoom con botones (DEC-121): la unidad activa si está a la vista en la zona útil, para que acercar no
 * la mande bajo las ventanas fijas; si no hay activa o no se ve, el centro de la zona útil. `c` y `tam` en
 * coordenadas de la zona útil (las que da `enZona`); `foco` en coordenadas del mundo.
 */
export function anclaZoom(c: Camara, tam: Tam, foco: Punto | null): Punto {
  const centro = { x: tam.w / 2, y: tam.h / 2 };
  if (!foco) return centro;
  const p = { x: c.x + foco.x * c.s, y: c.y + foco.y * c.s };
  return p.x >= 0 && p.x <= tam.w && p.y >= 0 && p.y <= tam.h ? p : centro;
}

/** Zona útil del escenario: la que no tapan las ventanas fijas (origen y tamaño, en px del escenario). */
export interface Zona {
  readonly x: number;
  readonly y: number;
  readonly t: Tam;
}

/**
 * Aplica `fn` (una operación pensada para un escenario del tamaño de la zona útil) a la cámara del escenario entero.
 * Si el mundo cabe entero en el escenario, se sigue viendo entero: solo se arrima a la zona útil lo que se pueda sin
 * sacarlo del escenario. Si no cabe, manda la zona útil.
 */
export function enZona(
  c: Camara,
  zona: Zona,
  tam: Tam,
  mundo: Tam,
  fn: (c: Camara, t: Tam) => Camara,
): Camara {
  const r = fn({ ...c, x: c.x - zona.x, y: c.y - zona.y }, zona.t);
  const eje = (pos: number, origen: number, utilTam: number, total: number, mundoPx: number) =>
    mundoPx <= total
      ? Math.min(Math.max(origen + (utilTam - mundoPx) / 2, 0), total - mundoPx)
      : pos + origen;
  return {
    s: r.s,
    x: eje(r.x, zona.x, zona.t.w, tam.w, mundo.w * r.s),
    y: eje(r.y, zona.y, zona.t.h, tam.h, mundo.h * r.s),
  };
}

/**
 * DEC-121 (ola 5): encuadre de la acción en la zona útil, a la escala `s` (la de siempre, la del escenario entero).
 * Si la acción entera cabe en el escenario, su centro va al centro de la zona útil sin sacar ninguna unidad del
 * escenario; si no cabe, se centra la unidad activa (`foco`) en la zona útil. Antes, los límites del «entre» iban al
 * revés y la acción quedaba pegada a la izquierda, bajo el menú de acciones (por eso se desactivó la zona útil).
 */
export function encuadreEnZona(
  caja: Caja,
  mundo: Tam,
  tam: Tam,
  zona: Zona,
  s: number,
  foco: Punto | null,
): Camara {
  const cabe = (caja.x1 - caja.x0) * s <= tam.w && (caja.y1 - caja.y0) * s <= tam.h;
  const centro = !cabe && foco ? foco : { x: (caja.x0 + caja.x1) / 2, y: (caja.y0 + caja.y1) / 2 };
  const entre = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
  const x0 = zona.x + zona.t.w / 2 - centro.x * s;
  const y0 = zona.y + zona.t.h / 2 - centro.y * s;
  // Que ninguna unidad salga del escenario: caja.x0 · s + x ≥ 0 y caja.x1 · s + x ≤ ancho (y lo mismo en alto).
  return enZona(
    {
      s,
      x: cabe ? entre(x0, -caja.x0 * s, tam.w - caja.x1 * s) : x0,
      y: cabe ? entre(y0, -caja.y0 * s, tam.h - caja.y1 * s) : y0,
    },
    zona,
    tam,
    mundo,
    (q, t) => acotar(q, t, mundo),
  );
}

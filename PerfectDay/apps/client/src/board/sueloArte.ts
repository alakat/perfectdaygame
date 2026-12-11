/**
 * EXP-ARTE, carril T (DEC-086 regla 2, DEC-089): suelo del diorama isométrico con los assets aprobados, pintado en
 * un lienzo 2D (sin suavizado) que el tablero convierte en una sola textura. La meseta son rombos de loseta de la
 * región (a/b y espejo deterministas por casilla) y, bajo los dos bordes delanteros, la tira del cortado infinito
 * repetida y cizallada al talud de cada borde, que se desvanece hacia la oscuridad. Devuelve qué ha pintado: lo que
 * falte (una textura que no cargó) lo pone quien llama con el arte procedural de `iso.ts` (DEC-039).
 */
import type { MatchState } from "@perfectday/rules-core";
import { claveRombo, cortadoDe, losetaDe, type Region } from "./arteTablero";
import type { Point, Projection } from "./projection";

/** Fuente de imagen por clave de textura (null si no cargó). */
export type Fuente = (clave: string) => CanvasImageSource | null;

/** Lo que se ha podido pintar con assets. */
export interface SueloPintado {
  readonly meseta: boolean;
  readonly cortado: boolean;
}

/** Ancho de la tira del cortado (px de la textura, que se pinta a escala 1). */
const ANCHO_TIRA = 192;
/** Fracción del canto a partir de la cual el cortado empieza a desvanecerse hacia el fondo. */
const INICIO_FUNDIDO = 0.62;

/** Color medio de una imagen (para tapar las juntas de un píxel entre rombos). */
function colorMedio(img: CanvasImageSource): string {
  if (typeof document === "undefined") return "#5e8f34";
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  const g = c.getContext("2d");
  if (!g) return "#5e8f34";
  g.imageSmoothingEnabled = true;
  g.drawImage(img, 0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return `rgb(${r ?? 0},${gr ?? 0},${b ?? 0})`;
}

/**
 * Una cara del cortado: la tira se repite a lo largo del borde (de `p0`, `largo` px en horizontal) cizallada con la
 * pendiente del borde (`talud`: +0,5 baja hacia la derecha, -0,5 sube), con el canto de `alto` px; la cara derecha
 * (a la sombra) se oscurece. El fondo se funde a transparente para que el bloque «caiga» sobre el fondo de la página.
 */
function caraCortado(
  g: CanvasRenderingContext2D,
  tira: CanvasImageSource,
  p0: Point,
  largo: number,
  talud: number,
  alto: number,
  sombra: number,
  desfase: number,
): void {
  g.save();
  g.setTransform(1, talud, 0, 1, p0.x, p0.y);
  g.beginPath();
  g.rect(0, 0, largo, alto);
  g.clip();
  for (let u = -desfase; u < largo; u += ANCHO_TIRA) g.drawImage(tira, Math.round(u), 0);
  if (sombra > 0) {
    g.fillStyle = `rgba(4, 6, 14, ${sombra})`;
    g.fillRect(0, 0, largo, alto);
  }
  // Fundido a transparente (borra la parte de abajo de lo pintado en esta cara).
  g.globalCompositeOperation = "destination-out";
  const f = g.createLinearGradient(0, alto * INICIO_FUNDIDO, 0, alto);
  f.addColorStop(0, "rgba(0,0,0,0)");
  f.addColorStop(1, "rgba(0,0,0,1)");
  g.fillStyle = f;
  g.fillRect(0, alto * INICIO_FUNDIDO, largo, alto * (1 - INICIO_FUNDIDO) + 1);
  g.restore();
}

/** Pinta el suelo con assets en `g` (lienzo del tamaño de la proyección). */
export function pintarSueloArte(
  g: CanvasRenderingContext2D,
  proj: Projection,
  map: MatchState["map"],
  region: Region,
  fuente: Fuente,
): SueloPintado {
  g.imageSmoothingEnabled = false;
  const R = proj.relief;
  const tira = fuente(cortadoDe(region));
  // 1) Cortado bajo los bordes delanteros: fila de abajo (cara izquierda, a la luz) y columna de la derecha (cara
  //    derecha, a la sombra).
  if (tira && R > 0) {
    const [, , , w0] = proj.cellPolygon([0, map.height - 1]) as [Point, Point, Point, Point];
    const [, e1, s1] = proj.cellPolygon([map.width - 1, map.height - 1]) as [Point, Point, Point];
    const hw = e1.x - s1.x;
    caraCortado(g, tira, w0, map.width * hw, 0.5, R, 0, 0);
    caraCortado(g, tira, s1, map.height * hw, -0.5, R, 0.32, ANCHO_TIRA / 3);
  }
  // 2) Meseta: rombos de loseta. Antes, un relleno del color medio por casilla tapa las juntas de un píxel.
  const a = fuente(claveRombo(`loseta-${region}-suelo-a`));
  const b = fuente(claveRombo(`loseta-${region}-suelo-b`));
  const meseta = a !== null && b !== null;
  if (a && b) {
    g.fillStyle = colorMedio(a);
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++) {
        const p = proj.cellPolygon([x, y]);
        g.beginPath();
        p.forEach((q, i) => (i === 0 ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y)));
        g.closePath();
        g.fill();
      }
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++) {
        const { assetId, espejo } = losetaDe(region, x, y);
        const img = assetId.endsWith("-b") ? b : a;
        const [n, e, s] = proj.cellPolygon([x, y]) as [Point, Point, Point];
        const hw = e.x - n.x;
        const hh = (s.y - n.y) / 2;
        const c = proj.cellToWorld([x, y]);
        g.save();
        g.translate(Math.round(c.x), Math.round(c.y));
        if (espejo) g.scale(-1, 1);
        g.drawImage(img, -hw, -hh, hw * 2, hh * 2);
        g.restore();
      }
    // 3) Rejilla tenue: sin el ajedrezado del procedural, las juntas dejan contar casillas sin ensuciar el suelo.
    g.strokeStyle = "rgba(10, 14, 24, 0.16)";
    g.lineWidth = 1;
    g.beginPath();
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++) {
        const [n, e, s] = proj.cellPolygon([x, y]) as [Point, Point, Point];
        g.moveTo(n.x, n.y + 0.5);
        g.lineTo(e.x - 0.5, e.y);
        g.lineTo(s.x, s.y - 0.5);
      }
    g.stroke();
    // 4) Filete claro en los bordes de atrás (el bloque se recorta contra el fondo).
    g.strokeStyle = "rgba(235, 240, 200, 0.35)";
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x < map.width; x++) {
      const [n0, e] = proj.cellPolygon([x, 0]) as [Point, Point];
      g.moveTo(n0.x, n0.y + 1);
      g.lineTo(e.x, e.y + 1);
    }
    for (let y = 0; y < map.height; y++) {
      const [n0, , , w] = proj.cellPolygon([0, y]) as [Point, Point, Point, Point];
      g.moveTo(w.x, w.y + 1);
      g.lineTo(n0.x, n0.y + 1);
    }
    g.stroke();
  }
  return { meseta, cortado: tira !== null && R > 0 };
}

/**
 * EXP-CARTUCHO (DEC-086, DEC-087): rasteriza una receta de la biblioteca procedural (DEC-039) a una rejilla de
 * pocos píxeles con bordes duros y contorno oscuro de 1 px, para que el sprite se lea como pixel art de 16 bits al
 * escalarlo con `image-rendering: pixelated`. Lo usan el tablero (textura de Phaser) y `SpriteUnidad` (React).
 * Sin DOM (por ejemplo, en los tests con `renderToStaticMarkup`) devuelve null.
 */
import type { ArtEntry, DrawOp } from "./library";
import { flattenPath } from "./path";

/** Contorno de los sprites: casi negro azulado, como el marco de las ventanas. */
const CONTORNO: readonly [number, number, number] = [16, 18, 34];

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

function pintar(ctx: CanvasRenderingContext2D, ops: readonly DrawOp[], lado: number): void {
  // Caja de la receta [-1,1]² (con el margen del visor de ArtSvg) → [0, lado].
  const k = lado / 2.2;
  const X = (v: number) => (v + 1.1) * k;
  for (const op of ops) {
    switch (op.op) {
      case "circle":
        ctx.fillStyle = css(op.fill);
        ctx.beginPath();
        ctx.arc(X(op.x), X(op.y), op.r * k, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "rect":
        ctx.fillStyle = css(op.fill);
        ctx.fillRect(X(op.x), X(op.y), op.w * k, op.h * k);
        break;
      case "poly":
        ctx.fillStyle = css(op.fill);
        ctx.beginPath();
        op.pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), X(y)) : ctx.lineTo(X(x), X(y))));
        ctx.closePath();
        ctx.fill();
        break;
      case "line":
        ctx.strokeStyle = css(op.color);
        ctx.lineWidth = Math.max(1, op.width * k);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(X(op.x1), X(op.y1));
        ctx.lineTo(X(op.x2), X(op.y2));
        ctx.stroke();
        break;
      case "path": {
        const plano = flattenPath(op.d);
        if (!plano.ok) break;
        ctx.fillStyle = css(op.fill, op.opacity ?? 1);
        for (const pts of plano.polys) {
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), X(y)) : ctx.lineTo(X(x), X(y))));
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
    }
  }
}

/**
 * Lienzo de `lado` × `lado` px con la receta pintada a esa resolución, alfa binario (umbral 50 %) y contorno
 * oscuro alrededor de lo opaco. `lado` pequeño (24–40) da el aspecto de pixel art al escalar.
 */
export function rasterizar(entry: ArtEntry, lado: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = lado;
  c.height = lado;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  pintar(ctx, entry.ops, lado);
  let img: ImageData;
  try {
    img = ctx.getImageData(0, 0, lado, lado);
  } catch {
    return c; // sin lectura de píxeles (entornos de prueba): se queda suavizado
  }
  const d = img.data;
  const opaco = new Uint8Array(lado * lado);
  for (let i = 0; i < lado * lado; i++) {
    const a = d[i * 4 + 3] ?? 0;
    opaco[i] = a >= 128 ? 1 : 0;
    d[i * 4 + 3] = a >= 128 ? 255 : 0;
  }
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const i = y * lado + x;
      if (opaco[i]) continue;
      const vecino =
        (x > 0 && opaco[i - 1]) ||
        (x < lado - 1 && opaco[i + 1]) ||
        (y > 0 && opaco[i - lado]) ||
        (y < lado - 1 && opaco[i + lado]);
      if (!vecino) continue;
      d[i * 4] = CONTORNO[0];
      d[i * 4 + 1] = CONTORNO[1];
      d[i * 4 + 2] = CONTORNO[2];
      d[i * 4 + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

const cache = new Map<string, HTMLCanvasElement | null>();

/** `rasterizar` con caché por sprite y resolución (las recetas no cambian en ejecución). */
export function rasterizado(entry: ArtEntry, lado: number): HTMLCanvasElement | null {
  const k = `${entry.id}@${lado}`;
  if (!cache.has(k)) cache.set(k, rasterizar(entry, lado));
  return cache.get(k) ?? null;
}

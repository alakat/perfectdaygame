/**
 * EXPERIMENTO (rama perfectday/exp-tablero-isometrico, sin decisión registrada): arte procedural del
 * tablero en vista isométrica, solo con `?vista=iso` (DEC-020: la proyección es solo presentación).
 * Diorama en «cartucho isométrico»: meseta jugable y árboles y rocas con altura que se ordenan por profundidad
 * con las fichas. EXP-CARTUCHO (DEC-086): sin alrededores; el bloque flota y sus bordes delanteros caen en un
 * cortado infinito hacia la oscuridad. Todo con primitivas de Graphics, sin imágenes (DEC-039).
 */
import * as Phaser from "phaser";
import type { MatchState } from "@perfectday/rules-core";
import type { Point, Projection } from "./projection";

type G = Phaser.GameObjects.Graphics;

/** Pseudoaleatorio estable por casilla (no toca el RNG de partida). */
export const ruido = (x: number, y: number, k: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** Aclara (f > 0) u oscurece (f < 0) un color 0xRRGGBB. */
export function tono(c: number, f: number): number {
  const ch = (s: number) => {
    const v = (c >> s) & 0xff;
    const w = f >= 0 ? v + (255 - v) * f : v * (1 + f);
    return Math.max(0, Math.min(255, Math.round(w))) << s;
  };
  return ch(16) | ch(8) | ch(0);
}

const v2 = (pts: readonly Point[]) => pts.map((p) => new Phaser.Math.Vector2(p.x, p.y));

/** Semiejes del rombo (px): `hw` medio ancho, `hh` medio alto. */
export function semiejes(proj: Projection): { hw: number; hh: number } {
  const [n, e, s] = proj.cellPolygon([0, 0]) as [Point, Point, Point];
  return { hw: e.x - n.x, hh: (s.y - n.y) / 2 };
}

/** Paleta de la cara de arriba por terreno (16 bits: pocos tonos, contraste por bandas). */
const SUELO: Record<string, number> = {
  "terrain.grass": 0x6fae3e,
  "terrain.tree": 0x5e9b36,
  "terrain.rock": 0x9c9481,
};
const TIERRA = 0x8a5a34;

/** Textura de la cara de arriba de una casilla: mechones, guijarros y bisel de bloque. */
function caraSuperior(g: G, poly: readonly Point[], c: Point, tid: string, x: number, y: number) {
  const base = SUELO[tid] ?? 0x8a8a8a;
  const hw = (poly[1] as Point).x - c.x;
  const hh = c.y - (poly[0] as Point).y;
  g.fillStyle((x + y) % 2 === 0 ? base : tono(base, -0.06), 1);
  g.fillPoints(v2(poly), true);
  // Pixeles de detalle dentro del rombo (|dx|/hw + |dy|/hh < 0,8).
  const n = tid === "terrain.rock" ? 7 : 9;
  for (let k = 0; k < n; k++) {
    const dx = (ruido(x, y, k) - 0.5) * 2;
    const dy = (ruido(x, y, k + 11) - 0.5) * 2;
    if (Math.abs(dx) + Math.abs(dy) > 0.8) continue;
    const px = Math.round(c.x + dx * hw);
    const py = Math.round(c.y + dy * hh);
    if (tid === "terrain.rock") {
      g.fillStyle(tono(base, ruido(x, y, k + 3) > 0.5 ? 0.25 : -0.25), 1);
      g.fillRect(px, py, 3, 2);
    } else {
      const claro = ruido(x, y, k + 5) > 0.45;
      g.fillStyle(tono(base, claro ? 0.22 : -0.22), 1);
      g.fillRect(px, py, 2, 3);
      if (claro && ruido(x, y, k + 9) > 0.86) {
        // Alguna flor suelta.
        g.fillStyle(ruido(x, y, k + 2) > 0.5 ? 0xf2e36b : 0xf0a3c8, 1);
        g.fillRect(px + 3, py - 1, 2, 2);
      }
    }
  }
  // Bisel: luz arriba-izquierda, sombra abajo-derecha (cada casilla se lee como un bloque).
  const [n0, e, s, w] = poly as [Point, Point, Point, Point];
  g.lineStyle(2, tono(base, 0.28), 0.9);
  g.lineBetween(w.x + 1, w.y, n0.x, n0.y + 1);
  g.lineBetween(n0.x, n0.y + 1, e.x - 1, e.y);
  g.lineStyle(2, tono(base, -0.32), 0.9);
  g.lineBetween(e.x - 1, e.y, s.x, s.y - 1);
  g.lineBetween(s.x, s.y - 1, w.x + 1, w.y);
}

/** Árbol con altura, dibujado con el pie en (0, 0) (centro de la casilla). */
export function arbol(g: G, hw: number, k: number, apagado = 0) {
  const t = (c: number) => tono(c, apagado);
  const H = hw * (1.15 + ruido(k, 1, 1) * 0.25);
  const R = hw * 0.46;
  g.fillStyle(0x000000, 0.28);
  g.fillEllipse(0, 0, hw * 1.0, hw * 0.46);
  const tw = Math.max(4, hw * 0.13);
  g.fillStyle(t(0x6b4a2b), 1);
  g.fillRect(-tw / 2, -H * 0.42, tw, H * 0.42);
  g.fillStyle(t(0x4e351e), 1);
  g.fillRect(0, -H * 0.42, tw / 2, H * 0.42);
  const cy = -H + R;
  g.fillStyle(t(0x23521f), 1);
  g.fillCircle(0, cy + R * 0.18, R);
  g.fillCircle(-R * 0.55, cy + R * 0.42, R * 0.62);
  g.fillCircle(R * 0.58, cy + R * 0.4, R * 0.6);
  g.fillStyle(t(0x2f6b2a), 1);
  g.fillCircle(-R * 0.12, cy, R * 0.82);
  g.fillStyle(t(0x3f8a36), 1);
  g.fillCircle(-R * 0.3, cy - R * 0.22, R * 0.46);
  g.fillStyle(t(0x6cb84a), 1);
  for (let i = 0; i < 4; i++)
    g.fillRect(
      Math.round(-R * 0.6 + ruido(k, i, 2) * R * 0.8),
      Math.round(cy - R * 0.55 + ruido(k, i, 3) * R * 0.7),
      3,
      3,
    );
}

/** Caja (relativa al pie) que ocupa un árbol; para el «rayos X» de las fichas tapadas. */
export const cajaArbol = (hw: number) => ({ x0: -hw * 0.55, x1: hw * 0.55, y0: -hw * 1.45, y1: 0 });

/** Rocas con altura (dos o tres bloques con cara iluminada y cara en sombra), pie en (0, 0). */
export function rocas(g: G, hw: number, k: number, apagado = 0) {
  const t = (c: number) => tono(c, apagado);
  g.fillStyle(0x000000, 0.25);
  g.fillEllipse(0, hw * 0.05, hw * 1.05, hw * 0.42);
  const pena = (cx: number, cy: number, s: number) => {
    const p = (dx: number, dy: number) => ({ x: cx + dx * s, y: cy + dy * s });
    // Cara izquierda (luz), derecha (sombra) y tapa.
    g.fillStyle(t(0x8f8a80), 1);
    g.fillPoints(v2([p(-1, 0), p(-0.55, -1.05), p(0.05, -0.95), p(0.1, 0.35), p(-0.6, 0.4)]), true);
    g.fillStyle(t(0x5f5a52), 1);
    g.fillPoints(v2([p(0.05, -0.95), p(0.9, -0.5), p(1, 0.15), p(0.1, 0.35)]), true);
    g.fillStyle(t(0xbab5ab), 1);
    g.fillPoints(v2([p(-0.55, -1.05), p(0.05, -1.25), p(0.6, -0.85), p(0.05, -0.95)]), true);
    g.fillStyle(t(0x46423c), 1);
    g.fillRect(Math.round(cx + s * 0.35), Math.round(cy - s * 0.2), 3, 2);
  };
  const s = hw * 0.36;
  pena(-hw * 0.22, -hw * 0.02, s * (0.9 + ruido(k, 2, 2) * 0.25));
  pena(hw * 0.25, hw * 0.08, s * 0.75);
  if (ruido(k, 3, 3) > 0.4) pena(-hw * 0.02, hw * 0.16, s * 0.55);
}

export const cajaRocas = (hw: number) => ({ x0: -hw * 0.6, x1: hw * 0.6, y0: -hw * 0.5, y1: 0 });

/**
 * EXP-CARTUCHO (DEC-086, regla 2): cara del cortado infinito bajo un borde delantero (a→b). La tierra cae en tiras
 * de largo irregular que se oscurecen y se desvanecen hacia el fondo; arriba, labio de hierba, estrato y piedras.
 */
function cortado(g: G, a: Point, b: Point, h: number, lado: "izq" | "der", k: number) {
  const luz = lado === "izq" ? 0 : -0.32;
  const N = 6;
  const BANDAS = 10;
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1) / N;
    const p0 = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0 };
    const p1 = { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1 };
    const largo = h * (0.55 + 0.45 * ruido(k, i, 13));
    for (let j = 0; j < BANDAS; j++) {
      const f0 = j / BANDAS;
      const f1 = (j + 1) / BANDAS;
      // Más oscuro y más transparente cuanto más abajo.
      const c = tono(TIERRA, luz - 0.12 - f0 * 0.55);
      g.fillStyle(c, Math.max(0, 1 - f0 ** 1.4));
      g.fillPoints(
        v2([
          { x: p0.x, y: p0.y + largo * f0 },
          { x: p1.x, y: p1.y + largo * f0 },
          { x: p1.x, y: p1.y + largo * f1 + 0.5 },
          { x: p0.x, y: p0.y + largo * f1 + 0.5 },
        ]),
        true,
      );
    }
    // Grietas verticales entre tiras.
    g.lineStyle(1, tono(TIERRA, luz - 0.6), 0.7);
    g.lineBetween(p0.x, p0.y + 4, p0.x, p0.y + largo * 0.55);
  }
  // Labio de hierba y estrato superior.
  const labio = Math.max(5, h * 0.06);
  g.fillStyle(tono(0x4f8a32, luz), 1);
  g.fillPoints(v2([a, b, { x: b.x, y: b.y + labio }, { x: a.x, y: a.y + labio }]), true);
  g.fillStyle(tono(0x6fae3e, luz + 0.1), 1);
  for (let i = 0; i < 5; i++) {
    const t = ruido(k, i, 21);
    g.fillRect(
      Math.round(a.x + (b.x - a.x) * t),
      Math.round(a.y + (b.y - a.y) * t + labio - 1),
      2,
      3 + Math.round(ruido(k, i, 22) * 3),
    );
  }
  g.lineStyle(2, tono(TIERRA, luz - 0.35), 0.9);
  g.lineBetween(a.x, a.y + h * 0.2, b.x, b.y + h * 0.2);
  for (let i = 0; i < 4; i++) {
    const t = ruido(k, i, 4);
    const px = a.x + (b.x - a.x) * t;
    const py = a.y + (b.y - a.y) * t + h * (0.1 + 0.3 * ruido(k, i, 6));
    g.fillStyle(tono(0x8b8579, luz - 0.1), 1);
    g.fillRect(Math.round(px), Math.round(py), 5, 3);
    g.fillStyle(tono(0xbab5ab, luz - 0.1), 1);
    g.fillRect(Math.round(px), Math.round(py), 5, 1);
  }
}

/**
 * Suelo estático del diorama. EXP-CARTUCHO (DEC-086): bloque flotante sin alrededores: la meseta jugable con su
 * textura y bisel y, bajo los dos bordes delanteros, el cortado infinito que cae hacia la oscuridad (el lienzo es
 * transparente: debajo se ve el fondo discreto de la página). Los árboles y rocas de DENTRO del mapa no van aquí:
 * son objetos aparte para ordenarse con las fichas.
 */
export function sueloIso(
  g: G,
  proj: Projection,
  map: MatchState["map"],
  // EXP-ARTE (DEC-089): lo que ya se pintó con assets no se repite en procedural (respaldo parte a parte).
  partes: { readonly cortado: boolean; readonly meseta: boolean } = { cortado: true, meseta: true },
): void {
  const R = proj.relief;
  // 1) Cortado bajo los bordes delanteros (fila de abajo-izquierda y columna de abajo-derecha).
  if (R > 0 && partes.cortado) {
    for (let x = 0; x < map.width; x++) {
      const [, , s, w] = proj.cellPolygon([x, map.height - 1]) as [Point, Point, Point, Point];
      cortado(g, w, s, R, "izq", x);
    }
    for (let y = 0; y < map.height; y++) {
      const [, e, s] = proj.cellPolygon([map.width - 1, y]) as [Point, Point, Point];
      cortado(g, s, e, R, "der", y + 50);
    }
  }
  if (!partes.meseta) return;
  // 2) Meseta jugable.
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const tid = map.terrain[y]?.[x] ?? "";
      caraSuperior(g, proj.cellPolygon([x, y]), proj.cellToWorld([x, y]), tid, x, y);
    }
  // 3) Filete claro en los bordes de atrás (el bloque se recorta contra el fondo).
  g.lineStyle(2, 0xb7e27a, 0.55);
  for (let x = 0; x < map.width; x++) {
    const [n0, e] = proj.cellPolygon([x, 0]) as [Point, Point];
    g.lineBetween(n0.x, n0.y + 1, e.x, e.y + 1);
  }
  for (let y = 0; y < map.height; y++) {
    const [n0, , , w] = proj.cellPolygon([0, y]) as [Point, Point, Point, Point];
    g.lineBetween(w.x, w.y + 1, n0.x, n0.y + 1);
  }
}

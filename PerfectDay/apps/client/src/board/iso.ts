/**
 * EXPERIMENTO (rama perfectday/exp-tablero-isometrico, sin decisión registrada): arte procedural del
 * tablero en vista isométrica, solo con `?vista=iso` (DEC-020: la proyección es solo presentación).
 * Diorama en «cartucho isométrico»: meseta jugable con canto de tierra, alrededores más bajos y oscuros
 * (fuera del mapa, no se pueden pulsar) y árboles y rocas con altura que se ordenan por profundidad con las
 * fichas. Todo con primitivas de Graphics, sin imágenes (DEC-039).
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
const mover = (pts: readonly Point[], dx: number, dy: number) =>
  pts.map((p) => ({ x: p.x + dx, y: p.y + dy }));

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

/** Cara lateral del canto del bloque (izquierda, más iluminada; derecha, en sombra). */
function canto(g: G, a: Point, b: Point, h: number, lado: "izq" | "der", k: number) {
  const luz = lado === "izq" ? 0 : -0.3;
  const cara = [a, b, { x: b.x, y: b.y + h }, { x: a.x, y: a.y + h }];
  g.fillStyle(tono(TIERRA, luz), 1);
  g.fillPoints(v2(cara), true);
  // Labio de hierba arriba.
  const labio = h * 0.2;
  g.fillStyle(tono(0x5f8f3a, luz), 1);
  g.fillPoints(v2([a, b, { x: b.x, y: b.y + labio }, { x: a.x, y: a.y + labio }]), true);
  // Estrato y piedras.
  g.lineStyle(2, tono(TIERRA, luz - 0.25), 1);
  g.lineBetween(a.x, a.y + h * 0.58, b.x, b.y + h * 0.58);
  for (let i = 0; i < 3; i++) {
    const t = ruido(k, i, 4);
    const px = a.x + (b.x - a.x) * t;
    const py = a.y + (b.y - a.y) * t + h * (0.32 + 0.5 * ruido(k, i, 6));
    g.fillStyle(tono(0x8b8579, luz), 1);
    g.fillRect(Math.round(px), Math.round(py), 4, 3);
  }
  // Junta entre bloques.
  g.lineStyle(1, tono(TIERRA, -0.55), 1);
  g.lineBetween(a.x, a.y, a.x, a.y + h);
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

/** Matojo bajo para los alrededores delanteros (no tapa fichas). */
function matojo(g: G, c: Point, hw: number, k: number) {
  g.fillStyle(0x2c4d22, 1);
  g.fillEllipse(c.x, c.y, hw * 0.5, hw * 0.22);
  g.fillStyle(0x3a6a2c, 1);
  g.fillEllipse(c.x - hw * 0.06, c.y - hw * 0.05, hw * 0.34, hw * 0.16);
  if (ruido(k, 7, 7) > 0.6) {
    g.fillStyle(0xd9c25a, 1);
    g.fillRect(Math.round(c.x + hw * 0.1), Math.round(c.y - hw * 0.08), 2, 2);
  }
}

/**
 * Suelo estático del diorama: alrededores (más bajos y apagados, con bosque detrás y matojos delante),
 * meseta jugable con su textura y bisel, y canto del bloque en los dos bordes delanteros. Los árboles y
 * rocas de DENTRO del mapa no van aquí: son objetos aparte para ordenarse con las fichas.
 */
export function sueloIso(g: G, proj: Projection, map: MatchState["map"]): void {
  const { hw: HW, hh } = semiejes(proj);
  const HH = hh * 2;
  const R = proj.relief;
  g.fillStyle(0x17241a, 1);
  g.fillRect(0, 0, proj.width, proj.height);
  const K = Math.max(map.width, map.height) + 2;
  const fuera: [number, number][] = [];
  for (let y = -K; y < map.height + K; y++)
    for (let x = -K; x < map.width + K; x++) {
      if (x >= 0 && y >= 0 && x < map.width && y < map.height) continue;
      const c = proj.cellToWorld([x, y]);
      const cy = c.y + R;
      if (c.x < -HW || c.x > proj.width + HW || cy < -HH * 4 || cy > proj.height + HH) continue;
      fuera.push([x, y]);
    }
  fuera.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  // 1) Suelo de los alrededores, un canto más abajo que la meseta.
  for (const [x, y] of fuera) {
    const poly = mover(proj.cellPolygon([x, y]), 0, R);
    const base = ruido(x, y, 1) > 0.5 ? 0x3c6a2b : 0x37622a;
    g.fillStyle(base, 1);
    g.fillPoints(v2(poly), true);
    g.lineStyle(1, 0x1f3a18, 0.5);
    g.strokePoints(v2(poly), true);
  }
  const detras = (x: number, y: number) => x < 0 || y < 0;
  // 2) Bosque de fondo (detrás de la meseta: la meseta, dibujada después, tapa su pie).
  for (const [x, y] of fuera) {
    if (!detras(x, y) || ruido(x, y, 5) < 0.42) continue;
    const c = proj.cellToWorld([x, y]);
    g.save();
    g.translateCanvas(c.x, c.y + R);
    arbol(g, HW, x * 31 + y, -0.32);
    g.restore();
  }
  // 3) Meseta jugable.
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const tid = map.terrain[y]?.[x] ?? "";
      caraSuperior(g, proj.cellPolygon([x, y]), proj.cellToWorld([x, y]), tid, x, y);
    }
  // 4) Canto en los bordes delanteros (fila de abajo-izquierda y columna de abajo-derecha).
  if (R > 0) {
    for (let x = 0; x < map.width; x++) {
      const [, , s, w] = proj.cellPolygon([x, map.height - 1]) as [Point, Point, Point, Point];
      canto(g, w, s, R, "izq", x);
    }
    for (let y = 0; y < map.height; y++) {
      const [, e, s] = proj.cellPolygon([map.width - 1, y]) as [Point, Point, Point];
      canto(g, s, e, R, "der", y + 50);
    }
  }
  // 5) Matojos bajos delante (no tapan fichas: la meseta queda por encima del suelo de fuera).
  for (const [x, y] of fuera) {
    if (detras(x, y) || ruido(x, y, 8) < 0.55) continue;
    const c = proj.cellToWorld([x, y]);
    matojo(g, { x: c.x, y: c.y + R }, HW, x * 17 + y);
  }
}

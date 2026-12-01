// EXPERIMENTO EXP-ISO (DEC-020: la isométrica es solo presentación): la proyección isométrica con aire arriba y
// canto abajo es reversible en todo el rombo (no solo en el centro), ordena la profundidad como la pantalla y
// deja la cenital intacta.
import { describe, expect, it } from "vitest";
import { cenital, isometrica, makeProjection, type Point } from "../src/board/projection";

const D = { cols: 12, rows: 9 };
const celdas = () => {
  const out: [number, number][] = [];
  for (let y = 0; y < D.rows; y++) for (let x = 0; x < D.cols; x++) out.push([x, y]);
  return out;
};
const iso = makeProjection("isometrica", D, 72);

describe("EXP-ISO proyección isométrica", () => {
  it("ida y vuelta casilla ↔ pantalla en el centro y en todo el interior del rombo", () => {
    for (const p of [iso, isometrica(D, 90), isometrica(D, 100, { top: 37, relief: 13 })])
      for (const c of celdas()) {
        const ctr = p.cellToWorld(c);
        expect(p.worldToCell(ctr)).toEqual(c);
        const poly = p.cellPolygon(c);
        // Puntos al 90 % del camino del centro a cada vértice y a cada punto medio de lado.
        const lados = poly.map((a, i) => {
          const b = poly[(i + 1) % poly.length] as Point;
          return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        });
        for (const q of [...poly, ...lados]) {
          const w = { x: ctr.x + (q.x - ctr.x) * 0.9, y: ctr.y + (q.y - ctr.y) * 0.9 };
          expect(p.worldToCell(w)).toEqual(c);
        }
      }
  });

  it("fuera del rombo del mapa no hay casilla (esquinas del lienzo, aire de arriba y canto)", () => {
    expect(iso.worldToCell({ x: 2, y: 2 })).toBeNull();
    expect(iso.worldToCell({ x: iso.width - 2, y: iso.height - 2 })).toBeNull();
    expect(iso.worldToCell({ x: iso.width / 2, y: 1 })).toBeNull();
    // Justo debajo del vértice inferior (sobre el canto del bloque).
    const ult = iso.cellPolygon([D.cols - 1, D.rows - 1])[2] as Point;
    expect(iso.worldToCell({ x: ult.x, y: ult.y + iso.relief / 2 })).toBeNull();
  });

  it("todo el mapa cabe en el lienzo y deja el aire de arriba y el canto de abajo", () => {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of celdas())
      for (const q of iso.cellPolygon(c)) {
        expect(q.x).toBeGreaterThanOrEqual(-1e-9);
        expect(q.x).toBeLessThanOrEqual(iso.width + 1e-9);
        minY = Math.min(minY, q.y);
        maxY = Math.max(maxY, q.y);
      }
    expect(iso.relief).toBeGreaterThan(0);
    expect(minY).toBeGreaterThan(20); // aire para árboles y figuras de la fila del fondo
    expect(iso.height - maxY).toBeCloseTo(iso.relief, 6);
  });

  it("profundidad: lo que está más abajo en pantalla se dibuja después; a igual altura no se solapan", () => {
    const cs = celdas();
    const [, este, , oeste] = iso.cellPolygon([0, 0]) as [Point, Point, Point, Point];
    const ancho = este.x - oeste.x;
    for (const a of cs)
      for (const b of cs) {
        const ya = iso.cellToWorld(a).y;
        const yb = iso.cellToWorld(b).y;
        if (yb > ya + 1e-9) expect(iso.depth(b)).toBeGreaterThan(iso.depth(a));
        if (a !== b) expect(iso.depth(b)).not.toBe(iso.depth(a));
        if (Math.abs(yb - ya) < 1e-9 && a !== b)
          // Misma fila de pantalla: separadas al menos un rombo entero en horizontal.
          expect(Math.abs(iso.cellToWorld(a).x - iso.cellToWorld(b).x)).toBeGreaterThanOrEqual(
            ancho - 1e-9,
          );
      }
  });

  it("la cenital no cambia: misma geometría que antes y sin canto", () => {
    const c = makeProjection("cenital", D, 72);
    const ref = cenital(D, 72);
    expect(c.relief).toBe(0);
    expect([c.width, c.height, c.unit]).toEqual([ref.width, ref.height, 72]);
    for (const k of celdas()) {
      expect(c.cellToWorld(k)).toEqual(ref.cellToWorld(k));
      expect(c.cellPolygon(k)).toEqual(ref.cellPolygon(k));
      expect(c.depth(k)).toBe(k[1] * D.cols + k[0]);
    }
  });
});

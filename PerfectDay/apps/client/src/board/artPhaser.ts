/** Pinta una receta de la biblioteca de sprites procedural en un Graphics de Phaser (DEC-039). */
import * as Phaser from "phaser";
import type { DrawOp } from "../art/library";
import { flattenPath } from "../art/path";

/** Dibuja `ops` (caja [-1, 1]²) centrados en (cx, cy) con radio `r` en píxeles. */
export function drawArt(
  g: Phaser.GameObjects.Graphics,
  ops: readonly DrawOp[],
  cx: number,
  cy: number,
  r: number,
): void {
  for (const op of ops) {
    switch (op.op) {
      case "circle":
        g.fillStyle(op.fill, 1);
        g.fillCircle(cx + op.x * r, cy + op.y * r, op.r * r);
        break;
      case "rect":
        g.fillStyle(op.fill, 1);
        g.fillRect(cx + op.x * r, cy + op.y * r, op.w * r, op.h * r);
        break;
      case "poly":
        g.fillStyle(op.fill, 1);
        g.fillPoints(
          op.pts.map(([x, y]) => new Phaser.Math.Vector2(cx + x * r, cy + y * r)),
          true,
        );
        break;
      case "line":
        g.lineStyle(Math.max(1, op.width * r), op.color, 1);
        g.lineBetween(cx + op.x1 * r, cy + op.y1 * r, cx + op.x2 * r, cy + op.y2 * r);
        break;
      case "path": {
        // DEC-076: el trazado se aproxima a polígonos (curvas en 8 segmentos), uno por subtrazado.
        const plano = flattenPath(op.d);
        if (!plano.ok) break;
        g.fillStyle(op.fill, op.opacity ?? 1);
        for (const pts of plano.polys)
          g.fillPoints(
            pts.map(([x, y]) => new Phaser.Math.Vector2(cx + x * r, cy + y * r)),
            true,
          );
        break;
      }
    }
  }
}

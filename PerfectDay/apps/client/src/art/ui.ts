/**
 * Iconos de interfaz de la biblioteca procedural (DEC-075, DEC-076; ESP-011 §3.3 y §4): entradas de
 * tipo `ui` con id `ui.<grupo>.<nombre>`. Formas macizas de un solo color diseñadas sobre una rejilla
 * de 24 × 24 y escritas en la caja [-1, 1]² de la biblioteca; quien pinta usa un color único
 * (`currentColor` en SVG) e ignora el `fill`. Una segunda capa al 22 % de opacidad da volumen.
 * Nombres: los de la tabla única de ayuda (`game/ayuda.ts`).
 */
import { AYUDA } from "../game/ayuda";
import type { ArtEntry, DrawOp } from "./library";

/** Color de referencia (texto principal) para quien no aplique un color propio. */
const C = 0xefe9d9;
/** Opacidad de la capa de volumen (BRIEF-V2-A, regla cerrada 4). */
const VOL = 0.22;

type Pt = readonly [number, number];

const path = (d: string, opacity?: number): DrawOp =>
  opacity === undefined ? { op: "path", d, fill: C } : { op: "path", d, fill: C, opacity };
const poly = (...pts: Pt[]): DrawOp => ({ op: "poly", pts, fill: C });
const circle = (x: number, y: number, r: number): DrawOp => ({ op: "circle", x, y, r, fill: C });
const rect = (x: number, y: number, w: number, h: number): DrawOp => ({
  op: "rect",
  x,
  y,
  w,
  h,
  fill: C,
});
const line = (x1: number, y1: number, x2: number, y2: number, width: number): DrawOp => ({
  op: "line",
  x1,
  y1,
  x2,
  y2,
  width,
  color: C,
});

const r2 = (n: number) => Math.round(n * 1000) / 1000;
const pt = (x: number, y: number): Pt => [r2(x), r2(y)];

/** Rectángulo como polígono (para poder girarlo). */
const box = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Gira, escala y traslada formas (los trazados `path` no se transforman: no los uses aquí). */
function xf(
  ops: readonly DrawOp[],
  { rot = 0, s = 1, dx = 0, dy = 0 }: { rot?: number; s?: number; dx?: number; dy?: number },
): DrawOp[] {
  const a = (rot * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const p = (x: number, y: number): Pt =>
    pt((x * cos - y * sin) * s + dx, (x * sin + y * cos) * s + dy);
  return ops.map((op): DrawOp => {
    switch (op.op) {
      case "circle": {
        const [x, y] = p(op.x, op.y);
        return { ...op, x, y, r: r2(op.r * s) };
      }
      case "rect":
        return {
          op: "poly",
          pts: box(op.x, op.y, op.w, op.h).map(([x, y]) => p(x, y)),
          fill: op.fill,
        };
      case "poly":
        return { ...op, pts: op.pts.map(([x, y]) => p(x, y)) };
      case "line": {
        const [x1, y1] = p(op.x1, op.y1);
        const [x2, y2] = p(op.x2, op.y2);
        return { ...op, x1, y1, x2, y2, width: r2(op.width * s) };
      }
      case "path":
        return op;
    }
  });
}

/** Arco como lista de puntos (ángulos en grados, 0 = derecha, sentido horario con y hacia abajo). */
function arc(cx: number, cy: number, r: number, a0: number, a1: number, n = 16): Pt[] {
  const out: Pt[] = [];
  for (let k = 0; k <= n; k++) {
    const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
    out.push(pt(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return out;
}

/** Corona circular (o sector de ella) como un solo polígono, sin agujeros. */
const ring = (cx: number, cy: number, ro: number, ri: number, a0 = 0, a1 = 359.9): DrawOp =>
  poly(...arc(cx, cy, ro, a0, a1, 32), ...arc(cx, cy, ri, a1, a0, 32));

/** Contorno de un polígono convexo (cerrado con un puente), grosor `w` hacia dentro. */
function outline(pts: readonly Pt[], w: number): DrawOp {
  const cx = pts.reduce((s, [x]) => s + x, 0) / pts.length;
  const cy = pts.reduce((s, [, y]) => s + y, 0) / pts.length;
  const inner = pts.map(([x, y]): Pt => {
    const d = Math.hypot(x - cx, y - cy);
    const k = (d - w) / d;
    return pt(cx + (x - cx) * k, cy + (y - cy) * k);
  });
  const first = pts[0] ?? [0, 0];
  const firstIn = inner[0] ?? [0, 0];
  return poly(...pts, first, firstIn, ...[...inner].reverse());
}

/** Estrella de `n` puntas con radios exterior e interior. */
function star(n: number, ro: number, ri: number, cx = 0, cy = 0, a0 = -90): Pt[] {
  const out: Pt[] = [];
  for (let k = 0; k < n * 2; k++) {
    const r = k % 2 === 0 ? ro : ri;
    const a = ((a0 + (k * 180) / n) * Math.PI) / 180;
    out.push(pt(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  return out;
}

/** Círculo como trazado con dos cúbicas por semicírculo; `rev` invierte el sentido (agujero). */
function circlePath(cx: number, cy: number, r: number, rev = false): string {
  const k = 0.5523 * r;
  const f = (n: number) => String(r2(n));
  if (!rev)
    return (
      `M${f(cx)} ${f(cy - r)} C${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} ` +
      `C${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} ` +
      `C${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} ` +
      `C${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} Z`
    );
  return (
    `M${f(cx)} ${f(cy - r)} C${f(cx - k)} ${f(cy - r)} ${f(cx - r)} ${f(cy - k)} ${f(cx - r)} ${f(cy)} ` +
    `C${f(cx - r)} ${f(cy + k)} ${f(cx - k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} ` +
    `C${f(cx + k)} ${f(cy + r)} ${f(cx + r)} ${f(cy + k)} ${f(cx + r)} ${f(cy)} ` +
    `C${f(cx + r)} ${f(cy - k)} ${f(cx + k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} Z`
  );
}

// ---------------------------------------------------------------------------------------------
// Formas reutilizadas

const HEART =
  "M0 0.85 C-0.3 0.62 -0.92 0.2 -0.92 -0.3 C-0.92 -0.72 -0.42 -0.92 0 -0.5 " +
  "C0.42 -0.92 0.92 -0.72 0.92 -0.3 C0.92 0.2 0.3 0.62 0 0.85 Z";

/** Espada vertical con la punta arriba (largo total ~1,8). */
const SWORD: DrawOp[] = [
  poly([0, -0.95], [0.11, -0.78], [0.11, 0.3], [-0.11, 0.3], [-0.11, -0.78]),
  rect(-0.38, 0.3, 0.76, 0.12),
  rect(-0.07, 0.42, 0.14, 0.34),
  circle(0, 0.84, 0.1),
];

/** Daga: hoja corta y ancha. */
const DAGGER: DrawOp[] = [
  poly([0, -0.8], [0.16, -0.5], [0.13, 0.15], [-0.13, 0.15], [-0.16, -0.5]),
  rect(-0.34, 0.15, 0.68, 0.12),
  rect(-0.07, 0.27, 0.14, 0.38),
  circle(0, 0.72, 0.1),
];

/** Bota vista de lado, puntera a la derecha. */
const BOOT: DrawOp[] = [
  poly(
    [-0.5, -0.85],
    [0.12, -0.85],
    [0.12, 0.15],
    [0.7, 0.32],
    [0.88, 0.55],
    [0.88, 0.7],
    [-0.5, 0.7],
  ),
  rect(-0.55, 0.74, 1.45, 0.16),
  rect(-0.6, -0.9, 0.78, 0.14),
];

/** Figura (cabeza y hombros) centrada en `x`, con escala `s`. */
const person = (x: number, y: number, s: number): DrawOp[] => [
  circle(x, y - 0.42 * s, 0.26 * s),
  path(
    `M${r2(x - 0.45 * s)} ${r2(y + 0.55 * s)} L${r2(x - 0.45 * s)} ${r2(y + 0.18 * s)} ` +
      `Q${r2(x - 0.45 * s)} ${r2(y - 0.1 * s)} ${r2(x)} ${r2(y - 0.1 * s)} ` +
      `Q${r2(x + 0.45 * s)} ${r2(y - 0.1 * s)} ${r2(x + 0.45 * s)} ${r2(y + 0.18 * s)} ` +
      `L${r2(x + 0.45 * s)} ${r2(y + 0.55 * s)} Z`,
  ),
];

const exclamation = (cy: number, h: number): DrawOp[] => [
  poly([-0.09, cy - h / 2], [0.09, cy - h / 2], [0.06, cy + h / 4], [-0.06, cy + h / 4]),
  circle(0, cy + h / 2 - 0.06, 0.08),
];

const plus = (w: number, l: number): DrawOp[] => [
  rect(-w / 2, -l / 2, w, l),
  rect(-l / 2, -w / 2, l, w),
];

/** Medio sol sobre el horizonte; `dy` desplaza el conjunto. */
const halfSun = (dy: number): DrawOp[] => [
  path(
    `M-0.55 ${r2(0.5 + dy)} C-0.55 ${r2(-0.22 + dy)} 0.55 ${r2(-0.22 + dy)} 0.55 ${r2(0.5 + dy)} Z`,
  ),
  rect(-0.95, 0.58 + dy, 1.9, 0.14),
];

// ---------------------------------------------------------------------------------------------
// Recetas por id (ESP-011 §4 y BRIEF-V2-A, regla cerrada 3)

const RECETAS: Readonly<Record<string, readonly DrawOp[]>> = {
  // Atributos
  "ui.attr.atq": xf(SWORD, { rot: 45, s: 1.2 }),
  "ui.attr.def": [
    path("M0 -0.95 L0.8 -0.68 L0.8 -0.02 Q0.8 0.6 0 0.95 Q-0.8 0.6 -0.8 -0.02 L-0.8 -0.68 Z", VOL),
    path(
      "M0 -0.72 L0.58 -0.52 L0.58 -0.02 Q0.58 0.44 0 0.72 Q-0.58 0.44 -0.58 -0.02 L-0.58 -0.52 Z",
    ),
  ],
  "ui.attr.fue": xf([rect(-0.08, -0.25, 0.16, 1.15), rect(-0.55, -0.8, 1.1, 0.55)], { rot: 35 }),
  "ui.attr.res": [
    path(
      "M-0.72 -0.7 L-0.3 -0.88 Q0 -0.55 0.3 -0.88 L0.72 -0.7 L0.6 0.1 Q0.55 0.72 0 0.92 " +
        "Q-0.55 0.72 -0.6 0.1 Z",
    ),
    rect(-0.04, -0.5, 0.08, 1.2),
  ],
  "ui.attr.ini": [
    poly(
      [0.28, -0.95],
      [-0.52, 0.12],
      [-0.02, 0.12],
      [-0.25, 0.95],
      [0.56, -0.2],
      [0.07, -0.2],
      [0.36, -0.95],
    ),
  ],
  "ui.attr.vit": [path(HEART, VOL), ...plus(0.24, 0.9).map((o) => xf([o], { dy: 0.02 })[0] ?? o)],
  "ui.attr.am": [
    path(
      "M0 -0.95 Q0.12 -0.12 0.95 0 Q0.12 0.12 0 0.95 Q-0.12 0.12 -0.95 0 Q-0.12 -0.12 0 -0.95 Z",
    ),
  ],
  "ui.attr.mov": BOOT,

  // Unidad y recursos
  "ui.recurso.pv": [path(HEART)],
  "ui.recurso.pm": [
    path(
      "M0 -0.95 Q0.72 -0.05 0.7 0.3 Q0.66 0.92 0 0.92 Q-0.66 0.92 -0.7 0.3 Q-0.72 -0.05 0 -0.95 Z",
    ),
  ],
  "ui.recurso.exp": [
    poly([-0.8, -0.1], [0, -0.82], [0.8, -0.1], [0.8, 0.2], [0, -0.5], [-0.8, 0.2]),
    poly([-0.8, 0.5], [0, -0.22], [0.8, 0.5], [0.8, 0.8], [0, 0.1], [-0.8, 0.8]),
  ],
  "ui.recurso.rango": [poly(...star(5, 0.95, 0.4, 0, 0.06))],
  "ui.recurso.prov": [
    path(
      "M-0.3 -0.88 L0.3 -0.88 L0.16 -0.56 Q0.86 -0.2 0.8 0.45 Q0.75 0.92 0 0.92 " +
        "Q-0.75 0.92 -0.8 0.45 Q-0.86 -0.2 -0.16 -0.56 Z",
    ),
    rect(-0.34, -0.62, 0.68, 0.12),
  ],
  "ui.recurso.plaza": [
    rect(-0.66, -0.95, 0.13, 1.9),
    poly([-0.53, -0.88], [0.78, -0.88], [0.78, 0.25], [0.12, -0.02], [-0.53, 0.25]),
  ],
  "ui.recurso.compania": [...person(-0.45, 0.25, 0.85), ...person(0.45, 0.25, 0.85)],
  "ui.recurso.herida": [
    path(
      "M-0.08 -0.5 C-0.5 -0.92 -1 -0.72 -1 -0.3 C-1 0.2 -0.38 0.62 -0.08 0.85 " +
        "L-0.03 0.35 L-0.2 0.05 L0 -0.2 Z",
    ),
    path(
      "M0.08 -0.5 C0.5 -0.92 1 -0.72 1 -0.3 C1 0.2 0.38 0.62 0.08 0.85 " +
        "L0.13 0.35 L-0.04 0.05 L0.16 -0.2 Z",
    ),
  ],
  "ui.recurso.cicatriz": [
    line(-0.75, 0.6, 0.75, -0.6, 0.18),
    line(-0.5, 0.05, -0.2, 0.43, 0.1),
    line(-0.15, -0.23, 0.15, 0.15, 0.1),
    line(0.2, -0.51, 0.5, -0.13, 0.1),
  ],
  "ui.recurso.afliccion": [
    ...xf([rect(-0.95, -0.22, 1.9, 0.44)], { rot: 45 }),
    ...xf([rect(-0.95, -0.22, 1.9, 0.44)], { rot: -45 }),
    circle(0, 0, 0.3),
  ],
  "ui.recurso.muerte": [
    path("M-0.6 0.72 L-0.6 -0.3 Q-0.6 -0.92 0 -0.92 Q0.6 -0.92 0.6 -0.3 L0.6 0.72 Z"),
    rect(-0.88, 0.72, 1.76, 0.2),
  ],

  // Tiempo y luz
  "ui.tiempo.alba": [
    ...halfSun(0.1),
    poly([0, -0.95], [0.32, -0.6], [-0.32, -0.6]),
    rect(-0.08, -0.62, 0.16, 0.3),
  ],
  "ui.tiempo.dia": [
    circle(0, 0, 0.42),
    ...Array.from(
      { length: 8 },
      (_, k) =>
        xf([poly([-0.1, -0.62], [0.1, -0.62], [0, -0.95])], { rot: k * 45 })[0] ?? circle(0, 0, 0),
    ),
  ],
  "ui.tiempo.ocaso": [
    ...halfSun(0.1),
    rect(-0.08, -0.95, 0.16, 0.3),
    poly([-0.32, -0.68], [0.32, -0.68], [0, -0.33]),
  ],
  "ui.tiempo.noche": [
    path(
      "M0.15 -0.88 C-0.6 -0.78 -0.82 0.25 -0.25 0.72 C0.15 1 0.66 0.78 0.85 0.4 " +
        "C0.25 0.58 -0.3 0.2 -0.25 -0.3 C-0.2 -0.6 -0.05 -0.78 0.15 -0.88 Z",
    ),
    poly(...star(4, 0.3, 0.09, 0.52, -0.48)),
  ],
  "ui.tiempo.neutra": [
    circle(0, 0, 0.88),
    path("M0 -0.72 C-0.4 -0.72 -0.72 -0.4 -0.72 0 C-0.72 0.4 -0.4 0.72 0 0.72 Z"),
  ].map((o, k) => (k === 0 ? path(circlePath(0, 0, 0.88), VOL) : o)),
  "ui.tiempo.tramo": [
    rect(-0.9, -0.28, 0.52, 0.56),
    rect(-0.26, -0.28, 0.52, 0.56),
    path("M0.38 -0.28 L0.9 -0.28 L0.9 0.28 L0.38 0.28 Z", VOL),
  ],
  // DEC-137: sin «ui.tiempo.plazo» ni «ui.tiempo.vigilia» (sus PNG siguen en el atlas, sin uso).
  "ui.tiempo.descanso": [
    path(
      "M0 -0.95 C0.45 -0.5 0.62 -0.2 0.45 0.15 C0.35 0.42 -0.35 0.42 -0.45 0.15 " +
        "C-0.62 -0.2 -0.2 -0.42 0 -0.95 Z",
    ),
    ...xf([rect(-0.75, -0.1, 1.5, 0.2)], { rot: 15, dy: 0.66 }),
    ...xf([rect(-0.75, -0.1, 1.5, 0.2)], { rot: -15, dy: 0.66 }),
  ],
  "ui.tiempo.ut": [
    rect(-0.7, -0.94, 1.4, 0.16),
    rect(-0.7, 0.78, 1.4, 0.16),
    path("M-0.55 -0.78 L0.55 -0.78 L0.06 0 L0.55 0.78 L-0.55 0.78 L-0.06 0 Z", VOL),
    poly([-0.3, -0.55], [0.3, -0.55], [0, -0.15]),
    poly([0, 0.35], [0.45, 0.78], [-0.45, 0.78]),
  ],
  "ui.tiempo.carga": [
    ring(0, 0.05, 0.82, 0.54, -60, 210),
    poly([0.15, -0.95], [0.72, -0.62], [0.2, -0.3]),
  ],
  "ui.tiempo.impacto": [poly(...star(8, 0.95, 0.42)), circle(0, 0, 0.2)],

  // Combate
  "ui.combate.mov": [
    ...BOOT.map((o) => xf([o], { s: 0.85, dx: 0.12 })[0] ?? o),
    path("M-0.98 -0.3 L-0.6 -0.3 L-0.6 -0.16 L-0.98 -0.16 Z", VOL),
    path("M-0.98 0.08 L-0.62 0.08 L-0.62 0.22 L-0.98 0.22 Z", VOL),
  ],
  "ui.combate.alcance": [
    ring(0, 0, 0.66, 0.5),
    rect(-0.07, -0.98, 0.14, 0.42),
    rect(-0.07, 0.56, 0.14, 0.42),
    rect(-0.98, -0.07, 0.42, 0.14),
    rect(0.56, -0.07, 0.42, 0.14),
    circle(0, 0, 0.13),
  ],
  "ui.combate.espada": SWORD,
  "ui.combate.lanza": xf(
    [
      rect(-0.06, -0.55, 0.12, 1.55),
      poly([0, -1.2], [0.2, -0.75], [0.08, -0.55], [-0.08, -0.55], [-0.2, -0.75]),
      rect(-0.18, -0.58, 0.36, 0.08),
    ],
    { rot: 45, s: 0.88 },
  ),
  "ui.combate.arco": [
    poly(...arc(-0.25, 0, 0.9, -70, 70, 20), ...arc(-0.25, 0, 0.72, 70, -70, 20)),
    line(0.06, -0.84, 0.06, 0.84, 0.05),
    line(-0.75, 0, 0.7, 0, 0.09),
    poly([0.95, 0], [0.62, -0.17], [0.62, 0.17]),
    poly([-0.75, 0], [-0.92, -0.15], [-0.62, -0.15], [-0.55, 0], [-0.62, 0.15], [-0.92, 0.15]),
  ],
  "ui.combate.hacha": xf(
    [
      rect(-0.07, -0.85, 0.14, 1.8),
      poly(
        ...arc(-0.05, -0.45, 0.62, -80, 80, 12).map(([x, y]): Pt => [x + 0.05, y]),
        [0.07, -0.15],
        [0.07, -0.75],
      ),
    ],
    { rot: 30 },
  ),
  "ui.combate.daga": xf(DAGGER, { rot: -45, s: 1.25 }),
  "ui.combate.hechizo": [
    ...xf([rect(-0.07, -0.3, 0.14, 1.3)], { rot: 25, dx: -0.12, dy: 0.05 }),
    path(circlePath(0.18, -0.55, 0.42), VOL),
    circle(0.18, -0.55, 0.26),
  ],
  "ui.combate.apoyo": [path(circlePath(0, 0, 0.95), VOL), ring(0, 0, 0.7, 0.52), circle(0, 0, 0.3)],
  "ui.combate.peligro": [
    outline(
      [
        [0, -0.95],
        [0.95, 0],
        [0, 0.95],
        [-0.95, 0],
      ],
      0.16,
    ),
    ...exclamation(0, 0.9),
  ],
  "ui.combate.esperar": [rect(-0.55, -0.75, 0.38, 1.5), rect(0.17, -0.75, 0.38, 1.5)],
  "ui.combate.cargar": [
    poly([-0.9, -0.75], [-0.45, -0.75], [0.1, 0], [-0.45, 0.75], [-0.9, 0.75], [-0.35, 0]),
    poly([-0.1, -0.75], [0.35, -0.75], [0.9, 0], [0.35, 0.75], [-0.1, 0.75], [0.45, 0]),
  ],
  "ui.combate.terminar": [
    poly([-0.9, 0.0], [-0.6, -0.3], [-0.25, 0.05], [0.6, -0.8], [0.9, -0.5], [-0.25, 0.65]),
  ],

  // La senda
  "ui.senda.batalla": [...xf(SWORD, { rot: 45, s: 1.15 }), ...xf(SWORD, { rot: -45, s: 1.15 })],
  "ui.senda.elite": [
    path(
      "M-0.62 0.65 L-0.62 0 Q-0.62 -0.6 0 -0.6 Q0.62 -0.6 0.62 0 L0.62 0.65 L0.2 0.65 L0.2 0.15 L-0.2 0.15 L-0.2 0.65 Z",
    ),
    path("M-0.55 -0.25 Q-1 -0.45 -0.85 -0.98 Q-0.75 -0.6 -0.35 -0.52 Z"),
    path("M0.55 -0.25 Q1 -0.45 0.85 -0.98 Q0.75 -0.6 0.35 -0.52 Z"),
    rect(-0.75, 0.68, 1.5, 0.18),
  ],
  "ui.senda.jefe": [
    poly(
      [-0.85, 0.45],
      [-0.95, -0.6],
      [-0.45, -0.12],
      [0, -0.85],
      [0.45, -0.12],
      [0.95, -0.6],
      [0.85, 0.45],
    ),
    rect(-0.85, 0.55, 1.7, 0.25),
  ],
  "ui.senda.campamento": [
    poly([-0.95, 0.8], [0, -0.85], [0, 0.2], [-0.25, 0.8]),
    poly([0.95, 0.8], [0, -0.85], [0, 0.2], [0.25, 0.8]),
    line(-0.25, -0.95, 0.05, -0.75, 0.08),
    line(0.25, -0.95, -0.05, -0.75, 0.08),
  ],
  "ui.senda.mercado": [
    poly(
      [-0.95, -0.4],
      [-0.75, -0.9],
      [0.75, -0.9],
      [0.95, -0.4],
      [0.63, -0.25],
      [0.32, -0.4],
      [0, -0.25],
      [-0.32, -0.4],
      [-0.63, -0.25],
    ),
    rect(-0.85, -0.3, 0.14, 0.9),
    rect(0.71, -0.3, 0.14, 0.9),
    rect(-0.95, 0.3, 1.9, 0.6),
    path("M-0.45 0.1 L-0.1 0.1 L-0.1 0.3 L-0.45 0.3 Z", VOL),
    path("M0.1 0.0 L0.45 0.0 L0.45 0.3 L0.1 0.3 Z", VOL),
  ],
  "ui.senda.encrucijada": [
    rect(-0.08, -0.95, 0.16, 1.9),
    poly([-0.9, -0.55], [-0.6, -0.82], [0.55, -0.82], [0.55, -0.28], [-0.6, -0.28]),
    poly([0.9, 0.12], [0.6, -0.15], [-0.55, -0.15], [-0.55, 0.39], [0.6, 0.39]),
    rect(-0.45, 0.82, 0.9, 0.13),
  ],
  "ui.senda.malencuentro": [
    outline(
      [
        [0, -0.92],
        [0.98, 0.82],
        [-0.98, 0.82],
      ],
      0.17,
    ),
    ...exclamation(0.22, 0.78),
  ],
  "ui.senda.cofre": [
    path("M-0.85 -0.15 L-0.85 -0.35 Q-0.85 -0.8 0 -0.8 Q0.85 -0.8 0.85 -0.35 L0.85 -0.15 Z"),
    rect(-0.85, -0.05, 1.7, 0.85),
    path("M-0.15 -0.25 L0.15 -0.25 L0.15 0.25 L-0.15 0.25 Z", VOL),
  ],
  "ui.senda.reliquia": [
    path("M-0.95 -0.95 L0.95 -0.95 L0.95 0.95 L-0.95 0.95 Z", VOL),
    poly([-0.55, -0.25], [-0.25, -0.62], [0.25, -0.62], [0.55, -0.25], [0, 0.65]),
  ],
  "ui.senda.pacto": [
    path(circlePath(0, 0, 0.98), VOL),
    rect(-0.5, -0.62, 1.0, 0.9),
    circle(-0.5, -0.62, 0.12),
    circle(0.5, -0.62, 0.12),
    circle(0, 0.45, 0.24),
    poly([-0.12, 0.62], [-0.2, 0.88], [0, 0.75], [0.2, 0.88], [0.12, 0.62]),
  ],
  "ui.senda.maldicion": [
    path("M0 -1 L1 0 L0 1 L-1 0 Z", VOL),
    path(
      `M-0.45 -0.05 C-0.45 -0.55 -0.2 -0.65 0 -0.65 C0.2 -0.65 0.45 -0.55 0.45 -0.05 ` +
        `C0.45 0.15 0.3 0.25 0.28 0.35 L-0.28 0.35 C-0.3 0.25 -0.45 0.15 -0.45 -0.05 Z ` +
        `${circlePath(-0.18, -0.12, 0.11, true)} ${circlePath(0.18, -0.12, 0.11, true)}`,
    ),
    rect(-0.25, 0.4, 0.5, 0.18),
  ],
  "ui.senda.ensenanza": [
    poly([-0.95, -0.6], [-0.08, -0.45], [-0.08, 0.75], [-0.95, 0.6]),
    poly([0.95, -0.6], [0.08, -0.45], [0.08, 0.75], [0.95, 0.6]),
    path(
      "M-0.98 0.62 L-0.08 0.8 L0.08 0.8 L0.98 0.62 L0.98 0.75 L0.08 0.92 L-0.08 0.92 L-0.98 0.75 Z",
      VOL,
    ),
  ],
  "ui.senda.recluta": [
    ...person(-0.25, 0.3, 1),
    ...plus(0.18, 0.7).map((o) => xf([o], { dx: 0.6, dy: -0.5 })[0] ?? o),
  ],
  "ui.senda.curar": plus(0.5, 1.6),
  "ui.senda.asalto": [
    path("M-0.45 -0.9 L0.9 -0.9 L0.9 0.45 L-0.45 0.45 Z", VOL),
    rect(-0.9, -0.45, 1.35, 1.35),
  ],

  // Controles de interfaz
  "ui.accion.cerrar": [line(-0.65, -0.65, 0.65, 0.65, 0.22), line(-0.65, 0.65, 0.65, -0.65, 0.22)],
  "ui.accion.flecha": [rect(-0.85, -0.12, 1.1, 0.24), poly([0.9, 0], [0.2, -0.6], [0.2, 0.6])],
  "ui.accion.candado": [
    ring(0, -0.25, 0.48, 0.3, 180, 360),
    rect(-0.48, -0.27, 0.18, 0.3),
    rect(0.3, -0.27, 0.18, 0.3),
    rect(-0.7, 0.0, 1.4, 0.92),
  ],
  "ui.accion.info": [
    path(circlePath(0, 0, 0.95), VOL),
    rect(-0.11, -0.15, 0.22, 0.75),
    circle(0, -0.45, 0.13),
  ],
  "ui.accion.mas": plus(0.24, 1.5),
  "ui.accion.menos": [rect(-0.75, -0.12, 1.5, 0.24)],
  // DEC-084: copiar (la semilla en la cabecera compacta): dos hojas superpuestas.
  "ui.accion.copiar": [
    path("M-0.9 -0.5 L0.3 -0.5 L0.3 0.95 L-0.9 0.95 Z", VOL),
    rect(-0.3, -0.95, 1.2, 1.35),
  ],
};

// ---------------------------------------------------------------------------------------------
// Glifos de reliquias, pactos y maldiciones (ESP-011 §3.3; BRIEF-V2-A, A3-01). Lista cerrada: los
// `iconId` (`ui.reliquia.<id>`) de `packages/content/data/senda.json`. Cada glifo va dentro de la
// ficha de su clase (ESP-011 §3.1): cuadrada (reliquia), redonda (pacto) o en rombo (maldición), la
// misma capa de volumen que el icono genérico de la clase. El motivo se dibuja en [-1, 1] y se
// escala para caber en la ficha.

type ClaseGlifo = "reliquia" | "pacto" | "maldicion";

const FICHA: Readonly<Record<ClaseGlifo, DrawOp>> = {
  reliquia: path("M-0.95 -0.95 L0.95 -0.95 L0.95 0.95 L-0.95 0.95 Z", VOL),
  pacto: path(circlePath(0, 0, 0.98), VOL),
  maldicion: path("M0 -1 L1 0 L0 1 L-1 0 Z", VOL),
};
/** Escala del motivo para que quepa en la ficha (el rombo deja menos sitio). */
const ESCALA_FICHA: Readonly<Record<ClaseGlifo, number>> = {
  reliquia: 0.74,
  pacto: 0.68,
  maldicion: 0.52,
};

/** Escala un trazado respecto al origen (solo coordenadas absolutas, como todos los de aquí). */
const escalarTrazado = (d: string, s: number): string =>
  d.replace(/-?\d*\.?\d+/g, (n) => String(r2(Number(n) * s)));

const glifo = (clase: ClaseGlifo, motivo: readonly DrawOp[]): readonly DrawOp[] => {
  const s = ESCALA_FICHA[clase];
  return [
    FICHA[clase],
    ...motivo.map((op) =>
      op.op === "path" ? { ...op, d: escalarTrazado(op.d, s) } : (xf([op], { s })[0] ?? op),
    ),
  ];
};

/** Polígono como subtrazado; `hueco` invierte el sentido para recortarlo de la forma anterior. */
const polyD = (pts: readonly Pt[], hueco = false): string => {
  const q = hueco ? [...pts].reverse() : pts;
  return `${q.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ")} Z`;
};

/** Corazón como polígono (para poder escalarlo; `HEART` es un trazado). */
const corazon = (s: number, dy = 0): Pt[] => [
  ...arc(-0.45 * s, -0.3 * s + dy, 0.47 * s, 150, 340, 10),
  ...arc(0.45 * s, -0.3 * s + dy, 0.47 * s, 200, 390, 10),
  pt(0, 0.88 * s + dy),
];

/** Reloj de arena: dos triángulos entre dos barras. */
const RELOJ_ARENA: DrawOp[] = [
  rect(-0.7, -0.95, 1.4, 0.18),
  rect(-0.7, 0.77, 1.4, 0.18),
  poly([-0.55, -0.77], [0.55, -0.77], [0.08, 0], [-0.08, 0]),
  poly([-0.08, 0], [0.08, 0], [0.55, 0.77], [-0.55, 0.77]),
];

/** Cuerno curvo: estrecho a la izquierda (boquilla) y ancho a la derecha (pabellón). */
function cuernoPts(): Pt[] {
  const n = 14;
  const fuera: Pt[] = [];
  const dentro: Pt[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const a = ((200 + 140 * t) * Math.PI) / 180;
    const ri = 0.82 - 0.42 * t;
    fuera.push(pt(0.95 * Math.cos(a), 0.8 + 0.95 * Math.sin(a)));
    dentro.push(pt(ri * Math.cos(a), 0.8 + ri * Math.sin(a)));
  }
  return [...fuera, ...dentro.reverse()];
}
const CUERNO: DrawOp[] = [poly(...cuernoPts()), circle(-0.86, 0.42, 0.1)];

/** Estandarte: mástil y bandera con cola en punta. */
const ESTANDARTE: DrawOp[] = [
  rect(-0.7, -0.95, 0.16, 1.9),
  circle(-0.62, -0.95, 0.12),
  poly([-0.54, -0.82], [0.85, -0.82], [0.5, -0.4], [0.85, 0.02], [-0.54, 0.02]),
];

/** Saco atado. */
const SACO: DrawOp[] = [
  poly([-0.25, -0.55], [0.25, -0.55], [0.75, 0.15], [0.7, 0.75], [-0.7, 0.75], [-0.75, 0.15]),
  rect(-0.32, -0.7, 0.64, 0.14),
  poly([-0.3, -0.7], [-0.45, -0.95], [0, -0.82], [0.45, -0.95], [0.3, -0.7]),
];

/** Media luna (creciente) abierta a la derecha. */
const LUNA = (r: number): Pt[] => [
  ...arc(0, 0, r, 60, 300, 20),
  ...arc(0.42 * r, 0, 0.8 * r, 238, 122, 20),
];

const GLIFOS: Readonly<Record<string, readonly DrawOp[]>> = {
  // Reliquias (ficha cuadrada)
  "ui.reliquia.piedra_de_afilar": glifo("reliquia", [
    ...xf([poly([-0.85, -0.2], [0.85, -0.2], [0.75, 0.25], [-0.75, 0.25])], { dy: 0.55 }),
    ...xf(DAGGER, { rot: 45, s: 0.9, dy: -0.15 }),
  ]),
  "ui.reliquia.botas_de_marcha": glifo("reliquia", [
    ...xf(BOOT, { s: 0.9, dx: 0.1 }),
    rect(-0.98, -0.3, 0.32, 0.1),
    rect(-0.98, 0.0, 0.42, 0.1),
    rect(-0.98, 0.3, 0.32, 0.1),
  ]),
  "ui.reliquia.reloj_de_arena": glifo("reliquia", RELOJ_ARENA),
  "ui.reliquia.estandarte": glifo("reliquia", ESTANDARTE),
  "ui.reliquia.amuleto_del_novato": glifo("reliquia", [
    line(-0.5, -0.95, 0, 0.0, 0.1),
    line(0.5, -0.95, 0, 0.0, 0.1),
    path(`${circlePath(0, 0.4, 0.5)} ${polyD(star(5, 0.32, 0.13, 0, 0.42), true)}`),
  ]),
  "ui.reliquia.grimorio": glifo("reliquia", [
    path(`${polyD(box(-0.75, -0.9, 1.4, 1.8))} ${polyD(star(4, 0.45, 0.14, -0.05, -0.05), true)}`),
    rect(0.72, -0.8, 0.15, 1.6),
  ]),
  "ui.reliquia.cantimplora": glifo("reliquia", [
    circle(0, 0.2, 0.72),
    rect(-0.18, -0.75, 0.36, 0.3),
    rect(-0.26, -0.95, 0.52, 0.2),
    line(-0.7, -0.35, -0.2, -0.85, 0.1),
  ]),
  "ui.reliquia.vendajes_de_campana": glifo("reliquia", [
    ...xf([rect(-0.95, -0.3, 1.9, 0.6)], { rot: -45 }),
    ...xf([rect(-0.95, -0.3, 1.9, 0.6)], { rot: 45 }),
    circle(0, 0, 0.12),
  ]),
  "ui.reliquia.bolsa_del_intendente": glifo("reliquia", [...SACO, circle(0, 0.25, 0.18)]),
  "ui.reliquia.olla_de_campana": glifo("reliquia", [
    poly(...arc(0, -0.1, 0.8, 0, 180, 16)),
    rect(-0.95, -0.15, 1.9, 0.14),
    rect(-0.06, -0.5, 0.12, 0.32),
    circle(-0.3, -0.75, 0.1),
    circle(0.25, -0.85, 0.1),
  ]),
  "ui.reliquia.cuerno_de_guerra": glifo("reliquia", CUERNO),
  "ui.reliquia.farol": glifo("reliquia", [
    rect(-0.12, -0.98, 0.24, 0.16),
    poly([-0.5, -0.82], [0.5, -0.82], [0.62, -0.6], [-0.62, -0.6]),
    rect(-0.5, -0.6, 0.12, 1.2),
    rect(0.38, -0.6, 0.12, 1.2),
    poly([0, -0.4], [0.24, 0.1], [0, 0.45], [-0.24, 0.1]),
    rect(-0.65, 0.6, 1.3, 0.3),
  ]),
  "ui.reliquia.capa_de_medianoche": glifo("reliquia", [
    path(
      `${polyD([pt(-0.3, -0.75), pt(0.3, -0.75), pt(0.85, 0.9), pt(-0.85, 0.9)])} ` +
        polyD(
          LUNA(0.3).map(([x, y]) => pt(x, y + 0.25)),
          true,
        ),
    ),
    rect(-0.4, -0.85, 0.8, 0.18),
  ]),
  "ui.reliquia.gallo_de_la_compania": glifo("reliquia", [
    circle(-0.05, 0.2, 0.5),
    circle(-0.35, -0.4, 0.28),
    poly([-0.6, -0.4], [-0.95, -0.3], [-0.6, -0.22]),
    poly([-0.55, -0.6], [-0.45, -0.95], [-0.3, -0.68], [-0.15, -0.92], [-0.1, -0.6]),
    poly([0.35, 0.0], [0.95, -0.7], [0.75, 0.1], [0.95, 0.3], [0.4, 0.45]),
    rect(-0.2, 0.68, 0.1, 0.27),
    rect(0.05, 0.68, 0.1, 0.27),
  ]),
  "ui.reliquia.reloj_de_sol": glifo("reliquia", [
    poly(...arc(0, 0.3, 0.95, 180, 360, 16)),
    poly([-0.1, 0.3], [0.1, 0.3], [0.1, -0.8], [-0.1, -0.4]),
    rect(-0.95, 0.4, 1.9, 0.18),
    rect(-0.6, 0.66, 1.2, 0.18),
  ]),
  "ui.reliquia.brasero": glifo("reliquia", [
    poly([-0.75, 0.0], [0.75, 0.0], [0.45, 0.4], [-0.45, 0.4]),
    line(-0.35, 0.4, -0.6, 0.95, 0.12),
    line(0.35, 0.4, 0.6, 0.95, 0.12),
    poly(
      [-0.5, 0.0],
      [-0.35, -0.55],
      [-0.15, -0.25],
      [0, -0.95],
      [0.18, -0.3],
      [0.35, -0.6],
      [0.5, 0.0],
    ),
  ]),
  "ui.reliquia.clepsidra": glifo("reliquia", [
    poly([-0.6, -0.95], [0.6, -0.95], [0.35, -0.2], [-0.35, -0.2]),
    poly([0, -0.1], [0.12, 0.08], [0, 0.2], [-0.12, 0.08]),
    poly([-0.6, 0.3], [0.6, 0.3], [0.6, 0.95], [-0.6, 0.95]),
  ]),
  "ui.reliquia.cuerno_de_llamada": glifo("reliquia", [
    ...xf(CUERNO, { s: 0.8, dx: -0.15, dy: 0.1 }),
    rect(0.72, -0.55, 0.1, 0.5),
    rect(0.88, -0.7, 0.1, 0.8),
  ]),
  "ui.reliquia.ultimo_aliento": glifo("reliquia", [
    path(`${polyD(corazon(1))} ${polyD(box(-0.08, -0.45, 0.16, 0.85), true)}`),
  ]),

  // Pactos (ficha redonda)
  "ui.reliquia.corona_del_eclipse": glifo("pacto", [
    poly(
      [-0.8, 0.0],
      [-0.8, -0.7],
      [-0.4, -0.35],
      [0, -0.85],
      [0.4, -0.35],
      [0.8, -0.7],
      [0.8, 0.0],
    ),
    rect(-0.8, 0.05, 1.6, 0.2),
    ...xf([poly(...LUNA(0.32))], { dy: 0.62 }),
  ]),
  "ui.reliquia.tambor_de_marcha_forzada": glifo("pacto", [
    rect(-0.7, -0.25, 1.4, 0.95),
    rect(-0.8, -0.4, 1.6, 0.18),
    rect(-0.8, 0.65, 1.6, 0.18),
    line(-0.75, -0.95, -0.15, -0.45, 0.12),
    line(0.75, -0.95, 0.15, -0.45, 0.12),
  ]),
  "ui.reliquia.caliz_del_usurero": glifo("pacto", [
    poly(...arc(0, -0.45, 0.65, 0, 180, 14)),
    rect(-0.7, -0.6, 1.4, 0.15),
    rect(-0.09, 0.15, 0.18, 0.5),
    rect(-0.5, 0.65, 1.0, 0.18),
    circle(0, -0.85, 0.12),
  ]),
  "ui.reliquia.reloj_del_coloso": glifo("pacto", [
    ...xf(RELOJ_ARENA, { s: 0.85 }),
    rect(-0.95, -0.85, 0.16, 1.7),
    rect(0.79, -0.85, 0.16, 1.7),
  ]),
  "ui.reliquia.leva_forzosa": glifo("pacto", [
    ...xf([circle(0, -0.42, 0.26)], { s: 0.9, dx: -0.4, dy: 0.05 }),
    ...xf([rect(-0.42, -0.08, 0.84, 0.6)], { s: 0.9, dx: -0.4, dy: 0.05 }),
    ring(0.45, 0.25, 0.32, 0.18),
    ring(0.45, -0.25, 0.32, 0.18),
  ]),

  // Maldiciones (ficha en rombo)
  "ui.reliquia.bolsa_agujereada": glifo("maldicion", [
    ...SACO,
    poly([0.35, 0.75], [0.48, 0.95], [0.22, 0.95]),
    circle(0.35, 0.95, 0.08),
  ]),
  "ui.reliquia.estandarte_roto": glifo("maldicion", [
    rect(-0.7, -0.1, 0.16, 1.05),
    ...xf([rect(-0.08, -0.5, 0.16, 0.8)], { rot: 30, dx: -0.4, dy: -0.55 }),
    poly([-0.54, 0.0], [0.6, 0.15], [0.3, 0.45], [0.6, 0.8], [-0.54, 0.65]),
  ]),
  "ui.reliquia.reloj_maldito": glifo("maldicion", xf(RELOJ_ARENA, { rot: 25 })),
  "ui.reliquia.arena_espesa": glifo("maldicion", [
    poly(...arc(0, 0.95, 0.95, 180, 360, 16)),
    circle(-0.4, -0.55, 0.12),
    circle(0.1, -0.75, 0.12),
    circle(0.5, -0.4, 0.12),
  ]),
  "ui.reliquia.raciones_podridas": glifo("maldicion", [
    path(
      `${polyD([...arc(0, 0.15, 0.85, 180, 360, 16), pt(0.85, 0.5), pt(-0.85, 0.5)])} ` +
        `${circlePath(-0.35, -0.1, 0.15, true)} ${circlePath(0.25, -0.35, 0.12, true)} ` +
        circlePath(0.42, 0.18, 0.13, true),
    ),
  ]),
  "ui.reliquia.luna_de_sangre": glifo("maldicion", [
    poly(...LUNA(0.8)),
    poly([0.35, 0.15], [0.55, 0.5], [0.35, 0.7], [0.15, 0.5]),
  ]),
  "ui.reliquia.mal_de_ojo": glifo("maldicion", [
    path(
      `${polyD([...arc(0, 0.75, 1.15, 220, 320, 12), ...arc(0, -0.75, 1.15, 40, 140, 12)])} ` +
        circlePath(0, 0, 0.34, true),
    ),
    circle(0, 0, 0.18),
  ]),
  "ui.reliquia.filas_rotas": glifo("maldicion", [
    rect(-0.9, -0.7, 1.8, 0.3),
    rect(-0.9, -0.15, 0.7, 0.3),
    rect(0.2, -0.15, 0.7, 0.3),
    rect(-0.9, 0.4, 1.8, 0.3),
  ]),
  // DEC-141 (PLAN-015a, tarea 11): las 19 piezas nuevas de ESP-015 §9. Sin cruces (DEC-131).
  "ui.reliquia.hebilla_de_laton": glifo("reliquia", [
    path(`${polyD(box(-0.6, -0.6, 1.2, 1.2))} ${polyD(box(-0.35, -0.35, 0.7, 0.7), true)}`),
    rect(-0.95, -0.2, 0.4, 0.4),
    rect(0.55, -0.2, 0.4, 0.4),
    rect(-0.06, -0.35, 0.12, 0.55),
  ]),
  "ui.reliquia.silbato_de_trampero": glifo("reliquia", [
    poly([-0.9, -0.2], [0.5, -0.35], [0.7, 0.05], [0.5, 0.35], [-0.9, 0.2]),
    circle(0.1, 0, 0.1),
    line(0.6, -0.3, 0.85, -0.85, 0.08),
    poly([0.85, -0.85], [0.6, -0.95], [0.95, -0.6]),
  ]),
  "ui.reliquia.saquito_de_sal": glifo("reliquia", [
    poly([-0.3, -0.45], [0.3, -0.45], [0.6, 0.1], [0.5, 0.6], [-0.5, 0.6], [-0.6, 0.1]),
    rect(-0.35, -0.6, 0.7, 0.12),
    circle(-0.75, 0.75, 0.12),
    circle(0.75, 0.8, 0.1),
    poly(...LUNA(0.25).map(([x, y]) => pt(x + 0.05, y + 0.1))),
  ]),
  "ui.reliquia.odre_remendado": glifo("reliquia", [
    poly(...arc(0, 0.2, 0.75, -150, 150, 18).map(([x, y]) => pt(x * 0.9, y)), [-0.15, -0.6]),
    rect(-0.15, -0.95, 0.3, 0.4),
    rect(-0.4, 0.05, 0.3, 0.3),
    rect(0.15, 0.35, 0.25, 0.25),
  ]),
  "ui.reliquia.zurron_de_buhonero": glifo("reliquia", [
    poly([-0.6, -0.5], [0.6, -0.5], [0.5, 0.9], [-0.5, 0.9]),
    rect(-0.7, -0.75, 1.4, 0.2),
    rect(-0.45, -0.25, 0.9, 0.08),
    rect(-0.45, 0.2, 0.9, 0.08),
    circle(0.8, -0.2, 0.18),
  ]),
  "ui.reliquia.yesca_seca": glifo("reliquia", [
    ...xf([rect(-0.8, -0.08, 1.4, 0.16)], { rot: -15, dy: 0.1 }),
    ...xf([rect(-0.8, -0.08, 1.4, 0.16)], { rot: 10, dy: 0.35 }),
    rect(-0.2, 0.05, 0.12, 0.45),
    poly(...star(4, 0.3, 0.1, 0.55, -0.55, -45)),
  ]),
  "ui.reliquia.sello_del_baron": glifo("reliquia", [
    path(
      `${circlePath(0, -0.15, 0.7)} ${polyD(
        [
          [-0.2, 0.25],
          [-0.2, -0.3],
          [-0.3, -0.3],
          [-0.3, -0.5],
          [-0.1, -0.5],
          [-0.1, -0.4],
          [0.1, -0.4],
          [0.1, -0.5],
          [0.3, -0.5],
          [0.3, -0.3],
          [0.2, -0.3],
          [0.2, 0.25],
        ],
        true,
      )}`,
    ),
    poly([-0.25, 0.5], [-0.05, 0.5], [-0.2, 0.95]),
    poly([0.05, 0.5], [0.25, 0.5], [0.2, 0.95]),
  ]),
  "ui.reliquia.moneda_falsa": glifo("maldicion", [
    path(
      `M0 -0.8 ${arc(0, 0, 0.8, -90, 90, 14)
        .map(([x, y]) => `L${x} ${y}`)
        .join(" ")} Z`,
    ),
    poly(...arc(-0.15, 0.1, 0.7, 100, 260, 14)),
  ]),
  "ui.reliquia.frio_en_los_huesos": glifo("maldicion", [
    ...xf([rect(-0.6, -0.1, 1.2, 0.2)], { rot: -35 }),
    circle(-0.55, 0.45, 0.17),
    circle(-0.4, 0.6, 0.17),
    circle(0.55, -0.45, 0.17),
    circle(0.4, -0.6, 0.17),
    poly([-0.1, 0.1], [0.05, 0.1], [-0.02, 0.65]),
  ]),
  "ui.reliquia.diente_de_huargo": glifo("pacto", [
    poly(...arc(0.6, -0.4, 1.0, 140, 200, 8), ...arc(0.95, -0.2, 1.0, 195, 150, 8)),
    rect(-0.5, -0.7, 0.5, 0.1),
    line(-0.25, -0.7, -0.25, -0.95, 0.06),
  ]),
  "ui.reliquia.vasija_sellada": glifo("pacto", [
    poly([-0.3, -0.55], [0.3, -0.55], [0.75, 0], [0.55, 0.75], [-0.55, 0.75], [-0.75, 0]),
    rect(-0.4, -0.75, 0.8, 0.2),
    circle(0, -0.8, 0.14),
    line(0.1, 0.05, 0.3, 0.45, 0.06),
  ]),
  "ui.reliquia.yelmo_del_vigia": glifo("reliquia", [
    path(
      `${polyD([
        [-0.6, -0.5],
        [0, -0.85],
        [0.6, -0.5],
        [0.6, 0.85],
        [-0.6, 0.85],
      ])} ${polyD(box(-0.45, -0.1, 0.9, 0.12), true)}`,
    ),
    rect(-0.06, -0.98, 0.12, 0.2),
  ]),
  "ui.reliquia.hoja_de_torrenegra": glifo("reliquia", [
    poly([-0.12, 0.35], [-0.12, -0.75], [0.0, -0.98], [0.15, -0.75], [0.15, 0.35]),
    rect(-0.45, 0.35, 0.9, 0.12),
    rect(-0.08, 0.47, 0.16, 0.35),
    circle(0, 0.9, 0.1),
  ]),
  "ui.reliquia.lampara_de_santa_irsa": glifo("reliquia", [
    line(0, -0.98, 0, -0.7, 0.06),
    path(
      `${polyD([
        [-0.35, -0.7],
        [0.35, -0.7],
        [0.55, 0.5],
        [-0.55, 0.5],
      ])} ${polyD(
        [
          [0, -0.3],
          [0.15, 0.0],
          [0, 0.3],
          [-0.15, 0.0],
        ],
        true,
      )}`,
    ),
    rect(-0.6, 0.5, 1.2, 0.15),
    poly([-0.3, 0.65], [0.3, 0.65], [0, 0.95]),
  ]),
  "ui.reliquia.relicario_de_sal": glifo("reliquia", [
    path(`${polyD(box(-0.7, -0.45, 1.4, 1.0))} ${polyD(box(-0.4, -0.2, 0.8, 0.5), true)}`),
    poly([-0.8, -0.45], [0, -0.85], [0.8, -0.45]),
    rect(-0.65, 0.55, 0.18, 0.3),
    rect(0.47, 0.55, 0.18, 0.3),
    circle(0, 0.05, 0.08),
  ]),
  "ui.reliquia.arca_de_la_capataz": glifo("reliquia", [
    poly(...arc(0, -0.3, 0.85, 180, 360, 12)),
    path(`${polyD(box(-0.85, -0.3, 1.7, 1.1))} ${polyD(box(-0.15, 0.0, 0.3, 0.35), true)}`),
    rect(-0.85, -0.38, 1.7, 0.08),
  ]),
  "ui.reliquia.metal_especial": glifo("reliquia", [
    path(
      `${polyD([
        [-0.85, 0.2],
        [-0.5, -0.4],
        [0.6, -0.4],
        [0.9, 0.2],
        [0.6, 0.6],
        [-0.6, 0.6],
      ])} ${polyD(
        [
          [-0.3, 0.0],
          [0.1, -0.15],
          [0.4, 0.2],
          [0.0, 0.3],
        ],
        true,
      )}`,
    ),
  ]),
  "ui.reliquia.corona_del_vigia": glifo("reliquia", [
    poly(
      [-0.85, 0.5],
      [-0.85, -0.6],
      [-0.55, -0.6],
      [-0.55, -0.3],
      [-0.3, -0.3],
      [-0.3, -0.6],
      [0.3, -0.6],
      [0.3, -0.3],
      [0.55, -0.3],
      [0.55, -0.6],
      [0.85, -0.6],
      [0.85, 0.5],
    ),
    rect(-0.9, 0.5, 1.8, 0.2),
    circle(0, 0.05, 0.16),
  ]),
  "ui.reliquia.sudario_de_santa_irsa": glifo("reliquia", [
    path(`${polyD(box(-0.75, -0.7, 1.5, 1.4))} ${circlePath(0, -0.05, 0.3, true)}`),
    rect(-0.42, -0.08, 0.84, 0.12),
    rect(-0.75, 0.55, 1.5, 0.1),
  ]),
};

/** Entradas `ui.*` de la biblioteca: `classKey: ""` y `variant: 0` (BRIEF-V2-A, regla cerrada 6). */
export const UI_ENTRIES: readonly ArtEntry[] = Object.entries({ ...RECETAS, ...GLIFOS }).map(
  ([id, ops]) => ({
    id,
    kind: "ui",
    classKey: "",
    variant: 0,
    name: AYUDA[id]?.nombre ?? id,
    ops,
  }),
);

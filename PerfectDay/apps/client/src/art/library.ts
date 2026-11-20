/**
 * Biblioteca de sprites e iconos PROCEDURAL (DEC-039) mientras el pixel art siga aparcado (DEC-019).
 * Cada entrada es una receta de dibujo en datos (lista de primitivas en una caja [-1, 1]²) con id
 * estable `sprite.<clase>.<n>` / `icon.<clase>.<n>` (3 variantes por clase). La vista la pinta con
 * SVG (editor) o con Graphics de Phaser (tablero). Cuando llegue el pixel art, esta biblioteca cambia
 * de implementación (las mismas ids apuntarán a imágenes) sin tocar los datos de las unidades.
 * La Senda v2 añade los iconos de interfaz `ui.*` y la primitiva `path` (DEC-076, en `ui.ts`) y el
 * sprite por unidad con respaldo por clase (`spriteFor`, `SPRITE_POR_UNIDAD`; ESP-012 §4.5, punto 2).
 */
import type { Unit } from "@perfectday/content";
import { UI_ENTRIES } from "./ui";

/** Primitiva de dibujo; coordenadas en [-1, 1] (x a la derecha, y hacia abajo), colores 0xRRGGBB. */
export type DrawOp =
  | {
      readonly op: "circle";
      readonly x: number;
      readonly y: number;
      readonly r: number;
      readonly fill: number;
    }
  | {
      readonly op: "rect";
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
      readonly fill: number;
    }
  | {
      readonly op: "poly";
      readonly pts: readonly (readonly [number, number])[];
      readonly fill: number;
    }
  | {
      readonly op: "line";
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
      readonly width: number;
      readonly color: number;
    }
  | {
      /**
       * Trazado SVG con coordenadas en [-1, 1] (DEC-076). Solo comandos absolutos M, L, H, V, Z, C y Q:
       * en Phaser se aproxima a polígonos (`flattenPath`).
       */
      readonly op: "path";
      readonly d: string;
      readonly fill: number;
      readonly opacity?: number;
    };

/** `ui`: icono de interfaz `ui.<grupo>.<nombre>`, de un solo color (DEC-076). */
export type ArtKind = "sprite" | "icon" | "ui";

export interface ArtEntry {
  readonly id: string;
  readonly kind: ArtKind;
  /** Clave de clase (`archer` para `class.archer`). */
  readonly classKey: string;
  readonly variant: number;
  readonly name: string;
  readonly ops: readonly DrawOp[];
}

/** Clases con figura propia; cualquier otra usa la figura genérica. */
export const ART_CLASSES = [
  "archer",
  "assassin",
  "goliath",
  "healer",
  "lancer",
  "mage",
  "soldier",
] as const;
export const ART_VARIANTS = 3;

const CLASS_NAME: Readonly<Record<string, string>> = {
  archer: "Arquero",
  assassin: "Asesino",
  goliath: "Goliat",
  healer: "Sanador",
  lancer: "Lancero",
  mage: "Mago",
  soldier: "Soldado",
};

interface Palette {
  readonly name: string;
  readonly cloth: number;
  readonly trim: number;
  readonly metal: number;
  readonly wood: number;
}

const PALETTES: readonly Palette[] = [
  { name: "veterano", cloth: 0x8c5a2b, trim: 0xd9b45a, metal: 0xc8ccd2, wood: 0x6b4423 },
  { name: "bosque", cloth: 0x3f7d3a, trim: 0xe7d9a8, metal: 0x9fa7b0, wood: 0x5a3a1c },
  { name: "noble", cloth: 0x5b3d8f, trim: 0xf2c94c, metal: 0xe6e6e6, wood: 0x7a4b26 },
];

/** Paleta de la figura genérica. */
const NEUTRA: Palette = {
  name: "neutra",
  cloth: 0x6c7080,
  trim: 0xb4b09f,
  metal: 0xc8ccd2,
  wood: 0x6b4423,
};

/** Id de la figura neutra (respaldo final de `spriteFor`). */
export const SPRITE_GENERICO = "sprite.generica";

const SKIN = 0xf1c9a0;
const DARK = 0x2b2b2b;

const circle = (x: number, y: number, r: number, fill: number): DrawOp => ({
  op: "circle",
  x,
  y,
  r,
  fill,
});
const rect = (x: number, y: number, w: number, h: number, fill: number): DrawOp => ({
  op: "rect",
  x,
  y,
  w,
  h,
  fill,
});
const poly = (fill: number, ...pts: (readonly [number, number])[]): DrawOp => ({
  op: "poly",
  pts,
  fill,
});
const line = (x1: number, y1: number, x2: number, y2: number, width: number, color: number) =>
  ({ op: "line", x1, y1, x2, y2, width, color }) as const satisfies DrawOp;

/** Cuerpo común: torso, cabeza y tocado según la variante. */
function body(p: Palette, v: number, bulk = 1): DrawOp[] {
  const w = 0.42 * bulk;
  const ops: DrawOp[] = [
    poly(p.cloth, [-w, 0.75], [w, 0.75], [w * 0.7, -0.05], [-w * 0.7, -0.05]),
    rect(-w * 0.75, 0.3, w * 1.5, 0.08, p.trim),
    circle(0, -0.32, 0.24 * Math.sqrt(bulk), SKIN),
  ];
  // Tocado: 1 capucha, 2 casco, 3 cinta.
  if (v === 1) ops.push(poly(p.cloth, [-0.27, -0.3], [0, -0.66], [0.27, -0.3], [0.2, -0.42]));
  else if (v === 2)
    ops.push(poly(p.metal, [-0.26, -0.34], [-0.2, -0.56], [0.2, -0.56], [0.26, -0.34]));
  else ops.push(rect(-0.25, -0.46, 0.5, 0.07, p.trim));
  ops.push(circle(-0.08, -0.32, 0.03, DARK), circle(0.08, -0.32, 0.03, DARK));
  return ops;
}

function figure(cls: string, p: Palette, v: number): DrawOp[] {
  switch (cls) {
    case "soldier": {
      const shield =
        v === 1
          ? [circle(-0.45, 0.25, 0.25, p.metal), circle(-0.45, 0.25, 0.1, p.trim)]
          : v === 2
            ? [rect(-0.7, 0.0, 0.42, 0.5, p.metal), rect(-0.52, 0.0, 0.06, 0.5, p.trim)]
            : [poly(p.metal, [-0.72, 0.0], [-0.2, 0.0], [-0.3, 0.45], [-0.46, 0.6], [-0.62, 0.45])];
      return [
        ...body(p, v),
        line(0.45, 0.4, 0.75, -0.4, 0.08, p.metal),
        line(0.36, 0.22, 0.6, 0.32, 0.06, p.wood),
        ...shield,
      ];
    }
    case "archer": {
      const bend = [0.35, 0.5, 0.65][v - 1] ?? 0.5;
      return [
        ...body(p, v),
        rect(-0.55, -0.1, 0.16, 0.5, p.wood),
        line(-0.55, -0.12, -0.5, -0.3, 0.04, p.trim),
        line(0.5, -0.55, 0.5 + bend * 0.4, 0.05, 0.06, p.wood),
        line(0.5 + bend * 0.4, 0.05, 0.5, 0.65, 0.06, p.wood),
        line(0.5, -0.55, 0.5, 0.65, 0.02, 0xeeeeee),
      ];
    }
    case "lancer": {
      const tip = v === 3 ? 0.22 : 0.16;
      return [
        ...body(p, v),
        line(0.5, 0.85, 0.5, -0.65, 0.06, p.wood),
        poly(p.metal, [0.5 - tip / 2, -0.62], [0.5, -0.62 - tip * 1.6], [0.5 + tip / 2, -0.62]),
        ...(v === 2 ? [rect(-0.68, 0.0, 0.38, 0.55, p.trim)] : [circle(-0.45, 0.25, 0.22, p.trim)]),
      ];
    }
    case "goliath": {
      const head = v === 2 ? 0.3 : 0.24;
      return [
        ...body(p, v, 1.35),
        line(0.6, 0.75, 0.6, -0.45, 0.08, p.wood),
        poly(p.metal, [0.6, -0.5], [0.95, -0.35], [0.95, 0.0], [0.6, -0.15]),
        ...(v !== 1 ? [poly(p.metal, [0.6, -0.5], [0.3, -0.35], [0.3, 0.0], [0.6, -0.15])] : []),
        circle(-0.55, 0.15, 0.12 + head / 4, SKIN),
      ];
    }
    case "healer": {
      const cross = v === 2 ? 0x2f9e44 : v === 3 ? 0x1c7ed6 : 0xe03131;
      return [
        ...body(p, v),
        poly(0xf8f9fa, [-0.3, 0.75], [0.3, 0.75], [0.2, 0.05], [-0.2, 0.05]),
        rect(-0.05, 0.25, 0.1, 0.3, cross),
        rect(-0.15, 0.35, 0.3, 0.1, cross),
        line(0.55, 0.8, 0.55, -0.5, 0.05, p.wood),
        circle(0.55, -0.55, 0.1, cross),
      ];
    }
    case "mage": {
      const orb = v === 1 ? 0x4dabf7 : v === 2 ? 0xff6b6b : 0xb197fc;
      return [
        ...body(p, v),
        poly(p.cloth, [-0.32, -0.42], [0.32, -0.42], [0.05 * v, -0.98]),
        rect(-0.34, -0.45, 0.68, 0.07, p.trim),
        line(0.55, 0.8, 0.55, -0.35, 0.05, p.wood),
        circle(0.55, -0.45, 0.14, orb),
        circle(0.5, -0.5, 0.05, 0xffffff),
      ];
    }
    case "assassin": {
      const mask = v === 2 ? 0x862e9c : DARK;
      return [
        ...body(p, v),
        rect(-0.24, -0.3, 0.48, 0.12, mask),
        line(0.4, 0.4, 0.7, 0.05, 0.05, p.metal),
        line(-0.4, 0.4, -0.7, 0.05, 0.05, p.metal),
        ...(v === 3 ? [poly(p.cloth, [-0.5, -0.05], [0.5, -0.05], [0.7, 0.8], [-0.7, 0.8])] : []),
      ];
    }
    case "druid": {
      // Druida (ESP-012 §4.5): unidad de la clase del sanador con figura propia por unidad.
      const leaf = v === 2 ? 0x8fbf3a : v === 3 ? 0x2b8a3e : 0x5c940d;
      return [
        poly(leaf, [-0.5, 0.78], [0.5, 0.78], [0.3, -0.05], [-0.3, -0.05]),
        ...body(p, v),
        poly(leaf, [-0.28, -0.5], [-0.12, -0.68], [0, -0.52], [0.12, -0.68], [0.28, -0.5]),
        line(-0.55, 0.85, -0.55, -0.5, 0.06, p.wood),
        circle(-0.55, -0.58, 0.12, leaf),
        circle(-0.47, -0.66, 0.07, leaf),
      ];
    }
    default:
      return [...body(p, v), circle(0.5, 0.2, 0.12, p.trim)];
  }
}

/** Icono: emblema de la clase sobre un escudo (variante: círculo, rombo, cuadrado). */
function icon(cls: string, p: Palette, v: number): DrawOp[] {
  const bg: DrawOp =
    v === 1
      ? circle(0, 0, 0.95, p.cloth)
      : v === 2
        ? poly(p.cloth, [0, -0.98], [0.98, 0], [0, 0.98], [-0.98, 0])
        : rect(-0.88, -0.88, 1.76, 1.76, p.cloth);
  const sym: DrawOp[] = (() => {
    switch (cls) {
      case "soldier":
        return [
          line(-0.4, 0.5, 0.45, -0.5, 0.14, p.metal),
          line(-0.25, 0.1, 0.05, 0.4, 0.1, p.trim),
        ];
      case "archer":
        return [
          line(-0.2, -0.6, 0.25, 0, 0.1, p.wood),
          line(0.25, 0, -0.2, 0.6, 0.1, p.wood),
          line(-0.2, -0.6, -0.2, 0.6, 0.04, 0xffffff),
          line(-0.5, 0, 0.55, 0, 0.06, p.trim),
        ];
      case "lancer":
        return [
          line(0, 0.7, 0, -0.4, 0.1, p.wood),
          poly(p.metal, [-0.15, -0.4], [0, -0.75], [0.15, -0.4]),
        ];
      case "goliath":
        return [
          line(0, 0.7, 0, -0.5, 0.12, p.wood),
          poly(p.metal, [0, -0.55], [0.5, -0.35], [0.5, 0.05], [0, -0.15]),
        ];
      case "healer":
        return [rect(-0.12, -0.5, 0.24, 1.0, 0xffffff), rect(-0.5, -0.12, 1.0, 0.24, 0xffffff)];
      case "druid":
        return [
          poly(
            0x8fbf3a,
            [0, -0.7],
            [0.4, -0.15],
            [0.25, 0.4],
            [0, 0.6],
            [-0.25, 0.4],
            [-0.4, -0.15],
          ),
          line(0, -0.5, 0, 0.75, 0.06, p.wood),
        ];
      case "mage":
        return [
          poly(p.trim, [-0.45, 0.45], [0.45, 0.45], [0, -0.7]),
          circle(0, 0.15, 0.12, 0xffffff),
        ];
      case "assassin":
        return [
          line(-0.45, 0.45, 0.45, -0.45, 0.1, p.metal),
          line(-0.45, -0.45, 0.45, 0.45, 0.1, p.metal),
        ];
      default:
        return [circle(0, 0, 0.35, p.trim)];
    }
  })();
  return [bg, ...sym];
}

function build(): Map<string, ArtEntry> {
  const m = new Map<string, ArtEntry>();
  for (const cls of ART_CLASSES) {
    for (let v = 1; v <= ART_VARIANTS; v++) {
      const p = PALETTES[v - 1] ?? PALETTES[0];
      if (!p) continue;
      const label = `${CLASS_NAME[cls] ?? cls} ${v} (${p.name})`;
      const sprite: ArtEntry = {
        id: `sprite.${cls}.${v}`,
        kind: "sprite",
        classKey: cls,
        variant: v,
        name: label,
        ops: figure(cls, p, v),
      };
      const ic: ArtEntry = {
        id: `icon.${cls}.${v}`,
        kind: "icon",
        classKey: cls,
        variant: v,
        name: label,
        ops: icon(cls, p, v),
      };
      m.set(sprite.id, sprite);
      m.set(ic.id, ic);
    }
  }
  // Druida: figura por unidad (`classKey: "druid"`, fuera de ART_CLASSES): la biblioteca por clase
  // del sanador no cambia (BRIEF-V2-A, regla cerrada 10).
  for (let v = 1; v <= ART_VARIANTS; v++) {
    const p = PALETTES[v - 1] ?? PALETTES[0];
    if (!p) continue;
    const label = `Druida ${v} (${p.name})`;
    m.set(`sprite.druid.${v}`, {
      id: `sprite.druid.${v}`,
      kind: "sprite",
      classKey: "druid",
      variant: v,
      name: label,
      ops: figure("druid", p, v),
    });
    m.set(`icon.druid.${v}`, {
      id: `icon.druid.${v}`,
      kind: "icon",
      classKey: "druid",
      variant: v,
      name: label,
      ops: icon("druid", p, v),
    });
  }
  // Figura neutra para una unidad sin sprite propio ni figura de clase.
  m.set(SPRITE_GENERICO, {
    id: SPRITE_GENERICO,
    kind: "sprite",
    classKey: "",
    variant: 1,
    name: "Figura genérica",
    ops: figure("", NEUTRA, 1),
  });
  for (const e of UI_ENTRIES) m.set(e.id, e);
  return m;
}

const LIBRARY = build();

/** Clave de clase a partir del id de clase del catálogo. */
export const classKeyOf = (classId: string): string => classId.replace(/^class\./, "");

export function artById(id: string): ArtEntry | undefined {
  return LIBRARY.get(id);
}

function forClass(kind: ArtKind, classId: string): ArtEntry[] {
  const key = classKeyOf(classId);
  return [...LIBRARY.values()].filter((e) => e.kind === kind && e.classKey === key);
}

export const spritesForClass = (classId: string) => forClass("sprite", classId);
export const iconsForClass = (classId: string) => forClass("icon", classId);

/** Variante 1 de la clase, o undefined si la clase no tiene figura. */
export function defaultArtId(kind: ArtKind, classId: string): string | undefined {
  return forClass(kind, classId)[0]?.id;
}

/** Sprite de una unidad si lo declara y existe; si no, el tablero dibuja la ficha por defecto. */
export function artFor(unit: Pick<Unit, "spriteId">): ArtEntry | undefined {
  return unit.spriteId ? artById(unit.spriteId) : undefined;
}

/** Sprite por unidad del catálogo (ESP-012 §4.5, punto 2): la única tabla de sprite por unidad. */
export const SPRITE_POR_UNIDAD: Readonly<Record<string, string>> = {
  "unit.druid": "sprite.druid.1",
};

/**
 * Sprite con el que se pinta una unidad; nunca vacío. Orden: el `spriteId` declarado (`artFor`), el de
 * `SPRITE_POR_UNIDAD[unitId]`, la variante 1 de su clase y, si no, la figura genérica.
 */
export function spriteFor(unit: Pick<Unit, "classId" | "spriteId">, unitId?: string): ArtEntry {
  const porUnidad = unitId ? SPRITE_POR_UNIDAD[unitId] : undefined;
  const deClase = defaultArtId("sprite", unit.classId);
  return (
    artFor(unit) ??
    (porUnidad ? artById(porUnidad) : undefined) ??
    (deClase ? artById(deClase) : undefined) ??
    (LIBRARY.get(SPRITE_GENERICO) as ArtEntry)
  );
}

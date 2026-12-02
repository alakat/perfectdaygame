/**
 * Assets de pixel art generados con ChatGPT y aprobados por Miki (DEC-089, DEC-090), servidos desde
 * `public/arte/`. El manifiesto `arte-manifiesto.json` lo genera `okf/arte/assets/tools/promover.py`: no se
 * edita a mano. Este módulo es la ÚNICA puerta a esas imágenes; si un asset no existe, devuelve `undefined`
 * y quien llama conserva el arte procedural (DEC-039) como respaldo.
 */
import manifiesto from "./arte-manifiesto.json";

export interface ImagenArte {
  /** Ruta absoluta servible (ya con `BASE_URL`). */
  readonly src: string;
  readonly w: number;
  readonly h: number;
}

interface EntradaManifiesto {
  readonly tipo: string;
  readonly nombre: string;
  readonly alto_final?: number;
  readonly pose?: string;
  readonly img?: ImagenCruda;
  readonly rojo?: ImagenCruda;
  readonly azul?: ImagenCruda;
  readonly rombo?: ImagenCruda;
}
interface ImagenCruda {
  readonly src: string;
  readonly w: number;
  readonly h: number;
}

const M = manifiesto as unknown as {
  readonly assets: Readonly<Record<string, EntradaManifiesto>>;
  readonly iconos: Readonly<Record<string, ImagenCruda & { readonly hoja: string }>>;
};

const BASE = (import.meta.env?.BASE_URL ?? "/").replace(/\/?$/, "/");
const servir = (c: ImagenCruda | undefined): ImagenArte | undefined =>
  c ? { src: BASE + c.src, w: c.w, h: c.h } : undefined;

/** Bando visual (DEC-089): azul = tu compañía (lado A), rojo = rival (lado B). */
export type BandoArte = "azul" | "rojo";
export type PoseArte = "idle" | "sentado";

/** Unidad del catálogo → asset. Las unidades que no están aquí caen a su clase (`POR_CLASE`). */
const POR_UNIDAD: Readonly<Record<string, string>> = {
  "unit.soldier": "sprite-soldado",
  "unit.swordsman": "sprite-soldado",
  "unit.lancer": "sprite-lancero",
  "unit.archer": "sprite-arquero",
  "unit.goliath": "sprite-goliat",
  "unit.mage": "sprite-mago",
  "unit.wizard": "sprite-mago",
  "unit.healer": "sprite-sanador",
  "unit.druid": "sprite-druida",
  "unit.assassin": "sprite-asesino",
  "unit.morralla": "sprite-rival-morralla",
  "unit.senda_sentencia_rival_chaman": "sprite-rival-chaman",
  "unit.rival_tirador_sombras": "sprite-rival-tirador-sombras",
};

const POR_CLASE: Readonly<Record<string, string>> = {
  "class.soldier": "sprite-soldado",
  "class.lancer": "sprite-lancero",
  "class.archer": "sprite-arquero",
  "class.goliath": "sprite-goliat",
  "class.mage": "sprite-mago",
  "class.healer": "sprite-sanador",
  "class.assassin": "sprite-asesino",
  "class.ninja": "sprite-asesino",
};

/** Id del asset de sprite (pose de pie) de una unidad, o undefined si no hay pixel art para ella. */
export function spriteAssetId(
  unitId: string | undefined,
  classId: string | undefined,
): string | undefined {
  if (unitId) {
    const directo = POR_UNIDAD[unitId];
    if (directo) return directo;
    // `unit.rival_<x>` y `unit.rival_portaestandarte_<estandarte>` → `sprite-rival-<x>`.
    const m = /^unit\.rival_([a-z]+)/.exec(unitId);
    if (m && M.assets[`sprite-rival-${m[1]}`]) return `sprite-rival-${m[1]}`;
  }
  return classId ? POR_CLASE[classId] : undefined;
}

/**
 * Imagen del sprite de una unidad en su bando y pose. Si falta la variante de bando (los rivales solo tienen
 * rojo) usa la otra; si falta la pose sentada, la de pie.
 */
export function spriteImagen(
  unitId: string | undefined,
  classId: string | undefined,
  bando: BandoArte,
  pose: PoseArte = "idle",
): ImagenArte | undefined {
  const id = spriteAssetId(unitId, classId);
  if (!id) return undefined;
  const e = (pose === "sentado" ? M.assets[`${id}-sentado`] : undefined) ?? M.assets[id];
  if (!e) return undefined;
  return servir(bando === "azul" ? (e.azul ?? e.rojo) : (e.rojo ?? e.azul));
}

/** Aro de veteranía bajo los pies (DEC-090): rango 1–6; fuera de rango, undefined. */
export function aroImagen(rango: number): ImagenArte | undefined {
  return servir(M.assets[`aro-rango-${Math.round(rango)}`]?.img);
}

/**
 * Iconos de `art/ui.ts` sin hoja propia en el inventario que comparten dibujo con otro aprobado (EXP-ARTE):
 * «Mover» del combate es la bota del atributo Movimiento.
 */
const ALIAS_ICONO: Readonly<Record<string, string>> = {
  "ui.combate.mov": "ui.attr.mov",
};

/** Icono de interfaz por su id `ui.<grupo>.<nombre>` (el mismo de `art/ui.ts`). */
export function iconoImagen(id: string): ImagenArte | undefined {
  return servir(M.iconos[id] ?? M.iconos[ALIAS_ICONO[id] ?? ""]);
}

/** Cualquier otro asset por id del inventario (escenas, logo, objetos, texturas, cortados, obstáculos). */
export function arteImagen(
  assetId: string,
  variante: "img" | "rombo" = "img",
): ImagenArte | undefined {
  const e = M.assets[assetId];
  return servir(variante === "rombo" ? e?.rombo : e?.img);
}

/** Todas las imágenes del manifiesto con una clave estable: para precargarlas como texturas en Phaser. */
export function todasLasImagenes(): readonly {
  readonly clave: string;
  readonly imagen: ImagenArte;
}[] {
  const out: { clave: string; imagen: ImagenArte }[] = [];
  for (const [id, e] of Object.entries(M.assets))
    for (const v of ["img", "rojo", "azul", "rombo"] as const) {
      const im = servir(e[v]);
      if (im) out.push({ clave: v === "img" ? id : `${id}:${v}`, imagen: im });
    }
  for (const [id, c] of Object.entries(M.iconos))
    out.push({ clave: id, imagen: servir(c) as ImagenArte });
  return out;
}

/** Clave de textura Phaser para `spriteImagen` (coincide con `todasLasImagenes`). */
export function claveTexturaSprite(
  unitId: string | undefined,
  classId: string | undefined,
  bando: BandoArte,
  pose: PoseArte = "idle",
): string | undefined {
  const id = spriteAssetId(unitId, classId);
  if (!id) return undefined;
  const ids = pose === "sentado" && M.assets[`${id}-sentado`] ? `${id}-sentado` : id;
  const e = M.assets[ids];
  if (!e) return undefined;
  const v = bando === "azul" ? (e.azul ? "azul" : "rojo") : e.rojo ? "rojo" : "azul";
  return `${ids}:${v}`;
}

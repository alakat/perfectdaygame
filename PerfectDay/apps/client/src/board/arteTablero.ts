/**
 * EXP-ARTE, carril T (DEC-086, DEC-087, DEC-089, DEC-090): qué asset de pixel art pinta cada pieza del tablero
 * isométrico y dónde se ancla. Módulo puro (sin Phaser ni DOM) para que lo compartan el tablero Phaser
 * (`Board.ts`) y el despliegue en SVG de La Senda, y para testearlo. Las imágenes salen SIEMPRE de `art/assets.ts`;
 * si una falta, quien llama conserva el arte procedural (DEC-039) como respaldo.
 */
import { aroImagen, arteImagen, todasLasImagenes, type ImagenArte } from "../art/assets";

/** Región de La Senda que viste el tablero (= id del acto). Fuera de La Senda, La Marca. */
export type Region = "marca" | "paso" | "ciudadela";
export const REGIONES: readonly Region[] = ["marca", "paso", "ciudadela"];
export const REGION_POR_DEFECTO: Region = "marca";

/** Región de un id de acto (`config.actos[i].id`); cualquier otra cosa (o nada) → La Marca. */
export function regionDeActo(acto: string | undefined | null): Region {
  return REGIONES.includes(acto as Region) ? (acto as Region) : REGION_POR_DEFECTO;
}

export { TESELA_ISO } from "./projection";

/** Pseudoaleatorio estable por casilla (no toca el RNG de partida); el mismo que `iso.ts`. */
const ruido = (x: number, y: number, k: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Loseta de suelo de una casilla: la «a» casi siempre y la «b» (con algún detalle) salpicada, cada una a veces en
 * espejo; determinista por casilla y sin patrón de tablero de ajedrez.
 */
export function losetaDe(
  region: Region,
  x: number,
  y: number,
): { readonly assetId: string; readonly espejo: boolean } {
  const b = ruido(x, y, 3) < 0.3;
  return {
    assetId: `loseta-${region}-suelo-${b ? "b" : "a"}`,
    espejo: ruido(x, y, 7) < 0.5,
  };
}

/** Clave de textura (de `todasLasImagenes`) de la variante rombo de una loseta. */
export const claveRombo = (assetId: string) => `${assetId}:rombo`;

/** Obstáculo de una casilla según su terreno: el árbol es el alto y la roca el bajo; el resto, ninguno. */
export function obstaculoDe(region: Region, terrainId: string | undefined): string | undefined {
  if (terrainId === "terrain.tree") return `obstaculo-${region}-alto`;
  if (terrainId === "terrain.rock") return `obstaculo-${region}-roca`;
  return undefined;
}

/** Tira del cortado infinito de la región. */
export const cortadoDe = (region: Region) => `cortado-${region}`;

/** Aro de veteranía de un rango (DEC-090): solo 1–6 enteros; fuera de eso, ninguno. */
export function aroDe(rango: number | undefined): string | undefined {
  if (rango === undefined || !Number.isInteger(rango) || rango < 1 || rango > 6) return undefined;
  return `aro-rango-${rango}`;
}

/**
 * Anclajes respecto al CENTRO del rombo, en fracciones del medio alto del rombo (`hh`): los pies de la unidad y la
 * base de los obstáculos caen un poco por delante del centro, para que se lean «de pie» sobre la casilla.
 */
export const ANCLA = { pies: 0.3, alto: 0.45, roca: 0.55 } as const;

/** Desplazamiento vertical (px) de la base de un obstáculo según su asset. */
export const anclaObstaculo = (assetId: string, hh: number) =>
  Math.round(hh * (assetId.endsWith("-alto") ? ANCLA.alto : ANCLA.roca));

/**
 * Escala de un obstáculo. La roca es el obstáculo BAJO: su PNG mide 96 px, tanto como el Soldado, y en los mapas con
 * muchas rocas formaba una masa que tapaba a las unidades; a 0,75 (72 px) queda por debajo de la cintura de una mini.
 * El árbol (alto) va a 0,6 (86 px, algo menos que un Soldado): a su tamaño real (144 px) tapaba por completo
 * a la unidad de la casilla de detrás, y a 0,75 aún molestaba; así solo le cubre los pies (petición de Miki, DEC-091).
 */
export const ESCALA_OBSTACULO = { alto: 0.6, roca: 0.75 } as const;
export const escalaObstaculo = (assetId: string) =>
  assetId.endsWith("-roca") ? ESCALA_OBSTACULO.roca : ESCALA_OBSTACULO.alto;

/**
 * Escala del aro bajo una mini: el aro mide unos 64 px de ancho; bajo una mini mucho más ancha (el Goliath, 120 px)
 * se dobla para que la peana abarque sus pies (factor entero, sin suavizado).
 */
export const escalaAro = (anchoSprite: number) => (anchoSprite > 100 ? 2 : 1);

/** Prefijos de los assets que usa el tablero (las escenas y los iconos no hacen falta como texturas). */
const DEL_TABLERO = ["sprite-", "aro-", "loseta-", "cortado-", "obstaculo-"];

/** Imágenes que el tablero precarga como texturas (subconjunto de `todasLasImagenes`). */
export function imagenesTablero(): readonly {
  readonly clave: string;
  readonly imagen: ImagenArte;
}[] {
  return todasLasImagenes().filter((i) => DEL_TABLERO.some((p) => i.clave.startsWith(p)));
}

/** Imagen (con `src`) de una loseta en rombo, un obstáculo, un cortado o un aro; para el despliegue en SVG. */
export const imagenRombo = (assetId: string) => arteImagen(assetId, "rombo");
export const imagenObjeto = (assetId: string) => arteImagen(assetId);
export const imagenAro = (rango: number | undefined) =>
  aroDe(rango) ? aroImagen(rango as number) : undefined;

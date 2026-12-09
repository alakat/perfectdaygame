/**
 * Tablero Phaser 4 (DEC-002, DEC-020): dibuja el estado que le dan y anima los eventos de dominio en
 * cola. No calcula reglas: los resaltados le llegan ya calculados con rules-core (selection.ts).
 * Teselas generadas en código; el pixel art llega con el carril de arte (DEC-019).
 * DEC-077 (La Senda v2, carril U): toda unidad se pinta con su sprite (`spriteFor`, que nunca devuelve
 * vacío) sobre la base de su bando (óvalo azul el A, rombo rojo el B), con barra de PV, anillo dorado
 * en la activa e insignia de preparación; las capas de alcance llevan color, trama y borde.
 * DEC-042: capa de zona de peligro y respuesta a los golpes (número flotante, destello, sacudida).
 * DEC-052: capa de guía del tutorial (marco pulsante en las casillas objetivo del paso en curso).
 * DEC-084: insignia de apoyo en toda unidad con apoyo de un aliado sobre su casilla y, en cada golpe,
 * halo pulsante y línea desde las unidades que apoyan (ofensivas, hacia el atacante; defensivas, hacia el
 * defensor).
 * EXP-CARTUCHO (DEC-086, DEC-087): lienzo transparente (debajo, el fondo discreto de la página), `pixelArt` (sin
 * suavizado; la CSS lo escala pixelado), figuras con el sprite rasterizado a pocos píxeles (`art/pixel.ts`),
 * etiquetas en la fuente pixelada, silueta «rayos X» de la unidad tapada por un árbol (en vez de volver el árbol
 * translúcido) y clic al soltar sin arrastrar (el arrastre desplaza la cámara de `BoardView`).
 * EXP-ARTE, carril T (DEC-089, DEC-090): en la isométrica, los assets de pixel art aprobados, precargados como
 * texturas antes de crear la escena (sin parpadeo): sprite PNG de cuerpo entero por bando con los pies en el centro
 * del rombo, aro de veteranía bajo los pies, suelo de losetas y cortado de la región, y obstáculos de pie con
 * volumen ordenados por profundidad con las unidades. Lo que no cargue cae al arte procedural (DEC-039).
 * P-02 (DEC-077, DEC-086): la unidad activa lleva una punta de flecha dorada que flota sobre su cabeza con un pequeño
 * bote y un anillo dorado pulsante partido en dos mitades: la de atrás bajo el sprite y la de delante sobre la base y
 * el aro de veteranía (DEC-091), que antes tapaban el anillo. Sin bote ni pulso con `prefers-reduced-motion` o sin
 * animaciones. El resalte blanco de la unidad señalada (línea de tiempo, registro) usa el mismo anillo partido.
 * P-08: sin etiqueta del id («A1», «B2») sobre las unidades; queda invisible como ancla de las insignias.
 * D-6 (petición de Miki): la barra de vida es verde solo con la vida completa y roja en cuanto falta algo
 * (`tonoVida`); `barraDe` da su sitio para que la interfaz pinte encima la previsión del golpe.
 * A-08: lanzar un hechizo, ganar un estado y perderlo se ven (rótulo «Marchitar → Elvira», destello e icono del
 * estado). P-11: el ataque preparado tiene tres momentos propios: cargando (aura a los pies del atacante, línea
 * discontinua y marco en su objetivo o zona, del color de su banda en la línea de tiempo), impacto (embestida larga,
 * onda y sacudida) y fallo (rótulo con el motivo). Todo respeta `animSpeed` y `prefers-reduced-motion`.
 */
import * as Phaser from "phaser";
import type { Catalog } from "@perfectday/content";
import { shapeCells } from "@perfectday/rules-core";
import type { PasoMostrado } from "../game/reproduccion"; // A-02
import type { Cell, DomainEvent, MatchState, UnitState } from "@perfectday/rules-core";
import { artById, artFor, spriteFor, type DrawOp } from "../art/library";
import { FEEDBACK_STYLE, feedbackFor, type Feedback } from "../game/feedback";
import { COLOR_VIDA, tonoVida } from "../game/prevision"; // D-6
import { COLOR_ROTULO, rotuloDe, type Rotulo } from "../game/rotulos"; // A-08, P-11
import { apoyosDelGolpe, unidadesApoyadas, type ApoyosDelGolpe } from "../game/apoyos"; // DEC-084
import type { Highlights } from "../game/selection";
import type { ThreatZone } from "../game/threat";
import {
  ANILLO_ACTIVA,
  BASE_BANDO,
  CAPAS,
  LINEA_OSCURA,
  PELIGRO_TRAS_MOVER_ALPHA,
  type Capa,
} from "../ui/combate/capas";
import { AnimationQueue } from "./animationQueue";
import { drawArt } from "./artPhaser";
import { rasterizado } from "../art/pixel"; // EXP-CARTUCHO
import { arbol, cajaArbol, cajaRocas, rocas, semiejes, sueloIso } from "./iso"; // EXP-ISO
import type { Point, Projection } from "./projection";
import { claveTexturaSprite, iconoImagen } from "../art/assets"; // DEC-089
import {
  ANCLA,
  anclaObstaculo,
  aroDe,
  escalaAro,
  escalaObstaculo,
  imagenesTablero,
  obstaculoDe,
  REGION_POR_DEFECTO,
  type Region,
} from "./arteTablero"; // EXP-ARTE
import { pintarSueloArte } from "./sueloArte"; // EXP-ARTE

export interface BoardOptions {
  readonly projection: Projection;
  readonly catalog: Catalog;
  readonly state: MatchState;
  /** Factor de duración de animaciones; 0 = sin animación. */
  readonly animSpeed: number;
  /** DEC-053: `pointerType` distingue el toque («touch») del ratón (primer toque = pronóstico). */
  readonly onCellClick: (cell: Cell, pointerType?: string) => void;
  /** DEC-048: casilla bajo el puntero (null al salir del tablero); la usa el pronóstico de combate. */
  readonly onCellHover?: (cell: Cell | null) => void;
  readonly onIdleChange: (idle: boolean) => void;
  /** DEC-042: sin sacudidas ni desplazamientos decorativos (`prefers-reduced-motion`). */
  readonly reducedMotion?: boolean;
  /** DEC-042: aviso en el momento en que cada evento se muestra (lo usa el sonido). */
  readonly onEvent?: (e: DomainEvent) => void;
  /** EXP-ARTE: región de La Senda que viste el suelo, el cortado y los obstáculos; por defecto, La Marca. */
  readonly region?: Region;
}

/** DEC-084: colores del apoyo: verde (mejora) el ofensivo y turquesa el defensivo. */
const APOYO_OFENSIVO = 0x6fd486;
const APOYO_DEFENSIVO = 0x4fd1c5;

/** P-11: color del ataque preparado en curso (el de su banda en la línea de tiempo, `--pd-atacar`). */
const CARGA_COLOR = CAPAS.alcance.color;
/** A-08: clave de textura del icono de un estado (`hoja-estados`, DEC-089). */
const claveEstado = (stateId: string) => `estado:${stateId}`;

/** P-11: ataque preparado en curso que el tablero enseña. */
interface Carga {
  readonly accidentId: string;
  readonly attackerId: string;
  readonly targetId: string;
  readonly actionId: string;
  readonly ut: number;
}

/** Marco de las casillas objetivo del tutorial (DEC-052): blanco cálido, distinto de los resaltados. */
const GUIDE_COLOR = 0xfff3b0;

export const SIDE_COLOR = { A: BASE_BANDO.A.color, B: BASE_BANDO.B.color } as const;

/**
 * P-16 (DEC-101, propuesta): la fuente de los textos del tablero es la de la interfaz, leída del token único
 * `--pd-fuente-ui` (tokens.css); así, volver a la pixelada se hace en un solo sitio. Sin documento (tests), la estándar.
 */
const FUENTE_ESTANDAR = '"Atkinson Hyperlegible", system-ui, sans-serif';
const FUENTE =
  (typeof document !== "undefined" &&
    getComputedStyle(document.documentElement).getPropertyValue("--pd-fuente-ui").trim()) ||
  FUENTE_ESTANDAR;
/** EXP-CARTUCHO: píxeles de arte por lado del sprite en el tablero. */
const RES_SPRITE = 32;
/** EXP-CARTUCHO: desplazamiento (px de pantalla) a partir del cual pulsar y soltar es un arrastre, no un clic. */
const UMBRAL_ARRASTRE = 6;

const TERRAIN_COLOR: Record<string, number> = {
  "terrain.grass": 0x7fb256,
  "terrain.rock": 0x9a958c,
  "terrain.tree": 0x5f9a43,
};

/** Pseudoaleatorio estable por casilla para variar la decoración sin tocar el RNG de partida. */
const cellNoise = (x: number, y: number, k: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

const vecs = (pts: readonly Point[]) => pts.map((p) => new Phaser.Math.Vector2(p.x, p.y));

/** Punto dentro de un polígono convexo (casilla cenital o rombo isométrico). */
function inside(poly: readonly Point[], p: Point): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i] as Point;
    const b = poly[(i + 1) % poly.length] as Point;
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (Math.abs(cross) < 1e-9) continue;
    const s = Math.sign(cross);
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

/** Recorta el segmento p0→p1 al polígono convexo (Cyrus-Beck); null si queda fuera. */
function clip(poly: readonly Point[], p0: Point, p1: Point): [Point, Point] | null {
  let t0 = 0;
  let t1 = 1;
  const d = { x: p1.x - p0.x, y: p1.y - p0.y };
  // Orientación del polígono para que la normal apunte hacia dentro.
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i] as Point;
    const b = poly[(i + 1) % poly.length] as Point;
    area += a.x * b.y - b.x * a.y;
  }
  const o = area >= 0 ? 1 : -1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i] as Point;
    const b = poly[(i + 1) % poly.length] as Point;
    const n = { x: -(b.y - a.y) * o, y: (b.x - a.x) * o };
    const num = n.x * (p0.x - a.x) + n.y * (p0.y - a.y);
    const den = n.x * d.x + n.y * d.y;
    if (Math.abs(den) < 1e-12) {
      if (num < 0) return null;
      continue;
    }
    const t = -num / den;
    if (den > 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [
    { x: p0.x + d.x * t0, y: p0.y + d.y * t0 },
    { x: p0.x + d.x * t1, y: p0.y + d.y * t1 },
  ];
}

/** El icono de interfaz se pinta en el color dado (las recetas `ui.*` usan `currentColor`). */
function recolor(op: DrawOp, color: number): DrawOp {
  switch (op.op) {
    case "line":
      return { ...op, color };
    default:
      return { ...op, fill: color };
  }
}

function bounds(poly: readonly Point[]) {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** EXP-ISO: árbol o roca de dentro del mapa, objeto propio para ordenarse con las fichas. */
interface Decor {
  /** EXP-ARTE: imagen del obstáculo aprobado o, de respaldo, el dibujo procedural. */
  readonly obj: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
  /** EXP-ARTE: clave de textura del asset (null = procedural). */
  readonly arte: string | null;
  readonly cell: Cell;
  /** Caja en coordenadas de mundo. */
  readonly caja: { x0: number; x1: number; y0: number; y1: number };
}

/** Geometría de la figura respecto al centro de la casilla (cy: centro de la figura; size: radio). */
interface Figura {
  readonly r: number;
  readonly cy: number;
  readonly size: number;
}

interface Token {
  readonly container: Phaser.GameObjects.Container;
  /**
   * EXP-ISO: etiqueta, barra y cifra de PV en su propia capa por encima de árboles y rocas (la figura sí
   * se ordena por profundidad y puede quedar detrás de un árbol). Null en la cenital.
   */
  readonly hud: Phaser.GameObjects.Container | null;
  /** Destello del golpe: círculo blanco o, con sprite PNG, el sprite teñido de blanco (EXP-ARTE). */
  readonly flash: Phaser.GameObjects.Arc | Phaser.GameObjects.Image;
  readonly pvText: Phaser.GameObjects.Text;
  /** EXP-CARTUCHO: etiqueta del id (para refrescarla cuando carga la fuente). */
  readonly idText: Phaser.GameObjects.Text;
  /** EXP-CARTUCHO: silueta de la figura en la capa del HUD, visible solo si un árbol o roca la tapa. */
  readonly silueta: Phaser.GameObjects.Image | null;
  readonly pvBar: Phaser.GameObjects.Rectangle;
  readonly barWidth: number;
  /** D-6: centro de la barra de vida respecto al centro de la casilla (px de mundo) y su grosor. */
  readonly barY: number;
  readonly barAlto: number;
  /** D-6: PV que enseña ahora la barra (durante una animación va por delante del estado). */
  pv: number;
  /** Sprite que la unidad declara (`spriteId`, DEC-039), o null si usa el de su unidad o clase. */
  readonly sprite: string | null;
  /** Sprite con el que se pinta de verdad (`spriteFor`, nunca vacío; DEC-077). */
  readonly figura: string;
  /** EXP-ARTE: textura del sprite PNG con que se pinta (null = receta procedural de respaldo). */
  readonly arte: string | null;
  /** EXP-ARTE: aro de veteranía bajo los pies (null = sin aro). */
  readonly aro: string | null;
  /** EXP-ARTE: alto y medio ancho de la figura (px de mundo) y altura de sus pies respecto al centro del rombo. */
  readonly alto: number;
  readonly medioAncho: number;
  readonly pies: number;
  maxPv: number;
}

class BoardScene extends Phaser.Scene {
  private highlightGfx!: Phaser.GameObjects.Graphics;
  /** DEC-077: retícula de las casillas objetivo, en su propia capa para que lata. */
  private reticleGfx!: Phaser.GameObjects.Graphics;
  private reticlePulse: Phaser.Tweens.Tween | null = null;
  private threatGfx!: Phaser.GameObjects.Graphics;
  private guideGfx!: Phaser.GameObjects.Graphics;
  private guidePulse: Phaser.Tweens.Tween | null = null;
  /** Respuestas a golpes ya mostradas (E2E y depuración, DEC-042). */
  readonly shown: Feedback[] = [];
  /** DEC-084: quién apoyó en cada golpe mostrado (E2E y depuración). */
  readonly apoyosGolpe: ApoyosDelGolpe[] = [];
  /** DEC-084: unidades con insignia de apoyo y cuántos apoyos reciben (E2E y depuración). */
  apoyadas: Readonly<Record<string, number>> = {};
  private apoyoGfx!: Phaser.GameObjects.Graphics;
  private markerGfx!: Phaser.GameObjects.Graphics;
  /** P-11: aura, línea y marco de los ataques preparados en curso. */
  private cargaGfx!: Phaser.GameObjects.Graphics;
  private cargas: Carga[] = [];
  /** A-08, P-11: rótulos mostrados (E2E y depuración). */
  readonly rotulos: Rotulo[] = [];
  /** EXP-ISO: insignias de preparación sobre todo (solo se usa en la isométrica). */
  private insigniaGfx!: Phaser.GameObjects.Graphics;
  private readonly tokens = new Map<string, Token>();
  /** P-02: anillo partido de la activa (mitad trasera y delantera) y flecha sobre su cabeza. */
  private activaAtras!: Phaser.GameObjects.Graphics;
  private activaDelante!: Phaser.GameObjects.Graphics;
  private flechaGfx!: Phaser.GameObjects.Graphics;
  /** P-02: anillo partido del resalte de la unidad señalada. */
  private senaladaAtras!: Phaser.GameObjects.Graphics;
  private senaladaDelante!: Phaser.GameObjects.Graphics;
  /** P-02: fase del pulso de la activa (0..1) y su tween (null sin animación). */
  private readonly pulsoActiva = { k: 0 };
  private pulsoTween: Phaser.Tweens.Tween | null = null;
  /** P-02 (E2E y depuración): unidad marcada como activa y dónde está la punta de la flecha (mundo). */
  marcaActiva: {
    readonly unidad: string;
    readonly flecha: Point;
    /** Centro del anillo, a los pies de la unidad. */
    readonly pies: Point;
    readonly anillo: { readonly ancho: number; readonly alto: number };
    readonly animada: boolean;
  } | null = null;
  /** EXP-ISO: árboles y rocas con altura (solo en la vista isométrica). */
  private readonly decor: Decor[] = [];
  private resolveReady!: () => void;
  readonly ready = new Promise<void>((r) => (this.resolveReady = r));
  private hoverUnit: string | null = null;
  private current: MatchState;

  constructor(private readonly opts: BoardOptions) {
    super({ key: "tablero" });
    this.current = opts.state;
  }

  /** EXP-ARTE: texturas que no han cargado (se pintan en procedural). */
  readonly fallidas: string[] = [];

  /**
   * EXP-ARTE (DEC-089): precarga de los assets del tablero como texturas. Phaser no llama a `create` hasta que
   * terminan (o fallan), así que la primera imagen ya sale con el arte definitivo: sin parpadeo procedural → PNG.
   * Con `pixelArt` el filtro es NEAREST. Una textura que falla queda fuera y su pieza cae al procedural.
   */
  preload(): void {
    // A-08: iconos de los estados del catálogo, para enseñarlos al aplicarse y al perderse.
    for (const id of Object.keys(this.opts.catalog.states)) {
      const img = iconoImagen(id);
      if (img && !this.textures.exists(claveEstado(id))) this.load.image(claveEstado(id), img.src);
    }
    if (!this.iso) return;
    this.load.on("loaderror", (f: { key: string }) => this.fallidas.push(f.key));
    for (const { clave, imagen } of imagenesTablero())
      if (!this.textures.exists(clave)) this.load.image(clave, imagen.src);
  }

  private get region(): Region {
    return this.opts.region ?? REGION_POR_DEFECTO;
  }

  /** EXP-ARTE: la textura existe y cargó bien. */
  private hayTextura(clave: string | undefined): clave is string {
    return !!clave && this.textures.exists(clave) && !this.fallidas.includes(clave);
  }

  create(): void {
    this.drawTerrain();
    this.threatGfx = this.add.graphics().setDepth(0.5);
    this.highlightGfx = this.add.graphics().setDepth(1);
    this.reticleGfx = this.add.graphics().setDepth(1.2);
    this.markerGfx = this.add.graphics().setDepth(2);
    this.cargaGfx = this.add.graphics().setDepth(2.5); // P-11: a ras de suelo, bajo las unidades
    this.insigniaGfx = this.add.graphics().setDepth(50);
    this.guideGfx = this.add.graphics().setDepth(1.5); // DEC-052
    this.apoyoGfx = this.add.graphics().setDepth(50); // DEC-084: insignias de apoyo, sobre las unidades
    // P-02: anillos partidos (la profundidad de cada mitad se fija junto a la de la unidad) y flecha sobre todo.
    this.activaAtras = this.add.graphics();
    this.activaDelante = this.add.graphics();
    this.senaladaAtras = this.add.graphics();
    this.senaladaDelante = this.add.graphics();
    this.flechaGfx = this.add.graphics().setDepth(60);
    if (this.opts.animSpeed > 0 && !this.opts.reducedMotion) {
      this.pulsoTween = this.tweens.add({
        targets: this.pulsoActiva,
        k: 1,
        duration: 650,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        onUpdate: () => {
          this.pintarActiva();
          this.pintarCargas(); // P-11: el aura de quien carga late con el mismo pulso
        },
      });
    }
    this.sync(this.current);
    this.resolveReady();
  }

  private get iso(): boolean {
    return this.opts.projection.kind === "isometrica";
  }

  /** Dónde va la figura de una ficha respecto al centro de su casilla. */
  private figura(): Figura {
    const u = this.opts.projection.unit;
    if (!this.iso) {
      const r = u * 0.28;
      return { r, cy: -u * 0.1, size: r * 1.05 };
    }
    // EXP-ARTE: figura de referencia, el Soldado (96 px a escala 1) con los pies algo por delante del centro del
    // rombo; las insignias y los números flotantes se colocan respecto a ella.
    const r = u * 0.33;
    const size = 48;
    return { r, cy: this.piesIso() - size, size };
  }

  /** EXP-ARTE: altura (px) de los pies respecto al centro del rombo. */
  private piesIso(): number {
    return Math.round(semiejes(this.opts.projection).hh * ANCLA.pies);
  }

  /** Profundidad de dibujo de una ficha (y de los árboles y rocas en la isométrica). */
  private depthOf(c: Cell): number {
    return 10 + this.opts.projection.depth(c) / 1000;
  }

  /** Objetos que se mueven juntos al animar una ficha (la ficha y, en la isométrica, su HUD). */
  private partes(t: Token): Phaser.GameObjects.Container[] {
    return t.hud ? [t.container, t.hud] : [t.container];
  }

  private setTokenDepth(t: Token, c: Cell): void {
    const d = this.opts.projection.depth(c) / 1000;
    t.container.setDepth(10 + d);
    t.hud?.setDepth(40 + d);
  }

  /** EXP-ISO: suelo del diorama en textura y árboles y rocas como objetos ordenados por profundidad. */
  private drawTerrainIso(): void {
    const proj = this.opts.projection;
    const map = this.current.map;
    const region = this.region;
    // EXP-ARTE (DEC-089): suelo y cortado con los assets de la región en un lienzo 2D; lo que falte, procedural.
    let hecho = { meseta: false, cortado: false };
    if (typeof document !== "undefined") {
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.ceil(proj.width);
      lienzo.height = Math.ceil(proj.height);
      const ctx = lienzo.getContext("2d");
      if (ctx) {
        hecho = pintarSueloArte(ctx, proj, map, region, (k) =>
          this.hayTextura(k) ? (this.textures.get(k).getSourceImage() as CanvasImageSource) : null,
        );
        if (hecho.meseta || hecho.cortado) {
          this.textures.addCanvas("terreno-arte", lienzo);
        }
      }
    }
    if (!hecho.meseta || !hecho.cortado) {
      const g = this.add.graphics();
      sueloIso(g, proj, map, { cortado: !hecho.cortado, meseta: !hecho.meseta });
      g.generateTexture("terreno", proj.width, proj.height);
      g.destroy();
      this.add.image(0, 0, "terreno").setOrigin(0, 0).setDepth(0);
    }
    if (hecho.meseta || hecho.cortado)
      this.add
        .image(0, 0, "terreno-arte")
        .setOrigin(0, 0)
        .setDepth(hecho.meseta ? 0.1 : 0);
    const { hw, hh } = semiejes(proj);
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++) {
        const tid = map.terrain[y]?.[x] ?? "";
        if (tid !== "terrain.tree" && tid !== "terrain.rock") continue;
        const c = proj.cellToWorld([x, y]);
        const k = x * 31 + y * 7;
        const clave = obstaculoDe(region, tid);
        let obj: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
        let caja: { x0: number; x1: number; y0: number; y1: number };
        if (this.hayTextura(clave)) {
          // EXP-ARTE: obstáculo de pie con su volumen: la base, algo por delante del centro del rombo; a veces en
          // espejo para que no se repita.
          const base = anclaObstaculo(clave, hh);
          obj = this.add
            .image(Math.round(c.x), Math.round(c.y + base), clave)
            .setOrigin(0.5, 1)
            .setScale(escalaObstaculo(clave))
            .setFlipX(cellNoise(x, y, 5) < 0.5);
          const { displayWidth: w, displayHeight: h } = obj;
          caja = { x0: -w * 0.42, x1: w * 0.42, y0: base - h * 0.95, y1: base };
        } else {
          obj = this.add.graphics({ x: c.x, y: c.y });
          if (tid === "terrain.tree") arbol(obj, hw, k);
          else rocas(obj, hw, k);
          caja = tid === "terrain.tree" ? cajaArbol(hw) : cajaRocas(hw);
        }
        // Justo por debajo de una ficha en la misma casilla: la ficha queda delante de su árbol.
        obj.setDepth(this.depthOf([x, y]) - 0.0004);
        this.decor.push({
          obj,
          arte: this.hayTextura(clave) ? clave : null,
          cell: [x, y],
          caja: { x0: c.x + caja.x0, x1: c.x + caja.x1, y0: c.y + caja.y0, y1: c.y + caja.y1 },
        });
      }
  }

  /**
   * EXP-ISO: «rayos X»: un árbol o roca que está delante de una ficha y la tapa se vuelve translúcido,
   * para que ninguna unidad quede oculta.
   */
  private updateXray(): void {
    if (this.decor.length === 0) return;
    // EXP-ARTE: caja real de cada figura (pies y alto de su sprite).
    const cajas = [...this.tokens.values()].map((t) => ({
      x0: t.container.x - t.medioAncho * 0.8,
      x1: t.container.x + t.medioAncho * 0.8,
      // Solo cuenta como tapada si el obstáculo le cubre más de la mitad del cuerpo (no por tapar los pies).
      y0: t.container.y + t.pies - t.alto,
      y1: t.container.y + t.pies - t.alto * 0.5,
      cx: t.container.x,
      depth: t.container.depth,
    }));
    const tapadas = new Set<number>();
    for (const d of this.decor) {
      let tapa = false;
      // Las rocas procedurales son bajas: solo tapan los pies (no hace falta silueta). Las de los assets tienen
      // volumen (96 px) y sí pueden tapar a una unidad.
      const alto = d.arte !== null || d.caja.y1 - d.caja.y0 > this.opts.projection.unit;
      cajas.forEach((b, i) => {
        if (
          alto &&
          d.obj.depth > b.depth &&
          d.caja.x0 < b.x1 &&
          b.x0 < d.caja.x1 &&
          d.caja.y0 < b.y1 &&
          b.y0 < d.caja.y1 &&
          // EXP-ARTE: el eje de la unidad cae detrás del obstáculo (no basta con rozar su borde).
          b.cx > d.caja.x0 &&
          b.cx < d.caja.x1
        ) {
          tapa = true;
          tapadas.add(i);
        }
      });
      // EXP-CARTUCHO: el árbol que tapa apenas se aclara (ya no queda «fantasma»): la unidad se ve por su
      // silueta en la capa del HUD. Sobre una casilla con capa se aclara un poco para que se lea la capa.
      const conCapa = this.celdasConCapa.has(`${d.cell[0]},${d.cell[1]}`);
      // EXP-ARTE: con assets, el obstáculo que tapa baja a 0,72 (la unidad se adivina detrás y su silueta de bando
      // la remarca) sin llegar a «árbol fantasma».
      d.obj.setAlpha(tapa ? (d.arte ? 0.72 : 0.82) : conCapa ? 0.78 : 1);
    }
    [...this.tokens.values()].forEach((t, i) => t.silueta?.setVisible(tapadas.has(i)));
  }

  /** EXP-ISO: casillas con alguna capa pintada («x,y»), para aclarar sus árboles y rocas. */
  private celdasConCapa = new Set<string>();
  private capasResaltado: readonly Cell[] = [];
  /** EXP-CARTUCHO: casillas que se pueden pulsar ahora (destinos y objetivos). */
  private pulsables: readonly Cell[] = [];
  private capasPeligro: readonly Cell[] = [];

  private refreshCapas(): void {
    if (!this.iso) return;
    this.celdasConCapa = new Set(
      [...this.capasResaltado, ...this.capasPeligro].map((c) => `${c[0]},${c[1]}`),
    );
    this.updateXray();
  }

  /** EXP-ISO: árboles y rocas translúcidos ahora mismo (E2E y depuración). */
  translucidos(): number {
    return this.decor.filter((d) => d.obj.alpha < 1).length;
  }

  /**
   * EXP-ISO: casilla bajo un punto de mundo. En la isométrica, si el punto cae sobre la figura de una ficha
   * (que sobresale hacia la casilla de detrás), gana la ficha más cercana al espectador; si no, la casilla
   * del suelo. En la cenital es exactamente `worldToCell`.
   */
  pick(p: Point): Cell | null {
    const proj = this.opts.projection;
    if (!this.iso) return proj.worldToCell(p);
    let best: { cell: Cell; depth: number } | null = null;
    for (const [id, t] of this.tokens) {
      const unit = this.current.units[id];
      if (!unit?.alive) continue;
      const { x, y } = t.container;
      // EXP-ARTE: la caja real del sprite (de los pies a la cabeza).
      const dentro =
        Math.abs(p.x - x) <= Math.max(t.medioAncho * 0.75, 18) &&
        p.y >= y + t.pies - t.alto &&
        p.y <= y + t.pies + 6;
      if (dentro && (!best || t.container.depth > best.depth))
        best = { cell: unit.pos, depth: t.container.depth };
    }
    const suelo = proj.worldToCell(p);
    // EXP-CARTUCHO: con una acción elegida, si el suelo bajo el puntero es una casilla resaltada (destino u
    // objetivo) y la figura que asoma encima no lo es, manda el suelo: se pulsa el destino, no quien tapa.
    if (best && suelo) {
      const k = (c: Cell) => `${c[0]},${c[1]}`;
      const resaltadas = new Set(this.pulsables.map(k));
      if (resaltadas.has(k(suelo)) && !resaltadas.has(k(best.cell))) return suelo;
    }
    return best ? best.cell : suelo;
  }

  private drawTerrain(): void {
    if (this.iso) return this.drawTerrainIso();
    const { projection: proj } = this.opts;
    const map = this.current.map;
    // Se dibuja una vez y se convierte en textura: un Graphics se reteselaría en cada fotograma.
    const g = this.add.graphics();
    const deco = g;
    const u = proj.unit;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tid = map.terrain[y]?.[x] ?? "";
        const base = TERRAIN_COLOR[tid] ?? 0x8a8a8a;
        const shade = (x + y) % 2 === 0 ? 0 : 0x060606;
        g.fillStyle(base - shade, 1);
        g.fillPoints(vecs(proj.cellPolygon([x, y])), true);
        g.lineStyle(1, 0x000000, 0.18);
        g.strokePoints(vecs(proj.cellPolygon([x, y])), true);
      }
    }
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tid = map.terrain[y]?.[x] ?? "";
        const c = proj.cellToWorld([x, y]);
        if (tid === "terrain.tree") {
          deco.fillStyle(0x6b4a2b, 1);
          deco.fillRect(c.x - u * 0.05, c.y, u * 0.1, u * 0.28);
          deco.fillStyle(0x2f6b2a, 1);
          deco.fillCircle(c.x, c.y - u * 0.05, u * 0.26);
          deco.fillStyle(0x3f8a36, 1);
          deco.fillCircle(c.x - u * 0.08, c.y - u * 0.12, u * 0.12);
        } else if (tid === "terrain.rock") {
          deco.fillStyle(0x6e6a63, 1);
          deco.fillTriangle(
            c.x - u * 0.3,
            c.y + u * 0.22,
            c.x - u * 0.02,
            c.y - u * 0.25,
            c.x + u * 0.25,
            c.y + u * 0.22,
          );
          deco.fillStyle(0xbab5ab, 1);
          deco.fillTriangle(
            c.x - u * 0.12,
            c.y - u * 0.05,
            c.x - u * 0.02,
            c.y - u * 0.25,
            c.x + u * 0.06,
            c.y - u * 0.08,
          );
        } else {
          deco.fillStyle(0x5d8f3c, 1);
          for (let k = 0; k < 3; k++) {
            const dx = (cellNoise(x, y, k) - 0.5) * u * 0.7;
            const dy = (cellNoise(x, y, k + 7) - 0.5) * u * 0.7;
            deco.fillRect(c.x + dx, c.y + dy, 2, 4);
          }
        }
      }
    }
    g.generateTexture("terreno", proj.width, proj.height);
    g.destroy();
    this.add.image(0, 0, "terreno").setOrigin(0, 0).setDepth(0);
  }

  /** EXP-CARTUCHO: textura con el sprite rasterizado (una por sprite); null sin DOM de lienzo. */
  private texturaSprite(art: Parameters<typeof rasterizado>[0]): string | null {
    const clave = `spr:${art.id}@${RES_SPRITE}`;
    if (this.textures.exists(clave)) return clave;
    const lienzo = rasterizado(art, RES_SPRITE);
    if (!lienzo) return null;
    // Copia: Phaser se queda con el lienzo y la caché de `rasterizado` lo comparte con React.
    const copia = document.createElement("canvas");
    copia.width = lienzo.width;
    copia.height = lienzo.height;
    copia.getContext("2d")?.drawImage(lienzo, 0, 0);
    this.textures.addCanvas(clave, copia);
    return clave;
  }

  /** EXP-CARTUCHO: vuelve a pintar las etiquetas cuando termina de cargar la fuente pixelada. */
  refrescarTextos(): void {
    for (const t of this.tokens.values()) {
      t.idText.updateText();
      t.pvText.updateText();
    }
  }

  private createToken(unit: UnitState): Token {
    if (this.iso) return this.createTokenIso(unit);
    const u = this.opts.projection.unit;
    const r = u * 0.28;
    const cy = -u * 0.1; // la figura sube un poco para dejar sitio a la barra de PV dentro de la casilla
    const at = this.opts.projection.cellToWorld(unit.pos);
    // DEC-077: base del bando (nunca solo el color): óvalo el A, rombo el B, con línea oscura debajo.
    const bando = BASE_BANDO[unit.side];
    const baseY = cy + r * 0.85;
    const base = this.add.graphics();
    if (bando.forma === "ovalo") {
      base.fillStyle(LINEA_OSCURA, 0.85);
      base.fillEllipse(0, baseY, r * 2.1, r * 0.9);
      base.fillStyle(bando.color, 1);
      base.fillEllipse(0, baseY, r * 1.8, r * 0.62);
    } else {
      const dia = (w: number, h: number) =>
        [
          new Phaser.Math.Vector2(0, baseY - h),
          new Phaser.Math.Vector2(w, baseY),
          new Phaser.Math.Vector2(0, baseY + h),
          new Phaser.Math.Vector2(-w, baseY),
        ] as Phaser.Math.Vector2[];
      base.fillStyle(LINEA_OSCURA, 0.85);
      base.fillPoints(dia(r * 1.12, r * 0.5), true);
      base.fillStyle(bando.color, 1);
      base.fillPoints(dia(r * 0.95, r * 0.36), true);
    }
    const flash = this.add.circle(0, cy, r, 0xffffff).setAlpha(0);
    // DEC-077 (regla cerrada 7): siempre el sprite de `spriteFor(def, unitId)`; ya no hay inicial.
    const def = this.opts.catalog.units[unit.unitId];
    const declared = def ? artFor(def) : undefined;
    const art = spriteFor(def ?? { classId: "" }, unit.unitId);
    const figure = this.add.graphics();
    drawArt(figure, art.ops, 0, cy, r * 1.05);
    figure.setData("sprite", art.id);
    const idText = this.add
      .text(r * 1.05, cy - r * 0.85, unit.id, {
        fontFamily: FUENTE,
        fontSize: `${Math.max(9, Math.round(u * 0.17))}px`,
        color: "#ffffff",
        backgroundColor: "#00000099",
        padding: { x: 2, y: 0 },
      })
      .setOrigin(0.5)
      .setVisible(false); // P-08: sin «A1», «B2»… sobre la unidad
    const barWidth = u * 0.7;
    const barY = u * 0.3;
    const barBg = this.add
      .rectangle(0, barY, barWidth + 2, 6, LINEA_OSCURA, 0.85)
      .setStrokeStyle(1, 0x000000, 0.9);
    const pvBar = this.add.rectangle(-barWidth / 2, barY, barWidth, 4, 0x55d16a).setOrigin(0, 0.5);
    const pvText = this.add
      .text(0, u * 0.4, "", {
        fontFamily: FUENTE,
        fontSize: `${Math.max(9, Math.round(u * 0.17))}px`,
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5);
    const container = this.add.container(at.x, at.y, [
      base,
      figure,
      flash,
      idText,
      barBg,
      pvBar,
      pvText,
    ]);
    container.setDepth(10 + this.opts.projection.depth(unit.pos) / 1000);
    const token: Token = {
      container,
      hud: null,
      flash,
      pvText,
      idText,
      silueta: null,
      pvBar,
      barWidth,
      barY,
      barAlto: 6,
      pv: unit.maxPv - unit.damage,
      sprite: declared?.id ?? null,
      figura: art.id,
      arte: null,
      aro: null,
      alto: r * 2.1,
      medioAncho: r,
      pies: cy + r,
      maxPv: unit.maxPv,
    };
    this.setPv(token, unit.maxPv - unit.damage);
    return token;
  }

  /**
   * EXP-ISO: ficha de pie: base del bando aplanada en el suelo (óvalo el A, rombo 2:1 el B), figura que
   * sube desde el centro del rombo, etiqueta del id con el color del bando sobre la cabeza y barra de PV
   * a los pies con la cifra debajo.
   */
  private createTokenIso(unit: UnitState): Token {
    const { r, cy, size } = this.figura();
    const u = this.opts.projection.unit;
    const at = this.opts.projection.cellToWorld(unit.pos);
    const pies = this.piesIso();
    const bando = BASE_BANDO[unit.side];
    const def = this.opts.catalog.units[unit.unitId];
    const declared = def ? artFor(def) : undefined;
    const art = spriteFor(def ?? { classId: "" }, unit.unitId);
    // EXP-ARTE (DEC-087, DEC-089): sprite PNG de cuerpo entero con el color de su bando (A azul, B rojo).
    const claveArte = claveTexturaSprite(
      unit.unitId,
      def?.classId,
      unit.side === "A" ? "azul" : "rojo",
    );
    const arte = this.hayTextura(claveArte) ? claveArte : null;
    // EXP-ARTE (DEC-090): aro de veteranía según el rango de la unidad en la partida.
    const claveAro = aroDe(unit.rank);
    const aro = this.hayTextura(claveAro) ? claveAro : null;
    const tex = arte ? this.textures.get(arte).getSourceImage() : null;
    const alto = tex ? tex.height : size * 2;
    const medioAncho = tex ? tex.width / 2 : r * 1.1;
    // Base del bando (DEC-077: nunca solo el color): sombra y óvalo azul (A) o rombo rojo (B) a ras de suelo,
    // algo más ancha que el aro para que asome alrededor.
    const base = this.add.graphics();
    const anchoBase = Math.max(r * 2.2, medioAncho * 1.5);
    base.fillStyle(0x000000, 0.32);
    base.fillEllipse(0, pies + 2, anchoBase * 1.2, anchoBase * 0.55);
    if (bando.forma === "ovalo") {
      base.fillStyle(LINEA_OSCURA, 0.85);
      base.fillEllipse(0, pies, anchoBase, anchoBase * 0.46);
      base.fillStyle(bando.color, 1);
      base.fillEllipse(0, pies, anchoBase * 0.84, anchoBase * 0.33);
    } else {
      const dia = (w: number) =>
        [
          new Phaser.Math.Vector2(0, pies - w / 2),
          new Phaser.Math.Vector2(w, pies),
          new Phaser.Math.Vector2(0, pies + w / 2),
          new Phaser.Math.Vector2(-w, pies),
        ] as Phaser.Math.Vector2[];
      base.fillStyle(LINEA_OSCURA, 0.85);
      base.fillPoints(dia(anchoBase * 0.55), true);
      base.fillStyle(bando.color, 1);
      base.fillPoints(dia(anchoBase * 0.45), true);
    }
    const piezas: Phaser.GameObjects.GameObject[] = [base];
    if (aro) {
      // Detrás del sprite, centrado en los pies; a escala entera (doble bajo el Goliath).
      const img = this.add.image(0, pies, aro).setScale(escalaAro(medioAncho * 2));
      img.setData("aro", aro);
      piezas.push(img);
    }
    let figure: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
    let silueta: Phaser.GameObjects.Image | null;
    let flash: Phaser.GameObjects.Arc | Phaser.GameObjects.Image;
    const espejo = unit.side === "B";
    if (arte) {
      // Los pies (borde inferior del PNG) en el centro del rombo, a escala 1 (pixel art nítido).
      figure = this.add.image(0, pies, arte).setOrigin(0.5, 1).setFlipX(espejo);
      flash = this.add
        .image(0, pies, arte)
        .setOrigin(0.5, 1)
        .setFlipX(espejo)
        .setTint(0xffffff)
        .setTintMode(Phaser.TintModes.FILL)
        .setAlpha(0);
      silueta = this.add
        .image(0, pies, arte)
        .setOrigin(0.5, 1)
        .setFlipX(espejo)
        .setTint(unit.side === "A" ? 0x9cc8ff : 0xffa49a)
        .setTintMode(Phaser.TintModes.FILL)
        .setAlpha(0.45)
        .setVisible(false);
    } else {
      // Respaldo (DEC-039): la receta procedural rasterizada a pocos píxeles.
      flash = this.add.circle(0, cy, size, 0xffffff).setAlpha(0);
      const clave = this.texturaSprite(art);
      figure = clave
        ? this.add.image(0, cy, clave).setDisplaySize(size * 2.2, size * 2.2)
        : this.add.graphics();
      if (figure instanceof Phaser.GameObjects.Graphics) drawArt(figure, art.ops, 0, cy, size);
      if (espejo && figure instanceof Phaser.GameObjects.Image) figure.setFlipX(true);
      silueta = clave
        ? this.add
            .image(0, cy, clave)
            .setDisplaySize(size * 2.2, size * 2.2)
            .setFlipX(espejo)
            .setTint(unit.side === "A" ? 0x9cc8ff : 0xffa49a)
            .setTintMode(Phaser.TintModes.FILL)
            .setAlpha(0.42)
            .setVisible(false)
        : null;
    }
    figure.setData("sprite", art.id);
    piezas.push(figure, flash);
    const fs = Math.max(11, Math.round(u * 0.2));
    const idText = this.add
      .text(0, pies - alto - fs * 0.7, unit.id, {
        fontFamily: FUENTE,
        fontSize: `${fs}px`,
        color: "#ffffff",
        backgroundColor: unit.side === "A" ? "#1f4f9a" : "#9a2626",
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      // P-08: la etiqueta del id ya no se ve (distraía); sigue como ancla invisible de las insignias de apoyo y de
      // preparación, que flanquean el sitio que ocupaba (y dejan el centro a la flecha de la activa, P-02).
      .setVisible(false);
    const barWidth = u * 0.62;
    const barY = pies + r * 0.5;
    const barBg = this.add
      .rectangle(0, barY, barWidth + 4, 8, LINEA_OSCURA, 0.95)
      .setStrokeStyle(2, 0x0b1030, 1);
    const pvBar = this.add.rectangle(-barWidth / 2, barY, barWidth, 5, 0x55d16a).setOrigin(0, 0.5);
    const pvText = this.add
      .text(barWidth / 2 + 3, barY, "", {
        fontFamily: FUENTE,
        fontSize: `${fs}px`,
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5)
      // EXP-CARTUCHO: sin cifra de PV en el tablero (se pisaba con las vecinas); la dan la ventana de la unidad,
      // el pronóstico y la ficha.
      .setVisible(false);
    const container = this.add.container(at.x, at.y, piezas);
    const hud = this.add.container(at.x, at.y, [
      ...(silueta ? [silueta] : []),
      idText,
      barBg,
      pvBar,
      pvText,
    ]);
    const token: Token = {
      container,
      hud,
      flash,
      pvText,
      idText,
      silueta,
      pvBar,
      barWidth,
      barY,
      barAlto: 8,
      pv: unit.maxPv - unit.damage,
      sprite: declared?.id ?? null,
      figura: art.id,
      arte,
      aro,
      alto,
      medioAncho,
      pies: arte ? pies : cy + size,
      maxPv: unit.maxPv,
    };
    this.setTokenDepth(token, unit.pos);
    this.setPv(token, unit.maxPv - unit.damage);
    return token;
  }

  /** EXP-ARTE: textura PNG y aro con que se pinta cada unidad viva (null = procedural / sin aro); E2E. */
  arteUnidades(): Record<string, { readonly sprite: string | null; readonly aro: string | null }> {
    return Object.fromEntries(
      [...this.tokens].map(([id, t]) => [id, { sprite: t.arte, aro: t.aro }]),
    );
  }

  /** P-08: unidades con la etiqueta del id visible sobre la cabeza (debe quedar vacío); E2E. */
  etiquetasVisibles(): readonly string[] {
    return [...this.tokens].filter(([, t]) => t.idText.visible).map(([id]) => id);
  }

  /** EXP-ARTE: obstáculos con asset y con respaldo procedural, y texturas fallidas; E2E. */
  arteTerreno(): {
    readonly obstaculos: readonly (string | null)[];
    readonly fallidas: readonly string[];
    readonly tapadas: readonly string[];
    readonly translucidos: number;
  } {
    return {
      obstaculos: this.decor.map((d) => d.arte),
      fallidas: [...this.fallidas],
      tapadas: [...this.tokens].filter(([, t]) => t.silueta?.visible).map(([id]) => id),
      translucidos: this.translucidos(),
    };
  }

  /** Sprite que declara cada unidad viva (null = el de su unidad o clase); E2E y depuración (DEC-039). */
  sprites(): Record<string, string | null> {
    return Object.fromEntries([...this.tokens].map(([id, t]) => [id, t.sprite]));
  }

  /** Sprite con el que se pinta de verdad cada unidad viva (nunca null; DEC-077). */
  figuras(): Record<string, string> {
    return Object.fromEntries([...this.tokens].map(([id, t]) => [id, t.figura]));
  }

  private setPv(t: Token, pv: number): void {
    const v = Math.max(0, Math.round(pv)); // DEC-018: PV enteros
    t.pvText.setText(String(v));
    const f = t.maxPv > 0 ? Math.min(1, v / t.maxPv) : 0;
    t.pv = v;
    t.pvBar.width = t.barWidth * f;
    // D-6 (petición de Miki): verde solo con la vida completa; roja en cuanto falta algo. La longitud ya dice
    // cuánta queda: el color solo distingue de un vistazo a las unidades intactas.
    t.pvBar.fillColor = COLOR_VIDA[tonoVida(v, t.maxPv)];
  }

  /** D-6: barra de vida de cada unidad viva (PV, tono y color); E2E. */
  barras(): Record<
    string,
    { readonly pv: number; readonly maxPv: number; readonly tono: string; readonly color: number }
  > {
    return Object.fromEntries(
      [...this.tokens].map(([id, t]) => [
        id,
        { pv: t.pv, maxPv: t.maxPv, tono: tonoVida(t.pv, t.maxPv), color: t.pvBar.fillColor },
      ]),
    );
  }

  /** D-6: centro y tamaño (px de mundo) de la barra de vida de una unidad viva; null si no está en el tablero. */
  barraDe(id: string): { x: number; y: number; ancho: number; alto: number } | null {
    const t = this.tokens.get(id);
    if (!t) return null;
    const o = t.hud ?? t.container;
    return { x: o.x, y: o.y + t.barY, ancho: t.barWidth + 4, alto: t.barAlto };
  }

  /** Coloca todo exactamente según el estado (fin de cada lote de eventos o instantánea). */
  sync(state: MatchState): void {
    this.current = state;
    for (const id of state.unitOrder) {
      const unit = state.units[id];
      if (!unit) continue;
      let t = this.tokens.get(id);
      if (!unit.alive) {
        if (t) {
          t.container.destroy();
          t.hud?.destroy();
          this.tokens.delete(id);
        }
        continue;
      }
      if (!t) {
        t = this.createToken(unit);
        this.tokens.set(id, t);
      }
      const at = this.opts.projection.cellToWorld(unit.pos);
      for (const o of this.partes(t)) o.setPosition(at.x, at.y).setAlpha(1).setScale(1);
      this.setTokenDepth(t, unit.pos);
      t.maxPv = unit.maxPv;
      this.setPv(t, unit.maxPv - unit.damage);
    }
    // P-11: los ataques preparados en curso salen de la pila.
    this.cargas = state.stack.flatMap((a) =>
      a.kind === "preparedAttack"
        ? [
            {
              accidentId: a.id,
              attackerId: a.unitId,
              targetId: a.targetId,
              actionId: a.actionId,
              ut: a.ut,
            },
          ]
        : [],
    );
    this.drawMarkers();
  }

  /**
   * DEC-077 (regla cerrada 5): relleno, trama y borde de una capa en cada casilla. Bajo el borde de
   * color va una línea oscura más ancha. Las tramas se dibujan con primitivas de Graphics.
   */
  private paintLayer(
    g: Phaser.GameObjects.Graphics,
    cells: readonly Cell[],
    capa: Capa,
    alpha = capa.alpha,
  ): void {
    const u = this.opts.projection.unit;
    for (const c of cells) {
      const pts = this.opts.projection.cellPolygon(c);
      const poly = vecs(pts);
      g.fillStyle(capa.color, alpha);
      g.fillPoints(poly, true);
      const bb = bounds(pts);
      if (capa.trama === "puntos") {
        // Puntos blancos en rejilla: suben la luminancia (se distinguen del alcance en grises).
        const step = u * 0.2;
        g.fillStyle(0xffffff, 0.9);
        for (let y = bb.y0 + step / 2; y < bb.y1; y += step)
          for (let x = bb.x0 + step / 2; x < bb.x1; x += step)
            if (inside(pts, { x, y })) g.fillCircle(x, y, u * 0.05);
      } else if (capa.trama === "rayas") {
        // Rayas oscuras a 45°: bajan la luminancia.
        const step = u * 0.2;
        g.lineStyle(Math.max(1.5, u * 0.045), LINEA_OSCURA, capa.id === "peligro" ? 0.45 : 0.55);
        const h = bb.y1 - bb.y0;
        for (let x = bb.x0 - h; x < bb.x1; x += step) {
          const seg = clip(pts, { x, y: bb.y1 }, { x: x + h, y: bb.y0 });
          if (seg) g.lineBetween(seg[0].x, seg[0].y, seg[1].x, seg[1].y);
        }
      }
      if (capa.borde === "continuo") {
        g.lineStyle(6, LINEA_OSCURA, 0.75);
        g.strokePoints(poly, true);
        g.lineStyle(3.5, capa.color, 1);
        g.strokePoints(poly, true);
      } else if (capa.borde === "discontinuo") {
        g.lineStyle(5, LINEA_OSCURA, 0.6);
        g.strokePoints(poly, true);
        g.lineStyle(3, capa.color, 1);
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i] as Point;
          const b = pts[(i + 1) % pts.length] as Point;
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          const dash = u * 0.14;
          for (let t = 0; t < len; t += dash * 2) {
            const t2 = Math.min(len, t + dash);
            g.lineBetween(
              a.x + ((b.x - a.x) * t) / len,
              a.y + ((b.y - a.y) * t) / len,
              a.x + ((b.x - a.x) * t2) / len,
              a.y + ((b.y - a.y) * t2) / len,
            );
          }
        }
      } else if (capa.borde === "fino") {
        g.lineStyle(3, LINEA_OSCURA, 0.5);
        g.strokePoints(poly, true);
        g.lineStyle(1.5, capa.color, 1);
        g.strokePoints(poly, true);
      }
    }
  }

  /** DEC-077: retícula de cuatro esquinas sobre cada objetivo válido. */
  private paintReticle(cells: readonly Cell[]): void {
    const g = this.reticleGfx;
    const u = this.opts.projection.unit;
    for (const c of cells) {
      const pts = this.opts.projection.cellPolygon(c);
      const ctr = this.opts.projection.cellToWorld(c);
      for (const p of pts) {
        // Esquina a un 80 % del centro, con dos brazos hacia los vértices vecinos.
        const k = { x: ctr.x + (p.x - ctr.x) * 0.82, y: ctr.y + (p.y - ctr.y) * 0.82 };
        const i = pts.indexOf(p);
        const prev = pts[(i + pts.length - 1) % pts.length] as Point;
        const next = pts[(i + 1) % pts.length] as Point;
        const arm = (q: Point) => {
          const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
          return {
            x: k.x + ((q.x - p.x) / len) * u * 0.22,
            y: k.y + ((q.y - p.y) / len) * u * 0.22,
          };
        };
        for (const [w, col] of [
          [6, LINEA_OSCURA],
          [3.5, CAPAS.objetivo.color],
        ] as const) {
          g.lineStyle(w, col, 1);
          const a1 = arm(prev);
          const a2 = arm(next);
          g.lineBetween(a1.x, a1.y, k.x, k.y);
          g.lineBetween(k.x, k.y, a2.x, a2.y);
        }
      }
    }
  }

  setHighlights(h: Highlights): void {
    const g = this.highlightGfx;
    if (!g) return;
    g.clear();
    this.reticleGfx.clear();
    this.reticlePulse?.stop();
    this.reticlePulse = null;
    this.reticleGfx.setAlpha(1);
    this.paintLayer(g, h.reach, CAPAS.alcance);
    this.paintLayer(g, h.move, CAPAS.mover);
    this.paintLayer(g, h.target, CAPAS.objetivo);
    this.paintReticle(h.target);
    this.capasResaltado = [...h.reach, ...h.move, ...h.target];
    this.pulsables = [...h.move, ...h.target];
    this.refreshCapas(); // EXP-ISO
    // La retícula late salvo sin animaciones o con `prefers-reduced-motion` (regla cerrada 10).
    if (h.target.length > 0 && this.opts.animSpeed > 0 && !this.opts.reducedMotion) {
      this.reticlePulse = this.tweens.add({
        targets: this.reticleGfx,
        alpha: 0.35,
        duration: 600,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  /** DEC-042: zona de peligro en dos intensidades (alcance ahora / alcance tras mover); null la borra. */
  setThreat(zone: ThreatZone | null): void {
    const g = this.threatGfx;
    if (!g) return;
    g.clear();
    this.capasPeligro = zone ? [...zone.now, ...zone.afterMove] : [];
    this.refreshCapas(); // EXP-ISO
    if (!zone) return;
    // DEC-077: magenta con rayas y borde fino; «tras mover» más tenue y sin borde.
    this.paintLayer(
      g,
      zone.afterMove,
      { ...CAPAS.peligro, borde: "ninguno" },
      PELIGRO_TRAS_MOVER_ALPHA,
    );
    this.paintLayer(g, zone.now, CAPAS.peligro);
  }

  /** Si el marco de guía o la retícula están latiendo (el bucle de render no debe dormirse). DEC-052 */
  get pulsing(): boolean {
    // P-02: con la flecha y el anillo de la activa animados, el bucle tampoco duerme mientras haya activa.
    return (
      this.guidePulse !== null ||
      this.reticlePulse !== null ||
      (this.pulsoTween !== null && this.marcaActiva !== null)
    );
  }

  /**
   * DEC-052: marco en las casillas objetivo del paso del tutorial. Late salvo sin animaciones o con
   * `prefers-reduced-motion`, en cuyo caso es fijo. Lista vacía = sin marco.
   */
  setGuideCells(cells: readonly Cell[]): void {
    const g = this.guideGfx;
    if (!g) return;
    g.clear();
    this.guidePulse?.stop();
    this.guidePulse = null;
    g.setAlpha(1);
    for (const c of cells) {
      const poly = vecs(this.opts.projection.cellPolygon(c));
      g.lineStyle(4, GUIDE_COLOR, 1);
      g.strokePoints(poly, true);
    }
    if (cells.length > 0 && this.opts.animSpeed > 0 && !this.opts.reducedMotion) {
      this.guidePulse = this.tweens.add({
        targets: g,
        alpha: 0.25,
        duration: 650,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  setHoverUnit(id: string | null): void {
    this.hoverUnit = id;
    this.drawMarkers();
  }

  private drawMarkers(): void {
    const g = this.markerGfx;
    if (!g) return;
    g.clear();
    const u = this.opts.projection.unit;
    const posOf = (id: string) => {
      const unit = this.current.units[id];
      if (!unit?.alive) return null;
      const t = this.tokens.get(unit.id);
      return t
        ? { x: t.container.x, y: t.container.y }
        : this.opts.projection.cellToWorld(unit.pos);
    };
    const iso = this.iso;
    const fig = this.figura();
    // P-02 (DEC-077): anillo partido y flecha de la activa; resalte blanco de la señalada con el mismo anillo.
    this.pintarActiva();
    // DEC-077: insignia de preparación sobre quien tiene un ataque preparado en curso.
    const icon = artById("ui.tiempo.carga");
    const preparing = new Set(
      this.current.stack.filter((a) => a.kind === "preparedAttack").map((a) => a.unitId),
    );
    this.preparing = [...preparing];
    // EXP-ISO: en la isométrica la insignia va en la capa de insignias, por encima de figuras y árboles.
    const ig = iso ? this.insigniaGfx : g;
    if (iso) ig.clear();
    for (const id of preparing) {
      const at = posOf(id);
      if (!at) continue;
      const g = ig;
      // EXP-ARTE: con sprite PNG, a la derecha de la etiqueta del id (sobre la cabeza, sin tapar a la vecina).
      const sobre = iso ? this.junto(id, 1) : null;
      const bx = sobre ? sobre.x : iso ? at.x - fig.size * 1.05 : at.x - u * 0.3;
      const by = sobre ? sobre.y : iso ? at.y + fig.cy - fig.size * 0.55 : at.y - u * 0.42;
      g.fillStyle(LINEA_OSCURA, 0.9);
      g.fillCircle(bx, by, u * 0.15);
      g.lineStyle(2, CAPAS.alcance.color, 1);
      g.strokeCircle(bx, by, u * 0.15);
      if (icon)
        drawArt(
          g,
          icon.ops.map((op) => recolor(op, CAPAS.alcance.color)),
          bx,
          by,
          u * 0.11,
        );
    }
    this.drawSupportBadges(posOf);
    this.pintarCargas(); // P-11
    this.updateXray(); // EXP-ISO
  }

  /**
   * P-11: mientras carga, la unidad se ve «cargando»: aura naranja que late a sus pies, línea discontinua hasta su
   * objetivo y marco en la casilla (o en la zona, si el arma golpea en área) donde caerá el golpe. Es el mismo
   * naranja rayado de su banda en la línea de tiempo; al señalar la banda (o la unidad), el enlace se refuerza.
   */
  private pintarCargas(): void {
    const g = this.cargaGfx;
    if (!g) return;
    g.clear();
    const proj = this.opts.projection;
    const k = this.pulsoActiva.k;
    for (const c of this.cargas) {
      const ta = this.tokens.get(c.attackerId);
      const objetivo = this.current.units[c.targetId];
      if (!ta || !objetivo) continue;
      const fuerte = this.hoverUnit === c.attackerId || this.hoverUnit === c.targetId;
      const alfa = fuerte ? 1 : 0.8;
      const dy = this.iso ? this.piesIso() : -proj.unit * 0.1;
      const a = { x: ta.container.x, y: ta.container.y + dy };
      // Aura: disco tenue y dos anillos que laten.
      const ancho = this.anchoAnillo(ta) * (0.74 + 0.14 * k);
      const alto = this.iso ? ancho * 0.5 : ancho;
      g.fillStyle(CARGA_COLOR, 0.2 + 0.14 * k);
      g.fillEllipse(a.x, a.y, ancho, alto);
      g.lineStyle(5, LINEA_OSCURA, 0.7 * alfa);
      g.strokeEllipse(a.x, a.y, ancho, alto);
      g.lineStyle(3, CARGA_COLOR, alfa);
      g.strokeEllipse(a.x, a.y, ancho, alto);
      g.lineStyle(2, 0xffe2b8, (0.9 - 0.5 * k) * alfa);
      g.strokeEllipse(a.x, a.y, ancho * 0.62, alto * 0.62);
      // Objetivo o zona: marco discontinuo en cada casilla donde caerá el golpe.
      for (const cell of this.celdasDeCarga(c)) {
        const poly = proj.cellPolygon(cell);
        g.fillStyle(CARGA_COLOR, 0.14);
        g.fillPoints(vecs(poly), true);
        for (let i = 0; i < poly.length; i++)
          this.discontinua(g, poly[i] as Point, poly[(i + 1) % poly.length] as Point, alfa, 3);
      }
      // Enlace: línea discontinua del atacante a su objetivo.
      const tt = this.tokens.get(c.targetId);
      const b = tt ? { x: tt.container.x, y: tt.container.y + dy } : proj.cellToWorld(objetivo.pos);
      this.discontinua(g, a, b, alfa, fuerte ? 4 : 3);
    }
  }

  /** P-11: tramo discontinuo naranja con línea oscura debajo (se separa de cualquier terreno). */
  private discontinua(
    g: Phaser.GameObjects.Graphics,
    p: Point,
    q: Point,
    alfa: number,
    grosor: number,
  ): void {
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (len < 1) return;
    const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len];
    for (let d = 0; d < len; d += 14) {
      const e = Math.min(len, d + 8);
      const [x0, y0, x1, y1] = [p.x + ux * d, p.y + uy * d, p.x + ux * e, p.y + uy * e];
      g.lineStyle(grosor + 2, LINEA_OSCURA, 0.75 * alfa);
      g.lineBetween(x0, y0, x1, y1);
      g.lineStyle(grosor, CARGA_COLOR, alfa);
      g.lineBetween(x0, y0, x1, y1);
    }
  }

  /** P-11: casillas donde caerá un ataque preparado: la del objetivo y, si el arma golpea en área, su zona. */
  private celdasDeCarga(c: Carga): readonly Cell[] {
    const objetivo = this.current.units[c.targetId];
    if (!objetivo) return [];
    const area = this.opts.catalog.weapons[c.actionId]?.area;
    const zona = area ? shapeCells(area, objetivo.pos, this.current.map) : [];
    return [
      objetivo.pos,
      ...zona.filter((z) => z[0] !== objetivo.pos[0] || z[1] !== objetivo.pos[1]),
    ];
  }

  /** P-11: ataques preparados que el tablero enseña cargando, con su objetivo y las casillas marcadas; E2E. */
  cargasVisibles(): readonly (Carga & { readonly celdas: readonly Cell[] })[] {
    return this.cargas.map((c) => ({ ...c, celdas: this.celdasDeCarga(c) }));
  }

  /** Unidades con insignia de preparación (E2E y depuración). */
  preparing: string[] = [];

  /**
   * P-02: elipse a ras de suelo partida en dos mitades: la trasera (arriba en pantalla) justo debajo de la unidad y
   * la delantera justo encima, de modo que rodea los pies sin que la tapen la base de bando ni el aro de veteranía.
   */
  private anilloPartido(
    atras: Phaser.GameObjects.Graphics,
    delante: Phaser.GameObjects.Graphics,
    t: Token,
    color: number,
    grosor: number,
    ancho: number,
    alfa: number,
  ): { ancho: number; alto: number } {
    const x = t.container.x;
    const y = t.container.y + (this.iso ? this.piesIso() : -this.opts.projection.unit * 0.1);
    const alto = this.iso ? ancho * 0.5 : ancho;
    const d = t.container.depth;
    atras.setDepth(d - 0.0001);
    delante.setDepth(d + 0.0001);
    const mitad = (desde: number): Phaser.Math.Vector2[] => {
      const pts: Phaser.Math.Vector2[] = [];
      for (let i = 0; i <= 24; i++) {
        const a = desde + (Math.PI * i) / 24;
        pts.push(
          new Phaser.Math.Vector2(x + (ancho / 2) * Math.cos(a), y + (alto / 2) * Math.sin(a)),
        );
      }
      return pts;
    };
    for (const [g, desde] of [
      [atras, Math.PI],
      [delante, 0],
    ] as const) {
      const pts = mitad(desde);
      g.lineStyle(grosor + 3, LINEA_OSCURA, 0.85 * alfa);
      g.strokePoints(pts, false);
      g.lineStyle(grosor, color, alfa);
      g.strokePoints(pts, false);
    }
    return { ancho, alto };
  }

  /** P-02: ancho del anillo de una unidad: más que su base de bando y su aro de veteranía. */
  private anchoAnillo(t: Token): number {
    const u = this.opts.projection.unit;
    if (!this.iso) return u * 0.86;
    const fig = this.figura();
    return Math.max(fig.r * 3.3, t.medioAncho * 2.1);
  }

  /**
   * P-02: punta de flecha dorada (con contorno oscuro y brillo) que apunta a la cabeza de la activa y flota con un
   * pequeño bote; anillo dorado pulsante a sus pies. `pulsoActiva.k` (0..1) mueve ambos; fijo sin animación.
   */
  private pintarActiva(): void {
    if (!this.activaAtras) return;
    for (const g of [
      this.activaAtras,
      this.activaDelante,
      this.senaladaAtras,
      this.senaladaDelante,
      this.flechaGfx,
    ])
      g.clear();
    const hover = this.hoverUnit ? this.tokens.get(this.hoverUnit) : undefined;
    if (hover && this.hoverUnit !== this.current.active?.unitId)
      this.anilloPartido(
        this.senaladaAtras,
        this.senaladaDelante,
        hover,
        0xffffff,
        3,
        this.anchoAnillo(hover),
        1,
      );
    const id = this.current.active?.unitId;
    const unit = id ? this.current.units[id] : undefined;
    const t = id && unit?.alive ? this.tokens.get(id) : undefined;
    if (!id || !t) {
      this.marcaActiva = null;
      return;
    }
    const k = this.pulsoActiva.k;
    const anillo = this.anilloPartido(
      this.activaAtras,
      this.activaDelante,
      t,
      ANILLO_ACTIVA,
      4,
      this.anchoAnillo(t) * (1 + 0.1 * k),
      1 - 0.35 * k,
    );
    // Flecha: tamaño fijo en px de mundo, con la punta a unos px sobre la cabeza del sprite.
    const u = this.opts.projection.unit;
    const cabeza = this.iso ? t.container.y + t.pies - t.alto : t.container.y - u * 0.42;
    const w = this.iso ? 19 : 10;
    const h = this.iso ? 21 : 11;
    // Sin salirse por arriba del lienzo (un Goliat en la casilla del fondo): la flecha baja lo justo.
    const tip = { x: t.container.x, y: Math.max(h * 1.3 + 4, cabeza - 6 - 6 * k) };
    const g = this.flechaGfx;
    const tri = (dx: number, dy: number, s: number) => [
      new Phaser.Math.Vector2(tip.x + dx, tip.y + dy),
      new Phaser.Math.Vector2(tip.x + dx - w * s, tip.y + dy - h * s),
      new Phaser.Math.Vector2(tip.x + dx + w * s, tip.y + dy - h * s),
    ];
    g.fillStyle(LINEA_OSCURA, 0.95);
    g.fillPoints(tri(0, 3, 1.28), true);
    g.fillStyle(ANILLO_ACTIVA, 1);
    g.fillPoints(tri(0, 0, 1), true);
    // Brillo en la cara izquierda (luz de arriba a la izquierda, como el resto del pixel art).
    g.fillStyle(0xfff3b0, 1);
    g.fillPoints(
      [
        new Phaser.Math.Vector2(tip.x - 2, tip.y - 4),
        new Phaser.Math.Vector2(tip.x - w + 4, tip.y - h + 2),
        new Phaser.Math.Vector2(tip.x - 2, tip.y - h + 2),
      ],
      true,
    );
    this.marcaActiva = {
      unidad: id,
      flecha: tip,
      pies: {
        x: t.container.x,
        y: t.container.y + (this.iso ? this.piesIso() : -u * 0.1),
      },
      anillo,
      animada: this.pulsoTween !== null,
    };
  }

  /**
   * EXP-ARTE: punto (mundo) junto a la etiqueta del id de una unidad con sprite PNG, a su izquierda (`lado` -1) o
   * derecha (1), para las insignias de apoyo y de preparación; null si la unidad no tiene sprite PNG.
   */
  private junto(id: string, lado: -1 | 1): Point | null {
    const t = this.tokens.get(id);
    if (!t?.arte || !t.hud) return null;
    const r = this.opts.projection.unit * 0.15;
    return {
      x: t.hud.x + t.idText.x + lado * (t.idText.displayWidth / 2 + r + 3),
      y: t.hud.y + t.idText.y,
    };
  }

  /** DEC-084: insignia de apoyo (icono de apoyo en verde) a la izquierda de cada unidad apoyada. */
  private drawSupportBadges(posOf: (id: string) => Point | null): void {
    const g = this.apoyoGfx;
    if (!g) return;
    g.clear();
    const u = this.opts.projection.unit;
    this.apoyadas = unidadesApoyadas(this.current, this.opts.catalog);
    const icon = artById("ui.combate.apoyo");
    for (const id of Object.keys(this.apoyadas)) {
      const at = posOf(id);
      if (!at) continue;
      const fig = this.figura();
      // EXP-ARTE: con sprite PNG, a la izquierda de la etiqueta del id (antes caía sobre el cuerpo de la vecina).
      const sobre = this.iso ? this.junto(id, -1) : null;
      const bx = sobre ? sobre.x : this.iso ? at.x - fig.size * 1.1 : at.x - u * 0.36;
      const by = sobre ? sobre.y : this.iso ? at.y + fig.cy + fig.size * 0.4 : at.y + u * 0.04;
      g.fillStyle(LINEA_OSCURA, 0.9);
      g.fillCircle(bx, by, u * 0.13);
      g.lineStyle(2, APOYO_OFENSIVO, 1);
      g.strokeCircle(bx, by, u * 0.13);
      if (icon)
        drawArt(
          g,
          icon.ops.map((op) => recolor(op, APOYO_OFENSIVO)),
          bx,
          by,
          u * 0.09,
        );
    }
  }

  /** DEC-084: pares (quien apoya, apoyada, color) de un golpe. */
  private paresApoyo(a: ApoyosDelGolpe): readonly (readonly [string, string, number])[] {
    return [
      ...a.ofensivos.map((p) => [p, a.atacante, APOYO_OFENSIVO] as const),
      ...a.defensivos.map((p) => [p, a.defensor, APOYO_DEFENSIVO] as const),
    ];
  }

  /** DEC-084: pinta el halo y la línea de cada par con la fase `k` (0 = recién empezado, 1 = apagado). */
  private pintarApoyo(
    capa: Phaser.GameObjects.Graphics,
    pares: readonly (readonly [string, string, number])[],
    k: number,
  ): void {
    const u = this.opts.projection.unit;
    capa.clear();
    for (const [p, q, color] of pares) {
      const tp = this.tokens.get(p);
      const tq = this.tokens.get(q);
      if (!tp || !tq) continue;
      const y = this.iso ? this.figura().cy : -u * 0.1;
      const [x0, y0, x1, y1] = [
        tp.container.x,
        tp.container.y + y,
        tq.container.x,
        tq.container.y + y,
      ];
      capa.lineStyle(7, LINEA_OSCURA, 0.6 * (1 - k));
      capa.lineBetween(x0, y0, x1, y1);
      capa.lineStyle(4, color, 1 - k * 0.7);
      capa.lineBetween(x0, y0, x1, y1);
      const r = u * (0.4 + 0.14 * k);
      capa.lineStyle(6, LINEA_OSCURA, 0.7 * (1 - k));
      capa.strokeCircle(x0, y0, r);
      capa.lineStyle(4, color, 1 - k);
      capa.strokeCircle(x0, y0, r);
    }
  }

  /**
   * DEC-084: efecto del apoyo en un golpe: halo que late en cada unidad que apoya y línea hasta la apoyada
   * (el atacante para los ofensivos; el defensor para los defensivos). Dura lo que la embestida.
   */
  private async showSupport(a: ApoyosDelGolpe): Promise<void> {
    const pares = this.paresApoyo(a);
    if (pares.length === 0) return;
    const capa = this.add.graphics().setDepth(9.5);
    this.pintarApoyo(capa, pares, 0);
    const marcador = { k: 0 };
    await this.tween({
      targets: marcador,
      k: 1,
      duration: 520 * this.opts.animSpeed,
      onUpdate: () => this.pintarApoyo(capa, pares, marcador.k),
    });
    capa.destroy();
  }

  /** DEC-084 (E2E y depuración): pinta el efecto de un golpe con apoyo, fijo durante `ms`. */
  apoyoFijo(a: ApoyosDelGolpe, ms: number): void {
    const capa = this.add.graphics().setDepth(9.5);
    this.pintarApoyo(capa, this.paresApoyo(a), 0);
    this.time.delayedCall(ms, () => capa.destroy());
  }

  // ---- Animaciones de eventos -------------------------------------------------------------------

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({ ...cfg, onComplete: () => resolve() });
    });
  }

  private floatText(
    at: Point,
    text: string,
    color: string,
    scale = 1,
    ms = 650,
    subir = 0.5,
    sub?: string,
    /** Tamaño de la segunda línea respecto de la primera. */
    subEscala = 0.72,
  ): Promise<void> {
    const reduced = this.opts.reducedMotion === true;
    const fig = this.figura();
    const u = this.opts.projection.unit;
    const y0 = this.iso ? at.y + fig.cy - fig.size : at.y - u * 0.3;
    const estilo = {
      fontFamily: FUENTE,
      fontStyle: "bold",
      color,
      stroke: "#000000",
      strokeThickness: 4,
      align: "center",
    } as const;
    const t = this.add
      .text(at.x, y0, text, { ...estilo, fontSize: `${Math.round(u * 0.3 * scale)}px` })
      .setOrigin(0.5, 1)
      .setDepth(100);
    const piezas: Phaser.GameObjects.Text[] = [t];
    // A-08, P-11: segunda línea más pequeña (el motivo), partida para que el rótulo no sea más ancho que tres casillas.
    if (sub)
      piezas.push(
        this.add
          .text(at.x, y0, sub, {
            ...estilo,
            color: "#ffffff",
            fontSize: `${Math.max(11, Math.round(u * 0.3 * scale * subEscala))}px`,
            wordWrap: { width: u * 3.2 },
          })
          .setOrigin(0.5, 0)
          .setDepth(100),
      );
    // Sin salirse por los lados ni por arriba del lienzo (rótulos largos junto al borde).
    const medio = Math.max(...piezas.map((p) => p.displayWidth)) / 2 + 4;
    const x = Math.min(Math.max(medio, at.x), Math.max(medio, this.opts.projection.width - medio));
    const y = Math.max(t.displayHeight + 2, y0 + t.displayHeight / 2);
    for (const p of piezas) p.setPosition(x, y);
    // Con movimiento reducido el número no sube: solo se desvanece.
    const sube = reduced ? 0 : Math.min(u * subir, y - t.displayHeight - 2);
    return this.tween({
      targets: piezas,
      y: y - sube,
      alpha: 0.2,
      duration: ms * this.opts.animSpeed,
      ease: ms > 650 ? "Cubic.easeIn" : "Linear",
    }).then(() => piezas.forEach((p) => p.destroy()));
  }

  /** A-08, P-11: apunta el rótulo (E2E) y lo pinta sobre su unidad, con su segunda línea (el motivo) debajo. */
  private async rotular(r: Rotulo, escala = 0.8, ms = 900, alza = 0): Promise<void> {
    this.rotulos.push(r);
    if (this.rotulos.length > 100) this.rotulos.shift();
    const t = this.tokens.get(r.unitId);
    if (!t) return;
    await this.floatText(
      // `alza`: el rótulo sale más arriba para no pisar el número de daño que flota a la vez.
      { x: t.container.x, y: t.container.y - alza * this.opts.projection.unit },
      r.texto,
      r.tipo === "estado-aplicado" && r.mejora ? "#8dff9a" : COLOR_ROTULO[r.tipo],
      escala,
      ms,
      0.35,
      r.detalle,
    );
  }

  /** A-08, P-11: onda a los pies de una unidad que se abre (o se cierra, con `haciaDentro`) y se apaga. */
  private onda(t: Token, color: number, ms: number, haciaDentro = false): Promise<void> {
    const u = this.opts.projection.unit;
    const g = this.add.graphics().setDepth(t.container.depth + 0.0002);
    const x = t.container.x;
    const y = t.container.y + (this.iso ? this.piesIso() : -u * 0.1);
    const base = this.anchoAnillo(t);
    const fase = { k: 0 };
    const pintar = () => {
      const k = haciaDentro ? 1 - fase.k : fase.k;
      // Con movimiento reducido la onda no crece: solo se apaga.
      const ancho = base * (this.opts.reducedMotion ? 1 : 0.5 + 0.9 * k);
      const alto = this.iso ? ancho * 0.5 : ancho;
      g.clear();
      g.lineStyle(7, LINEA_OSCURA, 0.6 * (1 - fase.k));
      g.strokeEllipse(x, y, ancho, alto);
      g.lineStyle(4, color, 1 - fase.k);
      g.strokeEllipse(x, y, ancho, alto);
    };
    pintar();
    return this.tween({
      targets: fase,
      k: 1,
      duration: ms * this.opts.animSpeed,
      onUpdate: pintar,
    }).then(() => void g.destroy());
  }

  /** A-08: destello de la unidad en un color (verde o rojo según el estado) que se apaga. */
  private destello(t: Token, color: number, ms: number): Promise<void> {
    const f = t.flash;
    if (f instanceof Phaser.GameObjects.Image) f.setTint(color);
    else f.setFillStyle(color);
    f.setAlpha(0.75);
    return this.tween({ targets: f, alpha: 0, duration: ms * this.opts.animSpeed }).then(() => {
      if (f instanceof Phaser.GameObjects.Image) f.setTint(0xffffff);
      else f.setFillStyle(0xffffff);
    });
  }

  /**
   * A-08: el icono del estado aparece sobre la cabeza de la unidad (al aplicarse, entra agrandado y se asienta; al
   * perderse, sube y se desvanece). Sin icono propio, no pinta nada: quedan el rótulo, el destello y la onda.
   */
  private iconoDeEstado(t: Token, stateId: string | undefined, pierde: boolean): Promise<void> {
    const clave = stateId === undefined ? "" : claveEstado(stateId);
    if (!clave || !this.hayTextura(clave)) return Promise.resolve();
    const u = this.opts.projection.unit;
    const s = this.opts.animSpeed;
    const reduced = this.opts.reducedMotion === true;
    const lado = Math.round(u * 0.42);
    const y = this.iso ? t.container.y + t.pies - t.alto * 0.62 : t.container.y - u * 0.1;
    const fondo = this.add
      .circle(t.container.x, y, lado * 0.62, LINEA_OSCURA, 0.85)
      .setStrokeStyle(2, pierde ? 0xd6dbe4 : 0xffffff, 0.9)
      .setDepth(99);
    const img = this.add.image(t.container.x, y, clave).setDisplaySize(lado, lado).setDepth(99.5);
    const piezas = [fondo, img];
    const fin = () => piezas.forEach((p) => p.destroy());
    if (pierde) {
      return this.tween({
        targets: piezas,
        y: reduced ? y : y - u * 0.45,
        alpha: 0,
        duration: 700 * s,
        ease: "Cubic.easeIn",
      }).then(fin);
    }
    const escala = img.scale;
    if (!reduced) {
      img.setScale(escala * 1.9);
      fondo.setScale(1.9);
    }
    return this.tween({
      targets: img,
      scale: escala,
      duration: 220 * s,
      ease: "Back.easeOut",
      onStart: () => this.tweens.add({ targets: fondo, scale: 1, duration: 220 * s }),
    })
      .then(() => this.tween({ targets: piezas, alpha: 0, duration: 520 * s, delay: 260 * s }))
      .then(fin);
  }

  /** DEC-042: número flotante + destello de la unidad golpeada + sacudida ligera en crítico. */
  private async showFeedback(fb: Feedback): Promise<void> {
    const t = this.tokens.get(fb.unitId);
    if (!t) return;
    this.shown.push(fb);
    if (this.shown.length > 100) this.shown.shift();
    const style = FEEDBACK_STYLE[fb.kind];
    const jobs = [
      // DEC-096: el crítico condicional dice su causa debajo de la cifra, como el registro.
      this.floatText(
        { x: t.container.x, y: t.container.y },
        fb.text,
        style.color,
        style.scale,
        fb.sub ? 900 : 650,
        0.5,
        fb.sub,
        0.45, // discreta: la cifra manda
      ),
    ];
    if (fb.flash) {
      t.flash.setAlpha(0.9);
      jobs.push(this.tween({ targets: t.flash, alpha: 0, duration: 260 * this.opts.animSpeed }));
    }
    if (fb.shake) this.shake();
    await Promise.all(jobs);
  }

  private shake(): void {
    if (this.opts.reducedMotion) return;
    this.cameras.main.shake(Math.max(60, 180 * this.opts.animSpeed), 0.006);
  }

  /** DEC-084: quién apoya en un golpe (se calcula con el estado mostrado) y se apunta para E2E. */
  registrarApoyo(
    e: Extract<DomainEvent, { type: "AttackResolved" | "CounterAttackResolved" }>,
  ): ApoyosDelGolpe {
    const a = apoyosDelGolpe(this.current, this.opts.catalog, e);
    this.apoyosGolpe.push(a);
    if (this.apoyosGolpe.length > 100) this.apoyosGolpe.shift();
    return a;
  }

  async animate(e: DomainEvent): Promise<void> {
    const s = this.opts.animSpeed;
    const proj = this.opts.projection;
    // El sonido de un golpe se pide en el impacto (tras la embestida); el resto, al empezar.
    const strike = e.type === "AttackResolved" || e.type === "CounterAttackResolved";
    if (!strike) this.opts.onEvent?.(e);
    switch (e.type) {
      case "UnitMoved": {
        const t = this.tokens.get(e.unitId);
        if (!t) return;
        let prev = e.path[0];
        for (const c of e.path.slice(1)) {
          const p = proj.cellToWorld(c);
          // EXP-ISO: la profundidad acompaña al paso (la más cercana al espectador de las dos casillas).
          if (this.iso && prev)
            this.setTokenDepth(t, this.depthOf(prev) > this.depthOf(c) ? prev : c);
          prev = c;
          await this.tween({ targets: this.partes(t), x: p.x, y: p.y, duration: 140 * s });
          this.drawMarkers();
        }
        this.setTokenDepth(t, e.to);
        return;
      }
      case "AttackResolved":
      case "CounterAttackResolved": {
        const a = this.tokens.get(e.attackerId);
        const d = this.tokens.get(e.defenderId);
        if (!a || !d) {
          this.opts.onEvent?.(e);
          return;
        }
        const from = { x: a.container.x, y: a.container.y };
        const apoyo = this.registrarApoyo(e);
        // P-11: la descarga de un ataque preparado no es un golpe normal: embestida más larga y lenta, onda
        // naranja en el objetivo, sacudida y su rótulo «¡Hacha impacta!».
        const descarga = e.type === "AttackResolved" && e.prepared;
        const alcance = descarga ? 0.55 : 0.3;
        await Promise.all([
          this.tween({
            targets: this.partes(a),
            x: from.x + (d.container.x - from.x) * alcance,
            y: from.y + (d.container.y - from.y) * alcance,
            duration: (descarga ? 170 : 110) * s,
            ease: descarga ? "Cubic.easeIn" : "Linear",
            yoyo: true,
          }),
          this.showSupport(apoyo),
        ]);
        this.opts.onEvent?.(e);
        this.setPv(d, e.defenderPv);
        const fb = feedbackFor(e);
        const r = descarga ? rotuloDe(e, this.current, this.opts.catalog) : null;
        if (r) {
          this.shake();
          await Promise.all([
            this.onda(d, CARGA_COLOR, 480),
            this.rotular(r, 0.9, 1100, 0.5),
            fb ? this.showFeedback(fb) : Promise.resolve(),
          ]);
          return;
        }
        if (fb) await this.showFeedback(fb);
        return;
      }
      case "SpellFailed": {
        const fb = feedbackFor(e);
        if (fb) await this.showFeedback(fb);
        return;
      }
      case "SpellEffectResolved":
      case "StateTicked": {
        const fb = feedbackFor(e);
        if (fb) await this.showFeedback(fb);
        return;
      }
      case "PreparedAttackQueued": {
        // P-11 (momento 1): empieza a cargar. El aura y el marco del objetivo salen ya, sin esperar al fin del lote.
        this.cargas.push({
          accidentId: e.accidentId,
          attackerId: e.attackerId,
          targetId: e.defenderId,
          actionId: e.actionId,
          ut: e.ut,
        });
        this.pintarCargas();
        const r = rotuloDe(e, this.current, this.opts.catalog);
        const t = this.tokens.get(e.attackerId);
        if (r)
          await Promise.all([this.rotular(r), t ? this.onda(t, CARGA_COLOR, 420, true) : null]);
        return;
      }
      case "PreparedAttackTriggered": {
        // P-11: llega la UT de impacto. El aura se recoge en el atacante; lo que venga después (el golpe o su
        // anulación) lleva su propia animación.
        const c = this.cargas.find((x) => x.accidentId === e.accidentId);
        this.cargas = this.cargas.filter((x) => x.accidentId !== e.accidentId);
        this.pintarCargas();
        const t = c ? this.tokens.get(c.attackerId) : undefined;
        if (t) await this.onda(t, CARGA_COLOR, 260, true);
        return;
      }
      case "PreparedAttackCancelled": {
        // P-11 (momento 3): no golpea. Rótulo con el MOTIVO sobre quien lo cargó, onda gris y un traspié.
        this.cargas = this.cargas.filter((x) => x.accidentId !== e.accidentId);
        this.pintarCargas();
        const r = rotuloDe(e, this.current, this.opts.catalog);
        const t = this.tokens.get(e.attackerId);
        if (!r) return;
        const x = t?.container.x ?? 0;
        await Promise.all([
          this.rotular(r, 0.9, 1700),
          t ? this.onda(t, 0xaab2c0, 520) : null,
          t && !this.opts.reducedMotion
            ? this.tween({
                targets: this.partes(t),
                x: x + 5,
                duration: 60 * s,
                yoyo: true,
                repeat: 2,
              })
            : null,
        ]);
        return;
      }
      case "SpellCast": {
        // A-08: rótulo «Marchitar → Elvira» sobre quien lanza.
        const r = rotuloDe(e, this.current, this.opts.catalog);
        if (r) await this.rotular(r, 0.8, 800);
        return;
      }
      case "StateApplied":
      case "StateCleared": {
        // A-08: destello del color del estado (rojo si empeora, verde si mejora), su icono y su nombre al
        // aplicarse; al perderse, el icono se va hacia arriba con «Fin de …».
        const r = rotuloDe(e, this.current, this.opts.catalog);
        const t = this.tokens.get(e.targetId);
        if (!r) return;
        if (!t) {
          this.rotulos.push(r);
          return;
        }
        const pierde = e.type === "StateCleared";
        const color = pierde ? 0xd6dbe4 : r.mejora ? 0x6fd486 : 0xff6b5e;
        await Promise.all([
          this.rotular(r, 0.8, 1000),
          this.iconoDeEstado(t, r.stateId, pierde),
          this.onda(t, color, 460, pierde),
          pierde ? null : this.destello(t, color, 380),
        ]);
        return;
      }
      case "ChargeAttempted": {
        const t = this.tokens.get(e.unitId);
        if (t)
          await this.floatText(
            { x: t.container.x, y: t.container.y },
            e.success ? "¡A por ellos!" : "falla la carga",
            e.success ? "#ffd84d" : "#cccccc",
          );
        return;
      }
      case "UnitDied": {
        const t = this.tokens.get(e.unitId);
        if (!t) return;
        this.shake();
        await this.tween({
          targets: this.partes(t),
          alpha: 0,
          scale: 0.4,
          angle: 25,
          duration: 380 * s,
        });
        t.container.destroy();
        t.hud?.destroy();
        this.tokens.delete(e.unitId);
        return;
      }
      default:
        return;
    }
  }
}

export type { PasoMostrado };

export class Board {
  private readonly game: Phaser.Game;
  private readonly scene: BoardScene;
  private readonly queue = new AnimationQueue();
  private readonly offIdle: () => void;
  private sleepTimer: ReturnType<typeof setTimeout> | null = null;
  private booted = false;
  /** EXP-CARTUCHO: dónde se pulsó (px de cliente); el clic se resuelve al soltar si no hubo arrastre. */
  private pulsado: { x: number; y: number; id: number } | null = null;
  private readonly onPointerDown = (ev: PointerEvent) => {
    const canvas = this.game.canvas as HTMLCanvasElement | undefined;
    if (!canvas || ev.target !== canvas || ev.button > 0) return;
    this.pulsado = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
  };
  private readonly onPointerUp = (ev: PointerEvent) => {
    const p = this.pulsado;
    this.pulsado = null;
    const canvas = this.game.canvas as HTMLCanvasElement | undefined;
    if (!canvas || !p || p.id !== ev.pointerId) return;
    if (Math.hypot(ev.clientX - p.x, ev.clientY - p.y) > UMBRAL_ARRASTRE) return;
    const rect = canvas.getBoundingClientRect();
    const cell = this.scene.pick({
      x: ((ev.clientX - rect.left) * canvas.width) / rect.width,
      y: ((ev.clientY - rect.top) * canvas.height) / rect.height,
    });
    if (cell) this.opts.onCellClick(cell, ev.pointerType);
  };
  /**
   * D-5 (DEC-098): casilla bajo un punto de la ventana, para las capas HTML encima del lienzo (la pastilla de
   * intención recibe el ratón y reenvía el clic y el señalado a la casilla que tapa).
   */
  cellAtClient(clientX: number, clientY: number): Cell | null {
    const canvas = this.game.canvas as HTMLCanvasElement | undefined;
    if (!canvas || !this.booted) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return this.scene.pick({
      x: ((clientX - rect.left) * canvas.width) / rect.width,
      y: ((clientY - rect.top) * canvas.height) / rect.height,
    });
  }

  // DEC-048: casilla señalada, leída del DOM como el clic; solo avisa cuando cambia.
  private hoverKey = "";
  private readonly onPointerMove = (ev: PointerEvent) => {
    const canvas = this.game.canvas as HTMLCanvasElement | undefined;
    let cell: Cell | null = null;
    if (canvas && ev.target === canvas && ev.type !== "pointerleave") {
      const rect = canvas.getBoundingClientRect();
      cell = this.scene.pick({
        x: ((ev.clientX - rect.left) * canvas.width) / rect.width,
        y: ((ev.clientY - rect.top) * canvas.height) / rect.height,
      });
    }
    const key = cell ? `${cell[0]},${cell[1]}` : "";
    if (key === this.hoverKey) return;
    this.hoverKey = key;
    this.opts.onCellHover?.(cell);
  };

  constructor(
    private readonly parent: HTMLElement,
    private readonly opts: BoardOptions,
  ) {
    this.scene = new BoardScene(opts);
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: opts.projection.width,
      height: opts.projection.height,
      backgroundColor: "#1d2430",
      // EXP-CARTUCHO: en la isométrica el lienzo es transparente (el bloque flota sobre el fondo de la página).
      transparent: opts.projection.kind === "isometrica",
      pixelArt: true,
      roundPixels: true, // EXP-ARTE: pixel art sin medios píxeles
      banner: false,
      scene: this.scene,
      // Conserva el último fotograma: el bucle se duerme en reposo y las capturas E2E lo necesitan.
      render: { preserveDrawingBuffer: true },
    });
    // Clic leído del DOM: funciona aunque el bucle de Phaser esté dormido.
    parent.addEventListener("pointerdown", this.onPointerDown);
    parent.addEventListener("pointerup", this.onPointerUp);
    parent.addEventListener("pointermove", this.onPointerMove);
    parent.addEventListener("pointerleave", this.onPointerMove);
    this.offIdle = this.queue.onIdleChange((idle) => {
      this.kick();
      opts.onIdleChange(idle);
    });
    void this.scene.ready.then(() => {
      this.booted = true;
      this.kick();
      // EXP-CARTUCHO: si la fuente de la interfaz llega después de crear las etiquetas, se repintan.
      if (typeof document !== "undefined" && document.fonts)
        void document.fonts.load(`16px ${FUENTE}`).then(() => {
          this.scene.refrescarTextos();
          this.kick();
        });
    });
  }

  get idle(): boolean {
    return this.queue.idle;
  }

  /**
   * Render bajo demanda: despierta el bucle de Phaser y lo vuelve a dormir cuando no hay animaciones.
   * El tablero es estático casi siempre; redibujar a 60 fps sin cambios solo gasta CPU/GPU.
   */
  private kick(): void {
    if (!this.booted) return; // antes del arranque el bucle es de Phaser
    if (this.sleepTimer) clearTimeout(this.sleepTimer);
    const loop = this.game.loop;
    if (!loop.running) loop.wake();
    this.sleepTimer = setTimeout(() => {
      this.sleepTimer = null;
      if (this.queue.idle && !this.scene.pulsing)
        loop.sleep(); // DEC-052: el marco de guía late
      else this.kick();
    }, 200);
  }

  /**
   * Anima un lote de eventos y termina sincronizando con el estado resultante. A-02 (DEC-099, propuesta): `onPaso`
   * avisa de cada evento en cuanto termina su animación y del estado final del lote, para que paneles, barras y
   * línea de tiempo avancen con lo que se ve (reproducción sincronizada).
   */
  playEvents(
    events: readonly DomainEvent[],
    state: MatchState,
    onPaso?: (paso: PasoMostrado) => void,
  ): void {
    const s = this.scene;
    this.kick();
    this.queue.push(() => s.ready);
    if (this.opts.animSpeed > 0)
      for (const e of events)
        this.queue.push(async () => {
          try {
            await s.animate(e);
          } finally {
            onPaso?.({ evento: e });
          }
        });
    // Sin animación no hay nada que esperar: los eventos se avisan de golpe (DEC-042, sonido).
    else
      this.queue.push(() =>
        events.forEach((e) => {
          if (e.type === "AttackResolved" || e.type === "CounterAttackResolved")
            s.registrarApoyo(e); // DEC-084: sin animación no hay efecto, pero se apunta
          this.opts.onEvent?.(e);
          onPaso?.({ evento: e });
        }),
      );
    this.queue.push(() => {
      s.sync(state);
      onPaso?.({ estado: state });
    });
  }

  /** Instantánea sin animación (sincronización inicial o reconexión). A-02: `onPaso` avisa al mostrarla. */
  showState(state: MatchState, onPaso?: (paso: PasoMostrado) => void): void {
    const s = this.scene;
    this.kick();
    this.queue.clear();
    this.queue.push(
      () => s.ready,
      () => {
        s.sync(state);
        onPaso?.({ estado: state, instantanea: true });
      },
    );
  }

  setHighlights(h: Highlights): void {
    void this.scene.ready.then(() => {
      this.scene.setHighlights(h);
      this.kick();
    });
  }

  /** DEC-042: pinta o borra (null) la zona de peligro. */
  setThreat(zone: ThreatZone | null): void {
    void this.scene.ready.then(() => {
      this.scene.setThreat(zone);
      this.kick();
    });
  }

  /** DEC-052: casillas objetivo del paso del tutorial (vacío = sin marco). */
  setGuideCells(cells: readonly Cell[]): void {
    void this.scene.ready.then(() => {
      this.scene.setGuideCells(cells);
      this.kick();
    });
  }

  /** DEC-042: respuestas a golpes mostradas hasta ahora (E2E). */
  feedbackShown(): readonly Feedback[] {
    return [...this.scene.shown];
  }

  setHoverUnit(id: string | null): void {
    void this.scene.ready.then(() => {
      this.scene.setHoverUnit(id);
      this.kick();
    });
  }

  /** Sprite que declara cada unidad del tablero (null = el de su unidad o clase); E2E (DEC-039). */
  sprites(): Record<string, string | null> {
    return this.scene.sprites();
  }

  /** Sprite con el que se pinta cada unidad del tablero (nunca null); E2E (DEC-077). */
  figuras(): Record<string, string> {
    return this.scene.figuras();
  }

  /** DEC-084: unidades con insignia de apoyo y quién apoyó en cada golpe; E2E. */
  apoyos(): {
    readonly apoyadas: Readonly<Record<string, number>>;
    readonly golpes: readonly ApoyosDelGolpe[];
  } {
    return { apoyadas: { ...this.scene.apoyadas }, golpes: [...this.scene.apoyosGolpe] };
  }

  /** DEC-084 (E2E): pinta el efecto de apoyo de un golpe durante `ms` milisegundos. */
  mostrarApoyo(a: ApoyosDelGolpe, ms = 1500): void {
    void this.scene.ready.then(() => {
      this.scene.apoyoFijo(a, ms);
      this.kick();
      setTimeout(() => this.kick(), ms + 50);
    });
  }

  /** EXP-ARTE: textura PNG y aro de cada unidad del tablero; E2E. */
  arteUnidades(): Record<string, { readonly sprite: string | null; readonly aro: string | null }> {
    return this.scene.arteUnidades();
  }

  /** EXP-ARTE: obstáculos (clave del asset o null si procedural), texturas que no cargaron y unidades tapadas; E2E. */
  arteTerreno(): ReturnType<BoardScene["arteTerreno"]> {
    return this.scene.arteTerreno();
  }

  /** EXP-ISO: árboles y rocas translúcidos por tapar una ficha; E2E. */
  translucidos(): number {
    return this.scene.translucidos();
  }

  /** Unidades con insignia de preparación; E2E (DEC-077). */
  preparando(): readonly string[] {
    return [...this.scene.preparing];
  }

  /** D-6: barra de vida de cada unidad (PV, tono y color); E2E. */
  barras(): ReturnType<BoardScene["barras"]> {
    return this.scene.barras();
  }

  /** D-6: centro y tamaño (px de mundo) de la barra de vida de una unidad, para pintar encima la previsión. */
  barraDe(id: string): ReturnType<BoardScene["barraDe"]> {
    return this.booted ? this.scene.barraDe(id) : null;
  }

  /** A-08, P-11: rótulos mostrados hasta ahora; E2E. */
  rotulosMostrados(): readonly Rotulo[] {
    return [...this.scene.rotulos];
  }

  /** P-11: ataques preparados que el tablero enseña cargando; E2E. */
  cargas(): ReturnType<BoardScene["cargasVisibles"]> {
    return this.scene.cargasVisibles();
  }

  /** P-08: unidades con la etiqueta del id visible (vacío); E2E. */
  etiquetasVisibles(): readonly string[] {
    return this.scene.etiquetasVisibles();
  }

  /** P-02: unidad con la marca de activa, punta de la flecha (mundo), tamaño del anillo y si se anima; E2E. */
  marcaActiva(): BoardScene["marcaActiva"] {
    return this.scene.marcaActiva;
  }

  /** Coordenadas de cliente (px de página) del centro de una casilla; útil para E2E y tooltips. */
  cellToClient(c: Cell): Point {
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const w = this.opts.projection.cellToWorld(c);
    return {
      x: rect.left + (w.x * rect.width) / canvas.width,
      y: rect.top + (w.y * rect.height) / canvas.height,
    };
  }

  destroy(): void {
    if (this.sleepTimer) clearTimeout(this.sleepTimer);
    this.parent.removeEventListener("pointerdown", this.onPointerDown);
    this.parent.removeEventListener("pointerup", this.onPointerUp);
    this.parent.removeEventListener("pointermove", this.onPointerMove);
    this.parent.removeEventListener("pointerleave", this.onPointerMove);
    this.offIdle();
    this.queue.clear();
    this.game.destroy(true);
    this.parent.replaceChildren();
  }
}

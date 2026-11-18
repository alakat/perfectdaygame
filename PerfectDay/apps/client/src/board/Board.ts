/**
 * Tablero Phaser 4 (DEC-002, DEC-020): dibuja el estado que le dan y anima los eventos de dominio en
 * cola. No calcula reglas: los resaltados le llegan ya calculados con rules-core (selection.ts).
 * Teselas y fichas sencillas generadas en código; el pixel art llega con el carril de arte (DEC-019).
 * Si la unidad declara `spriteId` de la biblioteca de sprites procedural, la ficha lleva ese sprite
 * sobre el disco del bando en vez de la inicial (DEC-039).
 * DEC-042: capa de zona de peligro y respuesta a los golpes (número flotante, destello, sacudida).
 * DEC-052: capa de guía del tutorial (marco pulsante en las casillas objetivo del paso en curso).
 */
import * as Phaser from "phaser";
import type { Catalog } from "@perfectday/content";
import type { Cell, DomainEvent, MatchState, UnitState } from "@perfectday/rules-core";
import { artFor } from "../art/library";
import { FEEDBACK_STYLE, feedbackFor, type Feedback } from "../game/feedback";
import type { Highlights } from "../game/selection";
import type { ThreatZone } from "../game/threat";
import { AnimationQueue } from "./animationQueue";
import { drawArt } from "./artPhaser";
import type { Point, Projection } from "./projection";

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
}

/** Colores de la zona de peligro (DEC-042): magenta, distinto del rojo de «objetivo». */
const THREAT_COLOR = 0xd81b8c;
/** Marco de las casillas objetivo del tutorial (DEC-052): blanco cálido, distinto de los resaltados. */
const GUIDE_COLOR = 0xfff3b0;

export const SIDE_COLOR = { A: 0x2f6fdb, B: 0xd0453a } as const;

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

interface Token {
  readonly container: Phaser.GameObjects.Container;
  readonly flash: Phaser.GameObjects.Arc;
  readonly pvText: Phaser.GameObjects.Text;
  readonly pvBar: Phaser.GameObjects.Rectangle;
  readonly barWidth: number;
  /** Sprite de la biblioteca procedural, o null si se dibuja la inicial (DEC-039). */
  readonly sprite: string | null;
  maxPv: number;
}

class BoardScene extends Phaser.Scene {
  private highlightGfx!: Phaser.GameObjects.Graphics;
  private threatGfx!: Phaser.GameObjects.Graphics;
  private guideGfx!: Phaser.GameObjects.Graphics;
  private guidePulse: Phaser.Tweens.Tween | null = null;
  /** Respuestas a golpes ya mostradas (E2E y depuración, DEC-042). */
  readonly shown: Feedback[] = [];
  private markerGfx!: Phaser.GameObjects.Graphics;
  private readonly tokens = new Map<string, Token>();
  private resolveReady!: () => void;
  readonly ready = new Promise<void>((r) => (this.resolveReady = r));
  private hoverUnit: string | null = null;
  private current: MatchState;

  constructor(private readonly opts: BoardOptions) {
    super({ key: "tablero" });
    this.current = opts.state;
  }

  create(): void {
    this.drawTerrain();
    this.threatGfx = this.add.graphics().setDepth(0.5);
    this.highlightGfx = this.add.graphics().setDepth(1);
    this.markerGfx = this.add.graphics().setDepth(2);
    this.guideGfx = this.add.graphics().setDepth(1.5); // DEC-052
    this.sync(this.current);
    this.resolveReady();
  }

  private drawTerrain(): void {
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

  private createToken(unit: UnitState): Token {
    const u = this.opts.projection.unit;
    const r = u * 0.28;
    const cy = -u * 0.1; // la ficha sube un poco para dejar sitio a la barra de PV dentro de la casilla
    const at = this.opts.projection.cellToWorld(unit.pos);
    const color = SIDE_COLOR[unit.side];
    const shadow = this.add.ellipse(0, cy + r * 0.85, r * 1.8, r * 0.6, 0x000000, 0.25);
    const body = this.add.circle(0, cy, r, color).setStrokeStyle(2, 0xffffff, 0.9);
    const flash = this.add.circle(0, cy, r, 0xffffff).setAlpha(0);
    // DEC-039: sprite de la biblioteca procedural si la unidad lo declara; si no, la inicial.
    const def = this.opts.catalog.units[unit.unitId];
    const art = def ? artFor(def) : undefined;
    let letter: Phaser.GameObjects.GameObject;
    if (art) {
      const g = this.add.graphics();
      drawArt(g, art.ops, 0, cy, r * 0.95);
      g.setData("sprite", art.id);
      letter = g;
    } else {
      letter = this.add
        .text(0, cy - 1, unit.name.charAt(0).toUpperCase(), {
          fontFamily: "system-ui, sans-serif",
          fontSize: `${Math.round(r * 1.15)}px`,
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(0.5);
    }
    const idText = this.add
      .text(r * 1.05, cy - r * 0.85, unit.id, {
        fontFamily: "system-ui, sans-serif",
        fontSize: `${Math.max(9, Math.round(u * 0.17))}px`,
        color: "#ffffff",
        backgroundColor: "#00000099",
        padding: { x: 2, y: 0 },
      })
      .setOrigin(0.5);
    const barWidth = u * 0.7;
    const barY = u * 0.24;
    const barBg = this.add.rectangle(0, barY, barWidth, 4, 0x000000, 0.6);
    const pvBar = this.add.rectangle(-barWidth / 2, barY, barWidth, 4, 0x55d16a).setOrigin(0, 0.5);
    const pvText = this.add
      .text(0, u * 0.36, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: `${Math.max(9, Math.round(u * 0.19))}px`,
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5);
    const container = this.add.container(at.x, at.y, [
      shadow,
      body,
      flash,
      letter,
      idText,
      barBg,
      pvBar,
      pvText,
    ]);
    container.setDepth(10 + this.opts.projection.depth(unit.pos) / 1000);
    const token: Token = {
      container,
      flash,
      pvText,
      pvBar,
      barWidth,
      sprite: art?.id ?? null,
      maxPv: unit.maxPv,
    };
    this.setPv(token, unit.maxPv - unit.damage);
    return token;
  }

  /** Sprite con el que se dibuja cada unidad viva (E2E y depuración). */
  sprites(): Record<string, string | null> {
    return Object.fromEntries([...this.tokens].map(([id, t]) => [id, t.sprite]));
  }

  private setPv(t: Token, pv: number): void {
    const v = Math.max(0, Math.round(pv)); // DEC-018: PV enteros
    t.pvText.setText(String(v));
    const f = t.maxPv > 0 ? Math.min(1, v / t.maxPv) : 0;
    t.pvBar.width = t.barWidth * f;
    t.pvBar.fillColor = f > 0.5 ? 0x55d16a : f > 0.25 ? 0xe8c547 : 0xe2533f;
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
          this.tokens.delete(id);
        }
        continue;
      }
      if (!t) {
        t = this.createToken(unit);
        this.tokens.set(id, t);
      }
      const at = this.opts.projection.cellToWorld(unit.pos);
      t.container.setPosition(at.x, at.y).setAlpha(1).setScale(1);
      t.container.setDepth(10 + this.opts.projection.depth(unit.pos) / 1000);
      t.maxPv = unit.maxPv;
      this.setPv(t, unit.maxPv - unit.damage);
    }
    this.drawMarkers();
  }

  setHighlights(h: Highlights): void {
    const g = this.highlightGfx;
    if (!g) return;
    g.clear();
    const fill = (cells: readonly Cell[], color: number, alpha: number, stroke: number) => {
      for (const c of cells) {
        const poly = vecs(this.opts.projection.cellPolygon(c));
        g.fillStyle(color, alpha);
        g.fillPoints(poly, true);
        if (stroke > 0) {
          g.lineStyle(stroke, color, 0.95);
          g.strokePoints(poly, true);
        }
      }
    };
    fill(h.reach, 0xf2d84b, 0.18, 0);
    fill(h.move, 0x3d8bff, 0.42, 1);
    fill(h.target, 0xff3b30, 0.45, 2);
  }

  /** DEC-042: zona de peligro en dos intensidades (alcance ahora / alcance tras mover); null la borra. */
  setThreat(zone: ThreatZone | null): void {
    const g = this.threatGfx;
    if (!g) return;
    g.clear();
    if (!zone) return;
    for (const c of zone.afterMove) {
      g.fillStyle(THREAT_COLOR, 0.16);
      g.fillPoints(vecs(this.opts.projection.cellPolygon(c)), true);
    }
    for (const c of zone.now) {
      const poly = vecs(this.opts.projection.cellPolygon(c));
      g.fillStyle(THREAT_COLOR, 0.4);
      g.fillPoints(poly, true);
      g.lineStyle(1, THREAT_COLOR, 0.9);
      g.strokePoints(poly, true);
    }
  }

  /** Si el marco de guía está latiendo (el bucle de render no debe dormirse). DEC-052 */
  get pulsing(): boolean {
    return this.guidePulse !== null;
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
    const ring = (id: string | undefined, color: number, width: number, radius: number) => {
      const unit = id ? this.current.units[id] : undefined;
      if (!unit?.alive) return;
      const t = this.tokens.get(unit.id);
      const at = t
        ? { x: t.container.x, y: t.container.y }
        : this.opts.projection.cellToWorld(unit.pos);
      g.lineStyle(width, color, 1);
      g.strokeCircle(at.x, at.y - u * 0.1, radius);
    };
    ring(this.current.active?.unitId, 0xffe14d, 4, u * 0.37);
    if (this.hoverUnit) ring(this.hoverUnit, 0xffffff, 3, u * 0.44);
  }

  // ---- Animaciones de eventos -------------------------------------------------------------------

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({ ...cfg, onComplete: () => resolve() });
    });
  }

  private floatText(at: Point, text: string, color: string, scale = 1): Promise<void> {
    const reduced = this.opts.reducedMotion === true;
    const t = this.add
      .text(at.x, at.y - this.opts.projection.unit * 0.3, text, {
        fontFamily: "system-ui, sans-serif",
        fontSize: `${Math.round(this.opts.projection.unit * 0.3 * scale)}px`,
        fontStyle: "bold",
        color,
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(100);
    // Con movimiento reducido el número no sube: solo se desvanece.
    return this.tween({
      targets: t,
      y: reduced ? t.y : t.y - this.opts.projection.unit * 0.5,
      alpha: 0.2,
      duration: 650 * this.opts.animSpeed,
    }).then(() => void t.destroy());
  }

  /** DEC-042: número flotante + destello de la unidad golpeada + sacudida ligera en crítico. */
  private async showFeedback(fb: Feedback): Promise<void> {
    const t = this.tokens.get(fb.unitId);
    if (!t) return;
    this.shown.push(fb);
    if (this.shown.length > 100) this.shown.shift();
    const style = FEEDBACK_STYLE[fb.kind];
    const jobs = [
      this.floatText({ x: t.container.x, y: t.container.y }, fb.text, style.color, style.scale),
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
        for (const c of e.path.slice(1)) {
          const p = proj.cellToWorld(c);
          await this.tween({ targets: t.container, x: p.x, y: p.y, duration: 140 * s });
          this.drawMarkers();
        }
        t.container.setDepth(10 + proj.depth(e.to) / 1000);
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
        await this.tween({
          targets: a.container,
          x: from.x + (d.container.x - from.x) * 0.3,
          y: from.y + (d.container.y - from.y) * 0.3,
          duration: 110 * s,
          yoyo: true,
        });
        this.opts.onEvent?.(e);
        this.setPv(d, e.defenderPv);
        const fb = feedbackFor(e);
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
        const t = this.tokens.get(e.attackerId);
        if (t) await this.floatText({ x: t.container.x, y: t.container.y }, "prepara…", "#ffd84d");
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
          targets: t.container,
          alpha: 0,
          scale: 0.4,
          angle: 25,
          duration: 380 * s,
        });
        t.container.destroy();
        this.tokens.delete(e.unitId);
        return;
      }
      default:
        return;
    }
  }
}

export class Board {
  private readonly game: Phaser.Game;
  private readonly scene: BoardScene;
  private readonly queue = new AnimationQueue();
  private readonly offIdle: () => void;
  private sleepTimer: ReturnType<typeof setTimeout> | null = null;
  private booted = false;
  private readonly onPointerDown = (ev: PointerEvent) => {
    const canvas = this.game.canvas as HTMLCanvasElement | undefined;
    if (!canvas || ev.target !== canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cell = this.opts.projection.worldToCell({
      x: ((ev.clientX - rect.left) * canvas.width) / rect.width,
      y: ((ev.clientY - rect.top) * canvas.height) / rect.height,
    });
    if (cell) this.opts.onCellClick(cell, ev.pointerType);
  };
  // DEC-048: casilla señalada, leída del DOM como el clic; solo avisa cuando cambia.
  private hoverKey = "";
  private readonly onPointerMove = (ev: PointerEvent) => {
    const canvas = this.game.canvas as HTMLCanvasElement | undefined;
    let cell: Cell | null = null;
    if (canvas && ev.target === canvas && ev.type !== "pointerleave") {
      const rect = canvas.getBoundingClientRect();
      cell = this.opts.projection.worldToCell({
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
      banner: false,
      scene: this.scene,
      // Conserva el último fotograma: el bucle se duerme en reposo y las capturas E2E lo necesitan.
      render: { preserveDrawingBuffer: true },
    });
    // Clic leído del DOM: funciona aunque el bucle de Phaser esté dormido.
    parent.addEventListener("pointerdown", this.onPointerDown);
    parent.addEventListener("pointermove", this.onPointerMove);
    parent.addEventListener("pointerleave", this.onPointerMove);
    this.offIdle = this.queue.onIdleChange((idle) => {
      this.kick();
      opts.onIdleChange(idle);
    });
    void this.scene.ready.then(() => {
      this.booted = true;
      this.kick();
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

  /** Anima un lote de eventos y termina sincronizando con el estado resultante. */
  playEvents(events: readonly DomainEvent[], state: MatchState): void {
    const s = this.scene;
    this.kick();
    this.queue.push(() => s.ready);
    if (this.opts.animSpeed > 0) for (const e of events) this.queue.push(() => s.animate(e));
    // Sin animación no hay nada que esperar: los eventos se avisan de golpe (DEC-042, sonido).
    else if (this.opts.onEvent)
      this.queue.push(() => events.forEach((e) => this.opts.onEvent?.(e)));
    this.queue.push(() => s.sync(state));
  }

  /** Instantánea sin animación (sincronización inicial o reconexión). */
  showState(state: MatchState): void {
    const s = this.scene;
    this.kick();
    this.queue.clear();
    this.queue.push(
      () => s.ready,
      () => s.sync(state),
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

  /** Sprite de cada unidad del tablero (null = inicial por defecto); para E2E (DEC-039). */
  sprites(): Record<string, string | null> {
    return this.scene.sprites();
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
    this.parent.removeEventListener("pointermove", this.onPointerMove);
    this.parent.removeEventListener("pointerleave", this.onPointerMove);
    this.offIdle();
    this.queue.clear();
    this.game.destroy(true);
    this.parent.replaceChildren();
  }
}

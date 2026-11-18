/**
 * Reproductor de sonido procedural con WebAudio (DEC-042): sintetiza las recetas con osciladores, ruido
 * y envolventes. El AudioContext solo se crea tras un gesto del usuario (política de autoplay de los
 * navegadores); sin AudioContext (tests, navegadores antiguos) o bajo automatización no suena ni falla.
 * La preferencia de silencio se guarda en localStorage.
 */
import { RECIPES, type Recipe, type SoundId } from "./recipes";

const CLAVE = "pd.sonido";
/** Separación mínima entre dos reproducciones del mismo sonido (la IA encadena eventos a velocidad 0). */
const MIN_GAP_MS = 60;
const MAX_LOG = 200;

export interface PlayerEnv {
  /** Fábrica del AudioContext, o undefined si el entorno no tiene WebAudio. */
  readonly createContext?: (() => AudioContext) | undefined;
  readonly storage?: Pick<Storage, "getItem" | "setItem"> | undefined;
  readonly now?: () => number;
}

function browserEnv(): PlayerEnv {
  if (typeof window === "undefined") return {};
  let storage: Storage | undefined;
  try {
    storage = window.localStorage;
  } catch {
    storage = undefined; // almacenamiento bloqueado: la preferencia no persiste
  }
  const Ctor = window.AudioContext as typeof AudioContext | undefined;
  // Bajo automatización (E2E) no se crea contexto: los tests no suenan; lo pedido queda en el registro.
  const automated = typeof navigator !== "undefined" && navigator.webdriver;
  return { createContext: Ctor && !automated ? () => new Ctor() : undefined, storage };
}

export class SoundPlayer {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private unlocked = false;
  private mutedValue = false;
  private readonly last = new Map<SoundId, number>();
  private readonly log: SoundId[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly env: PlayerEnv;

  constructor(env?: PlayerEnv) {
    this.env = env ?? browserEnv();
    try {
      this.mutedValue = this.env.storage?.getItem(CLAVE) === "0";
    } catch {
      this.mutedValue = false;
    }
  }

  get muted(): boolean {
    return this.mutedValue;
  }

  /** ¿Hay un AudioContext creado? (solo tras un gesto del usuario). */
  get hasContext(): boolean {
    return this.ctx !== null;
  }

  /** Sonidos pedidos sin silencio, en orden (E2E y depuración). */
  requested(): readonly SoundId[] {
    return [...this.log];
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  setMuted(muted: boolean): void {
    this.mutedValue = muted;
    try {
      this.env.storage?.setItem(CLAVE, muted ? "0" : "1");
    } catch {
      // sin almacenamiento la preferencia vale solo para esta sesión
    }
    for (const fn of [...this.listeners]) fn();
  }

  /** Llamar desde un gesto del usuario (clic o tecla): a partir de aquí se puede crear el contexto. */
  unlock(): void {
    this.unlocked = true;
    if (!this.mutedValue) this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx || !this.unlocked || !this.env.createContext) return this.ctx;
    try {
      this.ctx = this.env.createContext();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  play(id: SoundId): void {
    if (this.mutedValue) return;
    const now = (this.env.now ?? Date.now)();
    const prev = this.last.get(id);
    if (prev !== undefined && now - prev < MIN_GAP_MS) return;
    this.last.set(id, now);
    this.log.push(id);
    if (this.log.length > MAX_LOG) this.log.shift();
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") void ctx.resume();
      this.render(ctx, RECIPES[id]);
    } catch (e) {
      console.warn("sonido no reproducido", e); // el sonido nunca rompe la partida
    }
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noise) return this.noise;
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return buf;
  }

  private render(ctx: AudioContext, recipe: Recipe): void {
    const t0 = ctx.currentTime + 0.01;
    for (const v of recipe) {
      const start = t0 + v.at;
      const end = start + v.attack + v.decay;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(v.gain * 0.5, start + v.attack);
      env.gain.exponentialRampToValueAtTime(0.0001, end);
      env.connect(ctx.destination);
      if (v.wave === "noise") {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(v.freq, start);
        if (v.freqEnd) filter.frequency.exponentialRampToValueAtTime(v.freqEnd, end);
        src.connect(filter);
        filter.connect(env);
        src.start(start);
        src.stop(end + 0.02);
      } else {
        const osc = ctx.createOscillator();
        osc.type = v.wave;
        osc.frequency.setValueAtTime(v.freq, start);
        if (v.freqEnd) osc.frequency.exponentialRampToValueAtTime(v.freqEnd, end);
        osc.connect(env);
        osc.start(start);
        osc.stop(end + 0.02);
      }
    }
  }
}

/** Reproductor único de la aplicación. */
export const sound = new SoundPlayer();

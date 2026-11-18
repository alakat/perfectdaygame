/**
 * Recetas de sonido procedural (DEC-042): cada efecto es una lista de voces (oscilador o ruido con
 * envolvente) descrita en datos, igual que los sprites se dibujan por código (DEC-039). Sin ficheros de audio.
 */
export const SOUND_IDS = [
  "golpe",
  "fallo",
  "critico",
  "hechizo",
  "curacion",
  "paso",
  "muerte",
  "turno",
  "victoria",
  "derrota",
] as const;

export type SoundId = (typeof SOUND_IDS)[number];

export interface Voice {
  /** Forma de onda del oscilador, o ruido blanco. */
  readonly wave: "sine" | "square" | "triangle" | "sawtooth" | "noise";
  /** Frecuencia inicial en Hz (en ruido: corte del filtro paso bajo). */
  readonly freq: number;
  /** Frecuencia final (barrido exponencial); si falta, tono fijo. */
  readonly freqEnd?: number;
  /** Retardo de entrada en segundos desde el inicio del efecto. */
  readonly at: number;
  /** Ataque y caída de la envolvente, en segundos. */
  readonly attack: number;
  readonly decay: number;
  /** Ganancia de pico (0..1). */
  readonly gain: number;
}

export type Recipe = readonly Voice[];

const nota = (
  wave: Voice["wave"],
  freq: number,
  at: number,
  decay: number,
  gain: number,
): Voice => ({ wave, freq, at, attack: 0.008, decay, gain });

export const RECIPES: Record<SoundId, Recipe> = {
  golpe: [
    { wave: "noise", freq: 1800, freqEnd: 400, at: 0, attack: 0.002, decay: 0.09, gain: 0.5 },
    { wave: "square", freq: 190, freqEnd: 70, at: 0, attack: 0.002, decay: 0.12, gain: 0.3 },
  ],
  fallo: [
    { wave: "noise", freq: 900, freqEnd: 3200, at: 0, attack: 0.03, decay: 0.14, gain: 0.22 },
  ],
  critico: [
    { wave: "noise", freq: 3000, freqEnd: 300, at: 0, attack: 0.002, decay: 0.16, gain: 0.6 },
    { wave: "sawtooth", freq: 260, freqEnd: 55, at: 0, attack: 0.002, decay: 0.22, gain: 0.35 },
    { wave: "square", freq: 880, freqEnd: 1320, at: 0.03, attack: 0.005, decay: 0.18, gain: 0.18 },
  ],
  hechizo: [
    { wave: "sine", freq: 420, freqEnd: 1500, at: 0, attack: 0.02, decay: 0.3, gain: 0.3 },
    { wave: "triangle", freq: 630, freqEnd: 2250, at: 0.04, attack: 0.02, decay: 0.3, gain: 0.18 },
  ],
  curacion: [
    nota("sine", 523.25, 0, 0.22, 0.26),
    nota("sine", 659.25, 0.09, 0.22, 0.26),
    nota("sine", 783.99, 0.18, 0.32, 0.26),
  ],
  paso: [{ wave: "noise", freq: 500, freqEnd: 200, at: 0, attack: 0.002, decay: 0.05, gain: 0.25 }],
  muerte: [
    { wave: "sawtooth", freq: 320, freqEnd: 45, at: 0, attack: 0.005, decay: 0.55, gain: 0.3 },
    { wave: "noise", freq: 1200, freqEnd: 150, at: 0.05, attack: 0.01, decay: 0.4, gain: 0.3 },
  ],
  turno: [nota("triangle", 660, 0, 0.12, 0.22), nota("triangle", 990, 0.1, 0.2, 0.22)],
  victoria: [
    nota("square", 523.25, 0, 0.16, 0.2),
    nota("square", 659.25, 0.14, 0.16, 0.2),
    nota("square", 783.99, 0.28, 0.16, 0.2),
    nota("square", 1046.5, 0.42, 0.5, 0.22),
    nota("triangle", 523.25, 0.42, 0.5, 0.2),
  ],
  derrota: [
    nota("sawtooth", 392, 0, 0.25, 0.18),
    nota("sawtooth", 329.63, 0.22, 0.25, 0.18),
    nota("sawtooth", 261.63, 0.44, 0.25, 0.18),
    { wave: "sawtooth", freq: 196, freqEnd: 98, at: 0.66, attack: 0.01, decay: 0.7, gain: 0.2 },
  ],
};

/** Duración total de la receta en segundos (última voz en apagarse). */
export function recipeDuration(r: Recipe): number {
  return r.reduce((m, v) => Math.max(m, v.at + v.attack + v.decay), 0);
}

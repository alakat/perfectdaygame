/**
 * Capas de alcance del tablero y bases por bando (DEC-077; ESP-011 §3.1 y §5.1; BRIEF-V2-U, reglas
 * cerradas 5 y 6). Una sola fuente para el tablero Phaser (`board/Board.ts`) y la leyenda del tablero:
 * cada capa se distingue por color, trama y borde, no solo por color.
 */

export type CapaId = "mover" | "alcance" | "objetivo" | "peligro";

export interface Capa {
  readonly id: CapaId;
  readonly nombre: string;
  readonly texto: string;
  /** Color de Phaser y su variable CSS (`ui/tokens.css`). */
  readonly color: number;
  readonly css: string;
  /** Opacidad del relleno. */
  readonly alpha: number;
  readonly trama: "puntos" | "rayas" | "reticula";
  readonly borde: "continuo" | "discontinuo" | "fino" | "ninguno";
}

export const CAPAS: Readonly<Record<CapaId, Capa>> = {
  mover: {
    id: "mover",
    nombre: "Movimiento",
    texto: "Casillas a las que puede mover: azul con puntos y borde continuo.",
    color: 0x3fb0ff,
    css: "var(--pd-mover)",
    alpha: 0.42,
    trama: "puntos",
    borde: "continuo",
  },
  alcance: {
    id: "alcance",
    nombre: "Alcance",
    texto: "Casillas a las que llega el arma o el hechizo: naranja rayado y borde discontinuo.",
    color: 0xff9a3d,
    css: "var(--pd-atacar)",
    alpha: 0.36,
    trama: "rayas",
    borde: "discontinuo",
  },
  objetivo: {
    id: "objetivo",
    nombre: "Objetivo",
    texto: "Objetivo válido: retícula roja de cuatro esquinas que late.",
    color: 0xff4d4d,
    css: "var(--pd-objetivo)",
    alpha: 0.22,
    trama: "reticula",
    borde: "ninguno",
  },
  peligro: {
    id: "peligro",
    nombre: "Zona de peligro (P)",
    texto: "Casillas que el rival puede atacar: magenta rayado con borde fino.",
    color: 0xe04aa8,
    css: "var(--pd-peligro)",
    alpha: 0.4,
    trama: "rayas",
    borde: "fino",
  },
};

/** Opacidad de la zona de peligro «tras mover» (la intensidad baja de DEC-042). */
export const PELIGRO_TRAS_MOVER_ALPHA = 0.18;

/** Línea oscura bajo cada borde de color (ESP-011 §7: se separa de cualquier terreno). */
export const LINEA_OSCURA = 0x0b0d13;

/** Bases por bando (regla cerrada 6): compañía o jugador, óvalo azul; rival, rombo rojo. */
export const BASE_BANDO = {
  A: { color: 0x5b9bf0, forma: "ovalo" },
  B: { color: 0xee7a6e, forma: "rombo" },
} as const;

/** Anillo dorado de la unidad activa (acento de la paleta). */
export const ANILLO_ACTIVA = 0xe8c547;

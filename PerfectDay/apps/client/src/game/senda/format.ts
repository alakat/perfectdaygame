/**
 * Formato de La Senda para la interfaz: reloj de la senda, franjas, luz, duraciones y semilla. Solo da
 * formato a lo que calcula el núcleo (`clockParts`, `slotAt`, `lightAt`…); no contiene reglas. DEC-055, DEC-059.
 */
import type { Attr } from "@perfectday/content";
import {
  clockParts,
  effectiveConfig,
  type AjusteAtributo,
  type Franja,
  type Luz,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";

const dos = (n: number) => String(n).padStart(2, "0");

/** «06:00» a partir del reloj de la senda. */
export function formatHora(reloj: number): string {
  const { hora, minuto } = clockParts(reloj);
  return `${dos(hora)}:${dos(minuto)}`;
}

/** «Día 2 · 17:40» (día de calendario, que cambia a las 00:00). */
export function formatReloj(reloj: number): string {
  return `Día ${clockParts(reloj).dia} · ${formatHora(reloj)}`;
}

/** «2 h 30 min», «45 min», «3 h». */
export function formatDuracion(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} min`;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}

export const FRANJA_TEXTO: Readonly<Record<Franja, string>> = {
  alba: "alba",
  dia: "día",
  ocaso: "ocaso",
  noche: "noche",
};

export const LUZ_TEXTO: Readonly<Record<Luz, string>> = {
  dia: "día",
  crepusculo: "crepúsculo",
  noche: "noche",
};

/** Icono que acompaña siempre al texto de la luz (la información no depende solo del color). */
export const LUZ_ICONO: Readonly<Record<Luz, string>> = {
  dia: "☀",
  crepusculo: "◐",
  noche: "☾",
};

export const ATTR_TEXTO: Readonly<Record<Attr, string>> = {
  ATQ: "Ataque",
  DEF: "Defensa",
  FUE: "Fuerza",
  RES: "Resistencia",
  INI: "Iniciativa",
  VIT: "Vitalidad",
  AM: "Afinidad mágica",
  MOV: "Movimiento",
};

export const CAUSA_TEXTO: Readonly<Record<AjusteAtributo["causa"], string>> = {
  afinidad: "afinidad de luz",
  reliquia: "reliquia",
  afliccion: "aflicción",
  vigilia: "vigilia",
  modificador: "modificador",
};

/** «ATQ +1 (afinidad de luz)». */
export function formatAjuste(a: AjusteAtributo): string {
  return `${a.attr} ${a.delta > 0 ? "+" : ""}${a.delta} (${CAUSA_TEXTO[a.causa]})`;
}

export const pct = (x: number): string => `${Math.round(x * 100)} %`;

export const MAX_SEMILLA = 4_294_967_295;

/** Semilla válida: solo dígitos y entre 0 y 4 294 967 295. null si no vale. */
export function parseSemilla(texto: string | null | undefined): number | null {
  const t = (texto ?? "").trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) && n <= MAX_SEMILLA ? n : null;
}

/** Semilla sorteada para una senda nueva (la interfaz puede sortear; la lógica de juego no). */
export function semillaAlAzar(): number {
  return Math.floor(Math.random() * (MAX_SEMILLA + 1));
}

/**
 * Equivalencia vigente de la conversión de UT a minutos (DEC-055): `reloj.minutosPorUT` de la configuración
 * efectiva por los factores `minutosPorUT` de las reliquias que lleva la compañía. Solo se muestra: el tiempo
 * que consume una batalla lo da siempre `battleMinutes()` del núcleo.
 */
export function minutosPorUT(ctx: SendaCtx, run: RunState): number {
  const config = effectiveConfig(ctx, run.ascension);
  let f = config.reloj.minutosPorUT;
  for (const id of run.reliquias) {
    for (const e of config.reliquias.lista.find((r) => r.id === id)?.efectos ?? []) {
      if (e.kind === "minutosPorUT") f *= e.factor;
    }
  }
  return f;
}

/** «1 UT = 1 min», «1 UT = 2,5 min». */
export function formatEquivalencia(minutos: number): string {
  const n = Math.round(minutos * 100) / 100;
  return `1 UT = ${String(n).replace(".", ",")} min`;
}

/** Motivo en español de una opción no disponible (código del núcleo, ESP-009 §3.3). */
const MOTIVOS: Readonly<Record<string, string>> = {
  DESCANSO_USADO: "Ya has descansado en este tramo: marcha a la parada siguiente.",
  PROVISIONES_INSUFICIENTES: "No te alcanzan las provisiones.",
  COMPANIA_LLENA: "La compañía está completa.",
  LIMITE_DE_CLASE: "Ya tienes el máximo de unidades de esa clase.",
  SIN_RELIQUIAS: "No quedan reliquias por conseguir.",
  OBJETIVO_INVALIDO: "No hay nada a lo que aplicarlo.",
  ARTICULO_VENDIDO: "Ya está vendido.",
  NO_DISPONIBLE: "Llega en una versión posterior de La Senda.",
};

export function motivoTexto(codigo: string | null): string {
  return codigo ? (MOTIVOS[codigo] ?? `No disponible (${codigo}).`) : "";
}

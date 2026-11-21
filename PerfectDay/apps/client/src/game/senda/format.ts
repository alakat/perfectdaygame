/**
 * Formato de La Senda para la interfaz: reloj de la senda en tramos, franjas, luz y semilla. Solo da formato a lo
 * que calcula el núcleo (`clockParts`, `slotAt`, `lightAt`…); no contiene reglas. El reloj no tiene horas
 * (ESP-012 §12, regla 3; BRIEF-C, regla cerrada 1). DEC-065, DEC-079.
 */
import type { Attr } from "@perfectday/content";
import {
  clockParts,
  type AjusteAtributo,
  type Franja,
  type Luz,
  type SendaConfig,
} from "@perfectday/senda";

/** «1 tramo», «3 tramos». */
export function formatTramos(n: number): string {
  return `${n} ${n === 1 ? "tramo" : "tramos"}`;
}

/** Nombre de la franja con mayúscula inicial: «Alba», «Día», «Ocaso», «Noche». */
export const FRANJA_NOMBRE: Readonly<Record<Franja, string>> = {
  alba: "Alba",
  dia: "Día",
  ocaso: "Ocaso",
  noche: "Noche",
};

/** «Día 2 · Ocaso · tramo 3». */
export function formatMomento(config: SendaConfig, reloj: number): string {
  const { dia, franja, tramo } = clockParts(config, reloj);
  return `Día ${dia} · ${FRANJA_NOMBRE[franja]} · tramo ${tramo}`;
}

/** «Día 2 · Ocaso». */
export function formatFranja(config: SendaConfig, reloj: number): string {
  const { dia, franja } = clockParts(config, reloj);
  return `Día ${dia} · ${FRANJA_NOMBRE[franja]}`;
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

/**
 * Icono (id `ui.*` de la biblioteca de arte) que acompaña siempre al texto de la luz: la información no depende
 * solo del color. El crepúsculo usa el del ocaso (alba y ocaso son las dos franjas de crepúsculo).
 */
export const ICONO_LUZ: Readonly<Record<Luz, string>> = {
  dia: "ui.tiempo.dia",
  crepusculo: "ui.tiempo.ocaso",
  noche: "ui.tiempo.noche",
};

/** Variable de color de cada franja (filete del marco del tablero y reloj, ESP-011 §3.1). */
export const COLOR_FRANJA: Readonly<Record<Franja, string>> = {
  alba: "var(--pd-alba)",
  dia: "var(--pd-dia)",
  ocaso: "var(--pd-ocaso)",
  noche: "var(--pd-noche)",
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
  cicatriz: "cicatriz",
  rango: "rango",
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

/** Motivo en español de una opción no disponible (código del núcleo, ESP-009 §3.3). */
const MOTIVOS: Readonly<Record<string, string>> = {
  DESCANSO_USADO: "Ya has descansado antes de esta marcha: marcha a la parada siguiente.",
  PROVISIONES_INSUFICIENTES: "No te alcanzan las provisiones.",
  COMPANIA_LLENA: "La compañía está completa.",
  LIMITE_DE_CLASE: "Ya tienes el máximo de unidades de esa clase.",
  SIN_RELIQUIAS: "No quedan reliquias por conseguir.",
  OBJETIVO_INVALIDO: "No hay nada a lo que aplicarlo.",
  ARTICULO_VENDIDO: "Ya está vendido.",
  NO_DISPONIBLE: "Llega en una versión posterior de La Senda.",
  PARADA_NO_CONECTADA: "No hay camino hasta aquí desde tu parada actual.",
  FALTA_UNIDAD: "Elige antes a qué unidad se aplica.",
  ACCIONES_MAXIMAS: "Ya tiene el máximo de acciones por unidad: no puede aprender otra.",
  COMPANIA_BLOQUEADA: "Esta compañía aún no está desbloqueada.",
  ASCENSION_BLOQUEADA: "Esta ascensión aún no está desbloqueada.",
  PLAZAS_MAXIMAS: "Ya tienes el máximo de plazas de despliegue.",
  FASE_INCORRECTA: "Aquí no se puede.",
  DESPLIEGUE_VACIO: "Elige al menos una unidad.",
  DESPLIEGUE_EXCEDIDO: "No quedan plazas libres: saca a otra unidad.",
  UNIDAD_BLOQUEADA: "Esa unidad cayó en esta parada: no vuelve hasta terminarla.",
};

export function motivoTexto(codigo: string | null): string {
  return codigo ? (MOTIVOS[codigo] ?? `No disponible (${codigo}).`) : "";
}

/**
 * Requisito de un desbloqueo (BRIEF-C, notas de R3): la descripción de `senda.json` con el mínimo de batallas por luz
 * tomado de la configuración (`hito.batallasConLuz.minimo`), para que el texto no se quede atrás si se recalibra.
 */
export function descripcionDesbloqueo(d: SendaConfig["desbloqueos"][number]): string {
  const minimo = d.hito.kind === "victoria" ? d.hito.batallasConLuz?.minimo : undefined;
  return minimo === undefined
    ? d.description
    : d.description.replace(/al menos \d+/, `al menos ${minimo}`);
}

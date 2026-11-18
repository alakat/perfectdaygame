/**
 * Tutorial jugable (O2-1, DEC-052): cada lección es DATOS (texto, ejércitos mínimos, semilla y pasos
 * con una condición de avance sobre los eventos de dominio de la partida) y se juega sobre el motor
 * real. El motor de pasos es una función pura del registro de eventos: no guarda estado propio.
 */
import type { Attrs, Side } from "@perfectday/content";
import type { DomainEvent, DomainEventType } from "@perfectday/rules-core";
import type { StorageLike } from "./dailyChallenge";

/** Condición de avance de un paso: un evento de dominio (de un bando y con el tiempo gastado pedido). */
export interface StepCondition {
  readonly evento: DomainEventType;
  /** Bando de la unidad que lo protagoniza (quien mueve, ataca, lanza o termina). */
  readonly bando?: Side;
  /** Solo «ActivationEnded»: UT gastadas en la activación, mínimo y máximo. */
  readonly utMin?: number;
  readonly utMax?: number;
}

export interface TutorialStep {
  readonly titulo: string;
  readonly texto: string;
  readonly avanza: StepCondition;
}

export interface LessonUnit {
  readonly unitId: string;
  readonly pos: readonly [number, number];
  /** Atributos fijos: la lección no depende de las tiradas de rango. */
  readonly attrs: Attrs;
}

export interface Lesson {
  readonly n: number;
  readonly titulo: string;
  readonly texto: string;
  readonly mapId: string;
  readonly semilla: number;
  readonly ejercitos: Readonly<Record<Side, readonly LessonUnit[]>>;
  readonly pasos: readonly TutorialStep[];
  /** Texto al completar la lección. */
  readonly cierre: string;
}

// Con INI 2 el Soldado paga 3 UT por esperar, 8 por mover y 10 por atacar (fórmula de iniciativa), y
// se activa antes que el Goliath (INI 1): los umbrales utMin/utMax de la lección 2 salen de ahí.
// Los dos son deliberadamente resistentes (DEF, RES y VIT altas): la partida no acaba durante la lección.
const SOLDADO: Attrs = { ATQ: 3, DEF: 4, FUE: 2, RES: 4, INI: 2, VIT: 8, AM: 1, MOV: 3 };
const GOLIATH: Attrs = { ATQ: 1, DEF: 4, FUE: 1, RES: 4, INI: 1, VIT: 20, AM: 1, MOV: 2 };

export const LESSONS: readonly Lesson[] = [
  {
    n: 1,
    titulo: "Mover y atacar",
    texto:
      "Mandas un Soldado (bando A, azul). Enfrente hay un Goliath enemigo. En cada activación puedes mover y después actuar.",
    mapId: "map.original_10x10",
    semilla: 101,
    ejercitos: {
      A: [{ unitId: "unit.soldier", pos: [3, 2], attrs: SOLDADO }],
      B: [{ unitId: "unit.goliath", pos: [7, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Mueve",
        texto:
          "Pulsa «Mover» y haz clic en una casilla resaltada en azul. Acércate hasta quedar junto al Goliath.",
        avanza: { evento: "UnitMoved", bando: "A" },
      },
      {
        titulo: "Ataca",
        texto:
          "Pulsa «Espada» y haz clic en el enemigo resaltado en rojo. Si aún no llegas, termina la activación y acércate en la siguiente.",
        avanza: { evento: "AttackResolved", bando: "A" },
      },
      {
        titulo: "Fin de la activación",
        texto:
          "Atacar cierra la activación. Cuando el registro muestre el golpe y el turno pase al rival, habrás completado una activación entera.",
        avanza: { evento: "ActivationEnded", bando: "A" },
      },
    ],
    cierre: "Ya sabes mover y atacar. Puedes seguir la partida o pasar a la lección siguiente.",
  },
  {
    n: 2,
    titulo: "El tiempo es la moneda",
    texto:
      "Aquí no hay turnos fijos: cada acción cuesta unidades de tiempo (UT) y la pila de activación ordena quién actúa antes. Gastar poco te devuelve el mando pronto.",
    mapId: "map.original_10x10",
    semilla: 202,
    ejercitos: {
      A: [{ unitId: "unit.soldier", pos: [2, 2], attrs: SOLDADO }],
      B: [{ unitId: "unit.goliath", pos: [7, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Gasta poco: espera",
        texto:
          "Pulsa «Esperar». Es la acción más barata: mira en la barra de coste las UT que gastas y, en la pila de activación, lo pronto que vuelves a actuar.",
        avanza: { evento: "ActivationEnded", bando: "A", utMax: 4 },
      },
      {
        titulo: "Vuelves pronto",
        texto:
          "Cuando te toque de nuevo, pulsa «Mover» y avanza: antes de hacer clic, la barra de coste te dice cuántas UT cuesta.",
        avanza: { evento: "UnitMoved", bando: "A" },
      },
      {
        titulo: "Gasta mucho: termina tras mover",
        texto:
          "Pulsa «Terminar» (o ataca si llegas). Esta activación ha costado más UT que esperar.",
        avanza: { evento: "ActivationEnded", bando: "A", utMin: 5 },
      },
      {
        titulo: "Mira la pila de activación",
        texto:
          "Tu siguiente activación ha quedado más lejos en la línea de tiempo: el rival puede actuar antes. Espera a recuperar el mando.",
        avanza: { evento: "ActivationStarted", bando: "A" },
      },
    ],
    cierre:
      "Cada UT que gastas retrasa tu próxima activación: elegir cuánto gastar es la decisión central del juego.",
  },
];

export function lessonByNumber(n: number): Lesson | null {
  return LESSONS.find((l) => l.n === n) ?? null;
}

/** Lección pedida por URL (?leccion=N): null si falta; «desconocida» si no es una lección existente. */
export function parseLesson(raw: string | null | undefined): Lesson | "desconocida" | null {
  if (raw === null || raw === undefined || raw.trim() === "") return null;
  return (/^\d+$/.test(raw.trim()) ? lessonByNumber(Number(raw.trim())) : null) ?? "desconocida";
}

/** Unidad protagonista de un evento (quien mueve, ataca, lanza, se activa o termina). */
function actorOf(e: DomainEvent): string | null {
  switch (e.type) {
    case "AttackResolved":
    case "CounterAttackResolved":
    case "PreparedAttackQueued":
      return e.attackerId;
    case "SpellCast":
    case "SpellFailed":
      return e.casterId;
    case "UnitMoved":
    case "ChargeAttempted":
    case "ActivationStarted":
    case "ActivationEnded":
    case "UnitDied":
      return e.unitId;
    default:
      return null;
  }
}

export function stepMatches(
  cond: StepCondition,
  e: DomainEvent,
  sideOf: ReadonlyMap<string, Side>,
): boolean {
  if (e.type !== cond.evento) return false;
  if (cond.bando !== undefined) {
    const actor = actorOf(e);
    if (actor === null || sideOf.get(actor) !== cond.bando) return false;
  }
  if (e.type === "ActivationEnded") {
    if (cond.utMin !== undefined && e.turnTime < cond.utMin) return false;
    if (cond.utMax !== undefined && e.turnTime > cond.utMax) return false;
  }
  return true;
}

export interface TutorialProgress {
  /** Índice del paso actual (igual al número de pasos si la lección está completa). */
  readonly paso: number;
  readonly completa: boolean;
}

/**
 * Motor de pasos: recorre el registro de eventos en orden; cada paso se cumple con el primer evento
 * posterior al paso anterior que cumple su condición. Cualquier otro evento no hace avanzar.
 */
export function tutorialProgress(lesson: Lesson, events: readonly DomainEvent[]): TutorialProgress {
  const sideOf = new Map<string, Side>();
  let paso = 0;
  for (const e of events) {
    if (e.type === "UnitDeployed") sideOf.set(e.unit.id, e.unit.side);
    const step = lesson.pasos[paso];
    if (!step) break;
    if (stepMatches(step.avanza, e, sideOf)) paso += 1;
  }
  return { paso, completa: paso >= lesson.pasos.length };
}

// --- Progreso guardado (localStorage, con try/catch) ---

export const TUTORIAL_STORAGE_KEY = "perfectday.tutorial.v1";

/** Números de las lecciones completadas, ordenados; vacío sin almacenamiento o con el dato corrupto. */
export function loadCompleted(storage: StorageLike | null): number[] {
  try {
    const raw = storage?.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return [];
    const v = JSON.parse(raw) as { version?: unknown; completadas?: unknown } | null;
    if (!v || v.version !== 1 || !Array.isArray(v.completadas)) return [];
    const ns = v.completadas.filter(
      (n): n is number => typeof n === "number" && lessonByNumber(n) !== null,
    );
    return [...new Set(ns)].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

/** Apunta una lección como completada (idempotente). Devuelve si se pudo guardar. */
export function saveCompleted(storage: StorageLike | null, n: number): boolean {
  try {
    if (!storage) return false;
    const completadas = [...new Set([...loadCompleted(storage), n])].sort((a, b) => a - b);
    storage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify({ version: 1, completadas }));
    return true;
  } catch {
    return false;
  }
}

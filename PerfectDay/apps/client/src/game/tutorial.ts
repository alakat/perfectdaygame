/**
 * Tutorial jugable (O2-1, DEC-052): cada lección es DATOS (texto, ejércitos mínimos, semilla y pasos
 * con una condición de avance sobre los eventos de dominio de la partida) y se juega sobre el motor
 * real. El motor de pasos es una función pura del registro de eventos: no guarda estado propio.
 */
import type { Attr, Attrs, Id, Side } from "@perfectday/content";
import type { Cell, DomainEvent, DomainEventType, MatchState } from "@perfectday/rules-core";
import type { StorageLike } from "./dailyChallenge";

/** Condición de avance de un paso: un evento de dominio (de un bando y con el tiempo gastado pedido). */
export interface StepCondition {
  /** Tipo de evento (o cualquiera de varios: p. ej. hechizo lanzado o fallido). */
  readonly evento: DomainEventType | readonly DomainEventType[];
  /** Bando de la unidad que lo protagoniza (quien mueve, ataca, lanza o termina). */
  readonly bando?: Side;
  /** Unidad del catálogo que lo protagoniza (p. ej. «unit.lancer»). DEC-052 */
  readonly unidad?: Id;
  /** Solo «ActivationEnded»: UT gastadas en la activación, mínimo y máximo. */
  readonly utMin?: number;
  readonly utMax?: number;
  /** Solo «UnitMoved»: casillas de destino válidas. DEC-052 */
  readonly destino?: readonly Cell[];
  /** Solo «AttackResolved»: mínimos de los atributos efectivos del atacante (apoyos incluidos). */
  readonly atacanteMin?: Partial<Readonly<Record<Attr, number>>>;
}

export interface TutorialStep {
  readonly titulo: string;
  readonly texto: string;
  readonly avanza: StepCondition;
  /** Casillas que el tablero resalta mientras el paso está en curso (DEC-052). */
  readonly casillas?: readonly Cell[];
  /** Unidades del catálogo cuya posición actual se resalta (p. ej. el objetivo del paso). */
  readonly resaltaUnidades?: readonly Id[];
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
// DEC-052, lecciones 4 y 5: el Lancero (INI 3) y el Mago (INI 3) actúan antes que su compañero
// (INI 2) y que el Goliath (INI 1). El Mago tiene AM 2 = 200 PM (dos proyectiles); el Curandero, uno.
const LANCERO: Attrs = { ATQ: 2, DEF: 4, FUE: 2, RES: 4, INI: 3, VIT: 8, AM: 1, MOV: 3 };
const MAGO: Attrs = { ATQ: 1, DEF: 4, FUE: 1, RES: 4, INI: 3, VIT: 8, AM: 2, MOV: 3 };
const CURANDERO: Attrs = { ATQ: 1, DEF: 4, FUE: 1, RES: 4, INI: 2, VIT: 8, AM: 1, MOV: 3 };
/** Casillas pegadas al Soldado de la lección 4 en [5, 1]: el aura de «Tormenta de espadas». */
const AURA_SOLDADO: readonly Cell[] = [
  [5, 2],
  [6, 1],
  [4, 1],
  [5, 0],
];

// Ola 6 (A-11), lección 7: el Asesino (INI 3) actúa antes que el Goliath y envenena con su daga.
const ASESINO: Attrs = { ATQ: 3, DEF: 4, FUE: 2, RES: 4, INI: 3, VIT: 8, AM: 1, MOV: 3 };
/**
 * Ola 6 (A-11), lección 6: casillas a las que el Soldado en [3, 2] llega y que quedan fuera de la zona de peligro del
 * Goliath en [6, 2] (ni ahora ni tras moverse le alcanza). Lo comprueba TC-1405 con `threatsAt` del núcleo.
 */
const FUERA_DE_PELIGRO: readonly Cell[] = [
  [2, 2],
  [2, 1],
  [2, 3],
  [3, 1],
  [3, 3],
  [3, 0],
  [2, 0],
  [1, 1],
  [1, 3],
  [2, 4],
  [4, 0],
];

export const LESSONS: readonly Lesson[] = [
  {
    n: 1,
    titulo: "Mover y atacar",
    texto:
      "Mandas un Soldado (bando azul). Enfrente hay un Goliath enemigo. En cada activación puedes mover y después actuar.",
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
        casillas: [[6, 2]],
      },
      {
        titulo: "Ataca",
        texto:
          "Pulsa «Espada» y haz clic en el enemigo resaltado en rojo. Si aún no llegas, termina la activación y acércate en la siguiente.",
        avanza: { evento: "AttackResolved", bando: "A" },
        resaltaUnidades: ["unit.goliath"],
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
      "Aquí no hay rondas fijas: cada acción cuesta unidades de tiempo (UT) y la cola de turnos ordena quién actúa antes. Gastar poco te devuelve el mando pronto.",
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
          "Pulsa «Esperar». Es la acción más barata: mira en la barra de coste las UT que gastas y, en la cola de turnos, lo pronto que vuelves a actuar.",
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
          "Pulsa «Terminar» (o ataca si llegas). Tras mover, Terminar no suma nada: acabas con lo que costó moverte, que es más que esperar.",
        avanza: { evento: "ActivationEnded", bando: "A", utMin: 5 },
      },
      {
        titulo: "Mira la cola de turnos",
        texto:
          "Tu siguiente activación ha quedado más abajo en la cola de turnos: el rival puede actuar antes. Espera a recuperar el mando.",
        avanza: { evento: "ActivationStarted", bando: "A" },
      },
    ],
    cierre:
      "Cada UT que gastas retrasa tu próxima activación: elegir cuánto gastar es la decisión central del juego.",
  },
  // DEC-052: lecciones 3 a 5 (cola de turnos, apoyos y hechizos), con el mismo motor de pasos.
  {
    n: 3,
    titulo: "La cola de turnos",
    texto:
      "La cola de turnos (a la derecha) dice quién actúa y dentro de cuántas UT. Antes de decidir, la fila «Tu acción te pondrá aquí» te enseña dónde quedarás según lo que elijas.",
    mapId: "map.original_10x10",
    semilla: 303,
    ejercitos: {
      A: [{ unitId: "unit.soldier", pos: [3, 2], attrs: SOLDADO }],
      B: [{ unitId: "unit.goliath", pos: [7, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Mira antes de decidir: espera",
        texto:
          "Pasa el ratón por «Esperar»: en la cola aparece la fila «Tu acción te pondrá aquí» con la UT a la que volverías. Esperar cuesta poco y te deja cerca del principio. Pulsa «Esperar».",
        avanza: { evento: "ActivationEnded", bando: "A", utMax: 4 },
      },
      {
        titulo: "Actúa y gasta",
        texto:
          "Ahora pulsa «Mover» y avanza por una casilla resaltada; después «Terminar». Mover cuesta muchas más UT: la fila «Tu acción te pondrá aquí» te lo enseña antes de confirmar.",
        avanza: { evento: "ActivationEnded", bando: "A", utMin: 8 },
      },
      {
        titulo: "El rival se adelanta",
        texto:
          "Has quedado más abajo en la cola de turnos: el Goliath actúa antes que tú. Mira cómo la cola le pone delante.",
        avanza: { evento: "ActivationStarted", bando: "B" },
      },
      {
        titulo: "Recuperas el mando",
        texto: "Cuando la cola de turnos llegue a ti, vuelves a actuar.",
        avanza: { evento: "ActivationStarted", bando: "A" },
      },
    ],
    cierre:
      "Quien gasta menos UT vuelve antes: la cola de turnos y su fila «Tu acción te pondrá aquí» te dicen quién actuará después de cada decisión.",
  },
  {
    n: 4,
    titulo: "Apoyos",
    texto:
      "Algunas unidades dan un apoyo a los aliados de su alrededor. El Soldado da «Tormenta de espadas» (+2 al ataque) a quien ataca desde una casilla pegada a él (arriba, abajo, izquierda o derecha). Mandas un Lancero y un Soldado.",
    mapId: "map.original_10x10",
    semilla: 404,
    ejercitos: {
      A: [
        { unitId: "unit.lancer", pos: [2, 2], attrs: LANCERO },
        { unitId: "unit.soldier", pos: [5, 1], attrs: SOLDADO },
      ],
      B: [{ unitId: "unit.goliath", pos: [6, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Entra en el aura",
        texto:
          "Actúa primero el Lancero. Las casillas con marco pulsante son el aura del Soldado. Pulsa «Mover» y colócate en la que queda junto al Goliath.",
        avanza: { evento: "UnitMoved", unidad: "unit.lancer", destino: AURA_SOLDADO },
        casillas: AURA_SOLDADO,
      },
      {
        titulo: "Ataca con el apoyo",
        texto:
          "Pulsa «Lanza» y apunta al Goliath: el pronóstico de combate muestra tu ataque con el +2 de «Tormenta de espadas». Ataca.",
        avanza: { evento: "AttackResolved", unidad: "unit.lancer", atacanteMin: { ATQ: 4 } },
        resaltaUnidades: ["unit.goliath"],
      },
      {
        titulo: "Fin de la activación",
        texto:
          "Atacar cierra la activación del Lancero. El registro muestra el ataque con el apoyo aplicado.",
        avanza: { evento: "ActivationEnded", unidad: "unit.lancer" },
      },
    ],
    cierre:
      "Los apoyos dependen de la posición: colocarte junto al aliado adecuado antes de atacar suma sin gastar más UT.",
  },
  {
    n: 5,
    titulo: "Hechizos",
    texto:
      "Los hechizos gastan puntos de magia (PM) y pueden fallar. Mandas un Mago (proyectil mágico a 2 o 3 casillas) y un Curandero (cura a un aliado pegado a él).",
    mapId: "map.original_10x10",
    semilla: 505,
    ejercitos: {
      A: [
        { unitId: "unit.mage", pos: [2, 2], attrs: MAGO },
        { unitId: "unit.healer", pos: [2, 3], attrs: CURANDERO },
      ],
      B: [{ unitId: "unit.goliath", pos: [5, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Lanza un proyectil",
        texto:
          "Actúa el Mago. Pulsa «Proyectil mágico» y pasa el ratón por el Goliath: el pronóstico muestra el coste (100 PM) y la probabilidad de fallo. Haz clic para lanzarlo.",
        avanza: { evento: ["SpellCast", "SpellFailed"], unidad: "unit.mage" },
        resaltaUnidades: ["unit.goliath"],
      },
      {
        titulo: "Cura a un aliado",
        texto:
          "Ahora el Curandero. Pulsa «Cura» y haz clic en el Mago, que está a su lado. Si el hechizo falla, igualmente gasta los PM.",
        avanza: { evento: ["SpellCast", "SpellFailed"], unidad: "unit.healer" },
        resaltaUnidades: ["unit.mage"],
      },
      {
        titulo: "Los PM no vuelven",
        texto:
          "Cuando el Mago vuelva a actuar, mira su ficha: le quedan 100 PM, un proyectil más. Sin PM suficientes no puede lanzar.",
        avanza: { evento: "ActivationStarted", unidad: "unit.mage" },
      },
    ],
    cierre:
      "Un hechizo cuesta PM aunque falle: el pronóstico te dice el coste y el riesgo antes de lanzarlo.",
  },
  // Ola 6 (A-11): el vocabulario nuevo del combate (intención, zona de peligro, estados, Esperar frente a Terminar y
  // «¡A por ellos!»), con el mismo motor de pasos.
  {
    n: 6,
    titulo: "Intención y peligro",
    texto:
      "La IA no esconde sus planes: en la cola de turnos y sobre el rival ves su intención (a quién irá y cuánto le quitará). La zona de peligro marca las casillas donde te puede golpear.",
    mapId: "map.original_10x10",
    semilla: 606,
    ejercitos: {
      A: [{ unitId: "unit.soldier", pos: [3, 2], attrs: SOLDADO }],
      B: [{ unitId: "unit.goliath", pos: [6, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Sal del peligro",
        texto:
          "Mira la intención del Goliath en la cola de turnos («→ Soldado −N»). Pulsa «Peligro» (tecla P) para ver las casillas que alcanza y, con «Mover», ponte en una resaltada fuera de ellas.",
        avanza: { evento: "UnitMoved", bando: "A", destino: FUERA_DE_PELIGRO },
        casillas: FUERA_DE_PELIGRO,
      },
      {
        titulo: "Terminar no suma",
        texto:
          "Ya te has movido: pasa el ratón por «Terminar» y por «Esperar». Terminar acaba sin sumar UT; Esperar sumaría su coste y volverías más tarde. Pulsa «Terminar».",
        avanza: { evento: "ActivationEnded", bando: "A", utMax: 8 },
      },
      {
        titulo: "El rival cambia de plan",
        texto:
          "Fuera de su alcance, el Goliath ya no puede golpearte: su intención pasa a acercarse. Espera a que actúe.",
        avanza: { evento: "ActivationStarted", bando: "B" },
      },
    ],
    cierre:
      "Antes de moverte, mira la intención del rival y la zona de peligro: te dicen quién te golpeará, cuándo y cuánto.",
  },
  {
    n: 7,
    titulo: "Estados",
    texto:
      "Algunas armas y hechizos dejan un estado alterado (veneno, parálisis…). Su icono sale junto a la unidad y en su ventana, y sus efectos ocupan su propia fila en la cola de turnos. Mandas un Asesino.",
    mapId: "map.original_10x10",
    semilla: 707,
    ejercitos: {
      A: [{ unitId: "unit.assassin", pos: [5, 2], attrs: ASESINO }],
      B: [{ unitId: "unit.goliath", pos: [6, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Envenena",
        texto:
          "Pulsa «Daga envenenadora» y ataca al Goliath, que está a tu lado. Si le hieres, queda Envenenado: mira el icono junto a él.",
        avanza: { evento: "StateApplied" },
        resaltaUnidades: ["unit.goliath"],
      },
      {
        titulo: "El veneno actúa solo",
        texto:
          "El veneno le quita vida cada pocas UT sin que hagas nada. En la cola de turnos tiene su propia fila; cuando llegue, el registro lo dirá. Juega hasta entonces (Esperar basta).",
        avanza: { evento: "StateTicked" },
      },
      {
        titulo: "Mira cuánto le queda",
        texto:
          "Cuando el Asesino vuelva a actuar, pasa el ratón por el icono del veneno junto al Goliath: dice qué hace y cuántas UT le quedan.",
        avanza: { evento: "ActivationStarted", unidad: "unit.assassin" },
      },
    ],
    cierre:
      "Los estados duran unas UT y actúan solos: la cola de turnos dice cuándo, y el icono de la unidad, qué le pasa.",
  },
  {
    n: 8,
    titulo: "¡A por ellos!",
    texto:
      "«¡A por ellos!» es una apuesta: si sale, ganas un paso extra gratis; si falla, la activación acaba y pierdes tiempo. El botón dice la probabilidad y el premio antes de pulsarlo.",
    mapId: "map.original_10x10",
    semilla: 808,
    ejercitos: {
      A: [{ unitId: "unit.soldier", pos: [2, 2], attrs: SOLDADO }],
      B: [{ unitId: "unit.goliath", pos: [7, 2], attrs: GOLIATH }],
    },
    pasos: [
      {
        titulo: "Muévete",
        texto: "Pulsa «Mover» y acércate al Goliath todo lo que puedas.",
        avanza: { evento: "UnitMoved", bando: "A" },
      },
      {
        titulo: "Apuesta",
        texto:
          "Pasa el ratón por «¡A por ellos!»: dice la probabilidad de este intento y que el premio es un paso extra. Púlsalo.",
        avanza: { evento: "ChargeAttempted", bando: "A" },
      },
      {
        titulo: "Cierra la activación",
        texto:
          "Si salió, da tu paso extra con «Mover» (o vuelve a intentarlo: cada intento es menos probable) y pulsa «Terminar». Si falló, la activación ya ha acabado.",
        avanza: { evento: "ActivationEnded", bando: "A" },
      },
    ],
    cierre:
      "«¡A por ellos!» sirve para llegar donde no llegas: úsalo cuando el paso extra valga el riesgo de perder el tiempo.",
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
    case "SpellEffectResolved":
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

/** Bando y unidad del catálogo de cada unidad desplegada (sale de los eventos «UnitDeployed»). */
export type ActorInfo = ReadonlyMap<string, { readonly side: Side; readonly unitId: Id }>;

const sameCell = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export function stepMatches(cond: StepCondition, e: DomainEvent, actors: ActorInfo): boolean {
  const tipos: readonly DomainEventType[] =
    typeof cond.evento === "string" ? [cond.evento] : cond.evento;
  if (!tipos.includes(e.type)) return false;
  if (cond.bando !== undefined || cond.unidad !== undefined) {
    const actor = actorOf(e);
    const info = actor === null ? undefined : actors.get(actor);
    if (!info) return false;
    if (cond.bando !== undefined && info.side !== cond.bando) return false;
    if (cond.unidad !== undefined && info.unitId !== cond.unidad) return false;
  }
  if (e.type === "ActivationEnded") {
    if (cond.utMin !== undefined && e.turnTime < cond.utMin) return false;
    if (cond.utMax !== undefined && e.turnTime > cond.utMax) return false;
  }
  if (e.type === "UnitMoved" && cond.destino && !cond.destino.some((c) => sameCell(c, e.to)))
    return false;
  if (e.type === "AttackResolved" && cond.atacanteMin) {
    for (const [attr, min] of Object.entries(cond.atacanteMin) as [Attr, number][])
      if (e.attacker[attr] < min) return false;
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
  const actors = new Map<string, { side: Side; unitId: Id }>();
  let paso = 0;
  for (const e of events) {
    if (e.type === "UnitDeployed")
      actors.set(e.unit.id, { side: e.unit.side, unitId: e.unit.unitId });
    const step = lesson.pasos[paso];
    if (!step) break;
    if (stepMatches(step.avanza, e, actors)) paso += 1;
  }
  return { paso, completa: paso >= lesson.pasos.length };
}

/**
 * Casillas que el tablero resalta para el paso en curso (DEC-052): las fijas del paso más la posición
 * actual de las unidades vivas que el paso señala. Vacío con la lección completa.
 */
export function guideCells(lesson: Lesson, paso: number, state: MatchState): Cell[] {
  const step = lesson.pasos[paso];
  if (!step) return [];
  const out: Cell[] = [...(step.casillas ?? [])];
  const ids = step.resaltaUnidades ?? [];
  for (const u of Object.values(state.units))
    if (u.alive && ids.includes(u.unitId) && !out.some((c) => sameCell(c, u.pos))) out.push(u.pos);
  return out;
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

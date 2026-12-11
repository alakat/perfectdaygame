/**
 * Reto diario (DEC-043): la fecha UTC se convierte en semilla y de la semilla salen, de forma PURA y
 * determinista, el mapa, el ejército del jugador, el del rival y el perfil de IA rival. Todo el mundo juega
 * el mismo reto el mismo día. Aquí no hay reloj, red ni almacenamiento: `hoy` siempre llega como parámetro.
 */
import type { Catalog, GameMap } from "@perfectday/content";
import { PROFILE_IDS, type ProfileId } from "@perfectday/ai";
import {
  armyCost,
  autoDeploy,
  randomArmy,
  validateArmy,
  type Army,
  type ArmyRules,
} from "@perfectday/protocol";
import type { ArmyInput, MatchState } from "@perfectday/rules-core";

/** Día del reto n.º 1 (UTC). */
export const RETO_INICIO = "2026-11-18";

/** Reglas de ejército fijas del reto: mismo presupuesto para los dos bandos (DEC-034 con otros límites). */
export const RETO_RULES: ArmyRules = {
  budget: 80,
  minUnits: 3,
  maxUnits: 5,
  heroRankFrom: 5,
  maxHeroes: 1,
  maxPerClass: 2,
};

/** Candidatos que se generan por bando; se queda el que más presupuesto aprovecha (reto equilibrado). */
const CANDIDATOS = 8;

const DIA_MS = 86_400_000;

/** Milisegundos UTC de una fecha AAAA-MM-DD real, o null si el texto no es una fecha válida. */
function utcMs(day: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  // Date.UTC «arregla» fechas imposibles (30 de febrero → 2 de marzo): se rechazan.
  return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d
    ? ms
    : null;
}

/** Fecha UTC (AAAA-MM-DD) de un instante. */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** Día anterior (AAAA-MM-DD); la entrada debe ser válida. */
export function previousDay(day: string): string {
  const ms = utcMs(day);
  return ms === null ? day : new Date(ms - DIA_MS).toISOString().slice(0, 10);
}

/** Número del reto: 1 el día de inicio, 2 el siguiente… null si el día no es válido o es anterior al inicio. */
export function challengeNumber(day: string): number | null {
  const ms = utcMs(day);
  const start = utcMs(RETO_INICIO);
  if (ms === null || start === null || ms < start) return null;
  return Math.round((ms - start) / DIA_MS) + 1;
}

/** ¿Es un día de reto válido? (fecha real, no anterior al primer reto). */
export const isChallengeDay = (day: string | null | undefined): day is string =>
  !!day && challengeNumber(day) !== null;

/** Día pedido (p. ej. por URL) si es válido; si no, hoy. `invalid` avisa de que se pidió uno incorrecto. */
export function resolveDay(
  requested: string | null | undefined,
  today: string,
): { readonly day: string; readonly invalid: boolean } {
  if (requested === null || requested === undefined) return { day: today, invalid: false };
  return isChallengeDay(requested)
    ? { day: requested, invalid: false }
    : { day: today, invalid: true };
}

/** Semilla del día: el entero AAAAMMDD (2026-11-18 → 20261118). También es la semilla de la partida (DEC-008). */
export function daySeed(day: string): number {
  return Number(day.replaceAll("-", ""));
}

/** PRNG mulberry32: solo para GENERAR el reto; las tiradas de la partida son del núcleo (DEC-008). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export interface DailyChallenge {
  readonly day: string;
  /** Número del reto (días desde RETO_INICIO, empezando en 1). */
  readonly number: number;
  readonly seed: number;
  readonly mapId: string;
  readonly mapName: string;
  readonly rules: ArmyRules;
  /** Ejército del jugador (bando A) y del rival (bando B). */
  readonly player: Army;
  readonly rival: Army;
  /** Rival del día (DEC-045). */
  readonly rivalProfile: ProfileId;
}

/** Composición sin orden, para comparar ejércitos. */
export const armyKey = (army: Army): string =>
  army.units
    .map((u) => `${u.unitId}@${u.rank}`)
    .sort()
    .join("+");

/** El mejor de varios ejércitos aleatorios válidos: el de mayor coste (el primero en caso de empate). */
function bestArmy(catalog: Catalog, rand: () => number, exclude: string | null): Army {
  let best: Army | null = null;
  let bestCost = -1;
  for (let k = 0; k < CANDIDATOS * 4 && (k < CANDIDATOS || !best); k++) {
    const army = randomArmy(catalog, RETO_RULES, rand);
    if (!validateArmy(catalog, army, RETO_RULES).ok || armyKey(army) === exclude) continue;
    const cost = armyCost(catalog, army);
    if (cost > bestCost) {
      best = army;
      bestCost = cost;
    }
  }
  if (best) return best;
  // Reserva (no se alcanza con el catálogo base): unidades distintas, las más baratas, a rango 1.
  const ids = Object.keys(catalog.units).sort();
  const from = exclude === null ? 0 : 1;
  return {
    units: Array.from({ length: RETO_RULES.minUnits }, (_, k) => ({
      unitId: ids[(from + k) % ids.length] ?? "",
      rank: 1,
    })),
  };
}

/**
 * Genera el reto de un día. PURA: mismo catálogo, mismos mapas y mismo día → mismo reto.
 * `maps` se ordena por id para no depender del orden de carga. Lanza si el día no es válido.
 */
export function generateChallenge(
  catalog: Catalog,
  maps: readonly GameMap[],
  day: string,
): DailyChallenge {
  const number = challengeNumber(day);
  if (number === null) throw new Error(`día de reto no válido: ${day}`);
  if (maps.length === 0) throw new Error("no hay mapas para el reto");
  const seed = daySeed(day);
  const rand = mulberry32(seed);
  const sorted = [...maps].sort((a, b) => a.id.localeCompare(b.id));
  const map = sorted[Math.floor(rand() * sorted.length) % sorted.length] as GameMap;
  const rivalProfile = PROFILE_IDS[Math.floor(rand() * PROFILE_IDS.length) % PROFILE_IDS.length];
  const player = bestArmy(catalog, rand, null);
  const rival = bestArmy(catalog, rand, armyKey(player));
  return {
    day,
    number,
    seed,
    mapId: map.id,
    mapName: map.name,
    rules: RETO_RULES,
    player,
    rival,
    rivalProfile: rivalProfile ?? "equilibrada",
  };
}

/** Ejércitos listos para initMatch(): despliegue automático de cada bando en su zona. */
export function challengeArmies(catalog: Catalog, map: GameMap, c: DailyChallenge): ArmyInput[] {
  return (["A", "B"] as const).map((side) => {
    const army = side === "A" ? c.player : c.rival;
    const cells = autoDeploy(catalog, map, side, army.units.length);
    return {
      side,
      units: army.units.map((u, k) => ({
        unitId: u.unitId,
        rank: u.rank,
        pos: cells[k] as readonly [number, number],
      })),
    };
  });
}

// ── Resultado, puntuación, racha y texto para compartir ──────────────────────────────────────────

export interface ChallengeResult {
  readonly day: string;
  readonly number: number;
  readonly won: boolean;
  /** UT del reloj de la partida al terminar. */
  readonly ut: number;
  /** Unidades propias en pie y totales. */
  readonly alive: number;
  readonly total: number;
  /** Unidades rivales eliminadas. */
  readonly enemyDown: number;
  readonly score: number;
}

export const PUNTOS = {
  victoria: 1000,
  porSuperviviente: 150,
  /** Bono de rapidez: porUtAhorrada × (utReferencia − UT empleadas), mínimo 0. */
  utReferencia: 100,
  porUtAhorrada: 5,
  /** En una derrota solo puntúan las bajas causadas. */
  porBajaEnDerrota: 50,
} as const;

/**
 * Puntuación (DEC-043). Victoria: 1000 + 150 × supervivientes propias + 5 × max(0, 100 − UT).
 * Derrota o empate: 50 × unidades rivales eliminadas (siempre por debajo de cualquier victoria).
 */
export function challengeScore(r: {
  readonly won: boolean;
  readonly ut: number;
  readonly alive: number;
  readonly enemyDown: number;
}): number {
  if (!r.won) return PUNTOS.porBajaEnDerrota * r.enemyDown;
  return (
    PUNTOS.victoria +
    PUNTOS.porSuperviviente * r.alive +
    PUNTOS.porUtAhorrada * Math.max(0, PUNTOS.utReferencia - Math.round(r.ut))
  );
}

/**
 * Ola 4, A-21 (DEC-114 propuesta): cómo se puntúa el reto, en frases generadas de PUNTOS (si cambian las cifras,
 * cambia el texto). Se enseña en la ventana del reto, antes de jugarlo.
 */
export function reglasPuntuacion(): readonly string[] {
  return [
    `Victoria: ${PUNTOS.victoria} puntos, más ${PUNTOS.porSuperviviente} por cada unidad tuya que siga en pie.`,
    `Rapidez: ${PUNTOS.porUtAhorrada} puntos por cada UT por debajo de ${PUNTOS.utReferencia} que tarde la partida.`,
    `Derrota o empate: solo ${PUNTOS.porBajaEnDerrota} puntos por cada unidad rival eliminada (siempre menos que ganar).`,
    "Cuenta tu mejor intento del día; la racha sube con cada día que lo superas.",
  ];
}

/** Una parte de la puntuación de un resultado: qué la da y cuántos puntos suma. */
export interface LineaPuntos {
  readonly texto: string;
  readonly puntos: number;
}

/** Ola 4, A-21: desglose de `challengeScore` (las líneas suman exactamente la puntuación). */
export function desglosePuntuacion(r: {
  readonly won: boolean;
  readonly ut: number;
  readonly alive: number;
  readonly enemyDown: number;
}): readonly LineaPuntos[] {
  const n = (k: number, uno: string, varios: string) => `${k} ${k === 1 ? uno : varios}`;
  if (!r.won)
    return [
      {
        texto: `Derrota: ${n(r.enemyDown, "baja causada", "bajas causadas")} × ${PUNTOS.porBajaEnDerrota}`,
        puntos: PUNTOS.porBajaEnDerrota * r.enemyDown,
      },
    ];
  const ahorradas = Math.max(0, PUNTOS.utReferencia - Math.round(r.ut));
  return [
    { texto: "Victoria", puntos: PUNTOS.victoria },
    {
      texto: `${n(r.alive, "superviviente", "supervivientes")} × ${PUNTOS.porSuperviviente}`,
      puntos: PUNTOS.porSuperviviente * r.alive,
    },
    {
      texto: `Rapidez: ${ahorradas} UT por debajo de ${PUNTOS.utReferencia} × ${PUNTOS.porUtAhorrada}`,
      puntos: PUNTOS.porUtAhorrada * ahorradas,
    },
  ];
}

/** Resultado del reto a partir del estado final (el jugador es el bando A). */
export function resultFromState(c: DailyChallenge, state: MatchState): ChallengeResult {
  const units = Object.values(state.units);
  const mine = units.filter((u) => u.side === "A");
  const theirs = units.filter((u) => u.side === "B");
  const base = {
    won: state.winner === "A",
    ut: state.time,
    alive: mine.filter((u) => u.alive).length,
    enemyDown: theirs.filter((u) => !u.alive).length,
  };
  return { day: c.day, number: c.number, total: mine.length, ...base, score: challengeScore(base) };
}

/** Lo que se guarda de cada día jugado: su mejor intento. */
export interface DayRecord {
  readonly won: boolean;
  readonly score: number;
  readonly ut: number;
  readonly alive: number;
  readonly total: number;
}

export interface ChallengeRecord {
  readonly version: 1;
  /** Días consecutivos ganados hasta `lastWonDay`. */
  readonly streak: number;
  readonly lastWonDay: string | null;
  readonly bestStreak: number;
  readonly days: Readonly<Record<string, DayRecord>>;
}

export const EMPTY_RECORD: ChallengeRecord = {
  version: 1,
  streak: 0,
  lastWonDay: null,
  bestStreak: 0,
  days: {},
};

/**
 * Apunta un resultado. PURA e IDEMPOTENTE (apuntar dos veces lo mismo no cambia nada).
 * - Mejor marca del día: el intento de mayor puntuación.
 * - Racha: ganar un día por primera vez la alarga si el anterior día ganado fue la víspera; si no, vuelve a 1.
 *   Perder un día que aún no se ha ganado la rompe (0). Un día ya ganado no se pierde por reintentar.
 */
export function applyResult(rec: ChallengeRecord, r: ChallengeResult): ChallengeRecord {
  const prev = rec.days[r.day];
  const attempt: DayRecord = {
    won: r.won,
    score: r.score,
    ut: r.ut,
    alive: r.alive,
    total: r.total,
  };
  const best = !prev || r.score > prev.score ? attempt : prev;
  const wonBefore = prev?.won === true;
  let { streak, lastWonDay } = rec;
  if (r.won && !wonBefore) {
    streak = lastWonDay === previousDay(r.day) ? streak + 1 : 1;
    lastWonDay = r.day;
  } else if (!r.won && !wonBefore) {
    streak = 0;
  }
  return {
    version: 1,
    streak,
    lastWonDay,
    bestStreak: Math.max(rec.bestStreak, streak),
    days: { ...rec.days, [r.day]: { ...best, won: wonBefore || r.won || best.won } },
  };
}

/** Racha vigente vista desde `today`: cuenta si el último día ganado es hoy o ayer; si no, se perdió. */
export function currentStreak(rec: ChallengeRecord, today: string): number {
  if (rec.lastWonDay === null) return 0;
  return rec.lastWonDay === today || rec.lastWonDay === previousDay(today) ? rec.streak : 0;
}

/** Texto para compartir, al estilo de los juegos diarios. */
export function shareText(r: ChallengeResult, streak: number): string {
  return `PerfectDay — Reto #${r.number} · ${r.won ? "Victoria" : "Derrota"} en ${Math.round(r.ut)} UT · ${r.alive}/${r.total} en pie · racha ${streak}`;
}

// ── Almacenamiento (inyectable; el juego funciona sin él) ────────────────────────────────────────

export const RETO_STORAGE_KEY = "perfectday.reto.v1";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const isDayRecord = (v: unknown): v is DayRecord => {
  if (typeof v !== "object" || v === null) return false;
  const d = v as Record<string, unknown>;
  return (
    typeof d.won === "boolean" &&
    [d.score, d.ut, d.alive, d.total].every((n) => typeof n === "number" && Number.isFinite(n))
  );
};

/** Lee el registro; vacío si no hay almacenamiento, no hay dato o el dato está corrupto. */
export function loadRecord(storage: StorageLike | null): ChallengeRecord {
  try {
    const raw = storage?.getItem(RETO_STORAGE_KEY);
    if (!raw) return EMPTY_RECORD;
    const v = JSON.parse(raw) as Record<string, unknown> | null;
    if (!v || v.version !== 1 || typeof v.days !== "object" || v.days === null) return EMPTY_RECORD;
    const days: Record<string, DayRecord> = {};
    for (const [day, d] of Object.entries(v.days as Record<string, unknown>)) {
      if (isChallengeDay(day) && isDayRecord(d)) days[day] = d;
    }
    const n = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 0 ? x : 0);
    return {
      version: 1,
      streak: n(v.streak),
      lastWonDay:
        typeof v.lastWonDay === "string" && isChallengeDay(v.lastWonDay) ? v.lastWonDay : null,
      bestStreak: n(v.bestStreak),
      days,
    };
  } catch {
    return EMPTY_RECORD;
  }
}

/** Guarda el registro; false si no se pudo (sin almacenamiento, cuota, modo privado…). */
export function saveRecord(storage: StorageLike | null, rec: ChallengeRecord): boolean {
  try {
    if (!storage) return false;
    storage.setItem(RETO_STORAGE_KEY, JSON.stringify(rec));
    return true;
  } catch {
    return false;
  }
}

/** localStorage del navegador, o null si no existe o el acceso lanza. */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

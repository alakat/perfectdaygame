/**
 * Preparación de la partida de práctica en el navegador: catálogo y mapa de packages/content
 * importados como JSON por Vite, ejércitos espejo y opciones por query string (desarrollo y E2E).
 */
import {
  loadCatalog,
  loadTiledMap,
  withRuleset,
  type Catalog,
  type GameMap,
} from "@perfectday/content";
import { isProfileId, mirrorArmies, profileById, type ProfileId } from "@perfectday/ai";
import type { Intent } from "@perfectday/rules-core";
import catalogJson from "../../../../packages/content/data/catalog.json";
import mapJson from "../../../../packages/content/data/maps/original-10x10.tmj?raw";
import type { Controller, LocalConnectionOptions } from "../net/LocalConnection";
import type { ProjectionKind } from "../board/projection";
import { regionDeActo, type Region } from "../board/arteTablero"; // EXP-ARTE
import {
  challengeArmies,
  generateChallenge,
  resolveDay,
  utcDay,
  type DailyChallenge,
} from "./dailyChallenge";
import { bundledMaps } from "./maps";
import { lessonByNumber, parseLesson } from "./tutorial"; // DEC-052

export const DEFAULT_ARMY = [
  "unit.soldier",
  "unit.archer",
  "unit.lancer",
  "unit.goliath",
  "unit.healer",
] as const;

/** «reto» es el reto diario (DEC-043): local contra la IA, con mapa, ejércitos y rival fijados por la fecha. */
export type Modo = "practica" | "hotseat" | "online" | "reto" | "tutorial" | "puzle" | "senda"; // DEC-052, DEC-050, DEC-054

export interface MatchOptions {
  readonly modo: Modo;
  readonly seed: number;
  readonly army: readonly string[];
  /** Factor de duración de las animaciones (0 = sin animación). */
  readonly animSpeed: number;
  readonly aiDelayMs: number;
  readonly rejectNext: Intent["type"] | null;
  readonly vista: ProjectionKind;
  /** Día pedido por URL para el reto diario (?dia=AAAA-MM-DD, sin validar); null = hoy (DEC-043). */
  readonly dia?: string | null;
  /** Perfil de la IA rival en práctica (?rival=<perfil>); null = el de siempre (DEC-045). */
  readonly rival?: ProfileId | null;
  /** Número de la lección del tutorial (?modo=tutorial&leccion=N, ya validado); DEC-052. */
  readonly leccion?: number | null;
  /** Puzle táctico pedido por URL (?modo=puzle&id=<id>, sin validar); null = la lista (DEC-050). */
  readonly puzleId?: string | null;
  /**
   * La Senda (DEC-054): texto crudo de ?semilla=, sin validar. `seed` sustituye en silencio una semilla no
   * válida por una al azar; La Senda valida la suya aparte y avisa.
   */
  readonly semillaTexto?: string | null;
  /**
   * EXP-ARTE: región que viste el tablero isométrico (suelo, cortado y obstáculos). La Senda la fija por el acto de
   * la parada; en los demás modos, `?region=marca|paso|ciudadela` (por defecto, La Marca).
   */
  readonly region?: Region;
}

const INTENT_TYPES: readonly Intent["type"][] = [
  "Move",
  "Attack",
  "Cast",
  "Wait",
  "EndActivation",
  "Charge",
];

/**
 * Opciones desde la query string: ?modo=hotseat&semilla=7&anim=0&ia=0&rechazar=Attack&ejercito=soldier,archer&vista=iso
 * y, desde la Ola 1, ?modo=reto&dia=AAAA-MM-DD (DEC-043) y ?rival=<perfil> (DEC-045).
 */
export function parseOptions(search: string): MatchOptions {
  const q = new URLSearchParams(search);
  const num = (k: string, d: number) => {
    const v = Number(q.get(k));
    return q.has(k) && Number.isFinite(v) && v >= 0 ? v : d;
  };
  const rechazar = q.get("rechazar");
  const ejercito = q
    .get("ejercito")
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (s.startsWith("unit.") ? s : `unit.${s}`));
  const modo = q.get("modo");
  const rival = q.get("rival");
  const leccion = parseLesson(q.get("leccion")); // DEC-052
  if (modo === "tutorial" && leccion !== null && leccion !== "desconocida")
    return { ...parseOptions(withoutMode(q)), modo: "tutorial", leccion: leccion.n };
  return {
    modo:
      modo === "hotseat"
        ? "hotseat"
        : modo === "reto"
          ? "reto"
          : modo === "puzle"
            ? "puzle"
            : modo === "senda"
              ? "senda"
              : "practica",
    seed: Math.trunc(num("semilla", Math.floor(Math.random() * 1_000_000))),
    army: ejercito && ejercito.length > 0 ? ejercito : DEFAULT_ARMY,
    animSpeed: num("anim", 1),
    aiDelayMs: num("ia", 600),
    rejectNext: INTENT_TYPES.find((t) => t === rechazar) ?? null,
    // EXP-CARTUCHO (DEC-086): la isométrica es la vista por defecto de la rama; `?vista=cenital` vuelve a la otra.
    vista: q.get("vista") === "cenital" ? "cenital" : "isometrica",
    dia: q.get("dia"),
    rival: isProfileId(rival) ? rival : null,
    puzleId: q.get("id"),
    region: regionDeActo(q.get("region")), // EXP-ARTE
    ...(modo === "senda" ? { semillaTexto: q.get("semilla") } : {}), // DEC-054
  };
}

/** La misma query string sin `modo` (DEC-052: el tutorial reutiliza el resto de opciones). */
function withoutMode(q: URLSearchParams): string {
  const rest = new URLSearchParams(q);
  rest.delete("modo");
  return rest.toString();
}

let cached: { catalog: Catalog; map: GameMap } | null = null;

export function loadContent(): { catalog: Catalog; map: GameMap } {
  if (cached) return cached;
  const r = loadCatalog(catalogJson as unknown);
  if (!r.ok) throw new Error(`catálogo inválido: ${JSON.stringify(r.errors)}`);
  // DEC-096: el catálogo local (práctica, reto diario, tutorial, puzles y La Senda) es el del conjunto de reglas
  // activo (`reglas.json › activo`, o VITE_PD_REGLAS); con «v1» es el catálogo original sin tocar.
  const catalog = withRuleset(r.catalog);
  const map = loadTiledMap(JSON.parse(mapJson) as unknown, catalog);
  cached = { catalog, map };
  return cached;
}

export interface ResolvedChallenge {
  readonly challenge: DailyChallenge;
  /** Se pidió un día incorrecto por URL y se juega el de hoy. */
  readonly invalidDay: boolean;
}

/** Reto diario del día pedido (o de hoy, UTC). DEC-043. */
export function challengeFor(
  dia: string | null | undefined,
  now: Date = new Date(),
): ResolvedChallenge {
  const { day, invalid } = resolveDay(dia, utcDay(now));
  const { catalog } = loadContent();
  return {
    challenge: generateChallenge(catalog, [...bundledMaps().values()], day),
    invalidDay: invalid,
  };
}

/**
 * En el reto diario la semilla es la del día (DEC-043), no la de la URL: se fija aquí para que la partida
 * la muestre. El resto de modos no cambia.
 */
export function withChallengeSeed(opts: MatchOptions, now: Date = new Date()): MatchOptions {
  // DEC-052: en el tutorial la semilla es la de la lección.
  const lesson = opts.modo === "tutorial" ? lessonByNumber(opts.leccion ?? 0) : null;
  if (lesson) return { ...opts, seed: lesson.semilla };
  return opts.modo === "reto"
    ? { ...opts, seed: challengeFor(opts.dia, now).challenge.seed }
    : opts;
}

export function connectionOptions(
  opts: MatchOptions,
  now: Date = new Date(),
): LocalConnectionOptions {
  const { catalog, map } = loadContent();
  if (opts.modo === "reto") {
    // DEC-043: mapa, ejércitos, semilla y rival salen de la fecha, no de la URL.
    const { challenge } = challengeFor(opts.dia, now);
    const retoMap = bundledMaps().get(challenge.mapId) ?? map;
    return {
      catalog,
      map: retoMap,
      armies: challengeArmies(catalog, retoMap, challenge),
      seed: challenge.seed,
      controllers: { A: "humano", B: "ia" },
      aiDelayMs: opts.aiDelayMs,
      aiEvaluators: profileById(challenge.rivalProfile).evaluators,
      rejectNext: opts.rejectNext,
    };
  }
  const lesson = opts.modo === "tutorial" ? lessonByNumber(opts.leccion ?? 0) : null;
  if (lesson) {
    // DEC-052: mapa, ejércitos (con atributos fijos) y semilla salen de los datos de la lección.
    return {
      catalog,
      map: bundledMaps().get(lesson.mapId) ?? map,
      armies: (["A", "B"] as const).map((side) => ({
        side,
        units: lesson.ejercitos[side].map((u) => ({ ...u, rank: 1 })),
      })),
      seed: lesson.semilla,
      controllers: { A: "humano", B: "ia" },
      aiDelayMs: opts.aiDelayMs,
      rejectNext: opts.rejectNext,
    };
  }
  const controllers: Record<"A" | "B", Controller> =
    opts.modo === "hotseat" ? { A: "humano", B: "humano" } : { A: "humano", B: "ia" };
  return {
    catalog,
    map,
    armies: mirrorArmies(map, opts.army),
    seed: opts.seed,
    controllers,
    aiDelayMs: opts.aiDelayMs,
    // DEC-045: sin ?rival= no se pasa nada y la IA es exactamente la de siempre.
    ...(opts.rival ? { aiEvaluators: profileById(opts.rival).evaluators } : {}),
    rejectNext: opts.rejectNext,
  };
}

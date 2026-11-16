/**
 * Preparación de la partida de práctica en el navegador: catálogo y mapa de packages/content
 * importados como JSON por Vite, ejércitos espejo y opciones por query string (desarrollo y E2E).
 */
import { loadCatalog, loadTiledMap, type Catalog, type GameMap } from "@perfectday/content";
import { mirrorArmies } from "@perfectday/ai";
import type { Intent } from "@perfectday/rules-core";
import catalogJson from "../../../../packages/content/data/catalog.json";
import mapJson from "../../../../packages/content/data/maps/original-10x10.tmj?raw";
import type { Controller, LocalConnectionOptions } from "../net/LocalConnection";
import type { ProjectionKind } from "../board/projection";

export const DEFAULT_ARMY = [
  "unit.soldier",
  "unit.archer",
  "unit.lancer",
  "unit.goliath",
  "unit.healer",
] as const;

export type Modo = "practica" | "hotseat" | "online";

export interface MatchOptions {
  readonly modo: Modo;
  readonly seed: number;
  readonly army: readonly string[];
  /** Factor de duración de las animaciones (0 = sin animación). */
  readonly animSpeed: number;
  readonly aiDelayMs: number;
  readonly rejectNext: Intent["type"] | null;
  readonly vista: ProjectionKind;
}

const INTENT_TYPES: readonly Intent["type"][] = [
  "Move",
  "Attack",
  "Cast",
  "Wait",
  "EndActivation",
  "Charge",
];

/** Opciones desde la query string: ?modo=hotseat&semilla=7&anim=0&ia=0&rechazar=Attack&ejercito=soldier,archer&vista=iso */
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
  return {
    modo: q.get("modo") === "hotseat" ? "hotseat" : "practica",
    seed: Math.trunc(num("semilla", Math.floor(Math.random() * 1_000_000))),
    army: ejercito && ejercito.length > 0 ? ejercito : DEFAULT_ARMY,
    animSpeed: num("anim", 1),
    aiDelayMs: num("ia", 600),
    rejectNext: INTENT_TYPES.find((t) => t === rechazar) ?? null,
    vista: q.get("vista") === "iso" ? "isometrica" : "cenital",
  };
}

let cached: { catalog: Catalog; map: GameMap } | null = null;

export function loadContent(): { catalog: Catalog; map: GameMap } {
  if (cached) return cached;
  const r = loadCatalog(catalogJson as unknown);
  if (!r.ok) throw new Error(`catálogo inválido: ${JSON.stringify(r.errors)}`);
  const map = loadTiledMap(JSON.parse(mapJson) as unknown, r.catalog);
  cached = { catalog: r.catalog, map };
  return cached;
}

export function connectionOptions(opts: MatchOptions): LocalConnectionOptions {
  const { catalog, map } = loadContent();
  const controllers: Record<"A" | "B", Controller> =
    opts.modo === "hotseat" ? { A: "humano", B: "humano" } : { A: "humano", B: "ia" };
  return {
    catalog,
    map,
    armies: mirrorArmies(map, opts.army),
    seed: opts.seed,
    controllers,
    aiDelayMs: opts.aiDelayMs,
    rejectNext: opts.rejectNext,
  };
}

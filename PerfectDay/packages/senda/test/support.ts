/** Utilidades de test de La Senda: catálogo, mapas, senda.json y evidencias (copia de packages/ai/test/support.ts). */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalog,
  loadTiledMap,
  parseSendaConfig,
  rulesetById,
  withRuleset,
  type Catalog,
  type GameMap,
  type Ruleset,
  type SendaConfig,
} from "@perfectday/content";
import type { SendaCtx } from "../src";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");

export function migratedCatalog(): Catalog {
  const r = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.catalog;
}

export function originalMap(catalog: Catalog): GameMap {
  return loadTiledMap(
    JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
    catalog,
  );
}

/** Evidencia en tests/evidence/<AAAA-MM-DD>/<TC>/<nombre> (DEC-023). */
export function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
  );
}

// ── La Senda (carril N): datos de la senda, los tres mapas y el contexto ─────────────────────────

/** senda.json validado. */
export function sendaConfig(): SendaConfig {
  const r = parseSendaConfig(JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.config;
}

/** Los mapas de packages/content/data/maps/. */
export function sendaMaps(catalog: Catalog): GameMap[] {
  return readdirSync(join(DATA, "maps"))
    .filter((f) => f.endsWith(".tmj"))
    .sort()
    .map((f) => loadTiledMap(JSON.parse(readFileSync(join(DATA, "maps", f), "utf8")), catalog));
}

let cached: SendaCtx | null = null;
/** Contexto con el catálogo, los mapas y la configuración reales (cacheado; no mutar). */
export function sendaCtx(): SendaCtx {
  if (!cached) {
    const catalog = migratedCatalog();
    cached = { catalog, maps: sendaMaps(catalog), config: sendaConfig() };
  }
  return cached;
}

/**
 * Contexto real para un conjunto de reglas concreto de reglas.json (DEC-096): catálogo derivado con `withRuleset` y
 * senda.json resuelto para ese conjunto. `ajuste` permite retocar el conjunto (apagar una pieza).
 */
export function sendaCtxFor(
  conjunto: string,
  ajuste: (r: Ruleset) => Ruleset = (r) => r,
  rawConfig: unknown = JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")),
): SendaCtx {
  const reglas = ajuste(rulesetById(conjunto));
  const catalog = withRuleset(migratedCatalog(), reglas);
  const r = parseSendaConfig(rawConfig, catalog.rules.reglas);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return { catalog, maps: sendaMaps(catalog), config: r.config };
}

/** senda.json en bruto (copia nueva en cada llamada). */
export const rawSenda = (): Record<string, unknown> =>
  JSON.parse(readFileSync(join(DATA, "senda.json"), "utf8")) as Record<string, unknown>;

/** Copia profunda mutable de un valor JSON (configuraciones y estados de prueba a medida). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan copias libremente
export const clone = <T>(v: T): any => JSON.parse(JSON.stringify(v));

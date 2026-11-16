// T2.0 (ESP-005): utilidades comunes del spike Colyseus (servidor y clientes falsos).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, type Catalog, type GameMap } from "@perfectday/content";
import { z } from "zod";

export const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");

export function loadContent(): { catalog: Catalog; map: GameMap; hash: string } {
  const loaded = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!loaded.ok) throw new Error(`catálogo inválido: ${JSON.stringify(loaded.errors)}`);
  const map = loadTiledMap(
    JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
    loaded.catalog,
  );
  return { catalog: loaded.catalog, map, hash: loaded.hash };
}

export const ARMY = ["unit.soldier", "unit.archer", "unit.lancer", "unit.goliath", "unit.healer"];

/** Esquema Zod de la intención (borrador de lo que irá a packages/protocol en T2.1). */
const CellSchema = z.tuple([z.int().min(0).max(255), z.int().min(0).max(255)]);
const Uid = z.string().min(1).max(16);
const Aid = z.string().min(1).max(64);
export const IntentSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("Move"), unitId: Uid, to: CellSchema }),
  z.strictObject({ type: z.literal("Attack"), unitId: Uid, actionId: Aid, target: CellSchema }),
  z.strictObject({ type: z.literal("Cast"), unitId: Uid, spellId: Aid, target: CellSchema }),
  z.strictObject({ type: z.literal("Wait"), unitId: Uid }),
  z.strictObject({ type: z.literal("EndActivation"), unitId: Uid }),
  z.strictObject({ type: z.literal("Charge"), unitId: Uid }),
]);

/** Sobre DEC-004 {v, matchId, seq, type, payload} para el mensaje "intent". */
export const IntentEnvelopeSchema = z.strictObject({
  v: z.literal(1),
  matchId: z.string().min(1).max(64),
  seq: z.int().nonnegative(),
  type: z.literal("intent"),
  payload: IntentSchema,
});

export const ResyncSchema = z.strictObject({ lastIndex: z.int().min(-1) });
export const ChatSchema = z.strictObject({ text: z.string().min(1).max(200) });

export const now = () => new Date().toISOString();

// T2.2 (HU-022, REQ-039, DEC-009): registro de partida y repetición.
// El registro (semilla, hash de catálogo, ejércitos, intenciones aceptadas y eventos) es la fuente de verdad;
// la proyección de Colyseus nunca interviene en la repetición.
import { stableHash } from "@perfectday/content";
import { eq } from "drizzle-orm";
import {
  RoomEventSchema,
  applyMatchEvent,
  isRoomEvent,
  replayMatchEvents,
  IntentSchema,
  type MatchEvent,
} from "@perfectday/protocol";
import {
  advance,
  applyAll,
  initMatch,
  step,
  type ArmyInput,
  type MatchState,
} from "@perfectday/rules-core";
import { z } from "zod";
import type { ContentResolver } from "../content";
import type { Db } from "../db/db";
import { matches } from "../db/schema";

export const RECORD_FORMAT = "perfectday-match-record";
export const RECORD_FORMAT_VERSION = 1;

const side = z.enum(["A", "B"]);
const cell = z.tuple([z.int(), z.int()]);

/** Esquema del registro en disco: se valida ANTES de reproducir (nunca se confía en el fichero). */
export const MatchRecordSchema = z.strictObject({
  format: z.literal(RECORD_FORMAT),
  formatVersion: z.literal(RECORD_FORMAT_VERSION),
  matchId: z.string().min(1),
  createdAt: z.string(),
  endedAt: z.string().nullable(),
  protocol: z.int(),
  rulesCore: z.string(),
  seed: z.int().min(0).max(0xffffffff),
  catalogVersion: z.string(),
  catalogHash: z.string().min(1),
  mapId: z.string().min(1),
  players: z.strictObject({ A: z.string().nullable(), B: z.string().nullable() }),
  armies: z.array(
    z.strictObject({
      side,
      units: z.array(z.strictObject({ unitId: z.string(), rank: z.int(), pos: cell })),
    }),
  ),
  intents: z.array(
    z.strictObject({
      side,
      seq: z.int().nonnegative(),
      /** Índice en `events` del primer evento que produjo. */
      eventIndex: z.int().nonnegative(),
      at: z.string(),
      intent: IntentSchema,
    }),
  ),
  events: z.array(z.looseObject({ type: z.string() })),
  result: z.strictObject({ winner: side.nullable(), reason: z.string() }).nullable(),
});
export type MatchRecord = Omit<z.infer<typeof MatchRecordSchema>, "events" | "armies"> & {
  events: MatchEvent[];
  armies: ArmyInput[];
};

export type ReplayErrorCode = "CATALOGO_NO_DISPONIBLE" | "REGISTRO_CORRUPTO";
export type ReplayResult =
  | { ok: true; state: MatchState; events: readonly MatchEvent[]; stateHash: string }
  | { ok: false; code: ReplayErrorCode; detail: string };

const fail = (code: ReplayErrorCode, detail: string): ReplayResult => ({ ok: false, code, detail });

/**
 * Repetición (HU-022, TC-144/TC-145): valida el registro, resuelve el catálogo por hash y REEJECUTA las
 * intenciones aceptadas sobre rules-core con la misma semilla; los eventos obtenidos deben coincidir uno a uno
 * con los registrados. Todo o nada: ante cualquier error no se devuelve ningún estado parcial.
 */
export function replayRecord(input: unknown, content: ContentResolver): ReplayResult {
  let data: unknown = input;
  if (typeof input === "string") {
    try {
      data = JSON.parse(input);
    } catch {
      return fail("REGISTRO_CORRUPTO", "el registro no es JSON válido");
    }
  }
  const parsed = MatchRecordSchema.safeParse(data);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return fail("REGISTRO_CORRUPTO", `${i?.path.join(".") || "(raíz)"}: ${i?.message}`);
  }
  const rec = parsed.data;
  const catalog = content.catalog(rec.catalogHash);
  if (!catalog) {
    return fail(
      "CATALOGO_NO_DISPONIBLE",
      `catálogo ${rec.catalogHash.slice(0, 16)}… no disponible`,
    );
  }
  if (stableHash(catalog) !== rec.catalogHash) {
    return fail("CATALOGO_NO_DISPONIBLE", "el catálogo resuelto no tiene el hash registrado");
  }
  const map = content.map(rec.mapId);
  if (!map) return fail("CATALOGO_NO_DISPONIBLE", `mapa ${rec.mapId} no disponible`);

  try {
    const recorded = rec.events as unknown as readonly MatchEvent[];
    const init = initMatch(catalog, map, rec.armies, rec.seed);
    let state = init.state;
    const first = advance(state, catalog);
    state = applyAll(state, first);
    const produced: MatchEvent[] = [...init.events, ...first];
    const takeRoomEvents = () => {
      // Eventos de sala (abandono) registrados en este punto: se validan y se aplican tal cual.
      for (let e = recorded[produced.length]; e && isRoomEvent(e); e = recorded[produced.length]) {
        const room = RoomEventSchema.safeParse(e);
        if (!room.success) throw new CorruptError(`evento de sala ${produced.length} inválido`);
        if (state.status !== "playing") {
          throw new CorruptError(`evento de sala ${produced.length} con la partida no en juego`);
        }
        produced.push(room.data);
        state = applyMatchEvent(state, room.data);
      }
    };
    takeRoomEvents();
    for (const [k, a] of rec.intents.entries()) {
      if (a.eventIndex !== produced.length) {
        throw new CorruptError(
          `la intención ${k} dice empezar en el evento ${a.eventIndex}; la repetición va por ${produced.length}`,
        );
      }
      const owner = state.units[a.intent.unitId]?.side;
      if (owner !== a.side) throw new CorruptError(`la intención ${k} usa una unidad ajena`);
      const r = step(state, a.intent, catalog);
      if (!r.ok) throw new CorruptError(`la intención ${k} no es válida: ${r.reason}`);
      produced.push(...r.events);
      state = r.state;
      takeRoomEvents();
    }
    if (produced.length !== recorded.length) {
      throw new CorruptError(
        `la repetición produce ${produced.length} eventos; el registro tiene ${recorded.length}`,
      );
    }
    for (let i = 0; i < produced.length; i++) {
      if (stableHash(produced[i]) !== stableHash(recorded[i])) {
        throw new CorruptError(
          `el evento ${i} (${recorded[i]?.type}) no coincide con la repetición`,
        );
      }
    }
    // Doble comprobación: el reductor sobre el registro da el mismo estado que la reejecución.
    const reduced = replayMatchEvents(recorded);
    const stateHash = stableHash(state);
    if (stableHash(reduced) !== stateHash) {
      throw new CorruptError("el estado reducido desde el registro no coincide con la reejecución");
    }
    return { ok: true, state, events: produced, stateHash };
  } catch (e) {
    return fail("REGISTRO_CORRUPTO", e instanceof Error ? e.message : String(e));
  }
}

class CorruptError extends Error {}

/** Cuentas dueñas de cada asiento (para consultas por usuario; el registro guarda los alias). */
export interface RecordOwners {
  readonly A?: string | null;
  readonly B?: string | null;
}

/**
 * Registro de partida en SQLite (F3, sustituye al volcado JSON de T2.2; DEC-031). Una fila por partida con el JSON
 * completo del registro; cada guardado es un UPSERT atómico (transacción implícita de SQLite), serie por partida.
 */
export class RecordStore {
  private chains = new Map<string, Promise<void>>();

  constructor(private readonly db: Db) {}

  save(record: MatchRecord, owners: RecordOwners = {}): Promise<void> {
    const json = JSON.stringify(record);
    const now = new Date().toISOString();
    const prev = this.chains.get(record.matchId) ?? Promise.resolve();
    const row = {
      id: record.matchId,
      createdAt: record.createdAt,
      endedAt: record.endedAt,
      userA: owners.A ?? null,
      userB: owners.B ?? null,
      winner: record.result?.winner ?? null,
      record: json,
      updatedAt: now,
    };
    const next = prev.then(async () => {
      await this.db
        .insert(matches)
        .values(row)
        .onConflictDoUpdate({
          target: matches.id,
          set: { endedAt: row.endedAt, winner: row.winner, record: row.record, updatedAt: now },
        });
    });
    const tracked = next.catch((e: unknown) => {
      console.error(`[registro] no se pudo guardar ${record.matchId}: ${String(e)}`);
    });
    this.chains.set(record.matchId, tracked);
    return tracked;
  }

  /** JSON del registro guardado (o null). Se valida al reproducir: nunca se confía en él. */
  async load(matchId: string): Promise<string | null> {
    await this.chains.get(matchId);
    const r = await this.db
      .select({ record: matches.record })
      .from(matches)
      .where(eq(matches.id, matchId))
      .get();
    return r?.record ?? null;
  }

  /** Espera a que terminen las escrituras pendientes (tests y apagado). */
  async flush(): Promise<void> {
    await Promise.all(this.chains.values());
  }
}

// T2.1 (ESP-002 §protocolo, DEC-004): mensajes cliente ↔ servidor de la sala de partida.
// Cliente → servidor se valida SIEMPRE con esquema estricto; servidor → cliente se tipa y se valida en forma
// (estado y eventos viajan como datos planos producidos por rules-core: el servidor es la autoridad).
import { z } from "zod";
import { CellSchema, EnvelopeSchema, PROTOCOL_VERSION } from "./envelope";
import { PrepPayloads } from "./lobby";

const instanceId = z.string().regex(/^[AB]\d{1,3}$/); // id de instancia de unidad en partida: "A1", "B2"…
const contentId = z.string().regex(/^(weapon|spell)\.[a-z0-9_]{1,48}$/);

/** Intenciones del jugador (espejo de rules-core Intent). */
export const IntentSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("Move"), unitId: instanceId, to: CellSchema }),
  z.strictObject({
    type: z.literal("Attack"),
    unitId: instanceId,
    actionId: contentId,
    target: CellSchema,
  }),
  z.strictObject({
    type: z.literal("Cast"),
    unitId: instanceId,
    spellId: contentId,
    target: CellSchema,
  }),
  z.strictObject({ type: z.literal("Wait"), unitId: instanceId }),
  z.strictObject({ type: z.literal("EndActivation"), unitId: instanceId }),
  z.strictObject({ type: z.literal("Charge"), unitId: instanceId }),
]);
export type IntentMessage = z.infer<typeof IntentSchema>;

/** Payloads cliente → servidor por tipo de mensaje. */
export const ClientPayloads = {
  intent: z.strictObject({ intent: IntentSchema }),
  /** Pide los eventos posteriores a fromSeq (tras reconectar o detectar un hueco). */
  resync: z.strictObject({ fromSeq: z.int().nonnegative() }),
  // F3: preparación y chat (contrato en lobby.ts)
  ...PrepPayloads,
} as const;
export type ClientMessageType = keyof typeof ClientPayloads;
export type ClientMessage = {
  [K in ClientMessageType]: {
    v: typeof PROTOCOL_VERSION;
    matchId: string;
    seq: number;
    type: K;
    payload: z.infer<(typeof ClientPayloads)[K]>;
  };
}[ClientMessageType];

/** Errores de protocolo y de sala (además de los RuleErrorCode del núcleo). */
export const PROTOCOL_ERRORS = [
  "VERSION", // versión de protocolo incompatible
  "ESQUEMA", // JSON inválido, tipo desconocido o payload fuera de esquema
  "NO_ES_TU_TURNO", // la unidad activa no es de tu bando
  "NO_ES_TU_UNIDAD", // la intención usa una unidad del rival
  "SALA_NO_JUGANDO", // la partida aún no ha empezado (falta el rival)
  "PARTIDA_DESCONOCIDA", // el matchId del sobre no es el de la sala (T2.2)
] as const;
export type ProtocolErrorCode = (typeof PROTOCOL_ERRORS)[number];

export type ParseResult =
  | { ok: true; message: ClientMessage }
  | { ok: false; code: "VERSION" | "ESQUEMA"; detail: string; seq?: number };

/** Valida un mensaje del cliente recibido como texto. Nunca lanza ni instancia objetos arbitrarios (DEC-004). */
export function parseClientMessage(raw: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, code: "ESQUEMA", detail: "json-invalido" };
  }
  const v = (data as { v?: unknown } | null)?.v;
  if (typeof data === "object" && data !== null && v !== PROTOCOL_VERSION) {
    return {
      ok: false,
      code: "VERSION",
      detail: `versión ${String(v)}; el servidor habla v${PROTOCOL_VERSION}`,
    };
  }
  const env = EnvelopeSchema.safeParse(data);
  if (!env.success) return { ok: false, code: "ESQUEMA", detail: issues(env.error) };
  const schema = ClientPayloads[env.data.type as ClientMessageType] as z.ZodType | undefined;
  if (!schema)
    return {
      ok: false,
      code: "ESQUEMA",
      detail: `tipo desconocido: ${env.data.type}`,
      seq: env.data.seq,
    };
  const payload = schema.safeParse(env.data.payload);
  if (!payload.success)
    return { ok: false, code: "ESQUEMA", detail: issues(payload.error), seq: env.data.seq };
  return { ok: true, message: { ...env.data, payload: payload.data } as ClientMessage };
}

const issues = (e: z.ZodError) =>
  e.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`).join("; ");

/** T3.3: detalle de un rechazo con varios motivos (ejército o despliegue). */
export const RejectionDetailSchema = z.strictObject({
  code: z.string(),
  message: z.string(),
  index: z.int().optional(),
  cell: CellSchema.optional(),
});
export type RejectionDetail = z.infer<typeof RejectionDetailSchema>;

/** Motivo de fin de partida: los del núcleo (p. ej. "aniquilacion") o de sala ("abandono"). */
export type EndReason = "aniquilacion" | "abandono" | (string & {});

/**
 * Mensajes servidor → cliente. `state` y `events` son datos planos de rules-core (MatchState, MatchEvent[]).
 * T2.2: campos opcionales nuevos (welcome.matchId/lastSeq/lastEventSeq, accepted.lastSeq/duplicate,
 * presence.playerName) y el mensaje terminal `ended`, que la sala reenvía a quien reconecta (DEC-029).
 */
export type ServerMessage =
  | {
      type: "welcome";
      payload: {
        side: "A" | "B";
        playerName: string;
        protocol: typeof PROTOCOL_VERSION;
        /** Id de la partida que debe ir en el `matchId` de cada sobre. */
        matchId?: string;
        /** Último `seq` de intención aceptado de este asiento (-1 si ninguno): el siguiente debe ser mayor. */
        lastSeq?: number;
        /** Índice del último evento del registro (-1 si la partida no ha empezado). */
        lastEventSeq?: number;
      };
    }
  | { type: "snapshot"; payload: { state: unknown; lastEventSeq: number } }
  | { type: "events"; payload: { fromSeq: number; events: unknown[] } }
  | { type: "accepted"; payload: { seq: number; lastSeq?: number; duplicate?: boolean } }
  | {
      type: "rejected";
      /** `errors` (añadido en F3): lista completa de motivos (ARMY_ERRORS o motivos de DESPLIEGUE_INVALIDO). */
      payload: { seq: number | null; code: string; message: string; errors?: RejectionDetail[] };
    }
  | { type: "presence"; payload: { side: "A" | "B"; connected: boolean; playerName?: string } }
  | {
      type: "ended";
      payload: { winner: "A" | "B" | null; reason: EndReason; lastEventSeq: number };
    };

export const ServerMessageSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("welcome"),
    payload: z.strictObject({
      side: z.enum(["A", "B"]),
      playerName: z.string(),
      protocol: z.literal(PROTOCOL_VERSION),
      matchId: z.string().optional(),
      lastSeq: z.int().min(-1).optional(),
      lastEventSeq: z.int().min(-1).optional(),
    }),
  }),
  z.strictObject({
    type: z.literal("snapshot"),
    payload: z.strictObject({ state: z.record(z.string(), z.unknown()), lastEventSeq: z.int() }),
  }),
  z.strictObject({
    type: z.literal("events"),
    payload: z.strictObject({
      fromSeq: z.int().nonnegative(),
      events: z.array(z.strictObject({ type: z.string() }).loose()),
    }),
  }),
  z.strictObject({
    type: z.literal("accepted"),
    payload: z.strictObject({
      seq: z.int(),
      lastSeq: z.int().min(-1).optional(),
      duplicate: z.boolean().optional(),
    }),
  }),
  z.strictObject({
    type: z.literal("rejected"),
    payload: z.strictObject({
      seq: z.int().nullable(),
      code: z.string(),
      message: z.string(),
      errors: z.array(RejectionDetailSchema).optional(),
    }),
  }),
  z.strictObject({
    type: z.literal("presence"),
    payload: z.strictObject({
      side: z.enum(["A", "B"]),
      connected: z.boolean(),
      playerName: z.string().optional(),
    }),
  }),
  z.strictObject({
    type: z.literal("ended"),
    payload: z.strictObject({
      winner: z.enum(["A", "B"]).nullable(),
      reason: z.string(),
      lastEventSeq: z.int().min(-1),
    }),
  }),
]);

/**
 * T2.2: opciones al crear/unirse a la sala `match` (Colyseus joinOrCreate/create/joinById).
 * Sin cuentas hasta F3 (DEC-017): el jugador entra con un nombre. `seed` solo cuenta al CREAR la sala.
 */
export const MatchJoinOptionsSchema = z.strictObject({
  playerName: z
    .string()
    .trim()
    .min(1)
    .max(24)
    .regex(/^[\p{L}\p{N} _.-]+$/u),
  seed: z.int().min(0).max(0xffffffff).optional(),
});
export type MatchJoinOptions = z.infer<typeof MatchJoinOptionsSchema>;

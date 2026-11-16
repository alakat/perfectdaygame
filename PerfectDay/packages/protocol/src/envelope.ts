// DEC-004: protocolo con esquema versionado; prohibido deserializar objetos arbitrarios.
import { z } from "zod";

export const PROTOCOL_VERSION = 1;

/** Sobre común de todos los mensajes WebSocket: {v, matchId, seq, type, payload}. */
export const EnvelopeSchema = z.strictObject({
  v: z.literal(PROTOCOL_VERSION),
  matchId: z.string().min(1).max(64),
  seq: z.int().nonnegative(),
  type: z.string().regex(/^[a-z][a-zA-Z0-9.]*$/),
  payload: z.unknown(),
});
export type Envelope = z.infer<typeof EnvelopeSchema>;

/** Respuesta de GET /health del servidor. */
export const HealthSchema = z.strictObject({
  status: z.literal("ok"),
  service: z.literal("perfectday-server"),
  protocol: z.literal(PROTOCOL_VERSION),
  rulesCore: z.string(),
});
export type Health = z.infer<typeof HealthSchema>;

/** Valida un mensaje recibido como texto JSON. Nunca lanza: devuelve el error de validación. */
export function parseEnvelope(
  raw: string,
): { ok: true; value: Envelope } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: "json-invalido" };
  }
  const result = EnvelopeSchema.safeParse(data);
  return result.success
    ? { ok: true, value: result.data }
    : {
        ok: false,
        error: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      };
}

const MAX_COORD = 63;
const coord = z.int().min(0).max(MAX_COORD);
/** Casilla [x, y] de la rejilla lógica (DEC-010, DEC-020). */
export const CellSchema = z.tuple([coord, coord]);

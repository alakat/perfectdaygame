/**
 * Contrato de F3 (ESP-003 T3.1-T3.5) entre el carril servidor y el carril cliente:
 * cuentas (HTTP), lobby, preparación de partida, ejército, despliegue y chat.
 * Cambios aquí = cambio de contrato entre carriles: añadir, no romper.
 */
import { z } from "zod";
import { CellSchema } from "./envelope";

// ── Cuentas (REQ-038, DEC-017) — API HTTP de Fastify ────────────────────────────────────────────
// GET  /auth/providers                → AuthProviders
// GET  /auth/:provider/start          → redirección al proveedor (google | discord)
// GET  /auth/:provider/callback       → crea sesión (cookie httpOnly `pd_session`) y redirige a "/"
// POST /auth/fake/login {name}        → sesión de pruebas; SOLO si PD_AUTH_FAKE=1 (nunca en producción)
// POST /auth/logout                   → borra la sesión
// GET  /me                            → Me | 401
// PUT  /me/alias {alias}              → Me | 400 (alias inválido u ocupado)
// GET  /me/game-token                 → GameToken: token corto (firmado) para entrar en salas Colyseus
// Detrás de nginx/Vite todo cuelga de /api (p. ej. /api/me).

export const AUTH_PROVIDERS = ["google", "discord", "fake"] as const;
export const AuthProvidersSchema = z.strictObject({ providers: z.array(z.enum(AUTH_PROVIDERS)) });
export type AuthProviders = z.infer<typeof AuthProvidersSchema>;

export const AliasSchema = z
  .string()
  .trim()
  .min(3)
  .max(20)
  .regex(/^[\p{L}\p{N}_ -]+$/u, "solo letras, números, espacio, _ y -");

export const MeSchema = z.strictObject({
  id: z.string(),
  alias: AliasSchema,
  provider: z.enum(AUTH_PROVIDERS),
  /** T3.1 (añadido): false mientras el alias sea el provisional asignado al crear la cuenta. */
  aliasChosen: z.boolean().optional(),
  /** Ola 1 (DEC-046, añadido y opcional): puntuación Elo de la cuenta. */
  rating: z.int().optional(),
});
export type Me = z.infer<typeof MeSchema>;

export const GameTokenSchema = z.strictObject({ token: z.string().min(16), expiresAt: z.string() });
export type GameToken = z.infer<typeof GameTokenSchema>;

/** Opciones de entrada a cualquier sala tras F3: siempre con token de juego (sin modo invitado). */
export const RoomAuthOptionsSchema = z.strictObject({ token: z.string().min(16) });

// ── Ejército (REQ-033, REQ-024) ─────────────────────────────────────────────────────────────────
/** Reglas de composición en datos; la sala puede sobrescribir el presupuesto. */
export const ArmyRulesSchema = z.strictObject({
  budget: z.int().min(10).max(1000),
  minUnits: z.int().min(1),
  maxUnits: z.int().min(1),
  /** Rango a partir del cual una unidad cuenta como héroe. */
  heroRankFrom: z.int().min(1).max(6),
  maxHeroes: z.int().min(0),
  /** Máximo de unidades de una misma clase (null = sin límite). */
  maxPerClass: z.int().min(1).nullable(),
});
export type ArmyRules = z.infer<typeof ArmyRulesSchema>;

export const DEFAULT_ARMY_RULES: ArmyRules = {
  budget: 100,
  minUnits: 2,
  maxUnits: 8,
  heroRankFrom: 5,
  maxHeroes: 1,
  maxPerClass: 3,
};

export const ArmyEntrySchema = z.strictObject({
  unitId: z.string().regex(/^unit\.[a-z0-9_]{1,48}$/),
  rank: z.int().min(1).max(6),
});
export const ArmySchema = z.strictObject({ units: z.array(ArmyEntrySchema).min(1).max(20) });
export type Army = z.infer<typeof ArmySchema>;

export const ARMY_ERRORS = [
  "UNIDAD_DESCONOCIDA",
  "RANGO_INVALIDO",
  "PRESUPUESTO_SUPERADO",
  "DEMASIADAS_UNIDADES",
  "POCAS_UNIDADES",
  "DEMASIADOS_HEROES",
  "DEMASIADAS_DE_UNA_CLASE",
] as const;
export type ArmyErrorCode = (typeof ARMY_ERRORS)[number];

// ── Preparación (REQ-032): máquina de estados explícita en el servidor ──────────────────────────
export const PREP_PHASES = [
  "LOBBY", // sala creada, esperando rival
  "INVITADO", // rival dentro, pendiente de aceptar
  "ACEPTADO",
  "EJERCITOS",
  "MAPA",
  "DESPLIEGUE",
  "LISTOS",
  "EN_PARTIDA",
  "TERMINADA",
] as const;
export type PrepPhase = (typeof PREP_PHASES)[number];

export const VISIBILITY = ["publica", "privada"] as const;

export const MatchRoomConfigSchema = z.strictObject({
  visibility: z.enum(VISIBILITY),
  /** Partida contra la IA (T3.5): el bot ocupa el asiento B. */
  vsAi: z.boolean().default(false),
  budget: z.int().min(10).max(1000).optional(),
});
export type MatchRoomConfig = z.infer<typeof MatchRoomConfigSchema>;

/** Estado de preparación que la sala envía (mensaje `prep`) en cada transición y al entrar. */
export const PrepStateSchema = z.strictObject({
  phase: z.enum(PREP_PHASES),
  /** Fin del tiempo límite de la fase (ISO) o null si no tiene. */
  deadline: z.string().nullable(),
  visibility: z.enum(VISIBILITY),
  /** Código de invitación (= id de sala) para compartir. */
  code: z.string(),
  rules: ArmyRulesSchema,
  mapId: z.string().nullable(),
  availableMaps: z.array(z.strictObject({ id: z.string(), name: z.string() })),
  me: z.strictObject({
    side: z.enum(["A", "B"]),
    alias: z.string(),
    isHost: z.boolean(),
    accepted: z.boolean(),
    army: ArmySchema.nullable(),
    armyCost: z.int().nullable(),
    deployed: z.boolean(),
    ready: z.boolean(),
    /** T3.3 (añadido): mi despliegue confirmado (una casilla por unidad, en el orden del ejército). */
    positions: z.array(CellSchema).nullable().optional(),
  }),
  rival: z
    .strictObject({
      alias: z.string(),
      isAi: z.boolean(),
      connected: z.boolean(),
      accepted: z.boolean(),
      armyReady: z.boolean(),
      deployed: z.boolean(),
      ready: z.boolean(),
      /** T3.3 (añadido): ejército y despliegue del rival; null hasta que ambos confirman el despliegue (LISTOS). */
      army: ArmySchema.nullable().optional(),
      positions: z.array(CellSchema).nullable().optional(),
    })
    .nullable(),
  /** Motivo si la preparación se canceló o expiró (vuelta al lobby). */
  cancelled: z.strictObject({ by: z.enum(["A", "B", "tiempo"]), reason: z.string() }).nullable(),
  /**
   * ESP-006 §3.2 (añadido, DEC-036): hash de la instantánea de catálogo de la partida. Si difiere del
   * que tiene el cliente, este vuelve a pedir GET /catalog antes de componer el ejército.
   */
  catalogHash: z.string().optional(),
});
export type PrepState = z.infer<typeof PrepStateSchema>;

/** Payloads cliente → sala de partida durante la preparación (van en el sobre DEC-004). */
export const PrepPayloads = {
  accept: z.strictObject({}),
  decline: z.strictObject({}),
  cancel: z.strictObject({}),
  submitArmy: z.strictObject({ army: ArmySchema }),
  chooseMap: z.strictObject({ mapId: z.string().min(1).max(64) }),
  /** Una posición por unidad del ejército, en el mismo orden. */
  submitDeployment: z.strictObject({ positions: z.array(CellSchema).min(1).max(20) }),
  autoDeploy: z.strictObject({}),
  ready: z.strictObject({}),
  chat: z.strictObject({ text: z.string().trim().min(1).max(200) }),
} as const;

// ── Lobby (REQ-031, REQ-037): sala Colyseus "lobby" única ───────────────────────────────────────
export const RoomSummarySchema = z.strictObject({
  roomId: z.string(),
  host: z.string(),
  players: z.int().min(0).max(2),
  phase: z.enum(PREP_PHASES),
  budget: z.int(),
});
export const LobbyStateSchema = z.strictObject({
  /** Solo salas públicas que esperan rival. */
  rooms: z.array(RoomSummarySchema),
  online: z.array(z.strictObject({ alias: z.string(), inMatch: z.boolean() })),
});
export type LobbyState = z.infer<typeof LobbyStateSchema>;

export const ChatMessageSchema = z.strictObject({
  channel: z.enum(["lobby", "partida"]),
  from: z.string(),
  text: z.string(),
  at: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** Payloads cliente → sala de lobby. Crear partida = `create("match", {token, ...MatchRoomConfig})` por matchmaking. */
export const LobbyPayloads = {
  chat: z.strictObject({ text: z.string().trim().min(1).max(200) }),
} as const;

/** Errores de F3 (además de PROTOCOL_ERRORS y ARMY_ERRORS). */
export const F3_ERRORS = [
  "NO_AUTENTICADO", // token ausente, inválido o caducado
  "YA_EN_PARTIDA", // REQ-031: un jugador no puede estar en dos partidas activas
  "FASE_INCORRECTA", // mensaje que no corresponde a la fase de preparación
  "SOLO_ANFITRION",
  "MAPA_DESCONOCIDO",
  "DESPLIEGUE_INVALIDO", // fuera de zona, casilla no transitable u ocupada, número de posiciones incorrecto
  "CHAT_DEMASIADO_RAPIDO",
] as const;

/**
 * Mensajes nuevos servidor → cliente (por canal Colyseus de su `type`):
 *  - sala de partida: `prep` (PrepState), `chat` (ChatMessage), más los de F2 (welcome, snapshot, events…)
 *    que empiezan a llegar al entrar en EN_PARTIDA. Antes, `rejected` con códigos de F3/ARMY_ERRORS.
 *  - sala de lobby: `lobby` (LobbyState) en cada cambio, `chat` (ChatMessage) y `rejected`.
 */

/** T3.2 (añadido): mensajes servidor → cliente de F3, tipados como los de F2 (ServerMessage). */
export type F3ServerMessage =
  | { type: "prep"; payload: PrepState }
  | { type: "chat"; payload: ChatMessage }
  | { type: "lobby"; payload: LobbyState };

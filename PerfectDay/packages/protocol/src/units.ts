/**
 * Contrato de F4 (ESP-006 §3.2) entre el carril servidor y el carril cliente: catálogo vigente y
 * API HTTP de unidades (DEC-016). Cambios aquí = cambio de contrato entre carriles: añadir, no romper.
 *
 * Rutas (detrás de nginx/Vite cuelgan de /api, como las de cuentas de lobby.ts):
 * GET  /catalog                 → CatalogResponse (cabecera ETag = hash). Sin sesión.
 * POST /units/validate          UnitBundle → ValidateUnitResponse (no guarda). Con sesión.
 * POST /units                   UnitBundle → 201 PublishUnitResponse | 422 UnitErrorResponse. Con sesión.
 * PUT  /units/:unitId           UnitBundle → igual que POST: crea la versión siguiente. Solo el autor.
 * GET  /units/mine              → MyUnitsResponse. Con sesión.
 * GET  /units/:unitId/versions  → UnitVersionsResponse. Sin sesión.
 * GET  /units/history?limit=N   → PublicationHistoryResponse (DEC-041, lo más reciente primero). Sin sesión.
 * Errores (salvo 422) con cuerpo { code, message } y código de UNIT_ERRORS o NO_AUTENTICADO.
 */
import {
  CostBreakdownSchema,
  FieldErrorSchema,
  UnitBundleSchema,
  type Catalog,
} from "@perfectday/content";
import { z } from "zod";

export const UNIT_ROUTES = {
  catalog: "/catalog",
  validate: "/units/validate",
  publish: "/units",
  publishVersion: (unitId: string) => `/units/${encodeURIComponent(unitId)}`,
  mine: "/units/mine",
  versions: (unitId: string) => `/units/${encodeURIComponent(unitId)}/versions`,
  history: "/units/history",
  /** Ola 1 (DEC-047): unidades publicadas más usadas en partidas en línea. */
  popular: "/units/popular",
} as const;

/** Id definitivo de unidad publicada (DEC-037: `unit.p<idAutor>_<slug>`); compatible con ArmyEntrySchema. */
export const UnitIdSchema = z.string().regex(/^unit\.[a-z0-9_]{1,48}$/);

/** Hash del catálogo resuelto (catalogHash de packages/content). */
export const CatalogHashSchema = z.string().regex(/^sha256:[0-9a-f]{64}$/);

/**
 * Catálogo resuelto vigente (DEC-036). Solo se comprueba la forma superficial; el cliente debe
 * comprobar `catalogHash(catalog) === hash` antes de usarlo.
 */
const ResolvedCatalogSchema = z.custom<Catalog>(
  (v) =>
    typeof v === "object" &&
    v !== null &&
    ["version", "classes", "units", "weapons", "spells", "supports", "states", "terrains"].every(
      (k) => k in v,
    ) &&
    "ranks" in v &&
    "rules" in v,
  "catálogo resuelto mal formado",
);

export const CatalogResponseSchema = z.strictObject({
  hash: CatalogHashSchema,
  catalog: ResolvedCatalogSchema,
});
export type CatalogResponse = z.infer<typeof CatalogResponseSchema>;

/** Cuerpo de POST /units/validate, POST /units y PUT /units/:unitId. */
export const UnitBundleRequestSchema = UnitBundleSchema;

export const ValidateUnitResponseSchema = z.strictObject({
  ok: z.boolean(),
  /** Coste mínimo point-buy; null si el paquete no pasa el esquema. */
  minCost: z.int().nullable(),
  breakdown: CostBreakdownSchema.optional(),
  errors: z.array(FieldErrorSchema),
});
export type ValidateUnitResponse = z.infer<typeof ValidateUnitResponseSchema>;

export const PublishUnitResponseSchema = z.strictObject({
  unitId: UnitIdSchema,
  version: z.int().min(1),
  minCost: z.int(),
  /** Hash del catálogo vigente tras publicar. */
  catalogHash: CatalogHashSchema,
});
export type PublishUnitResponse = z.infer<typeof PublishUnitResponseSchema>;

export const UNIT_ERRORS = [
  "UNIDAD_INVALIDA", // 422: errors[] por campo
  "UNIDAD_DESCONOCIDA", // 404: unitId inexistente
  "NO_ES_AUTOR", // 403: PUT de una unidad ajena
  "CUERPO_DEMASIADO_GRANDE", // 413
  "CATALOGO_DESACTUALIZADO", // el catalogHash del cliente no es el de la instantánea de catálogo
] as const;
export type UnitErrorCode = (typeof UNIT_ERRORS)[number];

/**
 * Carril S (añadido, DEC-036, REQ-023): códigos de rechazo de la preparación de partida por unidades publicadas.
 * UNIDAD_MANIPULADA: una unidad publicada del ejército no supera la revalidación contra la instantánea de catálogo
 * (límites de balance o baseCost < coste mínimo), al enviar el ejército o al empezar la partida.
 */
export const F4_PREP_ERRORS = ["UNIDAD_MANIPULADA"] as const;
export type F4PrepErrorCode = (typeof F4_PREP_ERRORS)[number];

/** 422 de POST/PUT /units. */
export const UnitErrorResponseSchema = z.strictObject({
  code: z.literal("UNIDAD_INVALIDA"),
  message: z.string(),
  errors: z.array(FieldErrorSchema).min(1),
});
export type UnitErrorResponse = z.infer<typeof UnitErrorResponseSchema>;

const IsoDate = z.string();

export const MyUnitSummarySchema = z.strictObject({
  unitId: UnitIdSchema,
  name: z.string(),
  classId: z.string(),
  /** Última versión. */
  version: z.int().min(1),
  minCost: z.int(),
  baseCost: z.int(),
  createdAt: IsoDate,
});
export type MyUnitSummary = z.infer<typeof MyUnitSummarySchema>;
export const MyUnitsResponseSchema = z.array(MyUnitSummarySchema);

export const UnitVersionSummarySchema = z.strictObject({
  unitId: UnitIdSchema,
  version: z.int().min(1),
  name: z.string(),
  authorId: z.string(),
  /** Autoría visible (DEC-016). */
  authorAlias: z.string(),
  minCost: z.int(),
  baseCost: z.int(),
  createdAt: IsoDate,
});
export type UnitVersionSummary = z.infer<typeof UnitVersionSummarySchema>;
/** Ordenadas de la versión 1 a la última. */
export const UnitVersionsResponseSchema = z.array(UnitVersionSummarySchema);

/** DEC-041: historial de publicaciones del lobby. Límite por defecto y máximo de GET /units/history. */
export const HISTORY_LIMIT_DEFAULT = 20;
export const HISTORY_LIMIT_MAX = 50;

/** Lo que trae una publicación: la unidad y las armas, hechizos y apoyos nuevos de su paquete de unidad. */
export const PublicationItemSchema = z.strictObject({
  kind: z.enum(["unit", "weapon", "spell", "support"]),
  id: z.string(),
  name: z.string(),
  /** Descripción del autor ("" si no la puso). */
  description: z.string(),
});
export type PublicationItem = z.infer<typeof PublicationItemSchema>;

export const PublicationSchema = z.strictObject({
  unitId: UnitIdSchema,
  version: z.int().min(1),
  /** Autoría visible (DEC-016). */
  authorAlias: z.string(),
  createdAt: IsoDate,
  /** items[0] es la unidad; después sus armas, hechizos y apoyos nuevos. */
  items: z.array(PublicationItemSchema).min(1),
});
export type Publication = z.infer<typeof PublicationSchema>;
/** Lo más reciente primero. */
export const PublicationHistoryResponseSchema = z.array(PublicationSchema);

/** Ola 1 (DEC-047): unidades más usadas. Límite por defecto y máximo de GET /units/popular. */
export const POPULAR_LIMIT_DEFAULT = 10;
export const POPULAR_LIMIT_MAX = 50;

/** Una unidad publicada y cuánto se ha usado en partidas en línea (reconocimiento a quien la creó). */
export const PopularUnitSchema = z.strictObject({
  unitId: UnitIdSchema,
  name: z.string(),
  /** Autoría visible (DEC-016). */
  authorAlias: z.string(),
  /** Versión vigente (la última publicada). */
  version: z.int().min(1),
  /** Partidas en línea distintas en las que algún jugador la llevó en su ejército. */
  matches: z.int().min(1),
  /** Jugadores distintos que la han llevado. */
  players: z.int().min(1),
});
export type PopularUnit = z.infer<typeof PopularUnitSchema>;
/** De la más usada a la menos usada. */
export const PopularUnitsResponseSchema = z.array(PopularUnitSchema);

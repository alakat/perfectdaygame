/**
 * Esquema de AUTORÍA del catálogo de contenido (ESP-004 §2-4, DEC-005).
 *
 * Es lo que se escribe a mano o emite la migración (data/catalog.json). Se diferencia del catálogo
 * RESUELTO (types.ts) en que:
 *  - las colecciones son registros indexados por id (el `id` interno es opcional y, si está, debe coincidir);
 *  - formas, funciones de impacto y de daño pueden ser referencias reutilizables `{ ref, override }` a los
 *    presets de `presets.shapes|hit|damage` (ESP-004 §3);
 *  - admite metadatos de migración (`migration`) y misiones, que no forman parte del contrato de rules-core.
 *
 * Convenciones de reglas que el esquema solo documenta (las aplica rules-core):
 *  - `area` de arma o hechizo se centra en la casilla OBJETIVO (DEC-007).
 *  - Daño y VIT enteros en escala ×100 (`rules.damageScale`, DEC-018).
 */
import { z } from "zod";
import { ATTRS } from "./types";

export const AUTHORING_SCHEMA_VERSION = 1;

const attr = z.enum(ATTRS);
const prob = z.number().min(0).max(1);
const ut = z.number().int().min(0).max(1000);
const name = z.string().trim().min(1).max(40);
const description = z.string().max(500);
const idRef = z.string().min(1).max(80);

const attrValue = z.number().int().min(0).max(10);
const attrsShape = Object.fromEntries(ATTRS.map((a) => [a, attrValue])) as Record<
  (typeof ATTRS)[number],
  typeof attrValue
>;
export const AttrsSchema = z.strictObject(attrsShape);

const weightShape = Object.fromEntries(ATTRS.map((a) => [a, prob])) as Record<
  (typeof ATTRS)[number],
  typeof prob
>;
export const GrowthWeightsSchema = z.strictObject(weightShape);

// --- Primitivas parametrizables (sin refinamientos para poder derivar `.partial()` en los overrides) ---

export const ShapeSchema = z.strictObject({
  kind: z.enum(["cross", "manhattan", "square"]),
  min: z.number().int().min(0).max(20),
  max: z.number().int().min(0).max(20),
  exclude: z.array(z.tuple([z.number().int(), z.number().int()])).optional(),
});

export const HitFnSchema = z.strictObject({
  base: z.number().min(0).max(10),
  attrCoef: z.number().min(0).max(10),
  attack: attr,
  defense: attr,
  luck: z.number().min(0).max(10),
  min: prob,
  distanceFalloff: z.number().min(0).max(10),
});

export const DamageFnSchema = z.strictObject({
  source: attr,
  sourceCoef: z.number().min(0).max(10),
  defense: attr,
  min: z.number().min(0).max(100),
  critAt: prob,
  critMult: z.number().min(0).max(100),
  weakAt: prob,
  weakMult: z.number().min(0).max(100),
  distanceFalloff: z.number().min(0).max(10),
});

/** Referencia reutilizable a un preset con sobrescritura parcial opcional (ESP-004 §3). */
function refOrInline<T extends z.ZodObject>(inline: T) {
  return z.union([inline, z.strictObject({ ref: idRef, override: inline.partial().optional() })]);
}

export const ShapeRefSchema = refOrInline(ShapeSchema);
export const HitRefSchema = refOrInline(HitFnSchema);
export const DamageRefSchema = refOrInline(DamageFnSchema);

export const ModifierSchema = z.strictObject({
  attr,
  add: z.number().int().min(-10).max(10).optional(),
  mult: z.number().min(0).max(10).optional(),
});

const target = z.enum(["self", "target"]);

export const EffectSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("none") }),
  z.strictObject({
    kind: z.literal("damage"),
    hit: HitRefSchema,
    damage: DamageRefSchema,
    strength: z.number().int().min(0).max(10),
  }),
  z.strictObject({
    kind: z.literal("flatDamage"),
    target,
    attr,
    coef: z.number().min(0).max(10),
  }),
  z.strictObject({
    kind: z.literal("percentVitDamage"),
    target,
    /** Porcentaje de la VIT (10 = 10 %). */
    percent: z.number().min(0).max(100),
  }),
  z.strictObject({ kind: z.literal("heal"), attr, coef: z.number().min(0).max(10) }),
  z.strictObject({ kind: z.literal("applyState"), target, stateId: idRef }),
  z.strictObject({ kind: z.literal("death"), target }),
]);

/** Marca de migración: de qué fichero viene la definición y qué se corrigió (HU-015). */
export const MigrationMarkSchema = z.strictObject({
  from: z.array(z.string()).min(1),
  legacyKey: z.string().optional(),
  corrected: z.array(z.string()).optional(),
});

const optionalId = idRef.optional();

// --- Entidades ---

export const UnitClassSchema = z.strictObject({
  id: optionalId,
  name,
  description: description.optional(),
  growthWeights: GrowthWeightsSchema,
  migration: MigrationMarkSchema.optional(),
});

export const UnitSchema = z.strictObject({
  id: optionalId,
  version: z.number().int().min(1).default(1),
  name,
  classId: idRef,
  baseAttrs: AttrsSchema,
  actions: z.array(idRef).min(1).max(4),
  counterAction: idRef.nullable().optional(),
  supportId: idRef.nullable().optional(),
  baseCost: z.number().int().min(1).max(1000),
  spriteId: idRef.optional(),
  iconId: idRef.optional(),
  description,
  authorId: z.string().max(80).optional(),
  migration: MigrationMarkSchema.optional(),
});

export const WeaponSchema = z.strictObject({
  id: optionalId,
  name,
  strength: z.number().int().min(0).max(10),
  reach: ShapeRefSchema,
  area: ShapeRefSchema.optional(),
  hit: HitRefSchema,
  damage: DamageRefSchema,
  preparationUt: ut,
  onHitState: idRef.optional(),
  migration: MigrationMarkSchema.optional(),
});

export const SpellSchema = z.strictObject({
  id: optionalId,
  name,
  pmCost: z.number().int().min(0).max(1000),
  failChance: prob,
  reach: ShapeRefSchema,
  area: ShapeRefSchema.optional(),
  effect: EffectSchema,
  failEffect: EffectSchema,
  migration: MigrationMarkSchema.optional(),
});

export const SupportSchema = z.strictObject({
  id: optionalId,
  name,
  description: description.optional(),
  order: z.enum(["offensive", "defensive"]),
  influence: ShapeRefSchema,
  modifiers: z.array(ModifierSchema).min(1),
  migration: MigrationMarkSchema.optional(),
});

export const StateDefSchema = z.strictObject({
  id: optionalId,
  name,
  modifiers: z.array(ModifierSchema).default([]),
  tick: z
    .strictObject({ everyUt: z.number().int().min(1).max(1000), effect: EffectSchema })
    .optional(),
  durationUt: z.number().int().min(1).max(1000),
  migration: MigrationMarkSchema.optional(),
});

export const TerrainSchema = z.strictObject({
  id: optionalId,
  name,
  /** Coste de paso (entero ≥ 1). Un coste negativo o nulo se rechaza (TC-138). */
  moveCost: z.number().int().min(1).max(99),
  passable: z.boolean(),
  tags: z.array(z.string().min(1).max(40)).default([]),
  migration: MigrationMarkSchema.optional(),
});

export const RankSchema = z.strictObject({
  rank: z.number().int().min(1).max(20),
  name: z.string().max(40).optional(),
  attrPoints: z.number().int().min(0).max(100),
  costMult: z.number().gt(0).max(10),
});

const utCost = z.number().int().min(1).max(1000);
export const RulesConfigSchema = z.strictObject({
  costs: z.strictObject({
    move: utCost,
    combat: utCost,
    wait: utCost,
    cast: utCost,
    chargeFail: utCost,
  }),
  charge: z.strictObject({ p0: prob, decay: prob, maxTries: z.number().int().min(1).max(10) }),
  damageScale: z.number().int().min(1).max(10000),
});

export const MissionUnitSchema = z.strictObject({
  unitId: idRef,
  rank: z.number().int().min(1),
  name: z.string().max(40).optional(),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
});

export const MissionSchema = z.strictObject({
  id: optionalId,
  name: z.string().trim().min(1).max(80),
  description,
  tooltip: z.string().max(200).optional(),
  /** Condiciones de victoria en datos (REQ-011/REQ-042); en el MVP solo aniquilación. */
  victory: z.enum(["annihilation"]),
  mapId: idRef,
  points: z.number().int().min(0),
  armies: z.strictObject({ A: z.array(MissionUnitSchema), B: z.array(MissionUnitSchema) }),
  migration: MigrationMarkSchema.optional(),
});

const rec = <T extends z.ZodType>(item: T) => z.record(z.string(), item);

export const AuthoringCatalogSchema = z.strictObject({
  $schema: z.string().optional(),
  schemaVersion: z.literal(AUTHORING_SCHEMA_VERSION),
  version: z.string().min(1).max(40),
  presets: z.strictObject({
    shapes: rec(ShapeSchema).default({}),
    hit: rec(HitFnSchema).default({}),
    damage: rec(DamageFnSchema).default({}),
  }),
  classes: rec(UnitClassSchema),
  units: rec(UnitSchema),
  weapons: rec(WeaponSchema),
  spells: rec(SpellSchema).default({}),
  supports: rec(SupportSchema).default({}),
  states: rec(StateDefSchema).default({}),
  terrains: rec(TerrainSchema),
  ranks: z.array(RankSchema).min(1),
  rules: RulesConfigSchema,
  missions: rec(MissionSchema).default({}),
});

/** Entrada del JSON de autoría (antes de defaults). */
export type AuthoringCatalogInput = z.input<typeof AuthoringCatalogSchema>;
/** Catálogo de autoría validado (con defaults aplicados) pero aún sin resolver referencias. */
export type AuthoringCatalog = z.output<typeof AuthoringCatalogSchema>;
export type MissionDef = Omit<z.output<typeof MissionSchema>, "id" | "migration"> & {
  readonly id: string;
};

/** Prefijo obligatorio de id por colección (ESP-004). */
export const ID_PREFIX = {
  classes: "class",
  units: "unit",
  weapons: "weapon",
  spells: "spell",
  supports: "support",
  states: "state",
  terrains: "terrain",
  missions: "mission",
  shapes: "shape",
  hit: "hit",
  damage: "damage",
} as const;

export const ID_PATTERN = /^[a-z]+\.[a-z0-9][a-z0-9_-]*$/;

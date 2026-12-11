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
import { RulesetSchema } from "./reglas";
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

/**
 * Efecto de hechizo o de estado. Fábrica para reutilizar la misma forma con referencias {ref, override}
 * (autoría) o con primitivas en línea (borradores del editor, ESP-006 §3.1).
 */
function effectSchema<H extends z.ZodType, D extends z.ZodType>(hit: H, damage: D) {
  return z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("none") }),
    z.strictObject({
      kind: z.literal("damage"),
      hit,
      damage,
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
}

export const EffectSchema = effectSchema(HitRefSchema, DamageRefSchema);
/** Efecto con funciones de impacto y daño en línea (sin presets): borradores del editor (ESP-006). */
export const InlineEffectSchema = effectSchema(HitFnSchema, DamageFnSchema);
export const EFFECT_KINDS = [
  "none",
  "damage",
  "flatDamage",
  "percentVitDamage",
  "heal",
  "applyState",
  "death",
] as const;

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
  /** Autoría visible (DEC-016, ESP-006 §3.2); la pone el servidor al construir el catálogo vigente. */
  authorAlias: z.string().max(40).optional(),
  migration: MigrationMarkSchema.optional(),
});

export const WeaponSchema = z.strictObject({
  id: optionalId,
  name,
  /** Texto para el jugador (historial de publicaciones, DEC-041); no entra en el catálogo resuelto. */
  description: description.optional(),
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
  /** Texto para el jugador (historial de publicaciones, DEC-041); no entra en el catálogo resuelto. */
  description: description.optional(),
  pmCost: z.number().int().min(0).max(1000),
  /** Tiempo de lanzamiento en UT (ESP-004 §1, ESP-006 §3.1); si falta, `rules.costs.cast`. */
  castUt: z.number().int().min(1).max(30).optional(),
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
/** Coeficiente del point-buy: admite negativos (descuentos, p. ej. por UT de preparación o PM). */
const coef = z.number().min(-1000).max(1000);
const attrCoefShape = Object.fromEntries(ATTRS.map((a) => [a, coef])) as Record<
  (typeof ATTRS)[number],
  typeof coef
>;

/**
 * Fórmula point-buy en datos (ESP-006 §3.1, DEC-038 la registra el carril S). Coste mínimo:
 * `base + Σ attrWeights[a]·attr + Σ valor(acción) + valor(apoyo)`, redondeado a entero.
 * La fórmula exacta de cada valor la fija el carril S en pointBuy.ts; aquí, sus coeficientes.
 */
export const PointBuySchema = z.strictObject({
  /** Coste fijo de toda unidad. */
  base: coef,
  /** Coste por punto de cada atributo base. */
  attrWeights: z.strictObject(attrCoefShape),
  /** Valor de un arma (cada acción y el contraataque, si es un arma distinta de las acciones). */
  weapon: z.strictObject({
    /** Valor fijo por arma. */
    base: coef,
    /** Por punto de fuerza (`strength`). */
    strength: coef,
    /** Por casilla del alcance (`reach`) a partir de la primera. */
    reachCell: coef,
    /** Por casilla del área (`area`) además de la casilla objetivo. */
    areaCell: coef,
    /** Por punto de impacto base (`hit.base`) y de multiplicador de daño (`damage.sourceCoef`). */
    hit: coef,
    damage: coef,
    /** Por UT de preparación (`preparationUt`); normalmente negativo (descuento). */
    preparationUt: coef,
    /** Valor añadido si aplica un estado al impactar (`onHitState`). */
    onHitState: coef,
  }),
  /** Valor de un hechizo. */
  spell: z.strictObject({
    /** Valor fijo por hechizo. */
    base: coef,
    /** Valor del efecto según su tipo (`effect.kind`); un tipo ausente vale 0. */
    effect: z.partialRecord(z.enum(EFFECT_KINDS), coef),
    /** Por punto de fuerza o coeficiente del efecto (`strength`, `coef`, `percent`/10). */
    effectPower: coef,
    /** Por PM de coste (`pmCost`); normalmente negativo. */
    pm: coef,
    /** Por casilla del alcance y del área (como en armas). */
    reachCell: coef,
    areaCell: coef,
    /** Por UT de lanzamiento (`castUt`); normalmente negativo. */
    castUt: coef,
    /** El valor del hechizo se multiplica por (1 − failChance·failChance_coef). */
    failChance: coef,
  }),
  /** Valor del apoyo. */
  support: z.strictObject({
    /** Valor fijo por apoyo. */
    base: coef,
    /** Por casilla de influencia. */
    influenceCell: coef,
    /** Por punto de `add` de cada modificador y por punto de (mult − 1). */
    modifierAdd: coef,
    modifierMult: coef,
  }),
});

const cells = z.number().int().min(1).max(441); // rejilla 21×21 como máximo (formas hasta 10)
/** Límites de balance que valida el servidor al publicar (ESP-006 §3.1, DEC-016, DEC-038). */
export const BalanceSchema = z.strictObject({
  /** Máximo de cada atributo base. */
  attrMax: AttrsSchema,
  /** Máximo de la suma de atributos base. */
  attrSumMax: z.number().int().min(1).max(80),
  /** Fuerza máxima de un arma. */
  weaponStrengthMax: z.number().int().min(0).max(10),
  /** Máximo de acciones por unidad. */
  actionsMax: z.number().int().min(1).max(4),
  /** Longitud máxima de nombres (40) y descripciones (500). */
  nameMax: z.number().int().min(1).max(40),
  descriptionMax: z.number().int().min(0).max(500),
  /** Máximo de casillas de un área y de un alcance. */
  areaCellsMax: cells,
  reachCellsMax: cells,
});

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
  /** ESP-006: opcionales en el esquema; el carril S los rellena en catalog.json (DEC-038). */
  pointBuy: PointBuySchema.optional(),
  balance: BalanceSchema.optional(),
  /** DEC-096: conjunto de reglas del catálogo derivado (lo pone `withRuleset`; catalog.json no lo lleva). */
  reglas: RulesetSchema.extend({ id: z.string().min(1).max(20) }).optional(),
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

/**
 * Contrato del catálogo RESUELTO (ESP-004, DEC-005): lo que consume rules-core.
 * El esquema de autoría (Zod, con referencias {ref, override}) vive en schema.ts y se resuelve a estos tipos.
 * Cambios en este fichero = cambio de contrato entre carriles: añadir, no romper.
 */

export const ATTRS = ["ATQ", "DEF", "FUE", "RES", "INI", "VIT", "AM", "MOV"] as const;
export type Attr = (typeof ATTRS)[number];
export type Attrs = Readonly<Record<Attr, number>>;
export type Id = string; // con prefijo de tipo: "unit.x", "weapon.x", "spell.x", "support.x", "state.x", "class.x", "terrain.x", "map.x"
export type Side = "A" | "B";

/** Forma de alcance o área relativa a una casilla origen (rejilla lógica, DEC-020). */
export interface Shape {
  readonly kind: "cross" | "manhattan" | "square";
  readonly min: number;
  readonly max: number;
  readonly exclude?: ReadonlyArray<readonly [number, number]>;
}

/** Probabilidad de impacto: max(min, base + attrCoef·(atq.attack − def.defense) + luck·(r − 0.5)) [− distanceFalloff·d]. */
export interface HitFn {
  readonly base: number;
  readonly attrCoef: number;
  readonly attack: Attr;
  readonly defense: Attr;
  readonly luck: number;
  readonly min: number;
  readonly distanceFalloff: number;
}

/** Daño: max(min, sourceCoef·src.source + fuerzaArma − dst.defense) · impacto, con crítico y roce; escala ×100 entera (DEC-018). */
export interface DamageFn {
  readonly source: Attr;
  readonly sourceCoef: number;
  readonly defense: Attr;
  readonly min: number;
  readonly critAt: number;
  readonly critMult: number;
  readonly weakAt: number;
  readonly weakMult: number;
  readonly distanceFalloff: number;
}

export interface Modifier {
  readonly attr: Attr;
  readonly add?: number;
  readonly mult?: number;
}

export type Effect =
  | { readonly kind: "none" }
  | {
      readonly kind: "damage";
      readonly hit: HitFn;
      readonly damage: DamageFn;
      readonly strength: number;
    }
  | {
      readonly kind: "flatDamage";
      readonly target: "self" | "target";
      readonly attr: Attr;
      readonly coef: number;
    }
  | {
      readonly kind: "percentVitDamage";
      readonly target: "self" | "target";
      readonly percent: number;
    }
  | { readonly kind: "heal"; readonly attr: Attr; readonly coef: number }
  | { readonly kind: "applyState"; readonly target: "self" | "target"; readonly stateId: Id }
  | { readonly kind: "death"; readonly target: "self" | "target" };

export interface Tick {
  readonly everyUt: number;
  readonly effect: Effect;
}

export interface UnitClass {
  readonly id: Id;
  readonly name: string;
  /** Pesos de reparto de puntos por rango; suman 1 (DEC-018). */
  readonly growthWeights: Readonly<Record<Attr, number>>;
}

export interface Weapon {
  readonly id: Id;
  readonly name: string;
  readonly strength: number;
  readonly reach: Shape;
  readonly area?: Shape;
  readonly hit: HitFn;
  readonly damage: DamageFn;
  /** > 0 → ataque preparado (golpe diferido, DEC-018/BUG-012: alcance desde la casilla actual). */
  readonly preparationUt: number;
  readonly onHitState?: Id;
}

export interface Spell {
  readonly id: Id;
  readonly name: string;
  readonly pmCost: number;
  /** Tiempo de lanzamiento en UT (ESP-006 §3.1); si falta, `rules.costs.cast`. */
  readonly castUt?: number;
  readonly failChance: number;
  readonly reach: Shape;
  readonly area?: Shape;
  readonly effect: Effect;
  readonly failEffect: Effect;
}

export interface Support {
  readonly id: Id;
  readonly name: string;
  readonly order: "offensive" | "defensive";
  readonly influence: Shape;
  readonly modifiers: readonly Modifier[];
}

export interface StateDef {
  readonly id: Id;
  readonly name: string;
  readonly modifiers: readonly Modifier[];
  readonly tick?: Tick;
  readonly durationUt: number;
}

export interface Unit {
  readonly id: Id;
  readonly version: number;
  readonly name: string;
  readonly classId: Id;
  readonly baseAttrs: Attrs;
  /** Ids de Weapon o Spell, en orden (primaria, secundaria…). */
  readonly actions: readonly Id[];
  readonly counterAction?: Id;
  readonly supportId?: Id;
  readonly baseCost: number;
  readonly spriteId?: Id;
  readonly iconId?: Id;
  readonly description: string;
  readonly authorId?: string;
  /** Autoría visible (DEC-016, ESP-006 §3.2); las originales, "PerfectDay". */
  readonly authorAlias?: string;
}

export interface Terrain {
  readonly id: Id;
  readonly name: string;
  readonly moveCost: number;
  readonly passable: boolean;
  readonly tags: readonly string[];
}

export interface Rank {
  readonly rank: number; // 1..6
  readonly attrPoints: number;
  readonly costMult: number;
}

/** Parámetros globales de reglas (antes constantes Java). */
export interface RulesConfig {
  readonly costs: {
    readonly move: number; // 10
    readonly combat: number; // 12
    readonly wait: number; // 5
    readonly cast: number; // 8
    readonly chargeFail: number; // 22
  };
  /** Probabilidad del intento n de «¡A por ellos!»: p0·decay^(n−1). */
  readonly charge: { readonly p0: number; readonly decay: number; readonly maxTries: number };
  /** Escala entera de daño y VIT (DEC-018): 100 → VIT 2 = 200 PV. */
  readonly damageScale: number;
  /** Coeficientes del point-buy (ESP-006 §3.1, DEC-038); ver PointBuySchema. */
  readonly pointBuy?: PointBuyConfig;
  /** Límites de balance al publicar (ESP-006 §3.1, DEC-016); ver BalanceSchema. */
  readonly balance?: BalanceConfig;
  /**
   * Conjunto de reglas con el que se deriva este catálogo (DEC-096, ESP-013 §7). Ausente = reglas originales (v1):
   * el núcleo resuelve entonces con dos tiradas por golpe y la escala única `damageScale`. Lo pone `withRuleset`.
   */
  readonly reglas?: Ruleset;
}

/** Conjunto de reglas resuelto (una entrada de `data/reglas.json` con su id). DEC-096 */
export interface Ruleset {
  readonly id: string;
  readonly name: string;
  /** D-1 sin tirada de impacto; D-2 crítico condicional sin roce; D-3 reescala y fórmula única; P-03 refuerzo diario. */
  readonly piezas: {
    readonly d1: boolean;
    readonly d2: boolean;
    readonly d3: boolean;
    readonly p03: boolean;
  };
  readonly critico: {
    readonly mult: number;
    readonly con: {
      readonly preparado: boolean;
      readonly estado: boolean;
      readonly apoyo: boolean;
    };
  };
  /** PV máximos = VIT × pv; daño = bruto × impacto × mult × dano. */
  readonly escala: { readonly pv: number; readonly dano: number };
  readonly formula: {
    readonly impactoBase: number;
    readonly impactoMin: number;
    readonly danoMin: number;
  };
  readonly catalogo: readonly { readonly ruta: string; readonly valor: number }[];
}

export type EffectKind = Effect["kind"];

/** Coeficientes del point-buy (ESP-006 §3.1); documentación de cada campo en schema.ts (PointBuySchema). */
export interface PointBuyConfig {
  readonly base: number;
  readonly attrWeights: Readonly<Record<Attr, number>>;
  readonly weapon: {
    readonly base: number;
    readonly strength: number;
    readonly reachCell: number;
    readonly areaCell: number;
    readonly hit: number;
    readonly damage: number;
    readonly preparationUt: number;
    readonly onHitState: number;
  };
  readonly spell: {
    readonly base: number;
    readonly effect: Readonly<Partial<Record<EffectKind, number>>>;
    readonly effectPower: number;
    readonly pm: number;
    readonly reachCell: number;
    readonly areaCell: number;
    readonly castUt: number;
    readonly failChance: number;
  };
  readonly support: {
    readonly base: number;
    readonly influenceCell: number;
    readonly modifierAdd: number;
    readonly modifierMult: number;
  };
}

/** Límites de balance (ESP-006 §3.1); documentación de cada campo en schema.ts (BalanceSchema). */
export interface BalanceConfig {
  readonly attrMax: Attrs;
  readonly attrSumMax: number;
  readonly weaponStrengthMax: number;
  readonly actionsMax: number;
  readonly nameMax: number;
  readonly descriptionMax: number;
  readonly areaCellsMax: number;
  readonly reachCellsMax: number;
}

export interface GameMap {
  readonly id: Id;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  /** terrain[y][x] = id de Terrain; x a la derecha, y hacia abajo (DEC-010). */
  readonly terrain: readonly (readonly Id[])[];
  readonly deployZones: Readonly<Record<Side, ReadonlyArray<readonly [number, number]>>>;
}

export interface Catalog {
  readonly version: string;
  readonly classes: Readonly<Record<Id, UnitClass>>;
  readonly units: Readonly<Record<Id, Unit>>;
  readonly weapons: Readonly<Record<Id, Weapon>>;
  readonly spells: Readonly<Record<Id, Spell>>;
  readonly supports: Readonly<Record<Id, Support>>;
  readonly states: Readonly<Record<Id, StateDef>>;
  readonly terrains: Readonly<Record<Id, Terrain>>;
  readonly ranks: readonly Rank[];
  readonly rules: RulesConfig;
}

/**
 * Catálogo de fixture del carril B: valores canónicos de la ruta data-driven del original
 * (ANA-004, ANA-005, ANA-006) con los bugs corregidos (DEC-007, DEC-018), más unas pocas
 * definiciones "de prueba" marcadas como tales para los casos TC que piden datos concretos.
 * No depende del catalog.json del carril A.
 */
import type {
  Attr,
  Catalog,
  DamageFn,
  GameMap,
  HitFn,
  Shape,
  Unit,
  UnitClass,
  Weapon,
} from "@perfectday/content";
import { ATTRS } from "@perfectday/content";

export const SHAPES = {
  close: { kind: "cross", min: 1, max: 1 },
  spear: { kind: "cross", min: 1, max: 2 }, // DEC-007: cruz de radio 2 (BUG-005)
  bow: { kind: "manhattan", min: 2, max: 3, exclude: [[1, 1]] },
} as const satisfies Record<string, Shape>;

export const HIT_SIMPLE: HitFn = {
  base: 1,
  attrCoef: 0.1,
  attack: "ATQ",
  defense: "DEF",
  luck: 1,
  min: 0.1,
  distanceFalloff: 0,
};

export const DMG_SIMPLE: DamageFn = {
  source: "FUE",
  sourceCoef: 1,
  defense: "RES",
  min: 1,
  critAt: 0.9,
  critMult: 2,
  weakAt: 0.1,
  weakMult: 0.5,
  distanceFalloff: 0,
};

export const DMG_HIGH: DamageFn = { ...DMG_SIMPLE, sourceCoef: 2, critMult: 4, weakMult: 0.1 };

export const DMG_FIRE_BALL: DamageFn = {
  ...DMG_SIMPLE,
  source: "AM",
  defense: "AM",
  distanceFalloff: 1,
};

/** simple_damage de hechizo: max(AM_lanz − AM_obj, 1) · impacto, sin crítico ni roce. */
export const DMG_MAGIC: DamageFn = {
  ...DMG_SIMPLE,
  source: "AM",
  defense: "AM",
  critAt: 2,
  weakAt: -1,
};

function weapon(
  id: string,
  name: string,
  strength: number,
  reach: Shape,
  extra: Partial<Weapon> = {},
): Weapon {
  return {
    id,
    name,
    strength,
    reach,
    hit: HIT_SIMPLE,
    damage: DMG_SIMPLE,
    preparationUt: 0,
    ...extra,
  };
}

const weapons: Weapon[] = [
  weapon("weapon.simpleBlade", "Blade +0", 3, SHAPES.close),
  weapon("weapon.simpleBow", "Arco +0", 1, SHAPES.bow),
  weapon("weapon.spear", "Spear +0", 2, SHAPES.spear),
  weapon("weapon.knife", "daga +0", 0, SHAPES.close),
  weapon("weapon.axe", "Axe +0", 4, SHAPES.close, { damage: DMG_HIGH, preparationUt: 8 }),
  weapon("weapon.cannon", "Cannon +0", 5, SHAPES.close, {
    area: SHAPES.bow,
    damage: DMG_FIRE_BALL,
    preparationUt: 18,
  }),
  weapon("weapon.poisonedKnife", "Daga envenenadora", 3, SHAPES.close, {
    onHitState: "state.poisoned",
  }),
  weapon("weapon.paralyzedKnife", "Daga paralizante", 3, SHAPES.close, {
    onHitState: "state.paralyzed",
  }),
  // De prueba: hacha con preparación 6 UT (TC-113/114) y arma de área inmediata.
  weapon("weapon.testAxe", "Hacha de prueba", 4, SHAPES.close, {
    damage: DMG_HIGH,
    preparationUt: 6,
  }),
  weapon("weapon.testSword", "Espada de prueba", 1, SHAPES.close),
  weapon(
    "weapon.testBlast",
    "Explosión de prueba",
    2,
    { kind: "manhattan", min: 1, max: 4 },
    {
      area: SHAPES.close,
    },
  ),
];

/** Pesos: primario, secundario y el resto repartido a partes iguales (suman 1, DEC-018). */
function cls(
  id: string,
  name: string,
  primary: [Attr, number],
  secondary: [Attr, number],
): UnitClass {
  const rest = (1 - primary[1] - secondary[1]) / 6;
  const w = {} as Record<Attr, number>;
  for (const a of ATTRS) w[a] = rest;
  w[primary[0]] = primary[1];
  w[secondary[0]] = secondary[1];
  return { id, name, growthWeights: w };
}

const classes: UnitClass[] = [
  cls("class.soldier", "Soldado", ["ATQ", 0.2], ["DEF", 0.15]),
  cls("class.lancer", "Lancero", ["DEF", 0.2], ["ATQ", 0.15]),
  cls("class.archer", "Arquero", ["ATQ", 0.2], ["MOV", 0.2]),
  cls("class.goliath", "Goliath", ["DEF", 0.2], ["VIT", 0.2]),
  cls("class.magician", "Mago", ["AM", 0.25], ["ATQ", 0.15]), // corregido: suma 1 (BUG-019)
  cls("class.assassin", "Asesino", ["INI", 0.2], ["ATQ", 0.15]), // tabla propia (BUG-019)
  cls("class.healer", "Sanador", ["AM", 0.2], ["RES", 0.15]), // clase nueva (DEC-018)
];

type A8 = [number, number, number, number, number, number, number, number];
const attrs = ([ATQ, DEF, FUE, RES, INI, VIT, AM, MOV]: A8) => ({
  ATQ,
  DEF,
  FUE,
  RES,
  INI,
  VIT,
  AM,
  MOV,
});

function unit(
  id: string,
  name: string,
  classId: string,
  a: A8,
  actions: string[],
  baseCost: number,
  extra: Partial<Unit> = {},
): Unit {
  return {
    id,
    version: 1,
    name,
    classId,
    baseAttrs: attrs(a),
    actions,
    baseCost,
    description: name,
    ...extra,
  };
}

// Orden de atributos en A8: ATQ, DEF, FUE, RES, INI, VIT, AM, MOV (ANA-006 §2).
const units: Unit[] = [
  unit(
    "unit.soldier",
    "Soldado",
    "class.soldier",
    [2, 2, 1, 1, 1, 2, 1, 3],
    ["weapon.simpleBlade"],
    10,
    {
      counterAction: "weapon.simpleBlade",
      supportId: "support.blader",
    },
  ),
  unit(
    "unit.lancer",
    "Lancero",
    "class.lancer",
    [1, 3, 1, 1, 1, 2, 1, 3],
    ["weapon.spear", "weapon.knife"],
    11,
    {
      counterAction: "weapon.knife",
      supportId: "support.shields",
    },
  ),
  unit(
    "unit.archer",
    "Arquero",
    "class.archer",
    [3, 1, 1, 1, 1, 1, 1, 4],
    ["weapon.simpleBow", "weapon.knife"],
    18,
  ),
  unit(
    "unit.goliath",
    "Goliath",
    "class.goliath",
    [1, 1, 2, 2, 1, 3, 1, 2],
    ["weapon.axe", "weapon.simpleBlade"],
    15,
  ),
  unit("unit.magician", "Mago", "class.magician", [1, 1, 1, 1, 1, 1, 4, 3], ["weapon.knife"], 20, {
    supportId: "support.fireWeapons",
  }),
  unit(
    "unit.assassin",
    "Asesino",
    "class.assassin",
    [2, 1, 2, 1, 3, 1, 1, 4],
    ["weapon.poisonedKnife", "weapon.paralyzedKnife"],
    15,
    {
      counterAction: "weapon.knife",
    },
  ),
  unit(
    "unit.druid",
    "Druida",
    "class.healer",
    [1, 1, 1, 2, 1, 1, 2, 3],
    ["spell.cura", "weapon.knife"],
    10,
  ),
  // De prueba (TC concretos):
  unit(
    "unit.testGoliath",
    "Goliat de prueba",
    "class.goliath",
    [1, 1, 2, 2, 1, 3, 1, 2],
    ["weapon.testAxe"],
    15,
  ),
  unit(
    "unit.testBanner",
    "Portaestandarte de prueba",
    "class.soldier",
    [1, 1, 1, 1, 1, 2, 1, 3],
    ["weapon.knife"],
    10,
    {
      supportId: "support.testBanner",
    },
  ),
  unit(
    "unit.testMage",
    "Mago de prueba",
    "class.magician",
    [1, 1, 1, 1, 1, 2, 3, 3],
    ["spell.testBolt", "spell.testDoom", "weapon.knife"],
    20,
  ),
  unit(
    "unit.testDummy",
    "Muñeco de prueba",
    "class.soldier",
    [1, 1, 1, 1, 1, 3, 1, 3],
    ["weapon.simpleBlade", "weapon.testSword", "weapon.testBlast"],
    10,
  ),
];

const catalog: Catalog = {
  version: "fixture-carril-b-1",
  classes: Object.fromEntries(classes.map((c) => [c.id, c])),
  units: Object.fromEntries(units.map((u) => [u.id, u])),
  weapons: Object.fromEntries(weapons.map((w) => [w.id, w])),
  spells: {
    "spell.cura": {
      id: "spell.cura",
      name: "Cura",
      pmCost: 100,
      failChance: 0.1,
      reach: SHAPES.close,
      effect: { kind: "heal", attr: "AM", coef: 1 },
      failEffect: { kind: "none" },
    },
    "spell.proyectilMagico": {
      id: "spell.proyectilMagico",
      name: "Proyectil Mágico",
      pmCost: 100,
      failChance: 0.1,
      reach: SHAPES.bow,
      effect: { kind: "damage", hit: HIT_SIMPLE, damage: DMG_MAGIC, strength: 0 },
      failEffect: { kind: "none" },
    },
    // De prueba (TC-119/120): rayo de área cruz radio 1 centrada en el objetivo.
    "spell.testBolt": {
      id: "spell.testBolt",
      name: "Rayo de prueba",
      pmCost: 100,
      failChance: 0.1,
      reach: { kind: "manhattan", min: 1, max: 4 },
      area: SHAPES.close,
      effect: { kind: "damage", hit: HIT_SIMPLE, damage: DMG_MAGIC, strength: 0 },
      failEffect: { kind: "flatDamage", target: "self", attr: "AM", coef: 0.1 },
    },
    "spell.testDoom": {
      id: "spell.testDoom",
      name: "Pacto de prueba",
      pmCost: 50,
      failChance: 0.5,
      reach: SHAPES.close,
      effect: { kind: "applyState", target: "target", stateId: "state.paralyzed" },
      failEffect: { kind: "death", target: "self" },
    },
  },
  supports: {
    "support.blader": {
      id: "support.blader",
      name: "Tormenta de Espadas",
      order: "offensive",
      influence: SHAPES.close,
      modifiers: [{ attr: "ATQ", add: 2 }],
    },
    "support.shields": {
      id: "support.shields",
      name: "Muro de escudos",
      order: "defensive",
      influence: SHAPES.close,
      modifiers: [{ attr: "DEF", add: 2 }],
    },
    "support.fireWeapons": {
      id: "support.fireWeapons",
      name: "Fuego mágico",
      order: "offensive",
      influence: SHAPES.close,
      modifiers: [{ attr: "FUE", add: 2 }],
    },
    "support.testBanner": {
      id: "support.testBanner",
      name: "Estandarte de prueba",
      order: "offensive",
      influence: { kind: "square", min: 1, max: 1 },
      modifiers: [{ attr: "ATQ", add: 1 }],
    },
  },
  states: {
    "state.paralyzed": {
      id: "state.paralyzed",
      name: "Paralizado",
      modifiers: [{ attr: "MOV", add: -3 }],
      durationUt: 20,
    },
    "state.poisoned": {
      id: "state.poisoned",
      name: "Envenenado",
      modifiers: [],
      tick: { everyUt: 10, effect: { kind: "percentVitDamage", target: "self", percent: 10 } },
      durationUt: 30,
    },
  },
  terrains: {
    "terrain.grass": { id: "terrain.grass", name: "Hierba", moveCost: 1, passable: true, tags: [] },
    "terrain.tree": { id: "terrain.tree", name: "Árbol", moveCost: 1, passable: true, tags: [] },
    "terrain.rock": { id: "terrain.rock", name: "Roca", moveCost: 3, passable: true, tags: [] },
    "terrain.water": {
      id: "terrain.water",
      name: "Agua",
      moveCost: 1,
      passable: false,
      tags: ["agua"],
    },
  },
  ranks: [
    { rank: 1, attrPoints: 3, costMult: 1.0 },
    { rank: 2, attrPoints: 5, costMult: 1.2 },
    { rank: 3, attrPoints: 7, costMult: 1.6 },
    { rank: 4, attrPoints: 9, costMult: 1.8 },
    { rank: 5, attrPoints: 13, costMult: 2.0 },
    { rank: 6, attrPoints: 17, costMult: 2.5 },
  ],
  rules: {
    costs: { move: 10, combat: 12, wait: 5, cast: 8, chargeFail: 22 },
    // p_n = p0·decay^(n−1) = 0.45, 0.2025, 0.091… (ANA-002 §5: p_n = 0.5·p_{n−1}·0.9, p_0 = 1)
    charge: { p0: 0.45, decay: 0.45, maxTries: 3 },
    damageScale: 100,
  },
};

export const CATALOG = catalog;

/** Mapa w×h de hierba con terreno opcional en casillas concretas. */
export function makeMap(
  w: number,
  h: number,
  overrides: ReadonlyArray<readonly [number, number, string]> = [],
): GameMap {
  const terrain: string[][] = [];
  for (let y = 0; y < h; y++) terrain.push(Array.from({ length: w }, () => "terrain.grass"));
  for (const [x, y, t] of overrides) {
    const row = terrain[y];
    if (row) row[x] = t;
  }
  return {
    id: `map.test${w}x${h}`,
    name: "Mapa de prueba",
    width: w,
    height: h,
    terrain,
    deployZones: { A: [], B: [] },
  };
}

/**
 * Migración del contenido original (.properties de PerfectDay_MinisDatabase) al catálogo de autoría (HU-015, REQ-025).
 * Aplica DEC-007 (valores de la ruta data-driven, corrección de bugs) y DEC-018 (tablas de progresión propias que suman 1,
 * clase sanador, escala ×100). Es pura y determinista: mismo origen → mismo catálogo, mapas e informe.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { AuthoringCatalogInput } from "../../src/schema";
import { ATTRS, type Attr } from "../../src/types";
import { MigrationError, PropReader, parseProperties } from "./properties";

type Json = Record<string, unknown>;

export interface MigratedMap {
  /** Nombre de fichero de salida (p. ej. "original-10x10.tmj"). */
  readonly fileName: string;
  readonly id: string;
  readonly tmj: Json;
}

export interface MigrationResult {
  readonly catalog: AuthoringCatalogInput;
  readonly maps: readonly MigratedMap[];
  /** Informe de diferencias original → nuevo (markdown). */
  readonly report: string;
}

// ---------------------------------------------------------------------------------------------
// Tablas de correspondencia (claves del original → ids del catálogo nuevo)
// ---------------------------------------------------------------------------------------------

/** Atributos MiniAttribute 0..7 (ANA-005 §2.1) = orden de ATTRS. */
const ATTR_BY_INDEX: readonly Attr[] = ATTRS;

const UNIT_FILES: Readonly<Record<string, { id: string; name: string }>> = {
  "simplesoldier.properties": { id: "unit.soldier", name: "Soldado" },
  "lancer.properties": { id: "unit.lancer", name: "Lancero" },
  "archer.properties": { id: "unit.archer", name: "Arquero" },
  "goliath.properties": { id: "unit.goliath", name: "Goliath (Defensor)" },
  "magician.properties": { id: "unit.mage", name: "Mago" },
  "asassain.properties": { id: "unit.assassin", name: "Asesino" },
  "druid.properties": { id: "unit.druid", name: "Druida" },
  "curandero.properties": { id: "unit.healer", name: "Curandero" },
};

const UNIT_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "unit.soldier": "Infantería básica de espada; anima a los aliados adyacentes (+2 ATQ).",
  "unit.lancer":
    "Lancero defensivo que alcanza a dos casillas en cruz y protege a sus vecinos (+2 DEF).",
  "unit.archer": "Tirador a distancia (2-3 casillas) frágil en el cuerpo a cuerpo.",
  "unit.goliath": "Defensor pesado con hacha de golpe preparado y gran vitalidad.",
  "unit.mage":
    "Mago que lanza proyectiles mágicos a distancia e imbuye de fuego las armas de sus aliados adyacentes (+2 FUE).",
  "unit.assassin": "Asesino rápido con dagas envenenadora y paralizante.",
  "unit.druid": "Druida sanador que cura a los aliados adyacentes.",
  "unit.healer": "Curandero resistente que combina daga y hechizo de cura.",
};

/** type de la unidad (enum MiniType) → clase de unidad. */
const CLASS_BY_TYPE: Readonly<Record<number, string>> = {
  1: "class.soldier",
  2: "class.lancer",
  3: "class.archer",
  4: "class.goliath",
  5: "class.mage",
  6: "class.assassin",
};

/** DEC-018: druida y curandero pasan a la clase sanador. */
const CLASS_OVERRIDE: Readonly<Record<string, string>> = {
  "unit.druid": "class.healer",
  "unit.healer": "class.healer",
};

const WEAPON_IDS: Readonly<Record<string, { id: string; name: string }>> = {
  SimpleBlade: { id: "weapon.blade", name: "Espada" },
  SimpleBow: { id: "weapon.bow", name: "Arco" },
  Spear: { id: "weapon.spear", name: "Lanza" },
  knift: { id: "weapon.knife", name: "Daga" },
  Axe: { id: "weapon.axe", name: "Hacha" },
  Cannon: { id: "weapon.cannon", name: "Cañón" },
  poisonedKnift: { id: "weapon.poisoned_knife", name: "Daga envenenadora" },
  paralizedKnift: { id: "weapon.paralyzing_knife", name: "Daga paralizante" },
};

const SPELL_IDS: Readonly<Record<string, { id: string; name: string }>> = {
  cura: { id: "spell.heal", name: "Cura" },
  proyectil_magico: { id: "spell.magic_missile", name: "Proyectil mágico" },
};

const SUPPORT_IDS: Readonly<Record<string, { id: string; name: string }>> = {
  blader: { id: "support.blader", name: "Tormenta de espadas" },
  shields: { id: "support.shields", name: "Muro de escudos" },
  fire_weapons: { id: "support.fire_weapons", name: "Fuego mágico" },
};

const STATE_IDS: Readonly<Record<string, { id: string; name: string }>> = {
  poisoned: { id: "state.poisoned", name: "Envenenado" },
  paralized: { id: "state.paralyzed", name: "Paralizado" },
};

/** Clases Java de alcance → primitiva Shape (ANA-004 §1); la lanza se corrige a cruz de radio 2 (DEC-007). */
const SHAPE_BY_CLASS: Readonly<Record<string, Json>> = {
  CloseCombatKeep: { kind: "cross", min: 1, max: 1 },
  SpearCloseCombatKeep: { kind: "cross", min: 1, max: 2 },
  BowBasicCombatKeep: {
    kind: "manhattan",
    min: 2,
    max: 3,
    exclude: [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ],
  },
};

const HIT_SIMPLE = {
  base: 1,
  attrCoef: 0.1,
  attack: "ATQ",
  defense: "DEF",
  luck: 1,
  min: 0.1,
  distanceFalloff: 0,
};
const HIT_BY_CLASS: Readonly<Record<string, Json>> = {
  SimpleHitFunction: HIT_SIMPLE,
  DistanceHitFunction: { ...HIT_SIMPLE, distanceFalloff: 1 },
};

const DAMAGE_SIMPLE = {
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
const DAMAGE_BY_CLASS: Readonly<Record<string, Json | null>> = {
  SimpleDamageFunction: DAMAGE_SIMPLE,
  HightDamageFunction: { ...DAMAGE_SIMPLE, sourceCoef: 2, critMult: 4, weakMult: 0.1 },
  FireBallDamageFunction: { ...DAMAGE_SIMPLE, source: "AM", defense: "AM", distanceFalloff: 1 },
  /** Sin implementar en el original (lanza excepción): no se migra. */
  FireMagicDamageFunction: null,
};

/** Daño mágico de los hechizos (efecto simple_damage: max(AM−AM, 1)·impacto, sin crítico ni roce). */
const DAMAGE_MAGIC = {
  source: "AM",
  sourceCoef: 1,
  defense: "AM",
  min: 1,
  critAt: 1,
  critMult: 1,
  weakAt: 0,
  weakMult: 1,
  distanceFalloff: 0,
};

/** Tablas de progresión (ANA-006 §4) corregidas por DEC-018: todas propias y sumando 1. */
function weights(primary: [Attr, number], secondary: [Attr, number]): Record<Attr, number> {
  const rest = (1 - primary[1] - secondary[1]) / 6;
  const w = Object.fromEntries(ATTRS.map((a) => [a, rest])) as Record<Attr, number>;
  w[primary[0]] = primary[1];
  w[secondary[0]] = secondary[1];
  return w;
}

interface ClassDef {
  readonly name: string;
  readonly description: string;
  readonly growthWeights: Record<Attr, number>;
  readonly original: string;
  readonly corrected?: string[];
}

const CLASSES: Readonly<Record<string, ClassDef>> = {
  "class.soldier": {
    name: "Soldado",
    description: "Prima ataque y defensa.",
    growthWeights: weights(["ATQ", 0.2], ["DEF", 0.15]),
    original: "SOLDIER: ATQ 0.20, DEF 0.15, resto 0.1083 (suma 1.00)",
  },
  "class.lancer": {
    name: "Lancero",
    description: "Prima defensa y ataque.",
    growthWeights: weights(["DEF", 0.2], ["ATQ", 0.15]),
    original: "LANCER: DEF 0.20, ATQ 0.15, resto 0.1083 (suma 1.00)",
  },
  "class.archer": {
    name: "Arquero",
    description: "Prima ataque y movimiento.",
    growthWeights: weights(["ATQ", 0.2], ["MOV", 0.2]),
    original: "ARCHER: ATQ 0.20, MOV 0.20, resto 0.10 (suma 1.00)",
  },
  "class.goliath": {
    name: "Goliath",
    description: "Prima defensa y vitalidad.",
    growthWeights: weights(["DEF", 0.2], ["VIT", 0.2]),
    original: "GOLIATH: DEF 0.20, VIT 0.20, resto 0.10 (suma 1.00)",
  },
  "class.mage": {
    name: "Mago",
    description: "Prima afinidad mágica y ataque.",
    growthWeights: weights(["AM", 0.25], ["ATQ", 0.15]),
    original:
      "MAGICAN: AM 0.25, ATQ 0.15, resto 0.0917 (suma 0.95: se perdía el 5 % de los puntos)",
    corrected: ["terciarios 0.0917 → 0.10 para que la tabla sume 1 (DEC-007, DEC-018)"],
  },
  "class.assassin": {
    name: "Asesino",
    description: "Prima iniciativa y ataque.",
    growthWeights: weights(["INI", 0.2], ["ATQ", 0.15]),
    original: "ASSASAIN: sin tabla propia (usaba la de SOLDIER)",
    corrected: ["tabla propia INI 0.20, ATQ 0.15, resto 0.1083 (DEC-018)"],
  },
  "class.healer": {
    name: "Sanador",
    description: "Clase nueva para druida y curandero: prima afinidad mágica y resistencia.",
    growthWeights: weights(["AM", 0.25], ["RES", 0.15]),
    original: "no existía (Druida subía como SOLDIER y Curandero como MAGICAN)",
    corrected: ["clase sanador nueva AM 0.25, RES 0.15, resto 0.10 (DEC-018)"],
  },
};

/** Rangos (enum MiniLevel, ANA-006 §4): constantes Java llevadas a datos. */
const RANKS = [
  { rank: 1, name: "SIMPLE_SOLDIER", attrPoints: 3, costMult: 1.0 },
  { rank: 2, name: "SARGENT", attrPoints: 5, costMult: 1.2 },
  { rank: 3, name: "CENTURION", attrPoints: 7, costMult: 1.6 },
  { rank: 4, name: "CAPTAIN", attrPoints: 9, costMult: 1.8 },
  { rank: 5, name: "HERO", attrPoints: 13, costMult: 2.0 },
  { rank: 6, name: "LEGENDARY_HERO", attrPoints: 17, costMult: 2.5 },
];

/** Constantes de LongUnitTimeFactory y de «¡A por ellos!» (ANA-002), escala ×100 (DEC-018). */
const RULES = {
  costs: { move: 10, combat: 12, wait: 5, cast: 8, chargeFail: 22 },
  // p_n = p0·decay^(n−1): equivale al original p_n = 0.5·p_{n−1}·0.9 con p_0 = 1 (ANA-002) → 0.45, 0.2025, 0.091
  charge: { p0: 0.45, decay: 0.45, maxTries: 3 },
  damageScale: 100,
  // DEC-038 (F4, carril S): coeficientes del point-buy calibrados para que las 8 unidades originales queden a
  // ±15 % de su coste (TC-136; calibración en tests/results/pointbuy-calibration.json). No vienen del original.
  pointBuy: {
    base: 0,
    attrWeights: {
      ATQ: 1.05,
      DEF: 0.3,
      FUE: 0.6,
      RES: 0.4,
      INI: 0.25,
      VIT: 0.8,
      AM: 0.3,
      MOV: 0.3,
    },
    weapon: {
      base: -2.4,
      strength: 0.3,
      reachCell: 0.4,
      areaCell: 0.3,
      hit: 2,
      damage: 0.35,
      preparationUt: -0.05,
      onHitState: 1.4,
    },
    spell: {
      base: 0,
      effect: {
        none: 0,
        damage: 1.1,
        flatDamage: 2,
        percentVitDamage: 2,
        heal: 2,
        applyState: 1.5,
        death: 3,
      },
      effectPower: 0.5,
      pm: -0.015,
      reachCell: 0.9,
      areaCell: 0.3,
      castUt: -0.05,
      failChance: 1,
    },
    support: { base: 0.1, influenceCell: 0.05, modifierAdd: 0.2, modifierMult: 1 },
  },
  // DEC-038: límites de balance que valida el servidor al publicar una unidad (ESP-006 §3.1).
  balance: {
    attrMax: { ATQ: 6, DEF: 6, FUE: 6, RES: 6, INI: 6, VIT: 6, AM: 6, MOV: 6 },
    attrSumMax: 20,
    weaponStrengthMax: 6,
    actionsMax: 4,
    nameMax: 40,
    descriptionMax: 500,
    areaCellsMax: 24,
    reachCellsMax: 40,
  },
};

/**
 * F4 (ESP-006 T4.4, DEC-038): contenido nuevo que no viene del original. El mago lanza el proyectil mágico (en el
 * original tenía dos dagas y ninguna unidad usaba un hechizo de daño) y se añade un hechizo de estado de ejemplo.
 */
const F4_UNIT_ACTIONS: Readonly<Record<string, readonly string[]>> = {
  "unit.mage": ["spell.magic_missile", "weapon.knife"],
};
const F4_SPELLS = {
  "spell.paralyze": {
    name: "Parálisis",
    pmCost: 100,
    castUt: 10,
    failChance: 0.2,
    reach: { ref: "shape.bow" },
    effect: { kind: "applyState", target: "target", stateId: "state.paralyzed" },
    failEffect: { kind: "none" },
  },
} as const;

/** Terrenos (enum TypeField, ANA-003 §3): sin bloqueo ni línea de visión (DEC-014). */
const TERRAINS = {
  "terrain.grass": { name: "Hierba", moveCost: 1, passable: true, tags: ["suelo"], symbol: "-" },
  "terrain.tree": { name: "Árbol", moveCost: 1, passable: true, tags: ["vegetacion"], symbol: "T" },
  "terrain.rock": { name: "Roca", moveCost: 3, passable: true, tags: ["roca"], symbol: "X" },
} as const;
const TERRAIN_BY_SYMBOL: Readonly<Record<string, keyof typeof TERRAINS>> = {
  "-": "terrain.grass",
  T: "terrain.tree",
  X: "terrain.rock",
};
const TILE_INDEX: readonly (keyof typeof TERRAINS)[] = [
  "terrain.grass",
  "terrain.tree",
  "terrain.rock",
];

/** Valores hardcodeados de la ruta legacy descartados (ANA-005, ANA-006): solo para el informe. */
const LEGACY_HARDCODED = [
  ["Axe (CombatActionFactory)", "fuerza 1, preparación 10 UT", "fuerza 4, preparación 8 UT"],
  ["Paralized (CombatActionFactory)", "MOV −2 durante 30 UT", "MOV −3 durante 20 UT"],
  ["FireMagican (legacy)", "+floor(AM) de FUE", "+2 FUE"],
] as const;

// ---------------------------------------------------------------------------------------------

function read(root: string, path: string): PropReader {
  const file = join(root, path);
  if (!existsSync(file)) throw new MigrationError(path, "no existe el fichero");
  return new PropReader(parseProperties(readFileSync(file, "latin1"), path), path);
}

function javaClass(fqcn: string): string {
  return fqcn.split(".").pop() ?? fqcn;
}

/** Lee un índice clave → fichero y comprueba que cada fichero existe. */
function index(root: string, path: string): [string, string][] {
  const r = read(root, path);
  return [...r.props.entries()].map(([k, v]) => {
    if (v === "") throw new MigrationError(path, `la clave "${k}" no apunta a ningún fichero`);
    return [k, v] as [string, string];
  });
}

export function migrateOriginal(dataDir: string): MigrationResult {
  const root = dataDir.replace(/\/+$/, "");
  const minis = "minis";
  const corrections: string[] = [];
  const notes: string[] = [];

  // Presets: formas y funciones (sustituyen a los índices de clases Java)
  const shapes: Record<string, Json> = {};
  for (const [key, fqcn] of index(root, `${minis}/combatkeep.properties`)) {
    const shape = SHAPE_BY_CLASS[javaClass(fqcn)];
    if (!shape)
      throw new MigrationError(
        `${minis}/combatkeep.properties`,
        `alcance "${key}" con clase desconocida ${fqcn}`,
      );
    shapes[`shape.${key}`] = shape;
  }
  corrections.push(
    "`shape.spear`: cruz de radio 2 (el original aceptaba una franja de 5 filas o columnas; DEC-007).",
  );

  const hit: Record<string, Json> = {};
  for (const [key, fqcn] of index(root, `${minis}/hitfunctions.properties`)) {
    const fn = HIT_BY_CLASS[javaClass(fqcn)];
    if (!fn)
      throw new MigrationError(
        `${minis}/hitfunctions.properties`,
        `función "${key}" con clase desconocida ${fqcn}`,
      );
    hit[`hit.${key}`] = fn;
  }
  const damage: Record<string, Json> = {};
  for (const [key, fqcn] of index(root, `${minis}/damagefunctions.properties`)) {
    const cls = javaClass(fqcn);
    if (!(cls in DAMAGE_BY_CLASS)) {
      throw new MigrationError(
        `${minis}/damagefunctions.properties`,
        `función "${key}" con clase desconocida ${fqcn}`,
      );
    }
    const fn = DAMAGE_BY_CLASS[cls];
    if (fn) damage[`damage.${key}`] = fn;
    else
      notes.push(
        `\`damage.${key}\` (${cls}) no se migra: no estaba implementada en el original y nadie la usa.`,
      );
  }
  damage["damage.magic"] = DAMAGE_MAGIC;
  notes.push(
    "`damage.magic` es nuevo: expresa el efecto `simple_damage` de los hechizos (max(AM−AM, 1)·impacto, sin crítico ni roce).",
  );

  const needShape = (file: string, key: string) => {
    if (!(`shape.${key}` in shapes)) throw new MigrationError(file, `alcance desconocido "${key}"`);
    return { ref: `shape.${key}` };
  };
  const needHit = (file: string, key: string) => {
    if (!(`hit.${key}` in hit))
      throw new MigrationError(file, `función de impacto desconocida "${key}"`);
    return { ref: `hit.${key}` };
  };
  const needDamage = (file: string, key: string) => {
    if (!(`damage.${key}` in damage))
      throw new MigrationError(file, `función de daño desconocida "${key}"`);
    return { ref: `damage.${key}` };
  };
  const mapId = <T extends { id: string }>(
    table: Readonly<Record<string, T>>,
    file: string,
    key: string,
    what: string,
  ) => {
    const v = table[key];
    if (!v) throw new MigrationError(file, `${what} desconocido "${key}"`);
    return v;
  };

  // Estados
  const states: Record<string, Json> = {};
  const stateRows: string[] = [];
  for (const [key, path] of index(root, `${minis}/states.properties`)) {
    const r = read(root, `${minis}/${path}`);
    const { id, name } = mapId(STATE_IDS, r.file, key, "estado");
    const type = r.str("type");
    if (type === "passive") {
      const attrIdx = r.int("attribute");
      const attr = ATTR_BY_INDEX[attrIdx];
      if (!attr) throw new MigrationError(r.file, `atributo fuera de rango ${attrIdx}`);
      const add = r.int("number");
      const dur = r.int("effect_time");
      states[id] = {
        name,
        modifiers: [{ attr, add }],
        durationUt: dur,
        migration: { from: [r.file], legacyKey: key },
      };
      stateRows.push(
        `| \`${key}\` → \`${id}\` | pasivo ${attr} ${add}, ${dur} UT | ${attr} ${add}, ${dur} UT (instancia propia por víctima) |`,
      );
    } else if (type === "active" && javaClass(r.str("class")) === "PoisonedState") {
      r.int("attribute");
      r.int("number");
      r.int("effect_time");
      states[id] = {
        name,
        modifiers: [],
        tick: { everyUt: 10, effect: { kind: "percentVitDamage", target: "self", percent: 10 } },
        durationUt: 30,
        migration: {
          from: [r.file, "PoisonedState.java:25-26"],
          legacyKey: key,
          corrected: [
            "periodo, daño y duración tomados de PoisonedState.java; se ignoran attribute/number/effect_time",
          ],
        },
      };
      stateRows.push(
        `| \`${key}\` → \`${id}\` | periódico (clase Java); el fichero dice number ${r.int("number")}, ${r.int("effect_time")} UT (ignorados) | cada 10 UT 10 % VIT, 30 UT |`,
      );
      corrections.push(
        "`state.poisoned`: periodo y duración en datos (cada 10 UT, 10 % VIT, 30 UT) e instancia por víctima (DEC-007).",
      );
    } else {
      throw new MigrationError(r.file, `tipo de estado no soportado "${type}"`);
    }
  }

  // Armas
  const weapons: Record<string, Json> = {};
  const weaponRows: string[] = [];
  for (const [key, path] of index(root, `${minis}/weapons.properties`)) {
    const r = read(root, `${minis}/${path}`);
    const { id, name } = mapId(WEAPON_IDS, r.file, key, "arma");
    const reachKey = r.str("combat_keep");
    const areaKey = r.str("affected_area");
    const stateKey = r.str("state");
    const strength = r.int("strength");
    const needPrep = r.bool("need_preparation");
    const prepTime = r.int("preparation_time");
    let hitKey = r.str("hit_function");
    const damageKey = r.str("damage_function");
    const corrected: string[] = [];
    if (key === "Cannon") {
      // ANA-006 §9: el Cañón no cargaba (área sin asignar → NPE; hit simple → ClassCastException).
      corrected.push("cargable: área asignada (antes NPE en WeaponsFactory)");
      if (hitKey !== "distance") {
        corrected.push(`función de impacto ${hitKey} → distance (antes ClassCastException)`);
        hitKey = "distance";
      }
      corrections.push(
        "`weapon.cannon`: cargable, área `shape.bow` centrada en el objetivo e impacto `hit.distance` (DEC-007).",
      );
    }
    if (reachKey === "spear") corrected.push("alcance en cruz de radio 2 (DEC-007)");
    if (stateKey !== "NONE" && areaKey !== "NONE")
      corrected.push("el estado ya no se pierde en ataques de área");
    const weapon: Json = {
      name,
      strength,
      reach: needShape(r.file, reachKey),
      ...(areaKey !== "NONE" ? { area: needShape(r.file, areaKey) } : {}),
      hit: needHit(r.file, hitKey),
      damage: needDamage(r.file, damageKey),
      preparationUt: needPrep ? prepTime : 0,
      ...(stateKey !== "NONE"
        ? { onHitState: mapId(STATE_IDS, r.file, stateKey, "estado").id }
        : {}),
      migration: { from: [r.file], legacyKey: key, ...(corrected.length ? { corrected } : {}) },
    };
    if (!needPrep && prepTime > 0)
      notes.push(`\`${id}\`: preparation_time ${prepTime} ignorado porque need_preparation=False.`);
    weapons[id] = weapon;
    weaponRows.push(
      `| \`${key}\` → \`${id}\` | ${r.str("name")} → ${name} | ${reachKey}${areaKey !== "NONE" ? ` / área ${areaKey}` : ""} | ${strength} | ${needPrep ? `${prepTime} UT` : "—"} | ${hitKey} / ${damageKey} | ${stateKey === "NONE" ? "—" : stateKey} |`,
    );
  }

  // Hechizos
  const spells: Record<string, Json> = {};
  const spellRows: string[] = [];
  for (const [key, path] of index(root, `${minis}/spellsbook.properties`)) {
    const r = read(root, `${minis}/${path}`);
    const { id, name } = mapId(SPELL_IDS, r.file, key, "hechizo");
    const effectKey = r.str("effect_function");
    const failKey = r.str("faileffect_function");
    const stateKey = r.str("state");
    const areaKey = r.str("affected_area");
    const hitKey = r.str("hit_function");
    const prep = r.int("preparation_time");
    r.int("spell_type");
    r.int("spell_element");
    let effect: Json;
    if (effectKey === "simple_damage") {
      effect = {
        kind: "damage",
        hit: needHit(r.file, hitKey),
        damage: { ref: "damage.magic" },
        strength: 0,
      };
    } else if (effectKey === "simple_cura") {
      effect = { kind: "heal", attr: "AM", coef: 1 };
    } else if (effectKey === "none") {
      effect =
        stateKey === "NONE"
          ? { kind: "none" }
          : {
              kind: "applyState",
              target: "target",
              stateId: mapId(STATE_IDS, r.file, stateKey, "estado").id,
            };
    } else {
      throw new MigrationError(r.file, `función de efecto desconocida "${effectKey}"`);
    }
    if (stateKey !== "NONE" && effectKey !== "none") {
      throw new MigrationError(
        r.file,
        "un hechizo con efecto y estado a la vez no es representable todavía",
      );
    }
    const failEffect: Json =
      failKey === "none"
        ? { kind: "none" }
        : failKey === "simple_damage"
          ? { kind: "flatDamage", target: "self", attr: "AM", coef: 0.1 }
          : failKey === "death"
            ? { kind: "death", target: "self" }
            : (() => {
                throw new MigrationError(r.file, `efecto de fallo desconocido "${failKey}"`);
              })();
    if (prep > 0)
      notes.push(
        `\`${id}\`: preparation_time ${prep} no tiene campo en el contrato (se lanza con el coste «Hechizo»).`,
      );
    spells[id] = {
      name,
      pmCost: r.int("spell_pm_cost"),
      failChance: r.num("fail_probability"),
      reach: needShape(r.file, r.str("combat_keep")),
      ...(areaKey !== "NONE" ? { area: needShape(r.file, areaKey) } : {}),
      effect,
      failEffect,
      migration: {
        from: [r.file],
        legacyKey: key,
        corrected: [
          "resuelto en el núcleo de reglas, descuenta PM y el área se centra en el objetivo (DEC-007)",
        ],
      },
    };
    spellRows.push(
      `| \`${key}\` → \`${id}\` | ${r.str("name")} → ${name} | ${r.str("combat_keep")} | ${effectKey} → ${String(effect.kind)} | ${r.num("fail_probability")} | ${failKey} | ${r.int("spell_pm_cost")} |`,
    );
  }
  corrections.push(
    "Hechizos: descuentan PM, el área se centra en el objetivo y se resuelven en el núcleo (DEC-007).",
  );
  for (const [id, spell] of Object.entries(F4_SPELLS)) {
    spells[id] = spell as unknown as Json;
    notes.push(`\`${id}\` es nuevo (F4, ESP-006 T4.4): hechizo de estado de ejemplo.`);
  }
  notes.push("`spell_type` y `spell_element` no se migran (no tenían uso en reglas).");

  // Apoyos
  const supports: Record<string, Json> = {};
  const supportRows: string[] = [];
  const MOD: Readonly<Record<string, Attr>> = { atack: "ATQ", defense: "DEF", strength: "FUE" };
  for (const [key, path] of index(root, `${minis}/supports.properties`)) {
    const r = read(root, `${minis}/${path}`);
    const { id, name } = mapId(SUPPORT_IDS, r.file, key, "apoyo");
    if (r.str("type") !== "passive")
      throw new MigrationError(r.file, `tipo de apoyo no soportado "${r.str("type")}"`);
    const order = r.str("orden");
    if (order !== "offensive" && order !== "defensive")
      throw new MigrationError(r.file, `orden desconocido "${order}"`);
    const attr = MOD[r.str("modifier")];
    if (!attr) throw new MigrationError(r.file, `modificador desconocido "${r.str("modifier")}"`);
    const add = r.int("number");
    supports[id] = {
      name,
      description: r.str("description"),
      order,
      influence: needShape(r.file, r.str("influence")),
      modifiers: [{ attr, add }],
      migration: { from: [r.file], legacyKey: key },
    };
    supportRows.push(
      `| \`${key}\` → \`${id}\` | ${name} | ${order} | ${r.str("influence")} | ${attr} +${add} |`,
    );
  }
  corrections.push(
    "Apoyos: capas derivadas sin mutar atributos; se retiran al morir su portador (DEC-007).",
  );
  notes.push("`propagable` y `class` de los apoyos no se migran (sin uso).");

  // Unidades: índice + ficheros no indexados (Curandero)
  const unitIndex = index(root, `${minis}/minis.properties`);
  const aliases = new Map<string, string[]>();
  for (const [key, path] of unitIndex) {
    const file = path.split("/").pop() ?? path;
    aliases.set(file, [...(aliases.get(file) ?? []), key]);
  }
  const unitDir = join(root, minis, "minis");
  if (!existsSync(unitDir))
    throw new MigrationError(`${minis}/minis`, "no existe el directorio de unidades");
  const unitFiles = readdirSync(unitDir)
    .filter((f) => f.endsWith(".properties") && !f.startsWith("example"))
    .sort();
  for (const file of aliases.keys()) {
    if (!unitFiles.includes(file))
      throw new MigrationError(
        `${minis}/minis.properties`,
        `apunta a minis/${file}, que no existe`,
      );
  }

  const units: Record<string, Json> = {};
  const unitRows: string[] = [];
  const unitByLegacyKey = new Map<string, string>();
  const resolveAction = (file: string, key: string): string => {
    if (key.startsWith("spell.")) return mapId(SPELL_IDS, file, key.slice(6), "hechizo").id;
    return mapId(WEAPON_IDS, file, key, "arma").id;
  };
  for (const file of unitFiles) {
    const r = read(root, `${minis}/minis/${file}`);
    const meta = UNIT_FILES[file];
    if (!meta)
      throw new MigrationError(r.file, "unidad sin correspondencia en la tabla de migración");
    const keys = aliases.get(file) ?? [];
    for (const k of keys) unitByLegacyKey.set(k, meta.id);
    const type = r.int("type");
    const origClass = CLASS_BY_TYPE[type];
    if (!origClass) throw new MigrationError(r.file, `type ${type} fuera de 1..6`);
    const classId = CLASS_OVERRIDE[meta.id] ?? origClass;
    const baseAttrs = {
      ATQ: r.int("atack"),
      DEF: r.int("defense"),
      FUE: r.int("strength"),
      RES: r.int("resistence"),
      INI: r.int("iniciative"),
      VIT: r.int("vitality"),
      AM: r.int("magic_afinity"),
      MOV: r.int("skill"),
    };
    const original = [r.str("primary_atack"), r.str("secondary_atack")].map((a) =>
      resolveAction(r.file, a),
    );
    const actions = [...(F4_UNIT_ACTIONS[meta.id] ?? original)];
    const counterKey = r.str("conter_atack");
    const supportKey = r.str("support");
    const corrected: string[] = [];
    if (classId !== origClass) corrected.push(`clase ${origClass} → ${classId} (DEC-018)`);
    if (keys.length === 0) corrected.push("no estaba indexada en minis.properties: se indexa");
    if (meta.id === "unit.healer") {
      corrected.push(
        "cargable: el hechizo en la ranura secundaria ya no provoca ClassCastException",
      );
      corrections.push(
        "`unit.healer` (Curandero): indexado, cargable y con clase sanador (DEC-007, DEC-018).",
      );
    }
    if (keys.length > 1) corrected.push(`alias fusionados: ${keys.join(", ")}`);
    if (F4_UNIT_ACTIONS[meta.id])
      corrected.push(
        `acciones ${original.join(", ")} → ${actions.join(", ")} (F4, ESP-006 T4.4, DEC-038)`,
      );
    if (meta.id === "unit.druid")
      corrections.push("`unit.druid` (Druida): clase sanador en lugar de SOLDIER (DEC-018).");
    units[meta.id] = {
      name: meta.name,
      classId,
      baseAttrs,
      actions,
      ...(counterKey !== "NONE"
        ? { counterAction: mapId(WEAPON_IDS, r.file, counterKey, "arma").id }
        : {}),
      ...(supportKey !== "NONE"
        ? { supportId: mapId(SUPPORT_IDS, r.file, supportKey, "apoyo").id }
        : {}),
      baseCost: r.int("cost"),
      description: UNIT_DESCRIPTIONS[meta.id] ?? "",
      authorAlias: "PerfectDay", // DEC-016, ESP-006 §3.2: autoría visible de las originales
      migration: {
        from: [r.file],
        ...(keys[0] !== undefined ? { legacyKey: keys[0] } : {}),
        ...(corrected.length ? { corrected } : {}),
      },
    };
    unitRows.push(
      `| ${keys.length ? keys.map((k) => `\`${k}\``).join(", ") : "(no indexado)"} → \`${meta.id}\` | ${r.str("name")} → ${meta.name} | ${ATTRS.map((a) => baseAttrs[a]).join("/")} | ${origClass} → ${classId} | ${actions.join(", ")} | ${counterKey === "NONE" ? "—" : `${counterKey} → ${mapId(WEAPON_IDS, r.file, counterKey, "arma").id}`} | ${supportKey === "NONE" ? "—" : `${supportKey} → ${mapId(SUPPORT_IDS, r.file, supportKey, "apoyo").id}`} | ${r.int("cost")} |`,
    );
  }

  // Misiones y mapas
  const quests = index(root, "quest/quests.properties");
  const missions: Record<string, Json> = {};
  const mapsBySignature = new Map<string, MigratedMap>();
  const missionRows: string[] = [];
  const LEVEL: Readonly<Record<string, number>> = Object.fromEntries(
    RANKS.map((x) => [x.name, x.rank]),
  );
  for (const [, quest] of quests) {
    const dir = `quest/${quest}`;
    const d = read(root, `${dir}/description_${quest}.properties`);
    const army = read(root, `${dir}/army_${quest}.properties`);
    const bf = read(root, `${dir}/battlefield_${quest}.properties`);

    const size = bf
      .str("battlefield.size")
      .split(",")
      .map((s) => Number(s.trim()));
    const [w, h] = size;
    if (size.length !== 2 || !Number.isInteger(w) || !Number.isInteger(h) || !w || !h) {
      throw new MigrationError(
        bf.file,
        `battlefield.size inválido "${bf.str("battlefield.size")}"`,
      );
    }
    const rows: string[] = [];
    for (let y = 0; y < h; y++) {
      const row = bf.str(`battlefield.row.${y}`);
      if (row.length !== w)
        throw new MigrationError(
          bf.file,
          `battlefield.row.${y} mide ${row.length} y se esperaban ${w}`,
        );
      for (const ch of row) {
        if (!TERRAIN_BY_SYMBOL[ch.toUpperCase()])
          throw new MigrationError(
            bf.file,
            `símbolo de terreno desconocido "${ch}" en battlefield.row.${y}`,
          );
      }
      rows.push(row);
    }
    const signature = `${w}x${h}:${rows.join("|").toUpperCase()}`;
    let map = mapsBySignature.get(signature);
    if (!map) {
      const isFirst = mapsBySignature.size === 0;
      const id = isFirst ? `map.original_${w}x${h}` : `map.${quest}`;
      map = {
        fileName: `${id.slice(4).replace(/_/g, "-")}.tmj`,
        id,
        tmj: buildTmj(id, `Original ${w}×${h}`, w, h, rows),
      };
      mapsBySignature.set(signature, map);
    }

    const side = (prefix: string) => {
      const n = army.int(`${prefix}_size`);
      return Array.from({ length: n }, (_, i) => {
        const p = `${prefix}_mini.${i}`;
        const type = army.str(`${p}.type`);
        const unitId = unitByLegacyKey.get(type);
        if (!unitId)
          throw new MigrationError(army.file, `unidad desconocida "${type}" en ${p}.type`);
        const rank = LEVEL[army.str(`${p}.level`)];
        if (!rank)
          throw new MigrationError(army.file, `rango desconocido "${army.str(`${p}.level`)}"`);
        const x = army.int(`${p}.x`);
        const y = army.int(`${p}.y`);
        if (x < 0 || y < 0 || x >= w || y >= h)
          throw new MigrationError(army.file, `${p} fuera del mapa (${x},${y})`);
        return { unitId, rank, name: army.str(`${p}.name`), x, y };
      });
    };
    const missionKind = d.str("mission");
    if (missionKind !== "SEARCH_AND_DESTROY")
      throw new MigrationError(d.file, `misión no soportada "${missionKind}"`);
    const id = `mission.${quest}`;
    missions[id] = {
      name: d.str("title"),
      description: d.str("description"),
      tooltip: d.str("tooltip"),
      victory: "annihilation",
      mapId: map.id,
      points: d.int("points"),
      armies: { A: side("army_heroes"), B: side("army_evil") },
      migration: { from: [d.file, army.file, bf.file], legacyKey: quest },
    };
    missionRows.push(
      `| \`${quest}\` → \`${id}\` | ${d.str("title")} | ${map.id} | ${d.int("points")} | ${army.int("army_heroes_size")} vs ${army.int("army_evil_size")} |`,
    );
  }
  const maps = [...mapsBySignature.values()];
  notes.push(
    "Los títulos originales de `tutorial` («Defensa de un pueblo») y `defensa` («Tutorial de Perfectday») parecen intercambiados; se conservan tal cual.",
  );
  if (maps.length === 1 && quests.length > 1)
    notes.push(
      `Las ${quests.length} misiones comparten el mismo mapa: se emite un único \`${maps[0]?.id}\`.`,
    );

  // Clases
  const classes: Record<string, Json> = {};
  for (const [id, c] of Object.entries(CLASSES)) {
    classes[id] = {
      name: c.name,
      description: c.description,
      growthWeights: c.growthWeights,
      migration: {
        from: ["model/minis/MiniFactory.java:33-57,342-565"],
        ...(c.corrected ? { corrected: c.corrected } : {}),
      },
    };
  }

  const terrains: Record<string, Json> = {};
  for (const [id, t] of Object.entries(TERRAINS)) {
    terrains[id] = {
      name: t.name,
      moveCost: t.moveCost,
      passable: t.passable,
      tags: [...t.tags],
      migration: { from: ["TypeField.java", "Field.java:88-95"] },
    };
  }

  const sortRec = (r: Record<string, Json>) =>
    Object.fromEntries(Object.entries(r).sort(([a], [b]) => a.localeCompare(b)));
  const catalog = {
    schemaVersion: 1,
    version: "1.1.0", // F4: point-buy, balance, autoría y hechizos (DEC-038)
    presets: { shapes: sortRec(shapes), hit: sortRec(hit), damage: sortRec(damage) },
    classes: sortRec(classes),
    units: sortRec(units),
    weapons: sortRec(weapons),
    spells: sortRec(spells),
    supports: sortRec(supports),
    states: sortRec(states),
    terrains: sortRec(terrains),
    ranks: RANKS,
    rules: RULES,
    missions: sortRec(missions),
  } as unknown as AuthoringCatalogInput;

  const legacy = read(root, "conf/basic-attributes.properties");
  const legacyRows = [...legacy.props.entries()].map(([k, v]) => `| ${k} | ${v} |`);

  const report = [
    "# Informe de migración del contenido original",
    "",
    `Origen: \`PerfectDay_MinisDatabase/src/main/data\` · catálogo \`${catalog.version}\` · generado por \`packages/content/scripts/migrate-properties.ts\` (DEC-007, DEC-018).`,
    "",
    "## Recuento",
    "",
    "| Unidades | Armas | Hechizos | Apoyos | Estados | Alcances | Terrenos | Misiones | Clases | Rangos | Mapas |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
    `| ${Object.keys(units).length} | ${Object.keys(weapons).length} | ${Object.keys(spells).length} | ${Object.keys(supports).length} | ${Object.keys(states).length} | ${Object.keys(shapes).length} | ${Object.keys(terrains).length} | ${Object.keys(missions).length} | ${Object.keys(classes).length} | ${RANKS.length} | ${maps.length} |`,
    "",
    "## Correcciones aplicadas",
    "",
    ...corrections.map((c) => `- ${c}`),
    "- Daño y VIT en escala entera ×100 (`rules.damageScale = 100`, DEC-018).",
    "- Tablas de progresión propias y que suman 1 (DEC-018): ver «Clases de unidad».",
    "",
    "## Unidades (atributos ATQ/DEF/FUE/RES/INI/VIT/AM/MOV)",
    "",
    "| Clave → id | Nombre | Atributos | Clase | Acciones | Contraataque | Apoyo | Coste |",
    "|---|---|---|---|---|---|---|---|",
    ...unitRows,
    "",
    "## Armas",
    "",
    "| Clave → id | Nombre | Alcance | Fuerza | Preparación | Impacto / daño | Estado |",
    "|---|---|---|---|---|---|---|",
    ...weaponRows,
    "",
    "## Hechizos",
    "",
    "| Clave → id | Nombre | Alcance | Efecto | P(fallo) | Fallo | PM |",
    "|---|---|---|---|---|---|---|",
    ...spellRows,
    "",
    "## Apoyos",
    "",
    "| Clave → id | Nombre | Orden | Influencia | Modificador |",
    "|---|---|---|---|---|",
    ...supportRows,
    "",
    "## Estados alterados",
    "",
    "| Clave → id | Original | Nuevo |",
    "|---|---|---|",
    ...stateRows,
    "",
    "## Clases de unidad (pesos de progresión)",
    "",
    "| Clase | Original | Nuevo | Suma |",
    "|---|---|---|---|",
    ...Object.entries(CLASSES).map(
      ([id, c]) =>
        `| \`${id}\` | ${c.original} | ${ATTRS.map((a) => `${a} ${c.growthWeights[a].toFixed(4)}`).join(", ")} | ${ATTRS.reduce((s, a) => s + c.growthWeights[a], 0).toFixed(9)} |`,
    ),
    "",
    "## Rangos, reglas y terrenos (constantes Java llevadas a datos)",
    "",
    `- Rangos: ${RANKS.map((x) => `${x.name} ${x.attrPoints} pts ×${x.costMult}`).join(" · ")}.`,
    `- Costes en UT: mover ${RULES.costs.move}, combatir ${RULES.costs.combat}, esperar ${RULES.costs.wait}, hechizo ${RULES.costs.cast}, fallo de carga ${RULES.costs.chargeFail}; carga p0 ${RULES.charge.p0}, decay ${RULES.charge.decay}, ${RULES.charge.maxTries} intentos.`,
    `- Terrenos: ${Object.entries(TERRAINS)
      .map(([id, t]) => `\`${id}\` (${t.symbol}) coste ${t.moveCost}`)
      .join(", ")}; todos transitables, sin línea de visión (DEC-014).`,
    "",
    "## Misiones y mapas",
    "",
    "| Clave → id | Título | Mapa | Puntos | Ejércitos A vs B |",
    "|---|---|---|---|---|",
    ...missionRows,
    "",
    "- Coordenadas: `battlefield.row.<y>` y carácter `x` del original = casilla (x, y) nueva, x a la derecha e y hacia abajo (DEC-010).",
    "- Zonas de despliegue nuevas (el original no las tenía): A = columnas 0-2, B = columnas 7-9; incluyen las posiciones originales de las misiones.",
    "- El mapa multijugador de 17×17 lo generaba `SimpleMapGenerator` al azar en cada partida: no hay fichero que migrar.",
    "",
    "## Valores legacy descartados (DEC-007)",
    "",
    "`conf/basic-attributes.properties` (orden ATQ, DEF, FUE, RES, VIT, INI, AM, MOV), sustituido por los atributos de `minis/minis/*.properties`:",
    "",
    "| Clase legacy | Valores descartados |",
    "|---|---|",
    ...legacyRows,
    "",
    "Valores hardcodeados en código Java (ruta legacy) descartados:",
    "",
    "| Elemento | Legacy (descartado) | Canónico |",
    "|---|---|---|",
    ...LEGACY_HARDCODED.map(([a, b, c]) => `| ${a} | ${b} | ${c} |`),
    "",
    "## Notas y elementos no migrados",
    "",
    ...notes.map((n) => `- ${n}`),
    "- Plantillas `example_*` ignoradas (claves inválidas en el original).",
    "",
  ].join("\n");

  return { catalog, maps, report };
}

/** Construye el Tiled JSON (.tmj) de un mapa original con capas `terrain` y `deploy` (DEC-010). */
export function buildTmj(
  id: string,
  name: string,
  w: number,
  h: number,
  rows: readonly string[],
): Json {
  const TILE = 32;
  const data: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = TERRAIN_BY_SYMBOL[(rows[y]?.[x] ?? "-").toUpperCase()] ?? "terrain.grass";
      data.push(TILE_INDEX.indexOf(t) + 1);
    }
  }
  const depth = Math.min(3, Math.floor(w / 3));
  return {
    type: "map",
    version: "1.10",
    tiledversion: "1.11.2",
    orientation: "orthogonal",
    renderorder: "right-down",
    infinite: false,
    width: w,
    height: h,
    tilewidth: TILE,
    tileheight: TILE,
    nextlayerid: 3,
    nextobjectid: 3,
    properties: [
      { name: "id", type: "string", value: id },
      { name: "name", type: "string", value: name },
    ],
    tilesets: [
      {
        firstgid: 1,
        name: "terrain",
        tilewidth: TILE,
        tileheight: TILE,
        tilecount: TILE_INDEX.length,
        columns: TILE_INDEX.length,
        margin: 0,
        spacing: 0,
        image: "terrain.png",
        imagewidth: TILE * TILE_INDEX.length,
        imageheight: TILE,
        tiles: TILE_INDEX.map((t, i) => ({
          id: i,
          properties: [{ name: "terrain", type: "string", value: t }],
        })),
      },
    ],
    layers: [
      {
        id: 1,
        name: "terrain",
        type: "tilelayer",
        x: 0,
        y: 0,
        width: w,
        height: h,
        opacity: 1,
        visible: true,
        data,
      },
      {
        id: 2,
        name: "deploy",
        type: "objectgroup",
        draworder: "topdown",
        x: 0,
        y: 0,
        opacity: 1,
        visible: true,
        objects: [
          {
            id: 1,
            name: "A",
            type: "deploy",
            x: 0,
            y: 0,
            width: depth * TILE,
            height: h * TILE,
            rotation: 0,
            visible: true,
            properties: [{ name: "side", type: "string", value: "A" }],
          },
          {
            id: 2,
            name: "B",
            type: "deploy",
            x: (w - depth) * TILE,
            y: 0,
            width: depth * TILE,
            height: h * TILE,
            rotation: 0,
            visible: true,
            properties: [{ name: "side", type: "string", value: "B" }],
          },
        ],
      },
    ],
  };
}

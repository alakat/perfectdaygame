/**
 * Carga del catálogo de contenido (HU-014, REQ-020, ESP-004 §4): esquema → referencias → coherencia → catálogo RESUELTO.
 * Nunca lanza: devuelve errores con fichero, ruta y causa (DEC-005: los errores de datos no pueden tumbar el proceso).
 */
import type { z } from "zod";
import { stableHash } from "./hash";
import {
  AuthoringCatalogSchema,
  ID_PATTERN,
  ID_PREFIX,
  type AuthoringCatalog,
  type DamageRefSchema,
  type EffectSchema,
  type HitRefSchema,
  type MissionDef,
  type ShapeRefSchema,
} from "./schema";
import {
  ATTRS,
  type Attr,
  type Catalog,
  type DamageFn,
  type Effect,
  type HitFn,
  type Id,
  type Modifier,
  type Shape,
  type Spell,
  type StateDef,
  type Support,
  type Terrain,
  type Unit,
  type UnitClass,
  type Weapon,
} from "./types";

export type CatalogErrorCode =
  | "JSON_INVALIDO"
  | "ESQUEMA"
  | "PREFIJO_ID"
  | "ID_NO_COINCIDE"
  | "REFERENCIA_INEXISTENTE"
  | "TIPO_REFERENCIA"
  | "PESOS_NO_SUMAN_1"
  | "FORMA_INVALIDA"
  | "MODIFICADOR_VACIO"
  | "RANGOS_INVALIDOS";

export interface CatalogError {
  /** Fichero de origen, si se conoce (p. ej. "data/catalog.json"). */
  readonly file?: string;
  /** Ruta dentro del catálogo, con puntos: "weapons.weapon.axe.reach.ref". */
  readonly path: string;
  readonly code: CatalogErrorCode;
  /** Causa legible en español. */
  readonly message: string;
}

export type LoadCatalogResult =
  | {
      readonly ok: true;
      readonly catalog: Catalog;
      /** = catalogHash(catalog); se registra en la partida. */
      readonly hash: string;
      /** Misiones (no forman parte del contrato de rules-core). */
      readonly missions: Readonly<Record<Id, MissionDef>>;
    }
  | { readonly ok: false; readonly errors: readonly CatalogError[] };

export interface LoadCatalogOptions {
  readonly file?: string;
}

/** Tolerancia de la suma de pesos de progresión (DEC-018). */
export const WEIGHT_SUM_EPSILON = 1e-9;

/** Hash estable del catálogo resuelto: fija la versión de contenido de una partida (ESP-004 §4.5). */
export function catalogHash(catalog: Catalog): string {
  return stableHash(catalog);
}

type ShapeRef = z.output<typeof ShapeRefSchema>;
type HitRef = z.output<typeof HitRefSchema>;
type DamageRef = z.output<typeof DamageRefSchema>;
type AuthoringEffect = z.output<typeof EffectSchema>;

/** Elimina las claves con valor undefined (exactOptionalPropertyTypes). */
type Loose<T> = { [K in keyof T]: T[K] | undefined };
function compact<T extends object>(obj: Loose<T>): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function loadCatalog(raw: unknown, options: LoadCatalogOptions = {}): LoadCatalogResult {
  const errors: CatalogError[] = [];
  const err = (path: string, code: CatalogErrorCode, message: string) => {
    errors.push(compact<CatalogError>({ file: options.file, path, code, message }));
  };

  let input = raw;
  if (typeof raw === "string") {
    try {
      input = JSON.parse(raw) as unknown;
    } catch (e) {
      err("", "JSON_INVALIDO", `JSON mal formado: ${(e as Error).message}`);
      return { ok: false, errors };
    }
  }

  // 1. Esquema
  const parsed = AuthoringCatalogSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      err(issue.path.map(String).join("."), "ESQUEMA", issue.message);
    }
    return { ok: false, errors };
  }
  const src: AuthoringCatalog = parsed.data;

  // 2. Ids: prefijo correcto y coincidencia con la clave
  const collections = [
    ["classes", src.classes],
    ["units", src.units],
    ["weapons", src.weapons],
    ["spells", src.spells],
    ["supports", src.supports],
    ["states", src.states],
    ["terrains", src.terrains],
    ["missions", src.missions],
  ] as const;
  for (const [col, record] of collections) {
    for (const [key, value] of Object.entries(record)) {
      checkId(`${col}.${key}`, key, ID_PREFIX[col]);
      if (value.id !== undefined && value.id !== key) {
        err(
          `${col}.${key}.id`,
          "ID_NO_COINCIDE",
          `el id "${value.id}" no coincide con su clave "${key}"`,
        );
      }
    }
  }
  for (const [kind, record] of Object.entries(src.presets)) {
    for (const key of Object.keys(record)) {
      checkId(`presets.${kind}.${key}`, key, ID_PREFIX[kind as "shapes" | "hit" | "damage"]);
    }
  }

  function checkId(path: string, key: string, prefix: string) {
    if (!ID_PATTERN.test(key) || !key.startsWith(`${prefix}.`)) {
      err(
        path,
        "PREFIJO_ID",
        `el id "${key}" debe tener la forma "${prefix}.<nombre>" (minúsculas, dígitos, _ o -)`,
      );
    }
  }

  // 3. Resolución de referencias reutilizables
  function resolveShape(path: string, ref: ShapeRef | undefined): Shape | undefined {
    if (ref === undefined) return undefined;
    let shape: Shape;
    if ("ref" in ref) {
      const base = src.presets.shapes[ref.ref];
      if (!base) {
        err(`${path}.ref`, "REFERENCIA_INEXISTENTE", `referencia inexistente: forma "${ref.ref}"`);
        return undefined;
      }
      shape = compact({ ...base, ...ref.override }) as Shape;
    } else {
      shape = compact({ ...ref }) as Shape;
    }
    if (shape.min > shape.max) {
      err(path, "FORMA_INVALIDA", `forma con min (${shape.min}) mayor que max (${shape.max})`);
    }
    return shape;
  }

  function resolveHit(path: string, ref: HitRef): HitFn | undefined {
    if ("ref" in ref) {
      const base = src.presets.hit[ref.ref];
      if (!base) {
        err(
          `${path}.ref`,
          "REFERENCIA_INEXISTENTE",
          `referencia inexistente: función de impacto "${ref.ref}"`,
        );
        return undefined;
      }
      return compact({ ...base, ...ref.override }) as HitFn;
    }
    return { ...ref };
  }

  function resolveDamage(path: string, ref: DamageRef): DamageFn | undefined {
    if ("ref" in ref) {
      const base = src.presets.damage[ref.ref];
      if (!base) {
        err(
          `${path}.ref`,
          "REFERENCIA_INEXISTENTE",
          `referencia inexistente: función de daño "${ref.ref}"`,
        );
        return undefined;
      }
      return compact({ ...base, ...ref.override }) as DamageFn;
    }
    return { ...ref };
  }

  function requireIn(path: string, id: string, record: Record<string, unknown>, what: string) {
    if (!(id in record))
      err(path, "REFERENCIA_INEXISTENTE", `referencia inexistente: ${what} "${id}"`);
  }

  function resolveEffect(path: string, e: AuthoringEffect): Effect {
    switch (e.kind) {
      case "damage": {
        const hit = resolveHit(`${path}.hit`, e.hit);
        const damage = resolveDamage(`${path}.damage`, e.damage);
        return hit && damage
          ? { kind: "damage", hit, damage, strength: e.strength }
          : { kind: "none" };
      }
      case "applyState":
        requireIn(`${path}.stateId`, e.stateId, src.states, "estado");
        return { ...e };
      default:
        return { ...e };
    }
  }

  function resolveModifiers(
    path: string,
    mods: readonly { attr: Attr; add?: number | undefined; mult?: number | undefined }[],
  ): Modifier[] {
    return mods.map((m, i) => {
      if (m.add === undefined && m.mult === undefined) {
        err(`${path}.${i}`, "MODIFICADOR_VACIO", "un modificador necesita add o mult");
      }
      return compact({ ...m }) as Modifier;
    });
  }

  // Clases
  const classes: Record<Id, UnitClass> = {};
  for (const [id, c] of Object.entries(src.classes)) {
    const sum = ATTRS.reduce((acc, a) => acc + c.growthWeights[a], 0);
    if (Math.abs(sum - 1) > WEIGHT_SUM_EPSILON) {
      err(
        `classes.${id}.growthWeights`,
        "PESOS_NO_SUMAN_1",
        `los pesos de progresión suman ${sum} y deben sumar 1 (±${WEIGHT_SUM_EPSILON})`,
      );
    }
    classes[id] = { id, name: c.name, growthWeights: { ...c.growthWeights } };
  }

  // Estados (antes que armas y hechizos, que los referencian)
  const states: Record<Id, StateDef> = {};
  for (const [id, s] of Object.entries(src.states)) {
    const p = `states.${id}`;
    states[id] = compact<StateDef>({
      id,
      name: s.name,
      modifiers: resolveModifiers(`${p}.modifiers`, s.modifiers),
      tick: s.tick && {
        everyUt: s.tick.everyUt,
        effect: resolveEffect(`${p}.tick.effect`, s.tick.effect),
      },
      durationUt: s.durationUt,
    });
  }

  // Armas
  const weapons: Record<Id, Weapon> = {};
  for (const [id, w] of Object.entries(src.weapons)) {
    const p = `weapons.${id}`;
    const reach = resolveShape(`${p}.reach`, w.reach);
    const area = resolveShape(`${p}.area`, w.area);
    const hit = resolveHit(`${p}.hit`, w.hit);
    const damage = resolveDamage(`${p}.damage`, w.damage);
    if (w.onHitState !== undefined)
      requireIn(`${p}.onHitState`, w.onHitState, src.states, "estado");
    if (reach && hit && damage) {
      weapons[id] = compact<Weapon>({
        id,
        name: w.name,
        strength: w.strength,
        reach,
        area,
        hit,
        damage,
        preparationUt: w.preparationUt,
        onHitState: w.onHitState,
      });
    }
  }

  // Hechizos
  const spells: Record<Id, Spell> = {};
  for (const [id, s] of Object.entries(src.spells)) {
    const p = `spells.${id}`;
    const reach = resolveShape(`${p}.reach`, s.reach);
    const area = resolveShape(`${p}.area`, s.area);
    const effect = resolveEffect(`${p}.effect`, s.effect);
    const failEffect = resolveEffect(`${p}.failEffect`, s.failEffect);
    if (reach) {
      spells[id] = compact<Spell>({
        id,
        name: s.name,
        pmCost: s.pmCost,
        castUt: s.castUt, // ESP-006 §3.1
        failChance: s.failChance,
        reach,
        area,
        effect,
        failEffect,
      });
    }
  }

  // Apoyos
  const supports: Record<Id, Support> = {};
  for (const [id, s] of Object.entries(src.supports)) {
    const p = `supports.${id}`;
    const influence = resolveShape(`${p}.influence`, s.influence);
    const modifiers = resolveModifiers(`${p}.modifiers`, s.modifiers);
    if (influence) supports[id] = { id, name: s.name, order: s.order, influence, modifiers };
  }

  // Terrenos
  const terrains: Record<Id, Terrain> = {};
  for (const [id, t] of Object.entries(src.terrains)) {
    terrains[id] = {
      id,
      name: t.name,
      moveCost: t.moveCost,
      passable: t.passable,
      tags: [...t.tags],
    };
  }

  // Unidades
  const units: Record<Id, Unit> = {};
  for (const [id, u] of Object.entries(src.units)) {
    const p = `units.${id}`;
    requireIn(`${p}.classId`, u.classId, src.classes, "clase de unidad");
    u.actions.forEach((a, i) => {
      if (!(a in src.weapons) && !(a in src.spells)) {
        err(
          `${p}.actions.${i}`,
          "REFERENCIA_INEXISTENTE",
          `referencia inexistente: acción "${a}" (arma o hechizo)`,
        );
      }
    });
    const counterAction = u.counterAction ?? undefined;
    if (counterAction !== undefined) {
      if (counterAction in src.spells) {
        err(
          `${p}.counterAction`,
          "TIPO_REFERENCIA",
          `el contraataque debe ser un arma, no el hechizo "${counterAction}"`,
        );
      } else {
        requireIn(`${p}.counterAction`, counterAction, src.weapons, "arma");
      }
    }
    const supportId = u.supportId ?? undefined;
    if (supportId !== undefined) requireIn(`${p}.supportId`, supportId, src.supports, "apoyo");
    units[id] = compact<Unit>({
      id,
      version: u.version,
      name: u.name,
      classId: u.classId,
      baseAttrs: { ...u.baseAttrs },
      actions: [...u.actions],
      counterAction,
      supportId,
      baseCost: u.baseCost,
      spriteId: u.spriteId,
      iconId: u.iconId,
      description: u.description,
      authorId: u.authorId,
      authorAlias: u.authorAlias, // DEC-016: autoría visible
    });
  }

  // Rangos: 1..n consecutivos
  const ranks = src.ranks.map((r) => ({
    rank: r.rank,
    attrPoints: r.attrPoints,
    costMult: r.costMult,
  }));
  ranks.forEach((r, i) => {
    if (r.rank !== i + 1) {
      err(
        `ranks.${i}.rank`,
        "RANGOS_INVALIDOS",
        `los rangos deben ser 1..n consecutivos; se esperaba ${i + 1} y hay ${r.rank}`,
      );
    }
  });

  // Misiones
  const missions: Record<Id, MissionDef> = {};
  for (const [id, m] of Object.entries(src.missions)) {
    const p = `missions.${id}`;
    if (!m.mapId.startsWith("map.")) {
      err(`${p}.mapId`, "PREFIJO_ID", `el mapa "${m.mapId}" debe tener la forma "map.<nombre>"`);
    }
    for (const side of ["A", "B"] as const) {
      m.armies[side].forEach((mu, i) => {
        requireIn(`${p}.armies.${side}.${i}.unitId`, mu.unitId, src.units, "unidad");
        if (mu.rank > ranks.length) {
          err(
            `${p}.armies.${side}.${i}.rank`,
            "REFERENCIA_INEXISTENTE",
            `referencia inexistente: rango ${mu.rank}`,
          );
        }
      });
    }
    missions[id] = {
      id,
      name: m.name,
      description: m.description,
      ...(m.tooltip !== undefined ? { tooltip: m.tooltip } : {}),
      victory: m.victory,
      mapId: m.mapId,
      points: m.points,
      armies: m.armies,
    };
  }

  if (errors.length > 0) return { ok: false, errors };

  const catalog: Catalog = {
    version: src.version,
    classes,
    units,
    weapons,
    spells,
    supports,
    states,
    terrains,
    ranks,
    rules: compact<Catalog["rules"]>({ ...src.rules }), // ESP-006: pointBuy y balance opcionales
  };
  return { ok: true, catalog, hash: catalogHash(catalog), missions };
}

/**
 * Borradores del editor de unidades (ESP-004 §5, ESP-006 §4): paquete de unidad nuevo, duplicado de
 * una unidad original o propia, armas/apoyos/hechizos nuevos con id local `draft.<slug>` y coste
 * mínimo en vivo con las funciones compartidas de packages/content (sin duplicar la fórmula).
 *
 * Armas, apoyos y hechizos creados en un paquete de unidad pertenecen a esa unidad (DEC-037): el
 * editor solo ofrece reutilizar los del catálogo base; los de la propia unidad, al editarla o
 * duplicarla, vuelven a ser borradores; los de otros jugadores no se ofrecen.
 */
import {
  ATTRS,
  DRAFT_PREFIX,
  validateUnitBundle,
  type Attrs,
  type Catalog,
  type CostBreakdown,
  type FieldError,
  type Shape,
  type Spell,
  type SpellDraft,
  type Support,
  type SupportDraft,
  type Unit,
  type UnitBundleInput,
  type Weapon,
  type WeaponDraft,
} from "@perfectday/content";
import { defaultArtId } from "../art/library";

/** Fragmento de id local: minúsculas, dígitos y _ (DRAFT_ID_PATTERN). */
export function slugOf(text: string, max = 30): string {
  const s = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (s || "x").slice(0, max);
}

/** Ids locales ya usados en el paquete. */
function takenIds(b: UnitBundleInput): Set<string> {
  return new Set([
    ...(b.weapons ?? []).map((w) => w.id),
    ...(b.spells ?? []).map((s) => s.id),
    ...(b.supports ?? []).map((s) => s.id),
  ]);
}

/** `draft.<slug>` único en el paquete (sufijo _2, _3… si ya existe). */
export function draftIdFor(name: string, taken: ReadonlySet<string>): string {
  const base = `${DRAFT_PREFIX}${slugOf(name)}`;
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}_${n}`)) return `${base}_${n}`;
}

/** Ids de armas, hechizos y apoyos que solo usan unidades de jugadores (no del catálogo base). */
export function playerOwnedIds(catalog: Catalog): Set<string> {
  const refs = (u: Unit) => [
    ...u.actions,
    ...(u.counterAction ? [u.counterAction] : []),
    ...(u.supportId ? [u.supportId] : []),
  ];
  const original = new Set<string>();
  const player = new Set<string>();
  for (const u of Object.values(catalog.units))
    for (const id of refs(u)) (u.authorId === undefined ? original : player).add(id);
  for (const id of original) player.delete(id);
  return player;
}

/** Armas, hechizos y apoyos que el editor ofrece reutilizar: los del catálogo base. */
export function baseItems(catalog: Catalog): {
  weapons: Weapon[];
  spells: Spell[];
  supports: Support[];
} {
  const owned = playerOwnedIds(catalog);
  const keep = <T extends { id: string; name: string }>(xs: readonly T[]) =>
    xs.filter((x) => !owned.has(x.id)).sort((a, b) => a.name.localeCompare(b.name));
  return {
    weapons: keep(Object.values(catalog.weapons)),
    spells: keep(Object.values(catalog.spells)),
    supports: keep(Object.values(catalog.supports)),
  };
}

/** Elimina las claves undefined (exactOptionalPropertyTypes). */
function compact<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

type DraftShape = WeaponDraft["reach"];

/** Copia mutable de una forma (las del catálogo resuelto son de solo lectura). */
const shapeDraft = (sh: Shape): DraftShape =>
  compact({
    kind: sh.kind,
    min: sh.min,
    max: sh.max,
    exclude: sh.exclude?.map(([x, y]) => [x, y] as [number, number]),
  });

export const weaponToDraft = (w: Weapon, id: string): WeaponDraft =>
  compact({
    id,
    name: w.name,
    strength: w.strength,
    reach: shapeDraft(w.reach),
    area: w.area && shapeDraft(w.area),
    hit: { ...w.hit },
    damage: { ...w.damage },
    preparationUt: w.preparationUt,
    onHitState: w.onHitState,
  });

export const spellToDraft = (s: Spell, id: string): SpellDraft =>
  compact({
    id,
    name: s.name,
    pmCost: s.pmCost,
    castUt: s.castUt,
    failChance: s.failChance,
    reach: shapeDraft(s.reach),
    area: s.area && shapeDraft(s.area),
    effect: s.effect as SpellDraft["effect"],
    failEffect: s.failEffect as SpellDraft["failEffect"],
  });

export const supportToDraft = (s: Support, id: string): SupportDraft =>
  compact({
    id,
    name: s.name,
    order: s.order,
    influence: shapeDraft(s.influence),
    modifiers: s.modifiers.map((m) => ({ ...m })),
  });

const DEFAULT_ATTRS: Attrs = Object.fromEntries(
  ATTRS.map((a) => [a, a === "MOV" ? 3 : 1]),
) as unknown as Attrs;

/** Paquete de unidad nueva de la clase dada: atributos mínimos y el cuchillo del catálogo base. */
export function newBundle(catalog: Catalog, classId: string): UnitBundleInput {
  const base = baseItems(catalog);
  const first = base.weapons.find((w) => w.id === "weapon.knife") ?? base.weapons[0];
  return {
    unit: {
      name: "Unidad nueva",
      classId,
      baseAttrs: { ...DEFAULT_ATTRS },
      actions: first ? [first.id] : [],
      counterAction: first?.id ?? null,
      supportId: null,
      baseCost: 10,
      spriteId: defaultArtId("sprite", classId),
      iconId: defaultArtId("icon", classId),
      description: "",
    },
  };
}

/**
 * Paquete a partir de una unidad del catálogo: para duplicarla (nombre «… (copia)») o, con
 * `keepName`, para publicar una versión nueva de una unidad propia. Las armas, hechizos y apoyos
 * propios de jugadores pasan a borradores con id local; los del catálogo base se referencian.
 */
export function bundleFromUnit(
  catalog: Catalog,
  unitId: string,
  opts: { keepName?: boolean } = {},
): UnitBundleInput {
  const u = catalog.units[unitId];
  if (!u) throw new Error(`unidad desconocida: ${unitId}`);
  const owned = playerOwnedIds(catalog);
  const weapons: WeaponDraft[] = [];
  const spells: SpellDraft[] = [];
  const supports: SupportDraft[] = [];
  const renamed = new Map<string, string>();
  const taken = new Set<string>();
  const ref = (id: string): string => {
    if (!owned.has(id)) return id;
    const known = renamed.get(id);
    if (known) return known;
    const w = catalog.weapons[id];
    const s = catalog.spells[id];
    const sp = catalog.supports[id];
    const name = w?.name ?? s?.name ?? sp?.name ?? id;
    const draft = draftIdFor(name, taken);
    taken.add(draft);
    renamed.set(id, draft);
    if (w) weapons.push(weaponToDraft(w, draft));
    else if (s) spells.push(spellToDraft(s, draft));
    else if (sp) supports.push(supportToDraft(sp, draft));
    return draft;
  };
  const name = opts.keepName ? u.name : `${u.name} (copia)`.slice(0, 40);
  const bundle: UnitBundleInput = {
    unit: {
      name,
      classId: u.classId,
      baseAttrs: { ...u.baseAttrs },
      actions: u.actions.map(ref),
      counterAction: u.counterAction ? ref(u.counterAction) : null,
      supportId: u.supportId ? ref(u.supportId) : null,
      baseCost: u.baseCost,
      spriteId: u.spriteId ?? defaultArtId("sprite", u.classId),
      iconId: u.iconId ?? defaultArtId("icon", u.classId),
      description: u.description,
    },
  };
  return {
    ...bundle,
    ...(weapons.length > 0 ? { weapons } : {}),
    ...(spells.length > 0 ? { spells } : {}),
    ...(supports.length > 0 ? { supports } : {}),
  };
}

/** Arma nueva con primitivas por defecto (cuerpo a cuerpo, impacto y daño simples). */
export function newWeaponDraft(b: UnitBundleInput, name: string): WeaponDraft {
  return {
    id: draftIdFor(name, takenIds(b)),
    name,
    strength: 2,
    reach: { kind: "cross", min: 1, max: 1 },
    hit: {
      base: 1,
      attrCoef: 0.1,
      attack: "ATQ",
      defense: "DEF",
      luck: 1,
      min: 0.1,
      distanceFalloff: 0,
    },
    damage: {
      source: "FUE",
      sourceCoef: 1,
      defense: "RES",
      min: 1,
      critAt: 0.9,
      critMult: 2,
      weakAt: 0.1,
      weakMult: 0.5,
      distanceFalloff: 0,
    },
    preparationUt: 0,
  };
}

/** Hechizo nuevo: proyectil de daño a distancia. */
export function newSpellDraft(b: UnitBundleInput, name: string): SpellDraft {
  const w = newWeaponDraft(b, name);
  return {
    id: w.id,
    name,
    pmCost: 100,
    failChance: 0.1,
    reach: { kind: "manhattan", min: 1, max: 3 },
    effect: { kind: "damage", hit: w.hit, damage: { ...w.damage, source: "AM" }, strength: 2 },
    failEffect: { kind: "none" },
  };
}

/** Apoyo nuevo: +1 DEF a los aliados adyacentes. */
export function newSupportDraft(b: UnitBundleInput, name: string): SupportDraft {
  return {
    id: draftIdFor(name, takenIds(b)),
    name,
    order: "defensive",
    influence: { kind: "manhattan", min: 1, max: 1 },
    modifiers: [{ attr: "DEF", add: 1 }],
  };
}

export type EditorCost =
  | {
      readonly ok: true;
      readonly minCost: number;
      readonly breakdown: CostBreakdown;
    }
  | { readonly ok: false; readonly errors: readonly FieldError[] };

/**
 * Coste mínimo en vivo con validateUnitBundle/costBreakdown de packages/content (DEC-038). Si el paquete
 * tiene errores pero las referencias resuelven (p. ej. COSTE_INSUFICIENTE o un límite de balance), el
 * validador ya devuelve el mínimo y su desglose: se muestran igualmente, para que el autor vea cuánto
 * declarar y pueda «Ajustar al mínimo». Solo sin coste calculable (esquema o referencias) es `ok: false`.
 */
export function editorCost(catalog: Catalog, bundle: UnitBundleInput): EditorCost {
  const r = validateUnitBundle(bundle, catalog);
  if (r.ok) return { ok: true, minCost: r.minCost, breakdown: r.breakdown };
  if (r.minCost !== undefined && r.breakdown) {
    return { ok: true, minCost: r.minCost, breakdown: r.breakdown };
  }
  return { ok: false, errors: r.errors };
}

/** Nombre legible de una acción (arma o hechizo) del catálogo o del paquete. */
export function actionName(catalog: Catalog, b: UnitBundleInput, id: string): string {
  return (
    b.weapons?.find((w) => w.id === id)?.name ??
    b.spells?.find((s) => s.id === id)?.name ??
    b.supports?.find((s) => s.id === id)?.name ??
    catalog.weapons[id]?.name ??
    catalog.spells[id]?.name ??
    catalog.supports[id]?.name ??
    id
  );
}

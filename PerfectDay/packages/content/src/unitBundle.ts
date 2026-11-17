/**
 * Paquete de unidad (ESP-006 §3.1, DEC-016): lo que el editor envía al publicar o validar una unidad.
 * Unidad + armas/apoyos/hechizos NUEVOS que use, con ids locales `draft.<slug>` que el servidor
 * sustituye por los definitivos (DEC-037, carril S). Los borradores llevan las primitivas EN LÍNEA
 * (sin presets `{ref, override}`): el catálogo resuelto no contiene presets.
 * Contrato del paso 0: `validateUnitBundle` solo valida el esquema; el carril S añade referencias,
 * límites de `rules.balance`, `baseCost ≥ minCost` y filtro de nombres.
 */
import { z } from "zod";
import { costBreakdown, minUnitCost, type CostBreakdown } from "./pointBuy";
import {
  DamageFnSchema,
  HitFnSchema,
  InlineEffectSchema,
  ShapeSchema,
  SpellSchema,
  SupportSchema,
  UnitSchema,
  WeaponSchema,
} from "./schema";
import type { Catalog, Effect, Id, Shape, Spell, Support, Unit, Weapon } from "./types";

export const DRAFT_PREFIX = "draft.";
export const DRAFT_ID_PATTERN = /^draft\.[a-z0-9][a-z0-9_-]*$/;
const draftId = z
  .string()
  .max(80)
  .regex(DRAFT_ID_PATTERN, 'id local de borrador con la forma "draft.<nombre>"');

// ── Borradores (reutilizan los esquemas de autoría; las referencias admiten ids `draft.*`) ──────

export const WeaponDraftSchema = WeaponSchema.omit({ migration: true }).extend({
  id: draftId,
  reach: ShapeSchema,
  area: ShapeSchema.optional(),
  hit: HitFnSchema,
  damage: DamageFnSchema,
});

export const SpellDraftSchema = SpellSchema.omit({ migration: true }).extend({
  id: draftId,
  reach: ShapeSchema,
  area: ShapeSchema.optional(),
  effect: InlineEffectSchema,
  failEffect: InlineEffectSchema,
});

export const SupportDraftSchema = SupportSchema.omit({ migration: true }).extend({
  id: draftId,
  influence: ShapeSchema,
});

/** Versión, autoría y migración las pone el servidor (DEC-037); `id` es opcional e informativo. */
export const UnitDraftSchema = UnitSchema.omit({
  version: true,
  authorId: true,
  authorAlias: true,
  migration: true,
}).extend({ id: z.string().max(80).optional() });

export const UnitBundleSchema = z.strictObject({
  unit: UnitDraftSchema,
  weapons: z.array(WeaponDraftSchema).max(4).optional(),
  supports: z.array(SupportDraftSchema).max(1).optional(),
  spells: z.array(SpellDraftSchema).max(4).optional(),
});

export type UnitDraft = z.infer<typeof UnitDraftSchema>;
export type WeaponDraft = z.infer<typeof WeaponDraftSchema>;
export type SupportDraft = z.infer<typeof SupportDraftSchema>;
export type SpellDraft = z.infer<typeof SpellDraftSchema>;
export type UnitBundle = z.infer<typeof UnitBundleSchema>;
/** Entrada sin defaults (lo que escribe el editor). */
export type UnitBundleInput = z.input<typeof UnitBundleSchema>;

// ── Errores por campo ───────────────────────────────────────────────────────────────────────────

/** Códigos de FieldError. En el contrato solo se emite ESQUEMA; el resto, el carril S. */
export const UNIT_BUNDLE_ERROR_CODES = [
  "ESQUEMA",
  "REFERENCIA_INEXISTENTE",
  "TIPO_REFERENCIA",
  "ID_DUPLICADO",
  "LIMITE_BALANCE",
  "COSTE_INSUFICIENTE", // baseCost < minCost
  "TEXTO_NO_PERMITIDO", // filtro de nombres y descripciones
] as const;
export type UnitBundleErrorCode = (typeof UNIT_BUNDLE_ERROR_CODES)[number];

export const FieldErrorSchema = z.strictObject({
  /** Ruta del campo: `unit.baseAttrs.ATQ`, `weapons[0].strength`; "" = el paquete entero. */
  path: z.string(),
  code: z.string(),
  /** Motivo legible en español. */
  message: z.string(),
});
export type FieldError = z.infer<typeof FieldErrorSchema>;

/** ["weapons", 0, "strength"] → "weapons[0].strength". */
export function fieldPath(path: readonly PropertyKey[]): string {
  let out = "";
  for (const seg of path) {
    if (typeof seg === "number") out += `[${seg}]`;
    else out += out === "" ? String(seg) : `.${String(seg)}`;
  }
  return out;
}

// ── Paquete resuelto ────────────────────────────────────────────────────────────────────────────

/** Paquete con los tipos del catálogo resuelto; los ids siguen siendo `draft.*` hasta publicar. */
export interface ResolvedUnitBundle {
  readonly unit: Unit;
  readonly weapons: readonly Weapon[];
  readonly spells: readonly Spell[];
  readonly supports: readonly Support[];
}

export type ValidateUnitBundleResult =
  | {
      readonly ok: true;
      readonly bundle: UnitBundle;
      readonly resolved: ResolvedUnitBundle;
      readonly minCost: number;
      readonly breakdown: CostBreakdown;
    }
  | { readonly ok: false; readonly errors: readonly FieldError[] };

/** Elimina las claves con valor undefined (exactOptionalPropertyTypes). */
function compact<T>(obj: object): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

const shape = (s: z.infer<typeof ShapeSchema>): Shape => compact<Shape>(s);

/** Borradores → tipos del catálogo resuelto (sin cambiar ids). */
export function resolveBundle(b: UnitBundle): ResolvedUnitBundle {
  const { id, counterAction, supportId, ...u } = b.unit;
  const unit = compact<Unit>({
    ...u,
    id: id ?? `${DRAFT_PREFIX}unit`,
    version: 1,
    counterAction: counterAction ?? undefined,
    supportId: supportId ?? undefined,
  });
  const weapons = (b.weapons ?? []).map((w) =>
    compact<Weapon>({
      ...w,
      reach: shape(w.reach),
      area: w.area && shape(w.area),
    }),
  );
  const spells = (b.spells ?? []).map((s) =>
    compact<Spell>({
      ...s,
      reach: shape(s.reach),
      area: s.area && shape(s.area),
      effect: s.effect as Effect,
      failEffect: s.failEffect as Effect,
    }),
  );
  const supports = (b.supports ?? []).map((s) =>
    compact<Support>({
      id: s.id,
      name: s.name,
      order: s.order,
      influence: shape(s.influence),
      modifiers: s.modifiers.map((m) => compact(m)),
    }),
  );
  return { unit, weapons, spells, supports };
}

/** Catálogo con los borradores del paquete añadidos (para calcular costes y previsualizar). */
export function withBundle(catalog: Catalog, r: ResolvedUnitBundle): Catalog {
  const byId = <T extends { id: Id }>(xs: readonly T[]) =>
    Object.fromEntries(xs.map((x) => [x.id, x]));
  return {
    ...catalog,
    units: { ...catalog.units, [r.unit.id]: r.unit },
    weapons: { ...catalog.weapons, ...byId(r.weapons) },
    spells: { ...catalog.spells, ...byId(r.spells) },
    supports: { ...catalog.supports, ...byId(r.supports) },
  };
}

/**
 * Sustituye los ids `draft.*` (de la unidad, sus borradores y sus referencias) por los que devuelva
 * `rename`; los ids que no son de borrador se conservan. Lo usa el servidor al publicar (DEC-037).
 */
export function renameBundleIds(
  r: ResolvedUnitBundle,
  rename: (draftId: string, kind: "unit" | "weapon" | "spell" | "support") => Id,
): ResolvedUnitBundle {
  const map = new Map<string, Id>();
  const kindOf = new Map<string, "weapon" | "spell" | "support">();
  r.weapons.forEach((w) => kindOf.set(w.id, "weapon"));
  r.spells.forEach((s) => kindOf.set(s.id, "spell"));
  r.supports.forEach((s) => kindOf.set(s.id, "support"));
  for (const [id, kind] of kindOf) if (id.startsWith(DRAFT_PREFIX)) map.set(id, rename(id, kind));
  const ren = (id: Id): Id => map.get(id) ?? id;
  const unitId = r.unit.id.startsWith(DRAFT_PREFIX) ? rename(r.unit.id, "unit") : r.unit.id;
  return {
    unit: compact<Unit>({
      ...r.unit,
      id: unitId,
      actions: r.unit.actions.map(ren),
      counterAction: r.unit.counterAction && ren(r.unit.counterAction),
      supportId: r.unit.supportId && ren(r.unit.supportId),
    }),
    weapons: r.weapons.map((w) => ({ ...w, id: ren(w.id) })),
    spells: r.spells.map((s) => ({ ...s, id: ren(s.id) })),
    supports: r.supports.map((s) => ({ ...s, id: ren(s.id) })),
  };
}

/**
 * Valida un paquete de unidad contra el catálogo vigente. Nunca lanza.
 * Contrato (ESP-006 §3.1): solo esquema Zod → FieldError con ruta del campo.
 */
export function validateUnitBundle(bundle: unknown, catalog: Catalog): ValidateUnitBundleResult {
  const parsed = UnitBundleSchema.safeParse(bundle);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => ({
        path: fieldPath(i.path),
        code: "ESQUEMA",
        message: i.message,
      })),
    };
  }
  // TODO carril S (DEC-037, DEC-038): referencias, ids duplicados, límites de rules.balance,
  // baseCost ≥ minCost (COSTE_INSUFICIENTE) y filtro de nombres y descripciones.
  const resolved = resolveBundle(parsed.data);
  const full = withBundle(catalog, resolved);
  return {
    ok: true,
    bundle: parsed.data,
    resolved,
    minCost: minUnitCost(resolved.unit, full),
    breakdown: costBreakdown(resolved.unit, full),
  };
}

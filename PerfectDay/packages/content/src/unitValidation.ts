/**
 * Validación completa de un paquete de unidad (ESP-006 §3.1, ESP-004 §4, REQ-023, DEC-037, DEC-038):
 * esquema → referencias → coherencia → límites de `rules.balance` → filtro de nombres y descripciones →
 * `baseCost ≥ minCost`. La comparten servidor (autoridad) y editor (previsualización). Nunca lanza.
 */
import nameFilterData from "../data/name-filter.json" with { type: "json" };
import { costBreakdown, shapeCellCount } from "./pointBuy";
import { ATTRS, type Catalog, type Effect, type Shape, type Unit } from "./types";
import {
  UnitBundleSchema,
  fieldPath,
  resolveBundle,
  withBundle,
  type FieldError,
  type ResolvedUnitBundle,
  type UnitBundleErrorCode,
  type ValidateUnitBundleResult,
} from "./unitBundle";

// ── Filtro de nombres y descripciones (DEC-016) ─────────────────────────────────────────────────

const LEET: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

/** Minúsculas, sin tildes y con las sustituciones típicas de letras por cifras. */
export function normalizeForFilter(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[013457@$]/g, (c) => LEET[c] ?? c);
}

const FILTER_WORDS: readonly string[] = (nameFilterData as { words: string[] }).words.map(
  normalizeForFilter,
);

/** Palabra prohibida que contiene `text`, o null. Las de ≥ 5 letras se buscan también dentro de palabras. */
export function blockedWord(text: string, words: readonly string[] = FILTER_WORDS): string | null {
  const norm = normalizeForFilter(text);
  const tokens = new Set(norm.split(/[^a-z]+/).filter(Boolean));
  const joined = norm.replace(/[^a-z]+/g, "");
  for (const w of words) {
    if (tokens.has(w)) return w;
    if (w.length >= 5 && joined.includes(w.replace(/[^a-z]+/g, ""))) return w;
  }
  return null;
}

// ── Validación ──────────────────────────────────────────────────────────────────────────────────

const err = (path: string, code: UnitBundleErrorCode, message: string): FieldError => ({
  path,
  code,
  message,
});

/**
 * Límites de balance y coherencia de una unidad ya resuelta contra el catálogo que la contiene. Lo usa también el
 * servidor para revalidar ejércitos con unidades publicadas al empezar la partida (REQ-023, DEC-036).
 */
export function checkUnitBalance(unit: Unit, catalog: Catalog, path = "unit"): FieldError[] {
  const out: FieldError[] = [];
  const bal = catalog.rules.balance;
  if (bal) {
    for (const a of ATTRS) {
      if (unit.baseAttrs[a] > bal.attrMax[a]) {
        out.push(
          err(
            `${path}.baseAttrs.${a}`,
            "LIMITE_BALANCE",
            `${a} ${unit.baseAttrs[a]} supera el máximo ${bal.attrMax[a]}`,
          ),
        );
      }
    }
    const sum = ATTRS.reduce((acc, a) => acc + unit.baseAttrs[a], 0);
    if (sum > bal.attrSumMax) {
      out.push(
        err(
          `${path}.baseAttrs`,
          "LIMITE_BALANCE",
          `la suma de atributos (${sum}) supera el máximo ${bal.attrSumMax}`,
        ),
      );
    }
    if (unit.actions.length > bal.actionsMax) {
      out.push(
        err(
          `${path}.actions`,
          "LIMITE_BALANCE",
          `${unit.actions.length} acciones; máximo ${bal.actionsMax}`,
        ),
      );
    }
  }
  if (catalog.rules.pointBuy) {
    const min = costBreakdown(unit, catalog).total;
    if (unit.baseCost < min) {
      out.push(
        err(
          `${path}.baseCost`,
          "COSTE_INSUFICIENTE",
          `el coste declarado (${unit.baseCost}) es inferior al coste mínimo (${min})`,
        ),
      );
    }
  }
  return out;
}

function checkShape(
  out: FieldError[],
  path: string,
  shape: Shape,
  max: number | undefined,
  what: string,
) {
  if (shape.min > shape.max) {
    out.push(
      err(path, "FORMA_INVALIDA", `forma con min (${shape.min}) mayor que max (${shape.max})`),
    );
    return;
  }
  const n = shapeCellCount(shape);
  if (max !== undefined && n > max) {
    out.push(err(path, "LIMITE_BALANCE", `${what} de ${n} casillas; máximo ${max}`));
  }
}

function effectRefs(
  out: FieldError[],
  path: string,
  e: Effect,
  catalog: Catalog,
  bal: Catalog["rules"]["balance"],
) {
  if (e.kind === "applyState" && !(e.stateId in catalog.states)) {
    out.push(err(`${path}.stateId`, "REFERENCIA_INEXISTENTE", `estado inexistente "${e.stateId}"`));
  }
  if (e.kind === "damage" && bal && e.strength > bal.weaponStrengthMax) {
    out.push(
      err(
        `${path}.strength`,
        "LIMITE_BALANCE",
        `fuerza ${e.strength}; máximo ${bal.weaponStrengthMax}`,
      ),
    );
  }
}

/**
 * Valida un paquete de unidad (ESP-006 §3.1). `catalog` es el catálogo BASE: las referencias solo pueden apuntar a
 * él o a los borradores del propio paquete (DEC-037), nunca a armas de unidades de otros jugadores.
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
  const b = parsed.data;
  const resolved: ResolvedUnitBundle = resolveBundle(b);
  const errors: FieldError[] = [];
  const bal = catalog.rules.balance;

  // 1. Ids de borrador únicos en todo el paquete y sin chocar con el catálogo.
  const draftKind = new Map<string, "weapon" | "spell" | "support">();
  const drafts: [string, "weapon" | "spell" | "support", string][] = [
    ...resolved.weapons.map(
      (w, i) => [w.id, "weapon", `weapons[${i}]`] as [string, "weapon", string],
    ),
    ...resolved.spells.map((s, i) => [s.id, "spell", `spells[${i}]`] as [string, "spell", string]),
    ...resolved.supports.map(
      (s, i) => [s.id, "support", `supports[${i}]`] as [string, "support", string],
    ),
  ];
  for (const [id, kind, path] of drafts) {
    if (draftKind.has(id)) {
      errors.push(err(`${path}.id`, "ID_DUPLICADO", `id de borrador repetido "${id}"`));
    } else draftKind.set(id, kind);
  }

  // 2. Referencias de la unidad: catálogo base o borradores del paquete.
  const u = resolved.unit;
  const isWeapon = (id: string) => id in catalog.weapons || draftKind.get(id) === "weapon";
  const isSpell = (id: string) => id in catalog.spells || draftKind.get(id) === "spell";
  if (!(u.classId in catalog.classes)) {
    errors.push(
      err("unit.classId", "REFERENCIA_INEXISTENTE", `clase de unidad inexistente "${u.classId}"`),
    );
  }
  u.actions.forEach((a, i) => {
    if (!isWeapon(a) && !isSpell(a)) {
      errors.push(
        err(
          `unit.actions[${i}]`,
          isForeign(a, catalog) || draftKind.get(a) === "support"
            ? "TIPO_REFERENCIA"
            : "REFERENCIA_INEXISTENTE",
          `acción inexistente "${a}" (solo armas y hechizos del catálogo base o del propio paquete)`,
        ),
      );
    }
  });
  if (u.counterAction !== undefined) {
    if (isSpell(u.counterAction)) {
      errors.push(
        err(
          "unit.counterAction",
          "TIPO_REFERENCIA",
          `el contraataque debe ser un arma, no el hechizo "${u.counterAction}"`,
        ),
      );
    } else if (!isWeapon(u.counterAction)) {
      errors.push(
        err(
          "unit.counterAction",
          "REFERENCIA_INEXISTENTE",
          `arma inexistente "${u.counterAction}"`,
        ),
      );
    }
  }
  if (u.supportId !== undefined) {
    if (draftKind.has(u.supportId) && draftKind.get(u.supportId) !== "support") {
      errors.push(err("unit.supportId", "TIPO_REFERENCIA", `"${u.supportId}" no es un apoyo`));
    } else if (!(u.supportId in catalog.supports) && draftKind.get(u.supportId) !== "support") {
      errors.push(
        err("unit.supportId", "REFERENCIA_INEXISTENTE", `apoyo inexistente "${u.supportId}"`),
      );
    }
  }

  // 3. Borradores: uso, coherencia y límites.
  const used = new Set([
    ...u.actions,
    ...(u.counterAction !== undefined ? [u.counterAction] : []),
    ...(u.supportId !== undefined ? [u.supportId] : []),
  ]);
  for (const [id, , path] of drafts) {
    if (!used.has(id)) {
      errors.push(err(`${path}.id`, "BORRADOR_SIN_USO", `"${id}" no lo usa la unidad del paquete`));
    }
  }
  resolved.weapons.forEach((w, i) => {
    const p = `weapons[${i}]`;
    checkShape(errors, `${p}.reach`, w.reach, bal?.reachCellsMax, "alcance");
    if (w.area) checkShape(errors, `${p}.area`, w.area, bal?.areaCellsMax, "área");
    if (bal && w.strength > bal.weaponStrengthMax) {
      errors.push(
        err(
          `${p}.strength`,
          "LIMITE_BALANCE",
          `fuerza ${w.strength}; máximo ${bal.weaponStrengthMax}`,
        ),
      );
    }
    if (w.onHitState !== undefined && !(w.onHitState in catalog.states)) {
      errors.push(
        err(`${p}.onHitState`, "REFERENCIA_INEXISTENTE", `estado inexistente "${w.onHitState}"`),
      );
    }
  });
  resolved.spells.forEach((s, i) => {
    const p = `spells[${i}]`;
    checkShape(errors, `${p}.reach`, s.reach, bal?.reachCellsMax, "alcance");
    if (s.area) checkShape(errors, `${p}.area`, s.area, bal?.areaCellsMax, "área");
    effectRefs(errors, `${p}.effect`, s.effect, catalog, bal);
    effectRefs(errors, `${p}.failEffect`, s.failEffect, catalog, bal);
  });
  resolved.supports.forEach((s, i) => {
    const p = `supports[${i}]`;
    checkShape(errors, `${p}.influence`, s.influence, bal?.areaCellsMax, "influencia");
    s.modifiers.forEach((m, k) => {
      if (m.add === undefined && m.mult === undefined) {
        errors.push(
          err(`${p}.modifiers[${k}]`, "MODIFICADOR_VACIO", "un modificador necesita add o mult"),
        );
      }
    });
  });

  // 4. Textos: longitud (rules.balance) y filtro de contenido.
  const texts: [string, string, "name" | "description"][] = [
    ["unit.name", u.name, "name"],
    ["unit.description", u.description, "description"],
    ...itemTexts("weapons", b.weapons),
    ...itemTexts("spells", b.spells),
    ...itemTexts("supports", b.supports),
  ];
  for (const [path, text, kind] of texts) {
    const max = kind === "name" ? bal?.nameMax : bal?.descriptionMax;
    if (max !== undefined && text.length > max) {
      errors.push(err(path, "LIMITE_BALANCE", `${text.length} caracteres; máximo ${max}`));
    }
    const bad = blockedWord(text);
    if (bad)
      errors.push(err(path, "TEXTO_NO_PERMITIDO", "el texto contiene palabras no permitidas"));
  }

  // 5. Balance de la unidad y point-buy, solo si las referencias resuelven (si no, el coste no tiene sentido).
  const refsOk = !errors.some(
    (e) =>
      e.code === "REFERENCIA_INEXISTENTE" ||
      e.code === "TIPO_REFERENCIA" ||
      e.code === "ID_DUPLICADO",
  );
  const full = withBundle(catalog, resolved);
  if (refsOk) errors.push(...checkUnitBalance(u, full));
  const breakdown = refsOk && catalog.rules.pointBuy ? costBreakdown(u, full) : undefined;
  if (errors.length > 0) {
    return breakdown
      ? { ok: false, errors, minCost: breakdown.total, breakdown }
      : { ok: false, errors };
  }
  if (!breakdown) {
    return { ok: false, errors: [err("", "ESQUEMA", "el catálogo no define rules.pointBuy")] };
  }
  return { ok: true, bundle: b, resolved, minCost: breakdown.total, breakdown };
}

/** ¿Es un id de otro tipo de colección del catálogo (p. ej. un apoyo usado como acción)? */
function isForeign(id: string, catalog: Catalog): boolean {
  return id in catalog.supports || id in catalog.units;
}

/** Nombre y descripción (DEC-041: armas, hechizos y apoyos la llevan opcional) de los borradores de un paquete. */
function itemTexts(
  list: "weapons" | "spells" | "supports",
  items:
    readonly { readonly name: string; readonly description?: string | undefined }[] | undefined,
): [string, string, "name" | "description"][] {
  return (items ?? []).flatMap((it, i) => [
    [`${list}[${i}].name`, it.name, "name"] as [string, string, "name"],
    ...(it.description !== undefined
      ? [
          [`${list}[${i}].description`, it.description, "description"] as [
            string,
            string,
            "description",
          ],
        ]
      : []),
  ]);
}

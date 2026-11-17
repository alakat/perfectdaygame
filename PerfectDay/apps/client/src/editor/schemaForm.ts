/**
 * Formularios del editor de unidades generados por introspección de los esquemas Zod del paquete de
 * unidad (ESP-004 §5, ESP-006 §4; DEC-040). `describeSchema` recorre el esquema (objetos, números,
 * textos, enumerados, listas, opcionales, nulables y uniones discriminadas) y devuelve la descripción
 * de cada campo con su ruta (`unit.baseAttrs.ATQ`, `weapons[0].strength`), sus rangos y longitudes;
 * la vista solo pinta esa descripción. Los mensajes de error por campo salen del mismo esquema
 * (`UnitBundleSchema`) traducidos al español. Así un campo nuevo en el esquema aparece en el editor
 * sin tocar la interfaz, y los límites del formulario no pueden divergir de los que valida el servidor.
 */
import { fieldPath, UnitBundleSchema, type FieldError } from "@perfectday/content";

interface Base {
  /** Ruta del campo en el paquete de unidad (misma forma que FieldError.path). */
  readonly path: string;
  /** Última clave de la ruta. */
  readonly key: string;
  readonly label: string;
  /** Puede faltar (undefined). */
  readonly optional: boolean;
  /** Admite null. */
  readonly nullable: boolean;
}

export type FieldSpec =
  | (Base & {
      readonly kind: "number";
      readonly int: boolean;
      readonly min?: number;
      readonly max?: number;
    })
  | (Base & { readonly kind: "string"; readonly minLength?: number; readonly maxLength?: number })
  | (Base & { readonly kind: "enum"; readonly options: readonly string[] })
  | (Base & { readonly kind: "literal"; readonly value: unknown })
  | (Base & { readonly kind: "boolean" })
  | (Base & { readonly kind: "object"; readonly fields: readonly FieldSpec[] })
  | (Base & {
      readonly kind: "array";
      readonly element: FieldSpec;
      readonly minItems?: number;
      readonly maxItems?: number;
    })
  | (Base & {
      readonly kind: "union";
      readonly discriminator: string | null;
      readonly variants: readonly { readonly value: string; readonly spec: FieldSpec }[];
    })
  | (Base & { readonly kind: "unsupported"; readonly type: string });

/** Etiquetas en español por clave del esquema (lo que no esté aquí se muestra con su clave). */
export const FIELD_LABELS: Readonly<Record<string, string>> = {
  id: "Id",
  name: "Nombre",
  classId: "Clase",
  baseAttrs: "Atributos base",
  actions: "Acciones",
  counterAction: "Contraataque",
  supportId: "Apoyo",
  baseCost: "Coste base",
  spriteId: "Sprite",
  iconId: "Icono",
  description: "Descripción",
  strength: "Fuerza",
  reach: "Alcance",
  area: "Área",
  hit: "Impacto",
  damage: "Daño",
  preparationUt: "Preparación (UT)",
  onHitState: "Estado al impactar",
  kind: "Forma",
  min: "Mínimo",
  max: "Máximo",
  exclude: "Excluir",
  base: "Base",
  attrCoef: "Coef. de atributo",
  attack: "Atributo de ataque",
  defense: "Atributo de defensa",
  luck: "Suerte",
  distanceFalloff: "Caída por distancia",
  source: "Atributo fuente",
  sourceCoef: "Coef. de fuente",
  critAt: "Crítico desde",
  critMult: "Mult. crítico",
  weakAt: "Roce hasta",
  weakMult: "Mult. roce",
  pmCost: "Coste en PM",
  castUt: "Lanzamiento (UT)",
  failChance: "Prob. de fallo",
  effect: "Efecto",
  failEffect: "Efecto al fallar",
  order: "Orden",
  influence: "Influencia",
  modifiers: "Modificadores",
  attr: "Atributo",
  add: "Suma",
  mult: "Multiplica",
  target: "Objetivo",
  coef: "Coeficiente",
  percent: "Porcentaje de VIT",
  stateId: "Estado",
};

/** Vista mínima de la API interna de Zod 4 que se usa para la introspección. */
interface ZodLike {
  readonly def: {
    readonly type: string;
    readonly checks?: readonly { readonly _zod: { readonly def: Record<string, unknown> } }[];
    readonly innerType?: ZodLike;
    readonly element?: ZodLike;
    readonly options?: readonly ZodLike[];
    readonly discriminator?: string;
    readonly values?: readonly unknown[];
    readonly entries?: Record<string, string>;
    readonly shape?: Record<string, ZodLike>;
  };
  readonly shape?: Record<string, ZodLike>;
  readonly minValue?: number | null;
  readonly maxValue?: number | null;
  readonly isInt?: boolean;
  readonly minLength?: number | null;
  readonly maxLength?: number | null;
  readonly options?: readonly unknown[];
}

const finite = (n: number | null | undefined): number | undefined =>
  typeof n === "number" && Number.isFinite(n) && Math.abs(n) < Number.MAX_SAFE_INTEGER
    ? n
    : undefined;

function lengthChecks(s: ZodLike): { min?: number; max?: number } {
  const out: { min?: number; max?: number } = {};
  for (const c of s.def.checks ?? []) {
    const d = c._zod.def;
    if (d.check === "min_length" && typeof d.minimum === "number") out.min = d.minimum;
    if (d.check === "max_length" && typeof d.maximum === "number") out.max = d.maximum;
  }
  return out;
}

function childPath(parent: string, key: string): string {
  return parent === "" ? key : `${parent}.${key}`;
}

/** Descripción de campo a partir del esquema Zod (ver cabecera). */
export function describeSchema(schema: unknown, path = "", key = ""): FieldSpec {
  return describe(schema as unknown as ZodLike, path, key, false, false);
}

function describe(
  s: ZodLike,
  path: string,
  key: string,
  optional: boolean,
  nullable: boolean,
): FieldSpec {
  const base: Base = {
    path,
    key,
    label: FIELD_LABELS[key] ?? key,
    optional,
    nullable,
  };
  switch (s.def.type) {
    case "optional":
    case "default":
    case "prefault":
      return describe(s.def.innerType as ZodLike, path, key, true, nullable);
    case "nullable":
      return describe(s.def.innerType as ZodLike, path, key, optional, true);
    case "number": {
      const min = finite(s.minValue);
      const max = finite(s.maxValue);
      return {
        ...base,
        kind: "number",
        int: s.isInt === true,
        ...(min !== undefined ? { min } : {}),
        ...(max !== undefined ? { max } : {}),
      };
    }
    case "string": {
      const min = finite(s.minLength);
      const max = finite(s.maxLength);
      return {
        ...base,
        kind: "string",
        ...(min !== undefined && min > 0 ? { minLength: min } : {}),
        ...(max !== undefined ? { maxLength: max } : {}),
      };
    }
    case "enum":
      return {
        ...base,
        kind: "enum",
        options: Object.values(s.def.entries ?? {}).map(String),
      };
    case "literal":
      return { ...base, kind: "literal", value: s.def.values?.[0] };
    case "boolean":
      return { ...base, kind: "boolean" };
    case "object": {
      const shape = s.shape ?? s.def.shape ?? {};
      return {
        ...base,
        kind: "object",
        fields: Object.entries(shape).map(([k, v]) =>
          describe(v, childPath(path, k), k, false, false),
        ),
      };
    }
    case "array": {
      const { min, max } = lengthChecks(s);
      return {
        ...base,
        kind: "array",
        element: describe(s.def.element as ZodLike, `${path}[]`, key, false, false),
        ...(min !== undefined ? { minItems: min } : {}),
        ...(max !== undefined ? { maxItems: max } : {}),
      };
    }
    case "union": {
      const disc = s.def.discriminator ?? null;
      const variants = (s.def.options ?? []).map((o, i) => {
        const tag = disc ? (o.shape ?? o.def.shape)?.[disc] : undefined;
        const value = tag ? String(tag.def.values?.[0]) : String(i);
        return { value, spec: describe(o, path, key, false, false) };
      });
      return { ...base, kind: "union", discriminator: disc, variants };
    }
    default:
      return { ...base, kind: "unsupported", type: s.def.type };
  }
}

/** Valor inicial razonable de un campo (mínimo del rango, primera opción…). */
export function defaultValue(spec: FieldSpec): unknown {
  switch (spec.kind) {
    case "number":
      return spec.min ?? 0;
    case "string":
      return "";
    case "enum":
      return spec.options[0];
    case "literal":
      return spec.value;
    case "boolean":
      return false;
    case "object":
      return Object.fromEntries(
        spec.fields.filter((f) => !f.optional).map((f) => [f.key, defaultValue(f)]),
      );
    case "array":
      return [];
    case "union":
      return spec.variants[0] ? defaultValue(spec.variants[0].spec) : undefined;
    case "unsupported":
      return undefined;
  }
}

// ── Errores por campo ───────────────────────────────────────────────────────────────────────────

interface Issue {
  readonly code: string;
  readonly path: readonly PropertyKey[];
  readonly message: string;
  readonly origin?: string;
  readonly minimum?: number | bigint;
  readonly maximum?: number | bigint;
  readonly expected?: string;
  readonly inclusive?: boolean;
  readonly keys?: readonly string[];
  readonly format?: string;
}

const fmt = (n: number | bigint | undefined) => String(n).replace(".", ",");

/** Mensaje en español de un problema de Zod (los textos de Zod vienen en inglés). */
export function issueMessage(i: Issue): string {
  switch (i.code) {
    case "too_big":
      if (i.origin === "string")
        return `Como máximo ${fmt(i.maximum)} carácter${i.maximum === 1 ? "" : "es"}.`;
      if (i.origin === "array") return `Como máximo ${fmt(i.maximum)} elemento(s).`;
      return i.inclusive === false
        ? `Menor que ${fmt(i.maximum)}.`
        : `Como máximo ${fmt(i.maximum)}.`;
    case "too_small":
      if (i.origin === "string")
        return `Al menos ${fmt(i.minimum)} carácter${i.minimum === 1 ? "" : "es"}.`;
      if (i.origin === "array") return `Al menos ${fmt(i.minimum)} elemento(s).`;
      return i.inclusive === false
        ? `Mayor que ${fmt(i.minimum)}.`
        : `Como mínimo ${fmt(i.minimum)}.`;
    case "invalid_type":
      if (i.expected === "int") return "Debe ser un número entero.";
      if (i.expected === "number") return "Debe ser un número.";
      if (i.expected === "string") return "Obligatorio.";
      return `Valor obligatorio (${i.expected ?? "?"}).`;
    case "invalid_value":
      return "Valor no permitido.";
    case "invalid_format":
      return i.format === "regex" ? "Formato no válido." : `Formato no válido (${i.format ?? ""}).`;
    case "unrecognized_keys":
      return `Campos no admitidos: ${(i.keys ?? []).join(", ")}.`;
    case "invalid_union":
      return "Combinación de campos no válida.";
    default:
      return i.message;
  }
}

/** Errores por campo del paquete de unidad según el esquema (validación en vivo, sin servidor). */
export function clientFieldErrors(bundle: unknown): FieldError[] {
  const r = UnitBundleSchema.safeParse(bundle);
  if (r.success) return [];
  return r.error.issues.map((i) => ({
    path: fieldPath(i.path),
    code: "ESQUEMA",
    message: issueMessage(i as unknown as Issue),
  }));
}

/** Agrupa errores por ruta de campo. */
export function errorsByPath(errors: readonly FieldError[]): Map<string, FieldError[]> {
  const m = new Map<string, FieldError[]>();
  for (const e of errors) m.set(e.path, [...(m.get(e.path) ?? []), e]);
  return m;
}

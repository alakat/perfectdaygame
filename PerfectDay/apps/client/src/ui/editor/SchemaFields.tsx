/**
 * Renderizador genérico de formularios a partir de la descripción del esquema Zod (DEC-040,
 * schemaForm.ts). Cada campo lleva `data-testid="campo-<ruta>"` y sus errores, de cliente o del
 * servidor, `data-testid="error-<ruta>"`. Los campos que necesitan un selector propio (clase,
 * acciones, sprite…) se sustituyen con `overrides` por ruta.
 */
import type { ReactNode } from "react";
import type { FieldError } from "@perfectday/content";
import { defaultValue, type FieldSpec } from "../../editor/schemaForm";

export type Override = (
  spec: FieldSpec,
  value: unknown,
  onChange: (v: unknown) => void,
) => ReactNode;

interface Props {
  readonly spec: FieldSpec;
  readonly value: unknown;
  readonly onChange: (v: unknown) => void;
  readonly errors: ReadonlyMap<string, readonly FieldError[]>;
  /** Por ruta exacta (`unit.classId`) o por ruta genérica con `[]` (`weapons[].id`). */
  readonly overrides?: Readonly<Record<string, Override | null>>;
  /** No pinta la etiqueta del objeto raíz. */
  readonly root?: boolean;
}

/** `weapons[0].reach.kind` → `weapons[].reach.kind` (para overrides genéricos). */
const generic = (path: string) => path.replace(/\[\d+\]/g, "[]");

export function FieldErrors({
  path,
  errors,
}: {
  readonly path: string;
  readonly errors: ReadonlyMap<string, readonly FieldError[]>;
}) {
  const list = errors.get(path);
  if (!list || list.length === 0) return null;
  return (
    <span className="campo-error" role="alert" data-testid={`error-${path}`}>
      {list.map((e) => e.message).join(" ")}
    </span>
  );
}

/** Ruta concreta de un elemento de lista (`unit.actions[2]`). */
const itemPath = (path: string, i: number) => `${path}[${i}]`;

/** Reescribe las rutas de una descripción de elemento de lista con su índice. */
function withPath(spec: FieldSpec, from: string, to: string): FieldSpec {
  const fix = (p: string) => (p.startsWith(from) ? to + p.slice(from.length) : p);
  const s = { ...spec, path: fix(spec.path) } as FieldSpec;
  if (s.kind === "object") return { ...s, fields: s.fields.map((f) => withPath(f, from, to)) };
  if (s.kind === "array") return { ...s, element: withPath(s.element, from, to) };
  if (s.kind === "union")
    return { ...s, variants: s.variants.map((v) => ({ ...v, spec: withPath(v.spec, from, to) })) };
  return s;
}

export function SchemaField({ spec, value, onChange, errors, overrides = {}, root }: Props) {
  const ov = overrides[spec.path] ?? overrides[generic(spec.path)];
  if (ov === null) return null;
  const hasErr = (errors.get(spec.path)?.length ?? 0) > 0;
  const label = (
    <span className="campo-etiqueta">
      {spec.label}
      {spec.kind === "number" && (spec.min !== undefined || spec.max !== undefined) && (
        <small className="campo-rango">
          {" "}
          ({spec.min ?? "−∞"}–{spec.max ?? "∞"})
        </small>
      )}
    </span>
  );

  // Opcional o nulable sin valor: casilla para activarlo.
  const absent = value === undefined || value === null;
  if ((spec.optional || spec.nullable) && absent && !ov && spec.kind !== "string") {
    return (
      <div className="campo campo-opcional" data-testid={`campo-${spec.path}`}>
        <label>
          <input
            type="checkbox"
            checked={false}
            data-testid={`usar-${spec.path}`}
            onChange={() => onChange(defaultValue(spec))}
          />{" "}
          {spec.label} <small>(sin definir)</small>
        </label>
        <FieldErrors path={spec.path} errors={errors} />
      </div>
    );
  }
  const clear =
    (spec.optional || spec.nullable) && !absent && spec.kind !== "string" ? (
      <button
        type="button"
        className="mini"
        data-testid={`quitar-${spec.path}`}
        title="Quitar"
        onClick={() => onChange(spec.optional ? undefined : null)}
      >
        quitar
      </button>
    ) : null;

  if (ov) {
    return (
      <div className={`campo${hasErr ? " con-error" : ""}`} data-testid={`campo-${spec.path}`}>
        <label>{label}</label>
        {ov(spec, value, onChange)}
        <FieldErrors path={spec.path} errors={errors} />
      </div>
    );
  }

  switch (spec.kind) {
    case "number":
      return (
        <div className={`campo${hasErr ? " con-error" : ""}`} data-testid={`campo-${spec.path}`}>
          <label>
            {label}
            <input
              type="number"
              data-testid={`input-${spec.path}`}
              aria-invalid={hasErr}
              value={typeof value === "number" && Number.isFinite(value) ? value : ""}
              {...(spec.min !== undefined ? { min: spec.min } : {})}
              {...(spec.max !== undefined ? { max: spec.max } : {})}
              step={spec.int ? 1 : 0.05}
              onChange={(e) =>
                onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))
              }
            />
          </label>
          {clear}
          <FieldErrors path={spec.path} errors={errors} />
        </div>
      );
    case "string":
      return (
        <div className={`campo${hasErr ? " con-error" : ""}`} data-testid={`campo-${spec.path}`}>
          <label>
            {label}
            {(spec.maxLength ?? 0) > 80 ? (
              <textarea
                data-testid={`input-${spec.path}`}
                aria-invalid={hasErr}
                value={typeof value === "string" ? value : ""}
                rows={3}
                onChange={(e) => onChange(e.target.value)}
              />
            ) : (
              <input
                type="text"
                data-testid={`input-${spec.path}`}
                aria-invalid={hasErr}
                value={typeof value === "string" ? value : ""}
                onChange={(e) => onChange(e.target.value)}
              />
            )}
          </label>
          {spec.maxLength !== undefined && (
            <small className="campo-contador">
              {typeof value === "string" ? value.length : 0}/{spec.maxLength}
            </small>
          )}
          <FieldErrors path={spec.path} errors={errors} />
        </div>
      );
    case "enum":
      return (
        <div className={`campo${hasErr ? " con-error" : ""}`} data-testid={`campo-${spec.path}`}>
          <label>
            {label}
            <select
              data-testid={`input-${spec.path}`}
              value={typeof value === "string" ? value : ""}
              onChange={(e) => onChange(e.target.value)}
            >
              {spec.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
          {clear}
          <FieldErrors path={spec.path} errors={errors} />
        </div>
      );
    case "boolean":
      return (
        <div className="campo" data-testid={`campo-${spec.path}`}>
          <label>
            <input
              type="checkbox"
              checked={value === true}
              onChange={(e) => onChange(e.target.checked)}
            />{" "}
            {spec.label}
          </label>
        </div>
      );
    case "literal":
      return null;
    case "object": {
      const obj = (typeof value === "object" && value !== null ? value : {}) as Record<
        string,
        unknown
      >;
      const body = (
        <div className="campo-grupo">
          {spec.fields.map((f) => (
            <SchemaField
              key={f.key}
              spec={f}
              value={obj[f.key]}
              errors={errors}
              overrides={overrides}
              onChange={(v) => {
                // Un opcional quitado desaparece del objeto (exactOptionalPropertyTypes).
                const rest = Object.entries(obj).filter(([k]) => k !== f.key);
                onChange(Object.fromEntries(v === undefined ? rest : [...rest, [f.key, v]]));
              }}
            />
          ))}
        </div>
      );
      if (root) return body;
      return (
        <fieldset
          className={`campo-objeto${hasErr ? " con-error" : ""}`}
          data-testid={`campo-${spec.path}`}
        >
          <legend>
            {spec.label} {clear}
          </legend>
          {body}
          <FieldErrors path={spec.path} errors={errors} />
        </fieldset>
      );
    }
    case "array": {
      const list = Array.isArray(value) ? (value as unknown[]) : [];
      const canAdd = spec.maxItems === undefined || list.length < spec.maxItems;
      const canRemove = list.length > (spec.minItems ?? 0);
      if (spec.element.kind === "unsupported")
        return (
          <div className="campo" data-testid={`campo-${spec.path}`}>
            <label>{label}</label> <code>{JSON.stringify(list)}</code>
          </div>
        );
      return (
        <fieldset
          className={`campo-lista${hasErr ? " con-error" : ""}`}
          data-testid={`campo-${spec.path}`}
        >
          <legend>
            {spec.label}{" "}
            <small>
              ({spec.minItems ?? 0}–{spec.maxItems ?? "∞"})
            </small>
          </legend>
          {list.map((item, i) => (
            <div key={i} className="campo-lista-item">
              <SchemaField
                spec={withPath(spec.element, `${spec.path}[]`, itemPath(spec.path, i))}
                value={item}
                errors={errors}
                overrides={overrides}
                onChange={(v) => onChange(list.map((x, k) => (k === i ? v : x)))}
              />
              {canRemove && (
                <button
                  type="button"
                  className="mini"
                  data-testid={`quitar-${itemPath(spec.path, i)}`}
                  onClick={() => onChange(list.filter((_, k) => k !== i))}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {canAdd && (
            <button
              type="button"
              className="mini"
              data-testid={`anadir-${spec.path}`}
              onClick={() => onChange([...list, defaultValue(spec.element)])}
            >
              + añadir
            </button>
          )}
          <FieldErrors path={spec.path} errors={errors} />
        </fieldset>
      );
    }
    case "union": {
      const disc = spec.discriminator;
      const cur =
        disc && typeof value === "object" && value !== null
          ? String((value as Record<string, unknown>)[disc])
          : (spec.variants[0]?.value ?? "");
      const variant = spec.variants.find((v) => v.value === cur) ?? spec.variants[0];
      return (
        <fieldset
          className={`campo-objeto${hasErr ? " con-error" : ""}`}
          data-testid={`campo-${spec.path}`}
        >
          <legend>
            {spec.label}{" "}
            {disc && (
              <select
                data-testid={`variante-${spec.path}`}
                value={cur}
                onChange={(e) => {
                  const v = spec.variants.find((x) => x.value === e.target.value);
                  if (v) onChange(defaultValue(v.spec));
                }}
              >
                {spec.variants.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.value}
                  </option>
                ))}
              </select>
            )}
          </legend>
          {variant && (
            <SchemaField
              spec={variant.spec}
              value={value}
              errors={errors}
              overrides={overrides}
              onChange={onChange}
              root
            />
          )}
          <FieldErrors path={spec.path} errors={errors} />
        </fieldset>
      );
    }
    case "unsupported":
      return null;
  }
}

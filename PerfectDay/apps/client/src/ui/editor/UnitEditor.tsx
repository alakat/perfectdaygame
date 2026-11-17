/**
 * Editar unidad (ESP-004 §5, HU-016/HU-017): formulario generado desde el esquema Zod del paquete de
 * unidad (DEC-040) con validación en vivo por campo, selector de clase, acciones, contraataque,
 * apoyo, sprite e icono (DEC-039), armas/hechizos/apoyo nuevos con rejilla 9×9 y calculadora de
 * daño, coste mínimo en vivo, ficha y publicación. Los errores del servidor (FieldError.path) se
 * muestran junto a su campo; una unidad inválida no se puede publicar.
 */
import { useEffect, useMemo, useState } from "react";
import {
  SpellDraftSchema,
  SupportDraftSchema,
  UnitDraftSchema,
  WeaponDraftSchema,
  type Catalog,
  type FieldError,
  type SpellDraft,
  type SupportDraft,
  type UnitBundleInput,
  type WeaponDraft,
} from "@perfectday/content";
import type { PublishUnitResponse, ValidateUnitResponse } from "@perfectday/protocol";
import { artById, defaultArtId } from "../../art/library";
import { ArtSvg } from "../../art/ArtSvg";
import {
  baseItems,
  editorCost,
  newSpellDraft,
  newSupportDraft,
  newWeaponDraft,
} from "../../editor/draft";
import { clientFieldErrors, describeSchema, errorsByPath } from "../../editor/schemaForm";
import { sheetPreview } from "../../editor/sheetPreview";
import { loadContent } from "../../game/setup";
import { ApiError, type UnitsApi } from "../../net/api";
import { UnitSheetPanel } from "../UnitSheetPanel";
import { ArtPicker } from "./ArtPicker";
import { CostPanel } from "./CostPanel";
import { DamageCalculator } from "./DamageCalculator";
import { SchemaField, type Override } from "./SchemaFields";
import { ShapeGridView } from "./ShapeGridView";

interface Props {
  readonly catalog: Catalog;
  readonly api: UnitsApi;
  readonly initial: UnitBundleInput;
  /** Unidad propia de la que se publica una versión nueva, o null si es nueva. */
  readonly editingUnitId: string | null;
  readonly onPublished: (r: PublishUnitResponse) => void;
  readonly onCancel: () => void;
}

const UNIT_SPEC = describeSchema(UnitDraftSchema, "unit");
const NONE = "";

type ServerCheck =
  | { readonly kind: "idle" }
  | { readonly kind: "pending"; readonly key: string }
  | { readonly kind: "done"; readonly key: string; readonly result: ValidateUnitResponse }
  | { readonly kind: "error"; readonly key: string; readonly message: string };

const errText = (e: unknown) =>
  e instanceof ApiError ? `${e.message} (${e.code})` : e instanceof Error ? e.message : String(e);

export function UnitEditor({ catalog, api, initial, editingUnitId, onPublished, onCancel }: Props) {
  const [bundle, setBundle] = useState<UnitBundleInput>(initial);
  const [server, setServer] = useState<ServerCheck>({ kind: "idle" });
  const [publishErrors, setPublishErrors] = useState<readonly FieldError[]>([]);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const unit = bundle.unit;
  const key = useMemo(() => JSON.stringify(bundle), [bundle]);
  const clientErrors = useMemo(() => clientFieldErrors(bundle), [bundle]);

  // Validación del servidor (POST /units/validate) cuando el esquema ya no tiene errores.
  useEffect(() => {
    if (clientErrors.length > 0) {
      setServer({ kind: "idle" });
      return;
    }
    let alive = true;
    setServer({ kind: "pending", key });
    const t = setTimeout(() => {
      api.validateUnit(JSON.parse(key) as UnitBundleInput).then(
        (result) => alive && setServer({ kind: "done", key, result }),
        (e: unknown) => alive && setServer({ kind: "error", key, message: errText(e) }),
      );
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [key, clientErrors.length, api]);

  const serverResult = server.kind === "done" && server.key === key ? server.result : null;
  const allErrors = useMemo(
    () => [...clientErrors, ...(serverResult?.errors ?? []), ...publishErrors],
    [clientErrors, serverResult, publishErrors],
  );
  const errors = useMemo(() => errorsByPath(allErrors), [allErrors]);
  const local = editorCost(catalog, bundle);
  const minCost = Math.max(local.ok ? local.minCost : 0, serverResult?.minCost ?? 0);
  const costShort = Number.isFinite(unit.baseCost) && unit.baseCost < minCost;
  const blocked = clientErrors.length > 0 || serverResult?.ok === false || costShort;

  const update = (next: UnitBundleInput) => {
    setBundle(next);
    setPublishErrors([]);
    setPublishError(null);
  };
  const setUnit = (u: UnitBundleInput["unit"]) => update({ ...bundle, unit: u });

  // ── Opciones de referencias ──
  const base = useMemo(() => baseItems(catalog), [catalog]);
  const drafts = {
    weapons: bundle.weapons ?? [],
    spells: bundle.spells ?? [],
    supports: bundle.supports ?? [],
  };
  const actionOptions = (
    <>
      {(drafts.weapons.length > 0 || drafts.spells.length > 0) && (
        <optgroup label="Nuevas de esta unidad">
          {[...drafts.weapons, ...drafts.spells].map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} (nueva)
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Armas del catálogo base">
        {base.weapons.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Hechizos del catálogo base">
        {base.spells.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </optgroup>
    </>
  );
  const weaponOptions = [
    ...drafts.weapons.map((w) => ({ id: w.id, name: `${w.name} (nueva)` })),
    ...base.weapons,
  ];
  const supportOptions = [
    ...drafts.supports.map((s) => ({ id: s.id, name: `${s.name} (nuevo)` })),
    ...base.supports,
  ];

  const unitOverrides: Record<string, Override | null> = {
    "unit.id": null,
    "unit.classId": () => (
      <select
        data-testid="input-unit.classId"
        value={unit.classId}
        onChange={(e) => {
          const classId = e.target.value;
          setUnit({
            ...unit,
            classId,
            spriteId: defaultArtId("sprite", classId) ?? unit.spriteId,
            iconId: defaultArtId("icon", classId) ?? unit.iconId,
          });
        }}
      >
        {Object.values(catalog.classes).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    ),
    "unit.actions": () => (
      <div className="acciones" data-testid="acciones">
        {unit.actions.map((id, i) => (
          <div key={i} className="accion">
            <span>{i + 1}.</span>
            <select
              data-testid={`input-unit.actions[${i}]`}
              value={id}
              onChange={(e) =>
                setUnit({
                  ...unit,
                  actions: unit.actions.map((x, k) => (k === i ? e.target.value : x)),
                })
              }
            >
              {actionOptions}
            </select>
            {unit.actions.length > 1 && (
              <button
                type="button"
                className="mini"
                data-testid={`quitar-accion-${i}`}
                onClick={() =>
                  setUnit({ ...unit, actions: unit.actions.filter((_, k) => k !== i) })
                }
              >
                ×
              </button>
            )}
          </div>
        ))}
        {unit.actions.length < 4 && (
          <button
            type="button"
            className="mini"
            data-testid="anadir-accion"
            onClick={() =>
              setUnit({ ...unit, actions: [...unit.actions, base.weapons[0]?.id ?? ""] })
            }
          >
            + acción
          </button>
        )}
      </div>
    ),
    "unit.counterAction": () => (
      <select
        data-testid="input-unit.counterAction"
        value={unit.counterAction ?? NONE}
        onChange={(e) => setUnit({ ...unit, counterAction: e.target.value || null })}
      >
        <option value={NONE}>(sin contraataque)</option>
        {weaponOptions.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
    ),
    "unit.supportId": () => (
      <select
        data-testid="input-unit.supportId"
        value={unit.supportId ?? NONE}
        onChange={(e) => setUnit({ ...unit, supportId: e.target.value || null })}
      >
        <option value={NONE}>(sin apoyo)</option>
        {supportOptions.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    ),
    "unit.spriteId": () => (
      <ArtPicker
        kind="sprite"
        classId={unit.classId}
        value={unit.spriteId}
        onChange={(id) => setUnit({ ...unit, spriteId: id })}
      />
    ),
    "unit.iconId": () => (
      <ArtPicker
        kind="icon"
        classId={unit.classId}
        value={unit.iconId}
        onChange={(id) => setUnit({ ...unit, iconId: id })}
      />
    ),
  };

  const states = Object.values(catalog.states);
  const itemOverrides: Record<string, Override | null> = {
    "weapons[].id": (_s, v) => <code>{String(v)}</code>,
    "spells[].id": (_s, v) => <code>{String(v)}</code>,
    "supports[].id": (_s, v) => <code>{String(v)}</code>,
    "weapons[].onHitState": (s, v, on) => (
      <select
        data-testid={`input-${s.path}`}
        value={typeof v === "string" ? v : NONE}
        onChange={(e) => on(e.target.value || undefined)}
      >
        <option value={NONE}>(ninguno)</option>
        {states.map((st) => (
          <option key={st.id} value={st.id}>
            {st.name}
          </option>
        ))}
      </select>
    ),
  };

  // ── Borradores de armas, hechizos y apoyos ──
  const removeRef = (id: string): UnitBundleInput["unit"] => {
    const actions = unit.actions.filter((a) => a !== id);
    return {
      ...unit,
      actions: actions.length > 0 ? actions : [base.weapons[0]?.id ?? ""],
      counterAction: unit.counterAction === id ? null : unit.counterAction,
      supportId: unit.supportId === id ? null : unit.supportId,
    };
  };
  const setList = <K extends "weapons" | "spells" | "supports">(
    k: K,
    list: NonNullable<UnitBundleInput[K]>,
    nextUnit = unit,
  ) => {
    const rest = Object.entries(bundle).filter(([key]) => key !== k && key !== "unit");
    update(
      Object.fromEntries([
        ["unit", nextUnit],
        ...rest,
        ...(list.length > 0 ? [[k, list]] : []),
      ]) as UnitBundleInput,
    );
  };

  const publish = async () => {
    setBusy(true);
    setPublishError(null);
    try {
      const r = editingUnitId
        ? await api.publishUnitVersion(editingUnitId, bundle)
        : await api.publishUnit(bundle);
      onPublished(r);
    } catch (e) {
      if (e instanceof ApiError && e.fieldErrors.length > 0) setPublishErrors(e.fieldErrors);
      setPublishError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const { map } = loadContent();
  const sheet = useMemo(() => sheetPreview(catalog, map, bundle), [catalog, map, bundle]);
  const sprite = unit.spriteId ? artById(unit.spriteId) : undefined;

  return (
    <div className="editor-unidad" data-testid="editor-unidad" data-editando={editingUnitId ?? ""}>
      <div className="editor-columnas">
        <div className="editor-formulario">
          <section className="panel" data-testid="seccion-unidad">
            <h3>
              {sprite && <ArtSvg entry={sprite} size={40} background="#2f6fdb" />} Unidad
              {editingUnitId && <small> · nueva versión de {editingUnitId}</small>}
            </h3>
            <SchemaField
              spec={UNIT_SPEC}
              value={unit}
              errors={errors}
              overrides={unitOverrides}
              onChange={(v) => setUnit(v as UnitBundleInput["unit"])}
              root
            />
          </section>

          <section className="panel" data-testid="seccion-nuevas">
            <h3>Armas, hechizos y apoyo nuevos</h3>
            <p className="nota">
              Pertenecen a esta unidad y se publican con ella. Para reutilizar, elige en las
              acciones las del catálogo base.
            </p>
            <div className="botones">
              <button
                type="button"
                data-testid="nueva-arma"
                disabled={drafts.weapons.length >= 4}
                onClick={() => {
                  const w = newWeaponDraft(bundle, `Arma ${drafts.weapons.length + 1}`);
                  setList("weapons", [...drafts.weapons, w]);
                }}
              >
                + Arma nueva
              </button>
              <button
                type="button"
                data-testid="nuevo-hechizo"
                disabled={drafts.spells.length >= 4}
                onClick={() => {
                  const s = newSpellDraft(bundle, `Hechizo ${drafts.spells.length + 1}`);
                  setList("spells", [...drafts.spells, s]);
                }}
              >
                + Hechizo nuevo
              </button>
              <button
                type="button"
                data-testid="nuevo-apoyo"
                disabled={drafts.supports.length >= 1}
                onClick={() => setList("supports", [newSupportDraft(bundle, "Apoyo nuevo")])}
              >
                + Apoyo nuevo
              </button>
            </div>
            {drafts.weapons.map((w, i) => (
              <ItemCard
                key={w.id}
                title={`Arma: ${w.name}`}
                testId={`arma-${i}`}
                onRemove={() =>
                  setList(
                    "weapons",
                    drafts.weapons.filter((_, k) => k !== i),
                    removeRef(w.id),
                  )
                }
              >
                <SchemaField
                  spec={describeSchema(WeaponDraftSchema, `weapons[${i}]`)}
                  value={w}
                  errors={errors}
                  overrides={itemOverrides}
                  onChange={(v) =>
                    setList(
                      "weapons",
                      drafts.weapons.map((x, k) => (k === i ? (v as WeaponDraft) : x)),
                    )
                  }
                  root
                />
                <h4>Alcance y área</h4>
                <ShapeGridView reach={w.reach} area={w.area} testId={`rejilla-weapons[${i}]`} />
                <h4>Daño esperado</h4>
                <DamageCalculator
                  catalog={catalog}
                  strike={w}
                  attacker={unit.baseAttrs}
                  testId={`calculadora-weapons[${i}]`}
                />
              </ItemCard>
            ))}
            {drafts.spells.map((s, i) => (
              <ItemCard
                key={s.id}
                title={`Hechizo: ${s.name}`}
                testId={`hechizo-${i}`}
                onRemove={() =>
                  setList(
                    "spells",
                    drafts.spells.filter((_, k) => k !== i),
                    removeRef(s.id),
                  )
                }
              >
                <SchemaField
                  spec={describeSchema(SpellDraftSchema, `spells[${i}]`)}
                  value={s}
                  errors={errors}
                  overrides={itemOverrides}
                  onChange={(v) =>
                    setList(
                      "spells",
                      drafts.spells.map((x, k) => (k === i ? (v as SpellDraft) : x)),
                    )
                  }
                  root
                />
                <h4>Alcance y área</h4>
                <ShapeGridView reach={s.reach} area={s.area} testId={`rejilla-spells[${i}]`} />
                {s.effect.kind === "damage" && (
                  <>
                    <h4>Daño esperado</h4>
                    <DamageCalculator
                      catalog={catalog}
                      strike={s.effect}
                      attacker={unit.baseAttrs}
                      testId={`calculadora-spells[${i}]`}
                    />
                  </>
                )}
              </ItemCard>
            ))}
            {drafts.supports.map((s, i) => (
              <ItemCard
                key={s.id}
                title={`Apoyo: ${s.name}`}
                testId={`apoyo-${i}`}
                onRemove={() => setList("supports", [], removeRef(s.id))}
              >
                <SchemaField
                  spec={describeSchema(SupportDraftSchema, `supports[${i}]`)}
                  value={s}
                  errors={errors}
                  overrides={itemOverrides}
                  onChange={(v) => setList("supports", [v as SupportDraft])}
                  root
                />
                <h4>Influencia</h4>
                <ShapeGridView
                  reach={s.influence}
                  testId={`rejilla-supports[${i}]`}
                  reachLabel="Influencia"
                />
              </ItemCard>
            ))}
          </section>
        </div>

        <aside className="editor-lateral">
          <CostPanel
            catalog={catalog}
            bundle={bundle}
            serverMinCost={serverResult?.minCost ?? null}
            onAdjust={(m) => setUnit({ ...unit, baseCost: m })}
          />
          <section
            className="panel validacion"
            data-testid="validacion"
            data-estado={validationState()}
          >
            <h3>Validación</h3>
            {clientErrors.length > 0 && <p>Hay campos con errores (marcados en rojo).</p>}
            {clientErrors.length === 0 && server.kind === "pending" && (
              <p>Validando en el servidor…</p>
            )}
            {serverResult?.ok === true && !costShort && (
              <p className="ok">El servidor acepta la unidad.</p>
            )}
            {server.kind === "error" && (
              <p className="aviso-error">No se pudo validar: {server.message}</p>
            )}
            {allErrors.length > 0 && (
              <ul className="errores" data-testid="resumen-errores">
                {allErrors.map((e, i) => (
                  <li key={i} data-testid="resumen-error" data-ruta={e.path} data-codigo={e.code}>
                    <code>{e.path || "(paquete)"}</code>: {e.message}
                  </li>
                ))}
              </ul>
            )}
            <div className="botones">
              <button
                type="button"
                data-testid="publicar-unidad"
                disabled={blocked || busy}
                onClick={() => void publish()}
              >
                {editingUnitId ? "Publicar versión nueva" : "Publicar unidad"}
              </button>
              <button type="button" data-testid="cancelar-edicion" onClick={onCancel}>
                Volver a mis unidades
              </button>
            </div>
            {publishError && (
              <p className="aviso-error" role="alert" data-testid="error-publicar">
                Rechazada por el servidor: {publishError}
              </p>
            )}
          </section>
          {sheet ? (
            <div data-testid="ficha-editor">
              <UnitSheetPanel
                state={sheet.state}
                catalog={sheet.catalog}
                unitId={sheet.unitId}
                pinned={false}
                onClear={() => undefined}
              />
            </div>
          ) : (
            <section className="panel" data-testid="ficha-editor-vacia">
              <h3>Ficha de unidad</h3>
              <p>La ficha aparece cuando la unidad es válida.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );

  function validationState(): string {
    if (clientErrors.length > 0) return "errores";
    if (publishErrors.length > 0) return "rechazada";
    if (serverResult) return serverResult.ok && !costShort ? "valida" : "errores";
    return server.kind;
  }
}

function ItemCard(props: {
  readonly title: string;
  readonly testId: string;
  readonly onRemove: () => void;
  readonly children: React.ReactNode;
}) {
  return (
    <article className="item-nuevo" data-testid={props.testId}>
      <header>
        <h4>{props.title}</h4>
        <button
          type="button"
          className="mini"
          data-testid={`quitar-${props.testId}`}
          onClick={props.onRemove}
        >
          Quitar
        </button>
      </header>
      {props.children}
    </article>
  );
}

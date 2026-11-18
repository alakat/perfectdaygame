/**
 * Editor de unidades (ESP-004 §5, HU-016/HU-017): «Mis unidades» (listar, crear, duplicar desde una
 * original o propia, nueva versión de una propia) y «Editar unidad». Requiere sesión: publica en el
 * catálogo compartido con la API de unidades y recarga el catálogo vigente al terminar (DEC-036).
 */
import { useCallback, useEffect, useState } from "react";
import type { UnitBundleInput } from "@perfectday/content";
import type {
  Me,
  MyUnitSummary,
  PublishUnitResponse,
  UnitVersionSummary,
} from "@perfectday/protocol";
import { ArtSvg } from "../../art/ArtSvg";
import { artFor } from "../../art/library";
import { bundleFromUnit, newBundle } from "../../editor/draft";
import type { CatalogProvider } from "../../game/catalogProvider";
import { ApiError, type UnitsApi } from "../../net/api";
import { useCatalog } from "../useCatalog";
import { UnitEditor } from "./UnitEditor";

interface Props {
  readonly api: UnitsApi;
  readonly catalogs: CatalogProvider;
  readonly me: Me;
  readonly onExit: () => void;
  /** Texto del botón de salida («Volver al lobby» o «Volver a la portada», según de dónde se entró). */
  readonly exitLabel?: string;
}

type View =
  | { readonly kind: "lista"; readonly notice: string | null }
  | {
      readonly kind: "editar";
      readonly bundle: UnitBundleInput;
      readonly editingUnitId: string | null;
      /** Clave para reiniciar el formulario al cambiar de borrador. */
      readonly seq: number;
    };

const errText = (e: unknown) =>
  e instanceof ApiError ? `${e.message} (${e.code})` : e instanceof Error ? e.message : String(e);

export function UnitEditorScreen({ api, catalogs, me, onExit, exitLabel = "Volver" }: Props) {
  const { catalog, error: catalogError } = useCatalog(catalogs);
  const [view, setView] = useState<View>({ kind: "lista", notice: null });
  const [mine, setMine] = useState<MyUnitSummary[] | null>(null);
  const [versions, setVersions] = useState<Record<string, UnitVersionSummary[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [classId, setClassId] = useState("class.archer");
  const [source, setSource] = useState("unit.archer");
  const [seq, setSeq] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setMine(await api.myUnits());
      setError(null);
    } catch (e) {
      setError(errText(e));
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const edit = (bundle: UnitBundleInput, editingUnitId: string | null) => {
    setSeq((n) => n + 1);
    setView({ kind: "editar", bundle, editingUnitId, seq: seq + 1 });
  };

  const onPublished = (r: PublishUnitResponse) => {
    void catalogs.reload().catch(() => undefined);
    void refresh();
    setView({
      kind: "lista",
      notice: `Publicada ${r.unitId} versión ${r.version} (coste mínimo ${r.minCost}). Ya está en el catálogo compartido.`,
    });
  };

  if (view.kind === "editar")
    return (
      <main className="editor" data-testid="editor">
        <div className="editor-cabecera">
          <h2>Editar unidad</h2>
          <span className="nota">Autor: {me.alias}</span>
          <button
            type="button"
            data-testid="salir-editor"
            onClick={() => {
              // El borrador no publicado se pierde: se pide confirmación.
              if (window.confirm("¿Salir del editor? Se perderá la unidad sin publicar.")) onExit();
            }}
          >
            {exitLabel}
          </button>
        </div>
        <UnitEditor
          key={view.seq}
          catalog={catalog}
          api={api}
          initial={view.bundle}
          editingUnitId={view.editingUnitId}
          onPublished={onPublished}
          onCancel={() => setView({ kind: "lista", notice: null })}
        />
      </main>
    );

  const units = Object.values(catalog.units);
  const originals = units
    .filter((u) => u.authorId === undefined)
    .sort((a, b) => a.name.localeCompare(b.name));
  const ownIds = new Set((mine ?? []).map((m) => m.unitId));
  const own = units.filter((u) => ownIds.has(u.id));

  return (
    <main className="editor" data-testid="mis-unidades">
      <div className="editor-cabecera">
        <h2>Mis unidades</h2>
        <button type="button" data-testid="salir-editor" onClick={onExit}>
          {exitLabel}
        </button>
      </div>
      {view.notice && (
        <p className="ok" role="status" data-testid="aviso-editor">
          {view.notice}
        </p>
      )}
      {(error ?? catalogError) && (
        <p className="aviso-error" role="alert" data-testid="error-editor">
          {error ?? catalogError}
        </p>
      )}
      <div className="lobby-columnas">
        <section className="panel">
          <h3>Crear</h3>
          <label>
            Clase{" "}
            <select
              data-testid="crear-clase"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              {Object.values(catalog.classes).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>{" "}
          <button
            type="button"
            data-testid="crear-unidad"
            onClick={() => edit(newBundle(catalog, classId), null)}
          >
            Unidad nueva
          </button>
          <h3>Duplicar</h3>
          <label>
            Desde{" "}
            <select
              data-testid="duplicar-origen"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <optgroup label="Originales">
                {originals.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </optgroup>
              {own.length > 0 && (
                <optgroup label="Mías">
                  {own.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} (v{u.version})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>{" "}
          <button
            type="button"
            data-testid="duplicar-unidad"
            disabled={!catalog.units[source]}
            onClick={() => edit(bundleFromUnit(catalog, source), null)}
          >
            Duplicar
          </button>
        </section>
        <section className="panel">
          <h3>Publicadas por ti</h3>
          {mine === null && <p>Cargando…</p>}
          {mine?.length === 0 && (
            <p data-testid="sin-unidades">Aún no has publicado ninguna unidad.</p>
          )}
          <ul className="mis-unidades" data-testid="lista-mis-unidades">
            {(mine ?? []).map((m) => {
              const u = catalog.units[m.unitId];
              const art = u ? artFor(u) : undefined;
              return (
                <li
                  key={m.unitId}
                  data-testid="mi-unidad"
                  data-unidad={m.unitId}
                  data-version={m.version}
                >
                  {art && <ArtSvg entry={art} size={32} background="#2f6fdb" />}{" "}
                  <strong>{m.name}</strong> · v{m.version} · coste {m.baseCost} (mínimo {m.minCost}){" "}
                  <button
                    type="button"
                    className="mini"
                    data-testid={`editar-${m.unitId}`}
                    disabled={!u}
                    onClick={() =>
                      edit(bundleFromUnit(catalog, m.unitId, { keepName: true }), m.unitId)
                    }
                  >
                    Editar (versión nueva)
                  </button>{" "}
                  <button
                    type="button"
                    className="mini"
                    data-testid={`versiones-${m.unitId}`}
                    onClick={() =>
                      void api.unitVersions(m.unitId).then(
                        (vs) => setVersions((x) => ({ ...x, [m.unitId]: vs })),
                        (e: unknown) => setError(errText(e)),
                      )
                    }
                  >
                    Versiones
                  </button>
                  {versions[m.unitId] && (
                    <ol className="versiones" data-testid={`lista-versiones-${m.unitId}`}>
                      {versions[m.unitId]?.map((v) => (
                        <li key={v.version}>
                          v{v.version} · {v.name} · {v.authorAlias} ·{" "}
                          {new Date(v.createdAt).toLocaleString("es-ES")}
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}

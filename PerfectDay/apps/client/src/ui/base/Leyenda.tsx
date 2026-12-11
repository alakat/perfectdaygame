/**
 * Leyenda de iconos (ESP-011 §5.9; DEC-078): popup a pantalla completa con los cinco grupos del
 * inventario de ESP-011 §4 y la fila de sprites por clase en sus dos bandos. Los textos son los de la
 * tabla única de ayuda (`game/ayuda.ts`): los mismos que enseñan los tooltips.
 */
import { useCallback, useContext, useEffect, useState } from "react";
import { ART_CLASSES } from "../../art/library";
import { AYUDA, ayudaDe, GRUPOS_LEYENDA, IDS_AYUDA } from "../../game/ayuda";
import { ContextoAyuda } from "./Ayuda";
import { loadContent } from "../../game/setup";
import { Icono } from "./Icono";
import { Popup } from "./Popup";
import { Retrato } from "./Retrato";

/** El foco está en un campo de texto: la tecla H se escribe, no abre la leyenda. */
function escribiendo(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  if (t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return true;
  if (!(t instanceof HTMLInputElement)) return false;
  return !["button", "checkbox", "radio", "range", "submit", "reset", "color"].includes(t.type);
}

/** Estado de la leyenda; la tecla H la abre (salvo escribiendo en un campo de texto). */
export function useLeyenda(): { abierta: boolean; abrir: () => void; cerrar: () => void } {
  const [abierta, setAbierta] = useState(false);
  const abrir = useCallback(() => setAbierta(true), []);
  const cerrar = useCallback(() => setAbierta(false), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "h" && e.key !== "H") return;
      if (e.ctrlKey || e.metaKey || e.altKey || escribiendo(e.target)) return;
      setAbierta(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return { abierta, abrir, cerrar };
}

/** Botón «?» que abre la leyenda (`data-testid="leyenda-abrir"`). */
export function BotonLeyenda({ onAbrir }: { readonly onAbrir: () => void }) {
  return (
    <button
      type="button"
      className="pd-boton-icono"
      aria-label="Leyenda de iconos (H)"
      title="Leyenda de iconos (H)"
      data-testid="leyenda-abrir"
      onClick={onAbrir}
    >
      <Icono id="ui.accion.info" size={20} />
    </button>
  );
}

export function Leyenda({
  abierta,
  onCerrar,
}: {
  readonly abierta: boolean;
  readonly onCerrar: () => void;
}) {
  const ctxAyuda = useContext(ContextoAyuda); // A-10: cifras de la configuración efectiva
  if (!abierta) return null;
  const clases = loadContent().catalog.classes;
  return (
    <Popup titulo="Leyenda de iconos" abierto onCerrar={onCerrar} testId="leyenda">
      <div className="pd-leyenda">
        {GRUPOS_LEYENDA.map(({ grupo, titulo }) => (
          <section key={grupo} className="pd-leyenda-grupo" data-grupo={grupo}>
            <h3>{titulo}</h3>
            <ul>
              {IDS_AYUDA.filter((id) => AYUDA[id]?.grupo === grupo).map((id) => {
                if (!AYUDA[id]) return null;
                const e = ayudaDe(id, ctxAyuda);
                return (
                  <li key={id} data-testid={`leyenda-${id}`}>
                    <Icono id={id} size={28} />
                    <span>
                      <strong>{e.nombre}</strong>
                      <span className="pd-leyenda-texto">{e.texto}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <section className="pd-leyenda-grupo pd-leyenda-sprites" data-grupo="sprites">
          <h3>Unidades: tu compañía y el rival</h3>
          <p className="pd-leyenda-texto">
            Tu compañía: marco redondeado azul y base ovalada. El rival: marco recto rojo y base en
            rombo.
          </p>
          <ul>
            {ART_CLASSES.map((k) => {
              const classId = `class.${k}`;
              const nombre = clases[classId]?.name ?? k;
              return (
                <li key={k} data-testid={`leyenda-clase-${k}`}>
                  <Retrato unit={{ classId }} bando="compania" size={44} />
                  <Retrato unit={{ classId }} bando="rival" size={44} />
                  <strong>{nombre}</strong>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Popup>
  );
}

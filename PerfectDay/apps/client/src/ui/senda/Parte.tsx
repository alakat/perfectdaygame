/**
 * A-03: el «Parte» de la última acción de La Senda, como emergente anclado bajo la cabecera (donde están el reloj y
 * los recursos que cambian) y siempre dentro de la ventana (`useFlotante`, `position: fixed`). Dos modos, que decide
 * `generarParte`: «breve», un aviso que no estorba (no recibe el ratón) y se cierra solo, y «leer», que se queda
 * hasta pulsar «Entendido» o Escape: es el de lo negativo o irreversible (nuevo día, plazo vencido, vigilia,
 * aflicciones, heridas, lo que salió de una opción con azar…). El contenido lo compone `game/senda/parte.ts` con
 * los eventos del núcleo; aquí solo se pinta. Marco del Cartucho (DEC-086); DEC-079.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Parte as DatosParte } from "../../game/senda/parte";
import { Icono } from "../base/Icono";
import { useFlotante } from "./flotante";
import "./popups-senda.css";

/** Milisegundos que dura a la vista un parte breve: una base más un rato por línea, con tope. */
export function duracionParte(lineas: number): number {
  return Math.min(12_000, 4_500 + 1_200 * Math.max(0, lineas - 1));
}

interface Props {
  readonly parte: DatosParte;
  readonly onCerrar: () => void;
}

export function Parte({ parte, onCerrar }: Props) {
  const pop = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setAncla(document.querySelector<HTMLElement>('[data-testid="senda-cabecera"]'));
  }, []);
  const pos = useFlotante(ancla, pop, ancla !== null, "abajo");
  const leer = parte.modo === "leer";
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;

  // Breve: se cierra solo. Leer: no caduca.
  useEffect(() => {
    if (leer) return;
    const t = window.setTimeout(() => cerrar.current(), duracionParte(parte.lineas.length));
    return () => window.clearTimeout(t);
  }, [leer, parte]);

  // Leer: el foco va a «Entendido» en cuanto está colocado; Escape cierra los dos modos.
  const colocado = pos !== null;
  useEffect(() => {
    if (leer && colocado) boton.current?.focus();
  }, [leer, colocado]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const dias = parte.lineas.filter((l) => l.clase === "dia" || l.clase === "diaCerrado");
  const resto = parte.lineas.filter((l) => l.clase !== "dia" && l.clase !== "diaCerrado");
  const linea = (l: DatosParte["lineas"][number]) => (
    <li
      key={l.id}
      className={`sparte-linea sparte-linea--${l.tono}${l.clase === "dia" ? " sparte-linea--dia" : ""}`}
      data-testid={`senda-parte-linea-${l.id}`}
      data-clase={l.clase}
      data-tono={l.tono}
      data-unidad={l.unidad ?? ""}
    >
      <Icono id={l.icono} size={18} /> <span>{l.texto}</span>
    </li>
  );
  return createPortal(
    <div
      ref={pop}
      className={`sparte c-ventana${leer ? " c-ventana--aviso sparte--leer" : " sparte--breve"}`}
      role={leer ? "alertdialog" : "status"}
      aria-label={`Parte: ${parte.titulo}`}
      aria-live={leer ? undefined : "polite"}
      data-testid="senda-parte"
      data-modo={parte.modo}
      data-lineas={parte.lineas.length}
      style={{
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        visibility: pos ? "visible" : "hidden",
      }}
    >
      <h3 className="sparte-titulo" data-testid="senda-parte-titulo">
        {parte.titulo}
      </h3>
      {dias.length > 0 && (
        <ul
          className="sparte-lista sparte-dia"
          data-testid="senda-dia-cerrado"
          data-perfecto={parte.diaPerfecto ? "true" : "false"}
          data-provisiones={parte.provisionesDiaPerfecto}
        >
          {dias.map(linea)}
          {parte.provisionesDiaPerfecto > 0 && (
            <li
              className="sparte-linea sparte-linea--bueno"
              data-testid="senda-dia-perfecto-provisiones"
            >
              <Icono id="ui.recurso.prov" size={18} />{" "}
              <span>+{parte.provisionesDiaPerfecto} provisiones por el día perfecto.</span>
            </li>
          )}
        </ul>
      )}
      {resto.length > 0 && <ul className="sparte-lista">{resto.map(linea)}</ul>}
      {leer && (
        <div className="botones">
          <button
            ref={boton}
            type="button"
            className="c-boton c-boton--principal"
            data-testid="senda-parte-cerrar"
            onClick={onCerrar}
          >
            Entendido
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}

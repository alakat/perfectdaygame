/**
 * Página de pruebas de los componentes base (ESP-012 §4.5, punto 4): `?modo=pruebas-ui`. No se enlaza
 * desde la portada ni desde ningún menú; la usan los E2E del carril A (TC-610, TC-612, TC-615..617).
 */
import { useState } from "react";
import { loadContent } from "../../game/setup";
import { Ayuda } from "./Ayuda";
import { Icono } from "./Icono";
import { BotonLeyenda, Leyenda, useLeyenda } from "./Leyenda";
import { Popup } from "./Popup";
import { Retrato } from "./Retrato";
import { sendaContext } from "../../game/senda/context";
import { EnciclopediaSenda } from "../senda/EnciclopediaSenda";

/** Id sin icono propio: se pinta el genérico de su grupo con su id como nombre (TC-616). */
export const ID_DESCONOCIDO = "ui.recurso.fiebre";

export function PruebasUi() {
  const leyenda = useLeyenda();
  const [popup, setPopup] = useState(false);
  // Ola 4, A-22: el popup de reglas de La Senda, abierto en la entrada «descansos» (TC-1156; DEC-137: ya no hay «vigilia»).
  const [reglas, setReglas] = useState(false);
  const senda = sendaContext();
  const units = loadContent().catalog.units;
  const soldado = units["unit.soldier"];
  const druida = units["unit.druid"];
  return (
    <main className="pd-pruebas" data-testid="pruebas-ui">
      <header className="pd-pruebas-cabecera">
        <h2>Componentes base</h2>
        <BotonLeyenda onAbrir={leyenda.abrir} />
      </header>

      <section aria-label="Icono">
        <h3>Icono con etiqueta</h3>
        <p className="pd-fila">
          <Icono id="ui.recurso.prov" etiqueta="Provisiones" color="var(--pd-acento)" /> 120
        </p>
      </section>

      <section aria-label="Ayuda">
        <h3>Ayuda</h3>
        <p className="pd-fila">
          <Ayuda
            id="ui.attr.fue"
            contenido={<span data-testid="ayuda-desglose">Base 2 · Rango +1 = 3</span>}
          >
            <Icono id="ui.attr.fue" etiqueta="Fuerza (FUE)" /> 3
          </Ayuda>
          <Ayuda id={ID_DESCONOCIDO} lado="abajo">
            <Icono id={ID_DESCONOCIDO} etiqueta={ID_DESCONOCIDO} />
          </Ayuda>
        </p>
      </section>

      <section aria-label="Retrato">
        <h3>Retratos</h3>
        <p className="pd-fila">
          {soldado && (
            <Retrato unit={soldado} unitId="unit.soldier" bando="compania" etiqueta="Soldado" />
          )}
          {druida && <Retrato unit={druida} unitId="unit.druid" bando="rival" etiqueta="Druida" />}
        </p>
      </section>

      <section aria-label="Popup">
        <h3>Popup</h3>
        <p className="pd-fila">
          <button type="button" data-testid="pruebas-popup-abrir" onClick={() => setPopup(true)}>
            Abrir popup
          </button>
          <label>
            Nombre <input type="text" data-testid="pruebas-texto" />
          </label>
        </p>
        <Popup titulo="Detalle de prueba" abierto={popup} onCerrar={() => setPopup(false)}>
          <p>El foco queda dentro hasta cerrar.</p>
          <p className="pd-fila">
            <button type="button" data-testid="pruebas-popup-a">
              Primero
            </button>
            <button type="button" data-testid="pruebas-popup-b">
              Segundo
            </button>
          </p>
        </Popup>
      </section>

      {senda.ok && (
        <section aria-label="Reglas de La Senda">
          <h3>Reglas de La Senda</h3>
          <button type="button" data-testid="pruebas-reglas-senda" onClick={() => setReglas(true)}>
            Abrir las reglas en «Descansos»
          </button>
          <EnciclopediaSenda
            config={senda.ctx.config}
            inicial="descansos"
            abierto={reglas}
            onCerrar={() => setReglas(false)}
          />
        </section>
      )}

      <Leyenda abierta={leyenda.abierta} onCerrar={leyenda.cerrar} />
    </main>
  );
}

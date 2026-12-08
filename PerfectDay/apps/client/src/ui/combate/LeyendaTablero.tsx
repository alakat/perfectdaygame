/**
 * Leyenda del tablero (DEC-077; ESP-011 §5.1; HU-061): siempre visible en la columna derecha, con una
 * muestra de cada capa (color, trama y borde, como en el tablero) y de las marcas de las unidades.
 */
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { CAPAS, type CapaId } from "./capas";

const ORDEN: readonly CapaId[] = ["mover", "alcance", "objetivo", "peligro"];

export function LeyendaTablero({ peligro }: { readonly peligro: boolean }) {
  return (
    <section
      className="panel leyenda-tablero"
      data-testid="capa-leyenda"
      aria-label="Leyenda del tablero"
    >
      <h2>Leyenda del tablero</h2>
      <ul>
        {ORDEN.map((id) => {
          const c = CAPAS[id];
          return (
            <li
              key={id}
              data-testid={`capa-${id}`}
              data-alpha={c.alpha}
              data-trama={c.trama}
              data-borde={c.borde}
              data-activa={id === "peligro" ? (peligro ? "true" : "false") : undefined}
            >
              <Ayuda titulo={c.nombre} contenido={<span>{c.texto}</span>} lado="izquierda">
                <span className={`capa-muestra capa-muestra--${id}`} aria-hidden="true" />
              </Ayuda>
              <span>{c.nombre}</span>
            </li>
          );
        })}
        <li data-testid="capa-bandos">
          <span className="capa-base capa-base--ovalo" aria-hidden="true" />
          <span className="capa-base capa-base--rombo" aria-hidden="true" />
          <span>Bando A: óvalo azul · bando B: rombo rojo</span>
        </li>
        <li data-testid="capa-activa">
          <span className="capa-anillo" aria-hidden="true" />
          <span>Unidad activa (flecha y anillo dorados)</span> {/* P-02 */}
        </li>
        <li data-testid="capa-preparacion">
          <Icono id="ui.tiempo.carga" size={16} />
          <span>Prepara un ataque</span>
        </li>
      </ul>
      {peligro && (
        <p className="capa-peligro-detalle" data-testid="leyenda-peligro">
          <span className="ley peligro-ahora" /> peligro ahora{" "}
          <span className="ley peligro-mover" /> peligro tras mover
        </p>
      )}
    </section>
  );
}

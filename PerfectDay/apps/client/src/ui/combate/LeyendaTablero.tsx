/**
 * Leyenda del tablero (DEC-077; ESP-011 §5.1; HU-061): siempre visible en la columna derecha, con una
 * muestra de cada capa (color, trama y borde, como en el tablero) y de las marcas de las unidades.
 */
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { CAPAS, type CapaId } from "./capas";
import type { TerrenoVisto } from "../../game/textosCombate";

const ORDEN: readonly CapaId[] = ["mover", "alcance", "objetivo", "peligro"];

/**
 * Ola 6: A-12, los terrenos del mapa con lo que hacen (el árbol es transitable; texto completo en su ayuda); A-14, los
 * bandos por su color, sin «bando A/B».
 */
export function LeyendaTablero({
  peligro,
  terrenos = [],
  participacion,
}: {
  readonly peligro: boolean;
  readonly terrenos?: readonly TerrenoVisto[];
  /** A-15 (ola 6): regla de qué cuenta como participar (La Senda); sin ella no se lista la marca. */
  readonly participacion?: string;
}) {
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
          <span>Bando azul: óvalo · bando rojo: rombo</span>
        </li>
        <li data-testid="capa-activa">
          <span className="capa-anillo" aria-hidden="true" />
          <span>Unidad activa (flecha y anillo dorados)</span> {/* P-02 */}
        </li>
        <li data-testid="capa-preparacion">
          <Icono id="ui.tiempo.carga" size={16} />
          <span>Prepara un ataque</span>
        </li>
        {participacion && (
          <li data-testid="capa-participa">
            <Ayuda
              titulo="Ha participado"
              contenido={<span>{participacion}</span>}
              lado="izquierda"
            >
              <span className="tl-participa tl-participa--muestra" aria-hidden="true">
                <Icono id="ui.recurso.exp" size={12} />
              </span>
            </Ayuda>
            <span>Ya ha participado: ganará Experiencia</span>
          </li>
        )}
        {terrenos.map((t) => (
          <li
            key={t.id}
            className="capa-terreno"
            data-testid="capa-terreno"
            data-terreno={t.id}
            data-coste={t.coste}
            data-transitable={t.transitable ? "true" : "false"}
          >
            <Ayuda
              titulo={t.nombre}
              contenido={
                <span>
                  {t.efecto} {t.nota}
                </span>
              }
              lado="izquierda"
            >
              <span
                className={`capa-muestra-terreno capa-muestra-terreno--${t.id.replace("terrain.", "")}`}
                aria-hidden="true"
              />
            </Ayuda>
            <span>
              {t.nombre}: {t.transitable ? `transitable, cuesta ${t.coste}` : "no se puede pasar"}
            </span>
          </li>
        ))}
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

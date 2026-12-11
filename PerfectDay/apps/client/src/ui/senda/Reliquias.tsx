/**
 * Inventario de reliquias, pactos y maldiciones (ESP-011 §5.4; BRIEF-C, C2-03 y regla cerrada 16). Tres estantes con
 * todas las de `senda.json` que existen en el modo de la senda (`soloModo`), en tres estados: las que lleva la
 * compañía, las descubiertas (su id está en `cronica.reliquiasVistas`) y las que no, de las que solo se ve la silueta
 * de su clase con un candado. A la derecha, el detalle de la seleccionada. Se abre desde la cabecera en cualquier
 * fase. Los efectos los describe `describirEfectoReliquia`; a qué unidades afecta ahora sale de `attrBreakdown`.
 * DEC-061, DEC-079, DEC-080.
 */
import { useState } from "react";
import { ATTRS } from "@perfectday/content";
import {
  attrBreakdown,
  effectiveConfig,
  type ClaseReliquia,
  type ReliquiaDef,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { modoDe } from "../../game/senda/cronica";
import { CLASE_TEXTO, describirEfectoReliquia } from "../../game/senda/efectos";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import { Retrato } from "../base/Retrato";
import { Pestanas } from "../cartucho";

export const CLASES: readonly ClaseReliquia[] = ["reliquia", "pacto", "maldicion"];

/** Glifo genérico de cada clase (ficha cuadrada, redonda y en rombo; ESP-011 §3.1 y §4). */
export const ICONO_CLASE: Readonly<Record<ClaseReliquia, string>> = {
  reliquia: "ui.senda.reliquia",
  pacto: "ui.senda.pacto",
  maldicion: "ui.senda.maldicion",
};

const ESTANTE_TEXTO: Readonly<Record<ClaseReliquia, string>> = {
  reliquia: "Reliquias",
  pacto: "Pactos",
  maldicion: "Maldiciones",
};

/** Cómo llega cada clase y cómo se quita (ESP-008 §6.6; ESP-011 §5.4). */
const COMO_LLEGA: Readonly<Record<ClaseReliquia, string>> = {
  reliquia:
    "Llega en botines, recompensas de élite y de jefe, mercados y encuentros. No se quita: solo ayuda.",
  pacto:
    "Se ofrece en las recompensas de élite y de jefe y en algunos encuentros. No se puede quitar: se carga con él toda la senda.",
  maldicion:
    "Llega en encuentros y malos encuentros. Se quita pagando en un mercado, al vencer a un jefe o con un encuentro que lo permita.",
};

const COMO_SE_DESCUBRE =
  "Se descubre para siempre en cuanto la ves en cualquier senda: en un botín, un mercado, una recompensa o un encuentro, o al recibirla.";

export type EstadoReliquia = "llevada" | "descubierta" | "oculta";

/** Estado de una reliquia para el inventario: la llevada y la vista están descubiertas para siempre. */
export function estadoReliquia(
  run: RunState,
  vistas: readonly string[],
  id: string,
): EstadoReliquia {
  if (run.reliquias.includes(id)) return "llevada";
  return vistas.includes(id) ? "descubierta" : "oculta";
}

/** Ficha de una reliquia: su glifo dentro de la forma de su clase; sin descubrir, la silueta y un candado. */
export function FichaReliquia({
  def,
  estado,
  size = 32,
}: {
  readonly def: Pick<ReliquiaDef, "clase" | "iconId">;
  readonly estado: EstadoReliquia;
  readonly size?: number;
}) {
  return (
    <span
      className={`senda-ficha-reliquia senda-ficha-reliquia--${def.clase} senda-ficha-reliquia--${estado}`}
    >
      <Icono
        id={estado === "oculta" ? ICONO_CLASE[def.clase] : (def.iconId ?? ICONO_CLASE[def.clase])}
        size={size}
      />
      {estado === "oculta" && (
        <span className="senda-ficha-reliquia-candado">
          <Icono id="ui.accion.candado" size={Math.round(size / 2)} />
        </span>
      )}
    </span>
  );
}

interface InventarioProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  /** Ids descubiertos (`cronica.reliquiasVistas`). */
  readonly vistas: readonly string[];
  readonly onCerrar: () => void;
}

type Filtro = "todas" | "llevo" | "descubiertas" | "sin-descubrir";

const FILTROS: readonly { readonly id: Filtro; readonly texto: string }[] = [
  { id: "todas", texto: "Todas" },
  { id: "llevo", texto: "Llevo" },
  { id: "descubiertas", texto: "Descubiertas" },
  { id: "sin-descubrir", texto: "Sin descubrir" },
];

const pasaFiltro = (f: Filtro, e: EstadoReliquia | "desconocida"): boolean =>
  f === "todas" ||
  (f === "llevo" && (e === "llevada" || e === "desconocida")) ||
  (f === "descubiertas" && e !== "oculta") ||
  (f === "sin-descubrir" && e === "oculta");

/** Casillas del cinturón «Lleva la compañía»: como mínimo estas, aunque lleve menos. */
const CASILLAS_CINTURON = 8;

/**
 * Popup del inventario. EXP-CARTUCHO carril C (mockup cartucho-v2/11-reliquias-b): arriba, lo que lleva la compañía
 * como cinturón de casillas; debajo, el álbum por secciones (reliquias, pactos, maldiciones) con filtros y contador,
 * siluetas con candado para lo no descubierto, y el detalle en una ventana flotante a la derecha que sigue a la
 * casilla por la que se pasa o la pulsada.
 */
export function InventarioReliquias({ ctx, run, vistas, onCerrar }: InventarioProps) {
  const config = effectiveConfig(ctx, run.ascension);
  const modo = modoDe(run);
  const lista = config.reliquias.lista.filter((r) => !r.soloModo || r.soloModo === modo);
  const conocidas = new Set(config.reliquias.lista.map((r) => r.id));
  // Un id que la configuración no conoce (guardado antiguo): se enseña con el glifo genérico y su id.
  const desconocidas = run.reliquias.filter((id) => !conocidas.has(id));
  const [elegida, setElegida] = useState<string | null>(run.reliquias[0] ?? null);
  const [vista, setVista] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const descubiertas = lista.filter((r) => estadoReliquia(run, vistas, r.id) !== "oculta").length;
  const foco = vista ?? elegida;
  const pasar = (id: string) => ({
    onMouseEnter: () => setVista(id),
    onMouseLeave: () => setVista(null),
    onFocus: () => setVista(id),
    onBlur: () => setVista(null),
  });
  const huecos = Math.max(0, CASILLAS_CINTURON - run.reliquias.length);
  return (
    <Popup
      titulo="Reliquias, pactos y maldiciones"
      abierto
      onCerrar={onCerrar}
      ancho={1240}
      testId="senda-inventario"
    >
      <div
        className="senda-inventario cr-inventario"
        data-descubiertas={descubiertas}
        data-total={lista.length}
        data-filtro={filtro}
      >
        <section className="c-ventana cr-cinturon" data-testid="senda-cinturon">
          <h3 className="cr-cinturon-titulo">Lleva la compañía</h3>
          <ul className="cr-casillas">
            {run.reliquias.map((id) => {
              const def = config.reliquias.lista.find((r) => r.id === id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`cr-casilla${elegida === id ? " cr-casilla--elegida" : ""}`}
                    data-testid={`senda-cinturon-${id}`}
                    aria-label={def?.name ?? `Reliquia desconocida: ${id}`}
                    aria-pressed={elegida === id}
                    onClick={() => setElegida(id)}
                    {...pasar(id)}
                  >
                    <FichaReliquia def={def ?? { clase: "reliquia" }} estado="llevada" size={40} />
                  </button>
                </li>
              );
            })}
            {Array.from({ length: huecos }, (_, i) => (
              <li key={`hueco-${i}`} className="cr-casilla cr-casilla--vacia" aria-hidden="true" />
            ))}
          </ul>
        </section>
        <div className="cr-album-y-detalle">
          <section className="c-ventana cr-album">
            <div className="cr-filtros">
              <Pestanas
                pestanas={FILTROS.map((f) => ({ id: f.id, texto: f.texto }))}
                activa={filtro}
                onCambiar={(id) => setFiltro(id as Filtro)}
                etiqueta="Filtrar el álbum"
                className="cr-pestanas"
              />
              <span className="cr-contador" data-testid="senda-inventario-contador">
                {descubiertas} / {lista.length}
                <span className="pd-sr"> descubiertas</span>
              </span>
            </div>
            <div className="senda-inventario-estantes cr-estantes">
              {CLASES.map((clase) => {
                const deClase = lista.filter((r) => r.clase === clase);
                const visibles = deClase.filter((r) =>
                  pasaFiltro(filtro, estadoReliquia(run, vistas, r.id)),
                );
                const extra =
                  clase === "reliquia" && pasaFiltro(filtro, "desconocida") ? desconocidas : [];
                return (
                  <section
                    key={clase}
                    className={`senda-estante senda-estante--${clase} cr-estante`}
                    data-testid={`senda-estante-${clase}`}
                    data-cantidad={deClase.length}
                  >
                    <h3 className="cr-banderola">
                      <span className="cr-banderola-tela" aria-hidden="true">
                        <Icono id={ICONO_CLASE[clase]} size={26} />
                      </span>
                      <span className="cr-banderola-texto">{ESTANTE_TEXTO[clase]}</span>
                    </h3>
                    <ul>
                      {visibles.map((r) => {
                        const estado = estadoReliquia(run, vistas, r.id);
                        const nombre =
                          estado === "oculta" ? `${CLASE_TEXTO[clase]} sin descubrir` : r.name;
                        return (
                          <li key={r.id}>
                            <button
                              type="button"
                              className={`senda-estante-ficha cr-casilla${elegida === r.id ? " senda-estante-ficha--elegida cr-casilla--elegida" : ""}`}
                              data-testid={`senda-inventario-${r.id}`}
                              data-estado={estado}
                              data-clase={clase}
                              aria-label={nombre.charAt(0).toUpperCase() + nombre.slice(1)}
                              aria-pressed={elegida === r.id}
                              onClick={() => setElegida(r.id)}
                              {...pasar(r.id)}
                            >
                              <FichaReliquia def={r} estado={estado} size={36} />
                            </button>
                          </li>
                        );
                      })}
                      {extra.map((id) => (
                        <li key={id}>
                          <button
                            type="button"
                            className={`senda-estante-ficha cr-casilla${elegida === id ? " senda-estante-ficha--elegida cr-casilla--elegida" : ""}`}
                            data-testid={`senda-inventario-${id}`}
                            data-estado="desconocida"
                            aria-label={`Reliquia desconocida: ${id}`}
                            aria-pressed={elegida === id}
                            onClick={() => setElegida(id)}
                            {...pasar(id)}
                          >
                            <FichaReliquia def={{ clase: "reliquia" }} estado="llevada" size={36} />
                          </button>
                        </li>
                      ))}
                      {visibles.length + extra.length === 0 && (
                        <li className="senda-nota cr-vacio">Nada con este filtro.</li>
                      )}
                    </ul>
                  </section>
                );
              })}
            </div>
          </section>
          <div className="c-ventana cr-detalle">
            <DetalleReliquia
              ctx={ctx}
              run={run}
              vistas={vistas}
              id={foco}
              ninguna={descubiertas === 0}
            />
          </div>
        </div>
      </div>
    </Popup>
  );
}

/**
 * Detalle de una reliquia, pacto o maldición (ESP-011 §5.4): ficha grande, clase, efecto, a qué unidades afecta
 * ahora y cómo llega y cómo se quita; de una sin descubrir, solo su clase y cómo se descubre. Sin ninguna
 * descubierta ni elegida, explica cómo se consiguen. Lo usarán también el botín, el mercado y la cabecera (C2-09).
 */
export function DetalleReliquia({
  ctx,
  run,
  vistas,
  id,
  ninguna = false,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly vistas: readonly string[];
  readonly id: string | null;
  readonly ninguna?: boolean;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  if (id === null)
    return (
      <aside className="senda-inventario-detalle" data-testid="senda-reliquia-detalle">
        <p className="senda-nota" data-testid="senda-reliquia-detalle-vacio">
          {ninguna
            ? `Aún no has descubierto ninguna. ${COMO_SE_DESCUBRE} Las reliquias llegan en botines, recompensas, mercados y encuentros; los pactos, en las recompensas de élite y de jefe; las maldiciones, en encuentros y malos encuentros.`
            : "Pulsa una ficha para ver su detalle."}
        </p>
      </aside>
    );
  const def = config.reliquias.lista.find((r) => r.id === id);
  if (!def)
    return (
      <aside
        className="senda-inventario-detalle"
        data-testid="senda-reliquia-detalle"
        data-reliquia={id}
        data-estado="desconocida"
      >
        <FichaReliquia def={{ clase: "reliquia" }} estado="llevada" size={56} />
        <h3>{id}</h3>
        <p className="senda-aviso">
          Esta reliquia viene de una versión anterior y ya no existe: no tiene efecto.
        </p>
      </aside>
    );
  const estado = estadoReliquia(run, vistas, id);
  if (estado === "oculta")
    return (
      <aside
        className="senda-inventario-detalle"
        data-testid="senda-reliquia-detalle"
        data-reliquia={id}
        data-estado="oculta"
      >
        <FichaReliquia def={def} estado="oculta" size={56} />
        <h3>
          {CLASE_TEXTO[def.clase].charAt(0).toUpperCase() + CLASE_TEXTO[def.clase].slice(1)} sin
          descubrir
        </h3>
        <p>{COMO_SE_DESCUBRE}</p>
      </aside>
    );
  // A qué unidades afecta ahora: las que llevan un ajuste con su origen (solo si la compañía la lleva).
  const afectadas =
    estado === "llevada"
      ? run.compania.filter((u) => {
          const d = attrBreakdown(ctx, run, u.key);
          return ATTRS.some((a) => d[a].ajustes.some((x) => x.origen === id));
        })
      : [];
  const deAtributo = def.efectos.some((e) => e.kind === "atributo");
  return (
    <aside
      className="senda-inventario-detalle"
      data-testid="senda-reliquia-detalle"
      data-reliquia={id}
      data-estado={estado}
    >
      <FichaReliquia def={def} estado={estado} size={56} />
      <h3>{def.name}</h3>
      <p className="senda-nota">
        {CLASE_TEXTO[def.clase].charAt(0).toUpperCase() + CLASE_TEXTO[def.clase].slice(1)}
        {estado === "llevada" ? " · la lleva tu compañía" : " · descubierta"}
      </p>
      <p>{def.description}</p>
      <ul data-testid="senda-reliquia-efectos">
        {def.efectos.map((e, i) => (
          <li key={i}>{describirEfectoReliquia(ctx, e)}</li>
        ))}
      </ul>
      {estado === "llevada" && (
        <div data-testid="senda-reliquia-afecta" data-unidades={afectadas.length}>
          <h4>A quién afecta ahora</h4>
          {afectadas.length > 0 ? (
            <ul className="senda-retratos">
              {afectadas.map((u) => {
                const ud = ctx.catalog.units[u.unitId];
                return (
                  <li key={u.key} data-testid={`senda-reliquia-afecta-${u.key}`}>
                    {ud && (
                      <Retrato
                        unit={ud}
                        unitId={u.unitId}
                        bando="compania"
                        size={36}
                        etiqueta={u.nombre}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="senda-nota">
              {deAtributo
                ? "Ahora mismo no cambia los atributos de ninguna unidad."
                : "Afecta a la compañía entera."}
            </p>
          )}
        </div>
      )}
      <h4>Cómo llega y cómo se quita</h4>
      <p data-testid="senda-reliquia-como">{COMO_LLEGA[def.clase]}</p>
    </aside>
  );
}

/**
 * El detalle de una reliquia, pacto o maldición como popup (BRIEF-C, C2-09; ESP-011 §5.4): se abre al pulsarla en el
 * botín, el mercado o la cabecera. La que se ofrece o se lleva ya está descubierta por el hecho de verse, así que se
 * pasa como vista.
 */
export function PopupReliquia({
  ctx,
  run,
  id,
  vistas = [],
  onCerrar,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly id: string;
  readonly vistas?: readonly string[];
  readonly onCerrar: () => void;
}) {
  const def = effectiveConfig(ctx, run.ascension).reliquias.lista.find((r) => r.id === id);
  return (
    <Popup
      titulo={def?.name ?? id}
      abierto
      onCerrar={onCerrar}
      ancho={520}
      testId="senda-reliquia-popup"
    >
      <DetalleReliquia ctx={ctx} run={run} vistas={[...vistas, id]} id={id} />
    </Popup>
  );
}

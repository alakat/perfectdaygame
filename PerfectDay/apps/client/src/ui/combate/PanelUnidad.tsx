/**
 * Panel de unidad (DEC-077; ESP-011 §5.1; HU-062): retrato, nombre, clase y rango, barras de PV y PM,
 * los ocho atributos con icono y ayuda (valor efectivo y diferencia respecto a la base), armas,
 * hechizos y apoyo con daño y coste en UT, y el botón «Ficha completa». Muestra la unidad señalada
 * en el tablero o, si no hay ninguna, la activa. Los valores salen de `unitSheet` y de rules-core.
 * P-08: sin el código de la partida («A1», «B2»): la unidad se reconoce por su nombre y su sprite (DEC-087); el id
 * queda en `data-unidad`. P-09: los estados activos, con su icono y popup, bajo la cabecera (visibles sin desplazar).
 */
import { apoyosRecibidos, explicarApoyo } from "../../game/apoyos"; // DEC-084
import { unitLabel } from "../../game/combatLog"; // P-08
import { estadosDeUnidad } from "../../game/estados"; // P-09
import { EstadosUnidad } from "./EstadosUnidad"; // P-09
import type { Catalog, Side } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import { ICONO_ATRIBUTO } from "../../game/ayuda";
import { fmtNum, unitSheet } from "../../game/unitSheet";
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { Retrato } from "../base/Retrato";
import { armasDe } from "./acciones";

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly unitId: string | null;
  /** La unidad mostrada es la activa (y no una señalada en el tablero). */
  readonly esActiva: boolean;
  readonly ladoArriba: Side;
  /** «Ficha completa»: recibe el id de la unidad de la partida. */
  readonly onFicha: (unitId: string) => void;
}

function Barra({
  icono,
  valor,
  max,
  clase,
  etiqueta,
}: {
  readonly icono: string;
  readonly valor: number;
  readonly max: number;
  readonly clase: string;
  readonly etiqueta: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (valor / max) * 100)) : 0;
  return (
    <div className={`pu-barra pu-barra--${clase}`} data-valor={valor} data-max={max}>
      <Ayuda id={icono}>
        <Icono id={icono} size={18} />
      </Ayuda>
      <span
        className="pu-barra-pista"
        role="meter"
        aria-label={etiqueta}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={valor}
      >
        <span className="pu-barra-relleno" style={{ width: `${pct}%` }} />
      </span>
      <span className="pu-barra-texto">
        {valor}/{max}
      </span>
    </div>
  );
}

export function PanelUnidad({ state, catalog, unitId, esActiva, ladoArriba, onFicha }: Props) {
  const titulo = esActiva ? "Unidad activa" : "Unidad señalada";
  if (!unitId) {
    return (
      <section className="panel panel-unidad" data-estado="ninguna">
        <h2>{titulo}</h2>
        <p>Sin activación en curso</p>
      </section>
    );
  }
  const u = state.units[unitId];
  const s = unitSheet(state, catalog, unitId);
  const fichaBoton = (vivo: boolean) => (
    <button
      type="button"
      className="pu-ficha"
      data-testid="accion-ficha-completa"
      data-unidad={unitId}
      disabled={!vivo}
      title={vivo ? "Abre la ficha completa de la unidad" : "Ha caído: no hay ficha que abrir"}
      onClick={() => vivo && onFicha(unitId)}
    >
      <Icono id="ui.accion.info" size={18} /> Ficha completa
    </button>
  );
  if (s.kind !== "viva" || !u) {
    return (
      <section className="panel panel-unidad" data-unidad={unitId} data-estado="muerta">
        <h2>{titulo}</h2>
        <p className="pu-caida" role="status">
          {s.kind === "muerta" ? s.name : unitId} ha caído.
        </p>
        {fichaBoton(false)}
      </section>
    );
  }
  const def = catalog.units[u.unitId];
  const clase = def ? (catalog.classes[def.classId]?.name ?? def.classId) : "";
  const escala = catalog.rules.damageScale;
  const apoyo = def?.supportId ? catalog.supports[def.supportId] : undefined;
  const recibidos = apoyosRecibidos(state, catalog, u.id);
  const estados = estadosDeUnidad(state, catalog, u.id); // P-09
  return (
    <section
      className={`panel panel-unidad bando-${u.side}`}
      data-unidad={u.id}
      data-estado="viva"
      data-activa={esActiva ? "true" : "false"}
    >
      <h2>{titulo}</h2>
      <div className="pu-cabecera">
        <Retrato
          unit={def ?? { classId: "" }}
          unitId={u.unitId}
          bando={u.side === ladoArriba ? "compania" : "rival"}
          size={64}
          etiqueta={u.name}
        />
        <div className="pu-nombre">
          <strong>{u.name}</strong>
          <span className="pu-clase">
            {clase} ·{" "}
            <Ayuda id="ui.recurso.rango">
              <span className="pu-rango">
                <Icono id="ui.recurso.rango" size={14} /> rango {s.rank}
              </span>
            </Ayuda>
          </span>
        </div>
      </div>
      {/* P-09: estados activos con icono; al pasar el ratón o tocar, qué le pasa, con valor y duración. */}
      {estados.length > 0 && (
        <div className="pu-estados" data-testid="pu-estados">
          <EstadosUnidad unitId={u.id} estados={estados} size={22} lado="derecha" conNombre />
        </div>
      )}
      <Barra
        icono="ui.recurso.pv"
        valor={s.pv}
        max={s.maxPv}
        clase="pv"
        etiqueta="Puntos de vida"
      />
      <Barra
        icono="ui.recurso.pm"
        valor={s.pm}
        max={Math.round(u.attrs.AM * escala)}
        clase="pm"
        etiqueta="Puntos de magia"
      />
      <ul className="pu-atributos" aria-label="Atributos">
        {s.attrs.map((a) => {
          const id = ICONO_ATRIBUTO[a.attr];
          const dif = a.effective - a.base;
          return (
            <li
              key={a.attr}
              className="pu-atributo"
              data-attr={a.attr}
              data-base={a.base}
              data-efectivo={a.effective}
            >
              <Ayuda
                id={id}
                contenido={
                  dif !== 0 ? (
                    <span>
                      Base {fmtNum(a.base)}, efectivo {fmtNum(a.effective)}
                    </span>
                  ) : undefined
                }
              >
                <Icono id={id} size={18} etiqueta={a.attr} />
              </Ayuda>
              <span className="pu-valor">{fmtNum(a.effective)}</span>
              {dif !== 0 && (
                <span className={`pu-dif ${dif > 0 ? "pu-dif--mejora" : "pu-dif--empeora"}`}>
                  {dif > 0 ? "+" : "−"}
                  {fmtNum(Math.abs(dif))}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <ul className="pu-armas" aria-label="Armas, hechizos y apoyo">
        {armasDe(state, catalog, u).map((a) => (
          <li key={a.id} className="pu-arma" data-accion={a.id}>
            <Icono id={a.icono} size={18} />
            <span className="pu-arma-nombre">{a.nombre}</span>
            <span className="pu-arma-detalle">{a.detalle}</span>
            <span className="pu-arma-ut">
              <Icono id="ui.tiempo.ut" size={14} /> {a.ut} UT
            </span>
          </li>
        ))}
        {apoyo && (
          <li className="pu-arma" data-accion={apoyo.id} data-testid="pu-apoyo">
            <Icono id="ui.combate.apoyo" size={18} />
            <span className="pu-arma-nombre">{apoyo.name}</span>
            {/* DEC-084: qué da, a quién y cuándo, no solo el nombre y el modificador. */}
            <Ayuda titulo={apoyo.name} contenido={<span>{explicarApoyo(apoyo).texto}</span>}>
              <span className="pu-arma-detalle" data-testid="pu-apoyo-efecto">
                {s.support} · {explicarApoyo(apoyo).orden}
              </span>
            </Ayuda>
          </li>
        )}
      </ul>
      {/* DEC-084: indicador claro de que la unidad tiene ahora apoyo de aliados. */}
      {recibidos.length > 0 && (
        <p
          className="pu-apoyado"
          data-testid="pu-apoyado"
          data-cantidad={recibidos.length}
          data-proveedores={recibidos.map((r) => r.providerId).join(",")}
        >
          <Icono id="ui.combate.apoyo" size={16} />
          <span>
            <strong>Con apoyo:</strong>{" "}
            {recibidos
              .map(
                (r) =>
                  `${r.nombre} de ${unitLabel(state, r.providerId)} (${r.efecto}, ${r.orden === "ofensivo" ? "al atacar" : "al defender"})`,
              )
              .join(" · ")}
          </span>
        </p>
      )}
      {fichaBoton(true)}
    </section>
  );
}

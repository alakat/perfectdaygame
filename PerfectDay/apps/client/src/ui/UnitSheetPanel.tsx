/**
 * Ficha de unidad (HU-035). En la partida se abre en el popup de «Ficha completa» (DEC-077, U2-02);
 * en el editor de unidades va incrustada (ESP-004 §5). `pinned`: la unidad no es la activa y la ficha
 * ofrece volver a ella.
 */
import { nombreBando } from "../game/textosCombate"; // A-14 (ola 6)
import type { Catalog } from "@perfectday/content";
import type { MatchState } from "@perfectday/rules-core";
import { fmtNum, unitSheet } from "../game/unitSheet";
import { explicarApoyoId } from "../game/apoyos"; // DEC-084
import { SpriteUnidad } from "./cartucho/SpriteUnidad"; // EXP-CARTUCHO (DEC-087)
import { iconoEstado } from "../game/estados"; // P-09
import { Icono } from "./base/Icono"; // P-09

interface Props {
  readonly state: MatchState;
  readonly catalog: Catalog;
  readonly unitId: string | null;
  /** La unidad mostrada es la señalada por el jugador (no la activa por defecto). */
  readonly pinned: boolean;
  readonly onClear: () => void;
}

export function UnitSheetPanel({ state, catalog, unitId, pinned, onClear }: Props) {
  if (!unitId) {
    return (
      <section className="panel ficha" data-testid="ficha">
        <h2>Ficha de unidad</h2>
        <p>Haz clic en una unidad del tablero para ver su ficha.</p>
      </section>
    );
  }
  const s = unitSheet(state, catalog, unitId);
  const header = (
    <h2>
      Ficha de unidad
      {pinned && (
        <button type="button" className="mini" onClick={onClear} data-testid="ficha-cerrar">
          ver la activa
        </button>
      )}
    </h2>
  );
  if (s.kind !== "viva") {
    return (
      <section
        className="panel ficha"
        data-testid="ficha"
        data-unidad={unitId}
        data-estado="muerta"
      >
        {header}
        <p className="ficha-muerta" data-testid="ficha-muerta">
          {s.kind === "muerta" ? s.name : unitId} ha muerto: sin datos en juego.
        </p>
      </section>
    );
  }
  const supId = catalog.units[state.units[s.id]?.unitId ?? ""]?.supportId;
  const apoyo = supId ? explicarApoyoId(catalog, supId) : null;
  return (
    <section className="panel ficha" data-testid="ficha" data-unidad={s.id} data-estado="viva">
      {header}
      {/* EXP-CARTUCHO (DEC-087, mockup 06-ficha): el sprite de cuerpo entero, no un retrato. */}
      <div className="ficha-sprite c-ventana">
        <SpriteUnidad
          unit={catalog.units[state.units[s.id]?.unitId ?? ""] ?? { classId: "" }}
          unitId={state.units[s.id]?.unitId}
          size={136}
          resolucion={40}
          bando={s.side === "A" ? "compania" : "rival"}
          rango={s.rank} // DEC-090
          etiqueta={s.name} // P-08: sin el código de la partida
        />
      </div>
      <p className={`ficha-nombre bando-${s.side}`}>
        {/* A-14 (ola 6): el bando por su color y sin coordenadas. */}
        <strong>{s.name}</strong> · {nombreBando(s.side)} · rango {s.rank}
      </p>
      <p>
        <span data-testid="ficha-pv">
          PV {s.pv}/{s.maxPv}
        </span>{" "}
        · <span data-testid="ficha-dano">daño {s.damage}</span> · PM {s.pm}
      </p>
      {/* P-17: los estados, justo bajo la vida (antes quedaban al final del popup, fuera de la vista). */}
      <h3>Estados</h3>
      {s.states.length === 0 ? (
        <p>Ninguno</p>
      ) : (
        <ul data-testid="ficha-estados">
          {s.states.map((st, i) => (
            <li
              key={i}
              data-testid="ficha-estado"
              data-estado={st.stateId}
              data-restante={st.remainingUt}
            >
              <Icono id={iconoEstado(st.stateId)} size={18} /> {/* P-09 */}
              {st.name}: quedan {st.remainingUt} UT (hasta UT {st.endsAt})
              {st.effect && ` · ${st.effect}`}
            </li>
          ))}
        </ul>
      )}
      <table className="ficha-atributos" data-testid="ficha-atributos">
        <thead>
          <tr>
            <th>Atrib.</th>
            <th>Base</th>
            <th>Efectivo</th>
          </tr>
        </thead>
        <tbody>
          {s.attrs.map((a) => (
            <tr
              key={a.attr}
              data-testid={`ficha-${a.attr}`}
              data-base={a.base}
              data-efectivo={a.effective}
              className={a.effective !== a.base ? "modificado" : undefined}
            >
              <td>{a.attr}</td>
              <td>{fmtNum(a.base)}</td>
              <td>{fmtNum(a.effective)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {s.supportsReceived.length > 0 && (
        <>
          <h3>Apoyos recibidos</h3>
          <ul data-testid="ficha-apoyos">
            {s.supportsReceived.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </>
      )}
      <p>
        <strong>Acciones:</strong> {s.actions.join(", ") || "—"}
      </p>
      <p>
        <strong>Apoyo que da:</strong> {s.support ?? "ninguno"}
      </p>
      {apoyo && (
        <p className="ficha-apoyo-efecto" data-testid="ficha-apoyo-efecto">
          {apoyo.texto}
        </p>
      )}
    </section>
  );
}

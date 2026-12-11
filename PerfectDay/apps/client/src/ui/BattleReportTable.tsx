/** Tabla compacta del informe de batalla en la pantalla de fin de partida (DEC-044). */
import type { Side } from "@perfectday/content";
import type { BattleReport, UnitReport } from "../game/battleReport";

interface Props {
  readonly report: BattleReport;
  readonly controlledSides: readonly Side[];
}

const SIDES: readonly Side[] = ["A", "B"];

function sideTitle(side: Side, controlled: readonly Side[]): string {
  if (controlled.length !== 1) return `Bando ${side}`;
  return controlled.includes(side) ? `Bando ${side} (tú)` : `Bando ${side} (rival)`;
}

function Row({ u, mvp }: { u: UnitReport; mvp: boolean }) {
  return (
    <tr
      data-testid="informe-unidad"
      data-unidad={u.id}
      data-mvp={mvp ? "true" : "false"}
      className={`${mvp ? "mvp" : ""} ${u.alive ? "" : "caida"}`.trim()}
    >
      <th scope="row">
        {u.name /* P-08: sin el código de la partida (el id queda en data-unidad) */}
        {mvp && (
          <span className="insignia-mvp" title="Unidad más valiosa de su bando">
            MVP
          </span>
        )}
        {!u.alive && <span className="insignia-caida"> caída</span>}
      </th>
      <td>{u.dealt}</td>
      <td>{u.taken}</td>
      <td>{u.kills}</td>
      <td>{u.healing}</td>
      <td>{u.misses}</td>
    </tr>
  );
}

export function BattleReportTable({ report, controlledSides }: Props) {
  return (
    <section
      className="informe-batalla"
      data-testid="informe-batalla"
      aria-label="Informe de batalla"
    >
      <h3>Informe de batalla</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Unidad</th>
            <th scope="col" title="Daño infligido en PV">
              Daño
            </th>
            <th scope="col" title="Daño recibido en PV">
              Recibido
            </th>
            <th scope="col">Bajas</th>
            <th scope="col" title="PV curados">
              Curación
            </th>
            <th scope="col" title="Golpes sin daño y hechizos fallados">
              Fallos
            </th>
          </tr>
        </thead>
        {SIDES.map((side) => {
          const units = report.units.filter((u) => u.side === side);
          if (units.length === 0) return null;
          const mvp = units.find((u) => u.id === report.mvp[side]);
          return (
            <tbody key={side} data-bando={side}>
              <tr className="informe-bando">
                <th colSpan={6} scope="rowgroup">
                  {sideTitle(side, controlledSides)} · más valiosa:{" "}
                  <span data-testid={`mvp-${side}`}>{mvp ? mvp.name : "nadie"}</span>
                </th>
              </tr>
              {units.map((u) => (
                <Row key={u.id} u={u} mvp={u.id === report.mvp[side]} />
              ))}
            </tbody>
          );
        })}
      </table>
    </section>
  );
}

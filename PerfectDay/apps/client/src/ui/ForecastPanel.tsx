/**
 * Pronóstico de combate (DEC-048): qué pasará con la acción elegida ANTES de confirmarla.
 * DEC-077: sin acción elegida, el panel enseña su estado vacío en lugar de desaparecer.
 */
import { timelinePhrase, type Forecast, type ForecastTarget } from "../game/forecast";

interface Props {
  readonly forecast: Forecast | null;
  /** Texto cuando hay una acción elegida pero ningún objetivo señalado. */
  readonly hint: string;
  /** Sin acción elegida: estado vacío (no es el aviso de «sin objetivo», que sigue siendo `hint`). */
  readonly inicial?: boolean;
}

/** Estado vacío del pronóstico (ESP-011 §5.1). */
export const PRONOSTICO_INICIAL = "Elige un arma y un objetivo para ver el pronóstico";

const pct = (n: number) => `${Math.round(n * 100)} %`;
const pv = (n: number) => String(Math.round(n));
const rango = (a: number, b: number) => (a === b ? pv(a) : `${pv(a)}–${pv(b)}`);

function muerte(t: ForecastTarget): string {
  if (t.heal) return "";
  if (t.killChance >= 1) return "Muere seguro";
  if (t.killChance >= 0.005) return `Puede morir (${pct(t.killChance)})`;
  if (t.pvAfterMin <= 0) return "Puede morir (menos del 1 %)";
  return "Sobrevive";
}

function resumen(t: ForecastTarget): string {
  const verbo = t.heal ? "cura" : "daño";
  if (t.min === t.max && t.pvAfterMin === t.pvAfterMax)
    return `${t.label}: ${verbo} ${pv(t.expected)} PV, le quedarían ${pv(t.pvAfter)} PV`;
  return `${t.label}: ${verbo} ~${pv(t.expected)} PV (${rango(t.min, t.max)}), le quedarían ~${pv(t.pvAfter)} PV`;
}

export function ForecastPanel({ forecast: f, hint, inicial = false }: Props) {
  if (!f && inicial) {
    return (
      <section className="panel pronostico pronostico--inicial" data-estado="inicial">
        <h2>Pronóstico</h2>
        <p className="pronostico-vacio">{PRONOSTICO_INICIAL}</p>
      </section>
    );
  }
  if (!f) {
    return (
      <section className="panel pronostico" data-testid="pronostico-vacio">
        <h2>Pronóstico</h2>
        <p className="pronostico-vacio">{hint}</p>
      </section>
    );
  }
  const [t, ...otros] = f.targets;
  const c = f.counter;
  const tl = f.timeline;
  return (
    <section
      className="panel pronostico"
      data-testid="pronostico"
      data-tipo={f.kind}
      data-accion={f.actionName}
      data-casilla={`${f.cell[0]},${f.cell[1]}`}
      data-objetivo={t?.unitId ?? ""}
      data-afectados={f.targets.length}
      data-acierto={t ? t.hitChance.toFixed(3) : ""}
      data-critico={t ? t.critChance.toFixed(3) : ""}
      data-esperado={t ? t.expected.toFixed(2) : ""}
      data-min={t ? t.min : ""}
      data-max={t ? t.max : ""}
      data-cura={t?.heal ? "true" : "false"}
      data-pv={t ? t.pv : ""}
      data-pv-despues={t ? t.pvAfter.toFixed(2) : ""}
      data-muerte={t ? t.killChance.toFixed(3) : ""}
      data-contraataque={c && c.chance > 0 ? "true" : "false"}
      data-contra-prob={c ? c.chance.toFixed(3) : "0"}
      data-contra-esperado={c ? c.expected.toFixed(2) : "0"}
      data-fallo-hechizo={f.failChance.toFixed(3)}
      data-preparado={f.preparedUt ?? ""}
      data-ut={tl?.nextUt ?? ""}
      data-puesto={tl?.place ?? ""}
      data-de={tl?.of ?? ""}
      aria-live="polite"
    >
      <h2>
        Pronóstico <small>· {f.actionName}</small>
      </h2>
      {!t && <p className="pronostico-vacio">Ninguna unidad afectada en esa casilla.</p>}
      {t && (
        <table className="pronostico-tabla">
          <tbody>
            <tr>
              <th>Objetivo</th>
              <td data-testid="pronostico-objetivo">
                {t.label} · PV {t.pv}/{t.maxPv}
              </td>
            </tr>
            {f.preparedUt !== null ? (
              <tr>
                <th>Ataque preparado</th>
                <td data-testid="pronostico-preparado">
                  no golpea ahora: se resolverá en UT {f.preparedUt}
                </td>
              </tr>
            ) : (
              <>
                <tr>
                  <th>Acierto</th>
                  <td data-testid="pronostico-acierto">
                    {pct(t.hitChance)}
                    {/* DEC-096: con el crítico condicional no hay probabilidad: el golpe es crítico o no. */}
                    {t.critChance >= 1 ? (
                      <> · crítico</>
                    ) : (
                      t.critChance > 0 && <> · crítico {pct(t.critChance)}</>
                    )}
                    {f.failChance > 0 && <> · el hechizo falla {pct(f.failChance)}</>}
                  </td>
                </tr>
                <tr>
                  {/* DEC-096: sin tiradas el daño es una cifra, no una banda. */}
                  <th>
                    {t.min === t.max
                      ? t.heal
                        ? "Cura"
                        : "Daño"
                      : t.heal
                        ? "Cura esperada"
                        : "Daño esperado"}
                  </th>
                  <td data-testid="pronostico-dano">
                    {t.min === t.max ? (
                      <>{pv(t.expected)} PV</>
                    ) : (
                      <>
                        ~{pv(t.expected)} PV (rango {rango(t.min, t.max)})
                      </>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>Le quedarían</th>
                  <td data-testid="pronostico-pv">
                    {t.pvAfterMin === t.pvAfterMax ? (
                      <>{pv(t.pvAfter)} PV </>
                    ) : (
                      <>
                        ~{pv(t.pvAfter)} PV ({rango(t.pvAfterMin, t.pvAfterMax)}){" "}
                      </>
                    )}
                    <span
                      className={t.pvAfterMin <= 0 ? "pronostico-letal" : undefined}
                      data-testid="pronostico-muerte"
                    >
                      {muerte(t)}
                    </span>
                  </td>
                </tr>
                {t.states.length > 0 && (
                  <tr>
                    <th>Estado</th>
                    <td data-testid="pronostico-estados">
                      {t.states.map((s) => `${s.name} (${pct(s.chance)})`).join(", ")}
                    </td>
                  </tr>
                )}
                <tr>
                  <th>Contraataque</th>
                  <td
                    data-testid="pronostico-contraataque"
                    className={c && c.chance > 0 ? "pronostico-contra" : undefined}
                  >
                    {c && c.chance > 0 ? (
                      <>
                        Sí, con {c.weaponName}
                        {c.chance < 1 && <> ({pct(c.chance)}, si sobrevive)</>}:{" "}
                        {c.min === c.max ? (
                          <>
                            {pv(c.expected)} PV; te quedarían {pv(c.attackerPvAfter)} PV
                          </>
                        ) : (
                          <>
                            ~{pv(c.expected)} PV (rango {rango(c.min, c.max)}); te quedarían ~
                            {pv(c.attackerPvAfter)} PV
                          </>
                        )}
                        {c.attackerKillChance > 0 && (
                          <strong className="pronostico-letal">
                            {" "}
                            · puedes morir ({pct(c.attackerKillChance)})
                          </strong>
                        )}
                      </>
                    ) : (
                      "No contraataca"
                    )}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      )}
      {otros.length > 0 && (
        <p className="pronostico-otros" data-testid="pronostico-otros">
          También afecta a: {otros.map(resumen).join("; ")}
        </p>
      )}
      {tl && (
        <p className="pronostico-linea" data-testid="pronostico-linea">
          Tras esta acción {timelinePhrase(tl)}
          {f.targets.some((x) => !x.heal && x.pvAfterMin <= 0)
            ? "; antes si el objetivo muere."
            : "."}
        </p>
      )}
    </section>
  );
}

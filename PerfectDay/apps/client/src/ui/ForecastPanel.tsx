/**
 * Pronóstico de combate (DEC-048): qué pasará con la acción elegida ANTES de confirmarla.
 * DEC-077: sin acción elegida, el panel enseña su estado vacío en lugar de desaparecer.
 * D-8 (petición de Miki: «sencillo, aunque sea un resumen o verdad a medias»): el bocadillo dice cuánto quita
 * («Quita entre A y B PV (lo normal: C–D)»), cómo deja al objetivo («Lo deja en X–Y PV», «Lo derriba», «Puede
 * derribarlo») y UNA frase corta que lo explica; el contraataque, igual sobre tu unidad. El acierto solo se enseña
 * si es menor que el 100 % (el fallo de un hechizo). El detalle completo del desglose es opcional (`detalle`).
 * Todas las cifras y el desglose son los de `previewStrike` (DEC-095, DEC-079).
 * DEC-096 (reglas v2): sin tiradas el daño es una sola cifra («Quita N PV», «Lo deja en X PV» o «Lo derriba») y, si
 * el golpe es crítico, la frase empieza diciendo por qué. Con las reglas originales siguen las bandas.
 */
import { timelinePhrase, type Forecast } from "../game/forecast";
import {
  detalleDesglose,
  fraseDesglose,
  textoAcierto,
  textoImporte,
  textoResultado,
  tramosBarra,
} from "../game/prevision";
import { Icono } from "./base/Icono";

interface Props {
  readonly forecast: Forecast | null;
  /** Texto cuando hay una acción elegida pero ningún objetivo señalado. */
  readonly hint: string;
  /** Sin acción elegida: estado vacío (no es el aviso de «sin objetivo», que sigue siendo `hint`). */
  readonly inicial?: boolean;
  /** D-8: nombre de cada unidad de la partida (para decir quién apoya en la frase). */
  readonly nombres?: Readonly<Record<string, string>>;
  /** D-6: UT actual de la partida (para decir cuánto falta para el impacto de un ataque preparado). */
  readonly ahora?: number;
  /** D-8: enseña además el desglose completo (popup de ayuda opcional, tecla D). */
  readonly detalle?: boolean;
}

/** Estado vacío del pronóstico (ESP-011 §5.1). */
export const PRONOSTICO_INICIAL = "Elige un arma y un objetivo para ver el pronóstico";

const pct = (n: number) => `${Math.round(n * 100)} %`;
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export function ForecastPanel({
  forecast: f,
  hint,
  inicial = false,
  nombres = {},
  ahora,
  detalle = false,
}: Props) {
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
  // D-8 (DEC-095): la previsión del núcleo, sin mezclar ni recalcular.
  const p = f.prevision;
  const g = p.objetivo;
  const contra = p.contraataque && p.contraataque.probabilidad > 0 ? p.contraataque : null;
  const barra = g ? tramosBarra(g) : null;
  const acierto = textoAcierto(p);
  // La unidad que ataca es la del jugador («tu»); en el contraataque, la suya es la que lo recibe.
  // DEC-096: si el golpe es crítico, la frase empieza por su causa («Crítico: el objetivo está Envenenado»).
  const fd = g ? fraseDesglose(g, "atacante", nombres) : null;
  const frase = fd?.frase ?? "";
  const lineas = detalle && g ? detalleDesglose(g.desglose) : [];
  const ut = p.preparado?.ut ?? null;
  return (
    <section
      className="panel pronostico pronostico--simple"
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
      data-letal={barra?.letal ?? ""}
      data-golpe-min={g ? g.min : ""}
      data-golpe-max={g ? g.max : ""}
      data-normal-min={g ? g.tipico.p10 : ""}
      data-normal-max={g ? g.tipico.p90 : ""}
      data-critico-por={g ? g.criticoPor.join(",") : ""}
      data-detalle={detalle ? "true" : "false"}
      aria-live="polite"
    >
      <h2>
        Pronóstico{" "}
        <small>
          · {f.actionName}
          {t && <> → {t.label}</>}
        </small>
      </h2>
      {!t && <p className="pronostico-vacio">Ninguna unidad afectada en esa casilla.</p>}
      {t && !g && ut === null && <p className="pronostico-vacio">No le hace nada a {t.label}.</p>}
      {ut !== null && (
        <p className="pronostico-preparado" data-testid="pronostico-preparado">
          <Icono id="ui.tiempo.carga" size={14} /> No golpea ahora: impacta en la UT {ut}
          {ahora !== undefined && ut > ahora && <> (dentro de {ut - ahora} UT)</>} si sigue a tu
          alcance.
        </p>
      )}
      {g && (
        <>
          <p className="pronostico-dano" data-testid="pronostico-dano">
            {ut !== null ? `Al impactar: ${minuscula(textoImporte(g))}` : textoImporte(g)}
          </p>
          <p className="pronostico-resultado" data-testid="pronostico-pv">
            <span
              className={barra && barra.letal !== "no" ? "pronostico-letal" : undefined}
              data-testid="pronostico-muerte"
              data-letal={barra?.letal ?? "no"}
            >
              {barra && barra.letal !== "no" && <Icono id="ui.recurso.muerte" size={14} />}{" "}
              {textoResultado(g)}
            </span>
          </p>
          {/* D-8: el acierto solo se enseña si alguna vez es menor que el 100 % (el fallo de un hechizo). */}
          {acierto && (
            <p className="pronostico-acierto" data-testid="pronostico-acierto">
              {acierto}
            </p>
          )}
          {g.estados.length > 0 && (
            <p className="pronostico-estados" data-testid="pronostico-estados">
              <Icono id="ui.recurso.afliccion" size={14} /> Aplica{" "}
              {g.estados
                .map((s) =>
                  s.probabilidad < 0.995 ? `${s.nombre} (${pct(s.probabilidad)})` : s.nombre,
                )
                .join(", ")}
            </p>
          )}
          {frase && (
            <p className="pronostico-frase" data-testid="pronostico-frase">
              {fd?.critico && (
                <strong
                  className="pronostico-critico"
                  data-testid="pronostico-critico"
                  data-causa={g.criticoPor.join(",")}
                >
                  {fd.critico}
                </strong>
              )}
              {fd?.critico && fd.resto ? " · " : ""}
              {fd?.critico ? fd.resto : frase}
            </p>
          )}
          {lineas.length > 0 && (
            <ul className="pronostico-detalle" data-testid="pronostico-detalle">
              {lineas.map((l, i) => (
                <li key={i} className={l.startsWith("·") ? "pronostico-detalle-sub" : undefined}>
                  {l}
                </li>
              ))}
            </ul>
          )}
          {/* D-8: sin contraataque no se dice nada (una línea menos); `data-contraataque` lo sigue indicando. */}
          {contra && (
            <p data-testid="pronostico-contraataque" className="pronostico-contra">
              {contra.probabilidad < 0.995 ? "Si sobrevive, te" : "Te"} responde con{" "}
              {c?.weaponName ?? "su arma"}: {minuscula(textoImporte(contra))}.{" "}
              <span
                className={contra.letal.posible ? "pronostico-letal" : undefined}
                data-testid="pronostico-contra-resultado"
              >
                {textoResultado(contra, true)}
              </span>
            </p>
          )}
        </>
      )}
      {otros.length > 0 && (
        <p className="pronostico-otros" data-testid="pronostico-otros">
          También afecta a:{" "}
          {p.otros
            .map(
              (o) => `${o.nombre} (${minuscula(textoImporte(o))}; ${minuscula(textoResultado(o))})`,
            )
            .join("; ") || otros.map((o) => o.label).join(", ")}
        </p>
      )}
      {tl && (
        <p className="pronostico-linea" data-testid="pronostico-linea">
          Tras esta acción {timelinePhrase(tl)}.
        </p>
      )}
    </section>
  );
}

/**
 * Piezas comunes de las pantallas de La Senda v2: reloj por franjas y tramos (ESP-011 §5.3), sello del modo
 * (§5.10) e icono de la luz. Todo lo que pintan sale del núcleo (`clockParts`); el reloj no tiene horas. DEC-065,
 * DEC-079, DEC-080.
 */
import { clockParts, type Franja, type Luz, type SendaConfig } from "@perfectday/senda";
import { ICONO_FRANJA } from "../../game/ayuda";
import { FRANJA_NOMBRE, FRANJA_TEXTO, formatMomento, ICONO_LUZ } from "../../game/senda/format";
import { Icono } from "../base/Icono";

/** Icono de la luz; decorativo: el texto de la luz va siempre al lado. */
export function IconoLuz({ luz, size = 16 }: { readonly luz: Luz; readonly size?: number }) {
  return <Icono id={ICONO_LUZ[luz]} size={size} className="senda-icono-luz" />;
}

/** Sello del modo de la senda: «Muerte permanente» o «Sin muerte permanente» (BRIEF-C, regla cerrada 5). */
export function SelloModo({
  muertePermanente,
  testId = "sello-modo",
}: {
  readonly muertePermanente: boolean;
  readonly testId?: string;
}) {
  const texto = muertePermanente ? "Muerte permanente" : "Sin muerte permanente";
  return (
    <span
      className={`senda-sello-modo${muertePermanente ? "" : " senda-sello-modo--clasico"}`}
      data-testid={testId}
      data-modo={muertePermanente ? "permanente" : "clasico"}
    >
      <Icono id="ui.recurso.muerte" size={16} />
      {texto}
    </span>
  );
}

type EstadoFranja = "pasada" | "actual" | "futura";
type EstadoTramo = "gastado" | "actual" | "queda";

const ESTADO_FRANJA_TEXTO: Readonly<Record<EstadoFranja, string>> = {
  pasada: "pasada",
  actual: "actual",
  futura: "por llegar",
};
const ESTADO_TRAMO_TEXTO: Readonly<Record<EstadoTramo, string>> = {
  gastado: "gastado",
  actual: "actual",
  queda: "queda",
};

/**
 * Reloj de la senda por franjas y tramos (ESP-011 §5.3; BRIEF-C, reglas cerradas 2 y 3): las cuatro franjas del
 * día con su icono y los tramos de la franja actual, nunca los del día entero. Con `llegada` (un reloj que da el
 * núcleo: `arrivals()[i].reloj` o `restOptions()[i].hasta`) marca dónde se acabaría: el tramo si cae en la franja
 * actual del mismo día; si no, la franja, y escribe «Acabarías en …».
 */
export function RelojTramos({
  config,
  reloj,
  llegada,
  compacto = false,
}: {
  readonly config: SendaConfig;
  readonly reloj: number;
  readonly llegada?: number | undefined;
  readonly compacto?: boolean;
}) {
  const ahora = clockParts(config, reloj);
  const franjas = config.reloj.franjas.map((f) => f.id);
  const idx = franjas.indexOf(ahora.franja);
  const destino = llegada === undefined ? null : clockParts(config, llegada);
  const mismaFranja =
    destino !== null && destino.dia === ahora.dia && destino.franja === ahora.franja;
  const estadoFranja = (i: number): EstadoFranja =>
    i < idx ? "pasada" : i === idx ? "actual" : "futura";
  const estadoTramo = (t: number): EstadoTramo =>
    t < ahora.tramo ? "gastado" : t === ahora.tramo ? "actual" : "queda";
  const etiqueta = `Día ${ahora.dia} · ${FRANJA_TEXTO[ahora.franja]} · tramo ${ahora.tramo} de ${ahora.tramosFranja}`;
  return (
    <div
      className={`senda-reloj-tramos${compacto ? " senda-reloj-tramos--compacto" : ""}`}
      data-testid="reloj-tramos"
      data-reloj={reloj}
      data-dia={ahora.dia}
      data-franja={ahora.franja}
      data-tramo={ahora.tramo}
      data-llegada={llegada ?? ""}
      role="group"
      aria-label={etiqueta}
    >
      <ol className="senda-reloj-franjas">
        {franjas.map((f: Franja, i) => {
          const e = estadoFranja(i);
          const marcada = destino !== null && !mismaFranja && destino.franja === f;
          return (
            <li
              key={f}
              className={`senda-reloj-franja senda-reloj-franja--${e}${marcada ? " senda-reloj-franja--llegada" : ""}`}
              data-testid={`reloj-franja-${f}`}
              data-estado={e}
              data-llegada={marcada ? "true" : undefined}
              style={{ color: `var(--pd-${f})` }}
              aria-label={`${FRANJA_NOMBRE[f]}: ${ESTADO_FRANJA_TEXTO[e]}${marcada ? ", llegada" : ""}`}
            >
              <Icono id={ICONO_FRANJA[f]} size={compacto ? 16 : 20} />
            </li>
          );
        })}
      </ol>
      <ol className="senda-reloj-tramos-lista" style={{ color: `var(--pd-${ahora.franja})` }}>
        {Array.from({ length: ahora.tramosFranja }, (_, i) => i + 1).map((t) => {
          const e = estadoTramo(t);
          const marcado = mismaFranja && destino?.tramo === t;
          return (
            <li
              key={t}
              className={`senda-reloj-tramo senda-reloj-tramo--${e}${marcado ? " senda-reloj-tramo--llegada" : ""}`}
              data-testid={`reloj-tramo-${t}`}
              data-estado={e}
              data-llegada={marcado ? "true" : undefined}
              aria-label={`Tramo ${t}: ${ESTADO_TRAMO_TEXTO[e]}${marcado ? ", llegada" : ""}`}
            />
          );
        })}
      </ol>
      {!compacto && (
        <span className="senda-reloj-etiqueta" data-testid="reloj-etiqueta">
          {formatMomento(config, reloj).replace(
            /tramo (\d+)$/,
            `tramo $1 de ${ahora.tramosFranja}`,
          )}
        </span>
      )}
      {destino !== null && llegada !== undefined && !mismaFranja && (
        <span className="senda-reloj-acabarias" data-testid="reloj-acabarias">
          Acabarías en {formatMomento(config, llegada)}
        </span>
      )}
    </div>
  );
}

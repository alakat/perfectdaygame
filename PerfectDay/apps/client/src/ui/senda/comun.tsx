/**
 * Piezas comunes de las pantallas de La Senda v2: reloj por franjas y tramos (ESP-011 §5.3), sello del modo
 * (§5.10) e icono de la luz. Todo lo que pintan sale del núcleo (`clockParts`); el reloj no tiene horas. DEC-065,
 * DEC-079, DEC-080.
 */
import {
  clockParts,
  rivalCatalog,
  type AjusteAtributo,
  type AvisoRival,
  type Franja,
  type Luz,
  type RivalPendiente,
  type SendaConfig,
  type SendaCtx,
} from "@perfectday/senda";
import { ICONO_FRANJA } from "../../game/ayuda";
import {
  FRANJA_NOMBRE,
  FRANJA_TEXTO,
  formatAjuste,
  formatMomento,
  ICONO_LUZ,
} from "../../game/senda/format";
import { Ayuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";
import { Retrato } from "../base/Retrato";
import "./popups-senda.css";

/**
 * A-06: chip del modificador de una batalla (Emboscada, Barro…) con su nombre y su efecto, tal como los trae la
 * configuración. Va en el detalle de la parada del mapa, en el despliegue y en la cabecera de la batalla; con
 * `compacto` (cabecera de la senda) enseña solo el nombre y deja el efecto en su tooltip y para el lector de pantalla.
 * No pinta nada sin modificador.
 */
export function ChipModificador({
  config,
  id,
  testid,
  prefijo = "Modificador: ",
  compacto = false,
}: {
  readonly config: SendaConfig;
  readonly id: string | null;
  readonly testid: string;
  readonly prefijo?: string;
  readonly compacto?: boolean;
}) {
  if (id === null) return null;
  const m = config.modificadores.find((x) => x.id === id);
  const nombre = m?.name ?? id;
  const efecto = m?.description ?? "";
  const chip = (
    <span
      className={`smod${compacto ? " smod--compacto" : ""}`}
      data-testid={testid}
      data-modificador={id}
    >
      <Icono id="ui.senda.batalla" size={14} />
      <span>
        {prefijo}
        <strong>{nombre}</strong>
      </span>
      {efecto && <span className={compacto ? "pd-sr" : "smod-efecto"}>{efecto}</span>}
    </span>
  );
  return compacto ? (
    <Ayuda titulo={nombre} contenido={efecto} lado="abajo" fijo>
      {chip}
    </Ayuda>
  ) : (
    chip
  );
}

/** A-07: en La Senda, una batalla que no se gana (derrota, empate o atascada) termina la senda (DEC-080). */
export const AVISO_DERROTA =
  "Si pierdes esta batalla, la senda termina aquí. Un empate o una batalla atascada (sin vencedor) también cuentan como derrota.";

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
      title={texto}
      className={`senda-sello-modo${muertePermanente ? "" : " senda-sello-modo--clasico"}`}
      data-testid={testId}
      data-modo={muertePermanente ? "permanente" : "clasico"}
    >
      <Icono id="ui.recurso.muerte" size={16} />
      <span className="senda-sello-texto">{texto}</span>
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

/** Ajustes de atributos (de la luz, reliquias, aflicciones…) de una unidad, con su signo y su causa. */
export function Ajustes({
  lista,
  testid,
  vacio = "sin cambios por la luz",
}: {
  readonly lista: readonly AjusteAtributo[];
  readonly testid: string;
  readonly vacio?: string;
}) {
  if (lista.length === 0)
    return (
      <span className="senda-ajustes" data-testid={testid} data-ajustes="0">
        {vacio}
      </span>
    );
  return (
    <span className="senda-ajustes" data-testid={testid} data-ajustes={lista.length}>
      {lista.map((a, i) => (
        <span
          key={i}
          className={a.delta < 0 ? "senda-ajuste-negativo" : "senda-ajuste-positivo"}
          data-attr={a.attr}
          data-delta={a.delta}
          data-causa={a.causa}
        >
          {formatAjuste(a)}
          {i < lista.length - 1 ? ", " : ""}
        </span>
      ))}
    </span>
  );
}

/** Texto de cada aviso del rival (ESP-012 §4.4, regla 15; ESP-011 §5.6). */
export const AVISO_TEXTO: Readonly<Record<AvisoRival, string>> = {
  sentencia: "Lleva Sentencia",
  fueraDeZona: "Despliega fuera de su zona",
  refuerzos: "Trae refuerzos",
  superioridad: "Te supera en número: más unidades que plazas",
};

/** Icono de cada aviso del rival. */
export const AVISO_ICONO: Readonly<Record<AvisoRival, string>> = {
  sentencia: "ui.combate.hechizo",
  fueraDeZona: "ui.combate.peligro",
  refuerzos: "ui.senda.recluta",
  superioridad: "ui.recurso.compania",
};

/** Nombre del arquetipo de una unidad rival (catálogo base más el de rivales). */
export function nombreRival(ctx: SendaCtx, unitId: string): string {
  return rivalCatalog(ctx).units[unitId]?.name ?? unitId;
}

/** Unidades rivales que llevan Sentencia, con el asalto en que salen (para el aviso). */
export function conSentencia(
  ctx: SendaCtx,
  rival: RivalPendiente,
): readonly { readonly asalto: number; readonly indice: number; readonly nombre: string }[] {
  return rival.asaltos.flatMap((a, i) =>
    a.units.flatMap((u, j) =>
      u.sentencia ? [{ asalto: i + 1, indice: j, nombre: nombreRival(ctx, u.unitId) }] : [],
    ),
  );
}

/**
 * Avisos del rival (`RivalPendiente.avisos`) con su icono y su texto; el de Sentencia dice qué unidad la lleva. No
 * calcula ningún aviso: los da el núcleo.
 */
export function AvisosRival({
  ctx,
  rival,
  testid,
}: {
  readonly ctx: SendaCtx;
  readonly rival: RivalPendiente;
  readonly testid: string;
}) {
  if (rival.avisos.length === 0) return null;
  const sentencia = conSentencia(ctx, rival);
  return (
    <ul className="senda-avisos-rival" data-testid={testid} data-avisos={rival.avisos.join(" ")}>
      {rival.avisos.map((a) => (
        <li key={a} className="senda-aviso" data-testid={`${testid}-${a}`} data-aviso={a}>
          <Icono id={AVISO_ICONO[a]} size={16} /> {AVISO_TEXTO[a]}
          {a === "sentencia" && sentencia.length > 0
            ? `: ${sentencia.map((s) => `${s.nombre} (asalto ${s.asalto})`).join(", ")}`
            : ""}
          {a === "refuerzos" && rival.refuerzosPlazo > 0
            ? `: ${rival.refuerzosPlazo} por el plazo vencido`
            : ""}
        </li>
      ))}
    </ul>
  );
}

/**
 * Asaltos del rival: por cada uno, su nombre, su número de unidades y un retrato por unidad con su arquetipo y
 * rango. Pulsar un retrato abre la ficha de esa unidad rival.
 */
export function AsaltosRival({
  ctx,
  rival,
  testid,
  actual,
  onFicha,
}: {
  readonly ctx: SendaCtx;
  readonly rival: RivalPendiente;
  readonly testid: string;
  /** Asalto en curso (pantalla previa); se resalta. */
  readonly actual?: number;
  readonly onFicha?: (unitId: string, rank: number) => void;
}) {
  const cat = rivalCatalog(ctx);
  return (
    <ol className="senda-asaltos" data-testid={testid} data-asaltos={rival.asaltos.length}>
      {rival.asaltos.map((a, i) => (
        <li
          key={i}
          className={`senda-asalto${actual === i + 1 ? " senda-asalto--actual" : ""}`}
          data-testid={`${testid}-${i + 1}`}
          data-unidades={a.units.length}
          data-despliegue={a.despliegue}
        >
          <span className="senda-asalto-titulo">
            <Icono id="ui.senda.asalto" size={16} /> Asalto {i + 1} · {a.nombre}: {a.units.length}{" "}
            {a.units.length === 1 ? "unidad" : "unidades"}
          </span>
          <ul className="senda-retratos">
            {a.units.map((u, j) => {
              const def = cat.units[u.unitId];
              const nombre = `${def?.name ?? u.unitId}, rango ${u.rank}${u.sentencia ? ", lleva Sentencia" : ""}`;
              const retrato = def ? (
                <Retrato unit={def} unitId={u.unitId} bando="rival" size={40} />
              ) : null;
              return (
                <li
                  key={j}
                  data-testid={`${testid}-${i + 1}-${j}`}
                  data-unidad={u.unitId}
                  data-rango={u.rank}
                  data-sentencia={u.sentencia ? "true" : "false"}
                >
                  {onFicha ? (
                    <button
                      type="button"
                      className="senda-retrato-boton"
                      aria-label={`Ficha de ${nombre}`}
                      onClick={() => onFicha(u.unitId, u.rank)}
                    >
                      {retrato}
                      <span className="senda-retrato-pie">
                        {def?.name ?? u.unitId} R{u.rank}
                      </span>
                    </button>
                  ) : (
                    <span className="senda-retrato-boton" aria-label={nombre}>
                      {retrato}
                      <span className="senda-retrato-pie">
                        {def?.name ?? u.unitId} R{u.rank}
                      </span>
                    </span>
                  )}
                  {u.sentencia && (
                    <span
                      className="senda-insignia"
                      data-testid={`${testid}-${i + 1}-${j}-sentencia`}
                    >
                      Sentencia
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

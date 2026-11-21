/**
 * Botín (con la oferta de reliquias y pacto tras élite y jefe), ascenso y fin de la senda (ESP-008 §8.2, §6.4,
 * §6.6 y §10.1). Las opciones, los atributos ofrecidos y la
 * puntuación salen del núcleo (`pendiente` y `runScore`). DEC-054, DEC-056.
 */
import { useState, type ReactNode } from "react";
import { ATTRS, type Attr } from "@perfectday/content";
import { PM_PER_AM } from "@perfectday/rules-core";
import {
  deadline,
  effectiveConfig,
  legalActions,
  lightAt,
  previewAscension,
  runCatalog,
  unitAffinity,
  unitAttrs,
  unitMaxPv,
  runScore,
  runUnlocks,
  shareText,
  type ClaseReliquia,
  type OpcionPendiente,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { CLASE_TEXTO, describirCoste, iconoOpcion, reliquiaDef } from "../../game/senda/efectos";
import { quePasaria, type QuePasaria } from "../../game/senda/botin";
import { esEnsenanzaDeRival, nombreEnsenanza } from "../../game/senda/ensenanzas";
import {
  ATTR_TEXTO,
  descripcionDesbloqueo,
  formatMomento,
  formatTramos,
  motivoTexto,
} from "../../game/senda/format";
import { ayudaDe, ICONO_ATRIBUTO } from "../../game/ayuda";
import { unidadEnBatalla } from "../../game/senda/ensenanzas";
import { cambiosAscenso } from "../../game/senda/ficha";
import { Icono } from "../base/Icono";
import { Retrato } from "../base/Retrato";
import { SelloModo } from "./comun";
import { PopupReliquia } from "./Reliquias";
import { DetallePacto } from "./Compania";
import { DetalleEnsenanza, ElegirAprendiz } from "./Ensenanzas";
import { nombreDesbloqueo } from "./Cronica";

const CAUSA_EXP: Readonly<Record<string, string>> = {
  batalla: "batalla",
  masValiosa: "más valiosa",
  elite: "élite",
  jefe: "jefe",
};

/**
 * Experiencia de la última batalla (ESP-011 §5.8; BRIEF-C, C2-07): una tarjeta por unidad con su barra (lo que tenía,
 * en dorado, y lo ganado ahora, resaltado) y el desglose por causa; las que no ganan, apagadas con el motivo. La que
 * alcanza el umbral del rango siguiente se enmarca. Todo sale de los eventos `experienciaGanada` y de
 * `batallaResuelta`. `desplegadas` es null si no se sabe (tras recargar): el motivo dice entonces «No participó».
 * DEC-066.
 */
export function ExperienciaGanada({
  ctx,
  run,
  eventos,
  desplegadas,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly eventos: readonly RunEvent[];
  readonly desplegadas: readonly string[] | null;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  const resuelta = eventos.find((e) => e.tipo === "batallaResuelta");
  const participantes = resuelta?.tipo === "batallaResuelta" ? resuelta.participantes : [];
  const ganancias = new Map<string, { causa: string; cantidad: number }[]>();
  for (const e of eventos)
    if (e.tipo === "experienciaGanada")
      ganancias.set(e.unidad, [
        ...(ganancias.get(e.unidad) ?? []),
        { causa: e.causa, cantidad: e.cantidad },
      ]);
  const desanimo = (key: string): string | null => {
    const u = run.compania.find((x) => x.key === key);
    const a = u?.aflicciones
      .map((x) => config.aflicciones.lista.find((d) => d.id === x.id))
      .find((d) => d?.efecto.kind === "sinExperiencia");
    return a?.name ?? null;
  };
  const sinExp = (key: string): string =>
    desplegadas !== null && !desplegadas.includes(key)
      ? "Reserva: no participó"
      : !participantes.includes(key)
        ? desplegadas !== null
          ? "Desplegada: no llegó a combatir"
          : "No participó"
        : (desanimo(key) ?? "No gana Experiencia");
  return (
    <section className="senda-tarjeta" data-testid="senda-tras-experiencia">
      <h3>
        <Icono id="ui.recurso.exp" size={18} /> Experiencia
      </h3>
      <ul className="senda-exp-lista">
        {run.compania.map((u) => {
          const g = ganancias.get(u.key) ?? [];
          const total = g.reduce((n, x) => n + x.cantidad, 0);
          const antes = u.experiencia - total;
          const siguiente = config.experiencia.umbrales[String(u.rank + 1)];
          const tope = Math.max(siguiente ?? u.experiencia, u.experiencia, 1);
          const asciende = siguiente !== undefined && u.experiencia >= siguiente;
          const def = ctx.catalog.units[u.unitId];
          const comun = (
            <>
              {def && (
                <Retrato
                  unit={def}
                  unitId={u.unitId}
                  bando="compania"
                  size={40}
                  etiqueta={u.nombre}
                />
              )}
              <strong>{u.nombre}</strong>
            </>
          );
          return g.length > 0 ? (
            <li
              key={u.key}
              className={`senda-exp${asciende ? " senda-exp--asciende" : ""}`}
              data-testid={`senda-tras-exp-${u.key}`}
              data-total={total}
              data-antes={antes}
              data-despues={u.experiencia}
              data-siguiente={siguiente ?? ""}
            >
              {comun}
              <span>
                +{total} de Experiencia (
                {g.map((x) => `+${x.cantidad} ${CAUSA_EXP[x.causa] ?? x.causa}`).join(" · ")})
              </span>
              <span
                className="senda-exp-barra"
                role="meter"
                aria-label={`Experiencia de ${u.nombre}`}
                aria-valuemin={0}
                aria-valuemax={tope}
                aria-valuenow={u.experiencia}
              >
                <span
                  className="senda-exp-tenia"
                  style={{ width: `${Math.round((Math.max(0, antes) / tope) * 100)}%` }}
                />
                <span
                  className="senda-exp-ganada"
                  style={{
                    width: `${Math.round((Math.min(total, tope - Math.max(0, antes)) / tope) * 100)}%`,
                  }}
                />
              </span>
              <span className="senda-nota">
                {u.experiencia}
                {siguiente !== undefined ? ` de ${siguiente} para el rango ${u.rank + 1}` : ""}
              </span>
              {asciende && (
                <span className="senda-aviso" data-testid={`senda-tras-asciende-${u.key}`}>
                  <Icono id="ui.recurso.rango" size={16} /> Alcanza el rango {u.rank + 1}: elegirás
                  su ascenso al continuar.
                </span>
              )}
            </li>
          ) : (
            <li
              key={u.key}
              className="senda-exp senda-apagada"
              data-testid={`senda-tras-sin-exp-${u.key}`}
              data-motivo={sinExp(u.key)}
            >
              {comun}
              <span>{sinExp(u.key)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** «Qué pasaría» al elegir una opción (ESP-011 §5.8): provisiones, plazas, reliquias y cada unidad que cambia. */
export function QuePasariaVista({
  ctx,
  run,
  qp,
  testid,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly qp: QuePasaria;
  readonly testid: string;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  if (!qp.ok)
    return (
      <p className="senda-aviso" data-testid={testid} data-ok="false">
        {motivoTexto(qp.code)}
      </p>
    );
  const nombreReliquia = (id: string) => reliquiaDef(config, id)?.name ?? id;
  const lineas: { k: string; testid: string; contenido: ReactNode }[] = [];
  if (qp.provisiones.antes !== qp.provisiones.despues)
    lineas.push({
      k: "prov",
      testid: `${testid}-provisiones`,
      contenido: (
        <>
          <Icono id="ui.recurso.prov" size={16} /> Provisiones: {qp.provisiones.antes} →{" "}
          {qp.provisiones.despues}
        </>
      ),
    });
  if (qp.plazas.antes !== qp.plazas.despues)
    lineas.push({
      k: "plazas",
      testid: `${testid}-plazas`,
      contenido: (
        <>
          <Icono id="ui.recurso.plaza" size={16} /> Plazas: {qp.plazas.antes} → {qp.plazas.despues}
        </>
      ),
    });
  if (qp.tramos > 0)
    lineas.push({
      k: "tramos",
      testid: `${testid}-tramos`,
      contenido: (
        <>
          <Icono id="ui.tiempo.tramo" size={16} /> Gasta {formatTramos(qp.tramos)}
        </>
      ),
    });
  for (const id of qp.reliquiasGanadas)
    lineas.push({
      k: `r+${id}`,
      testid: `${testid}-reliquia-${id}`,
      contenido: <>La compañía gana {nombreReliquia(id)}</>,
    });
  for (const id of qp.reliquiasPerdidas)
    lineas.push({
      k: `r-${id}`,
      testid: `${testid}-reliquia-${id}`,
      contenido: <>La compañía pierde {nombreReliquia(id)}</>,
    });
  for (const u of qp.unidades) {
    const partes: string[] = [];
    if (u.entra) partes.push("se une a la compañía");
    if (u.sale) partes.push("deja la compañía");
    if (!u.entra && !u.sale) {
      if (u.pvAntes !== u.pvDespues || u.pvMaxAntes !== u.pvMaxDespues)
        partes.push(`PV ${u.pvAntes}/${u.pvMaxAntes} → ${u.pvDespues}/${u.pvMaxDespues}`);
      if (u.expAntes !== u.expDespues) partes.push(`Experiencia ${u.expAntes} → ${u.expDespues}`);
      for (const id of u.aprende) partes.push(`aprende ${nombreEnsenanza(ctx, config, id)}`);
    }
    lineas.push({
      k: `u${u.key}`,
      testid: `${testid}-unidad-${u.key}`,
      contenido: (
        <>
          <strong>{u.nombre}</strong>: {partes.join(" · ")}
        </>
      ),
    });
  }
  return (
    <div className="senda-que-pasaria" data-testid={testid} data-ok="true">
      <h4>Qué pasaría</h4>
      {lineas.length > 0 ? (
        <ul>
          {lineas.map((l) => (
            <li key={l.k} data-testid={l.testid}>
              {l.contenido}
            </li>
          ))}
        </ul>
      ) : (
        <p className="senda-nota" data-testid={`${testid}-nada`}>
          No cambia nada de la compañía ahora mismo.
        </p>
      )}
    </div>
  );
}

interface BotinProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (opcionId: string, unidad?: string) => void;
}

/**
 * Botín (ESP-011 §5.8; BRIEF-C, C2-07): tres cartas grandes con icono. Pasar por una carta o elegirla enseña «qué
 * pasaría» (la opción aplicada a una copia con `applyAction`, sin guardarla); pulsar elige; si pide unidad, se elige
 * entre las que da `legalActions`. «Continuar» solo aparece con una carta (y su unidad) elegida. DEC-079.
 */
export function Botin({ ctx, run, onElegir }: BotinProps) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [unidad, setUnidad] = useState<string | null>(null);
  const [vista, setVista] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<string | null>(null);
  const p = run.pendiente;
  if (p?.fase !== "botin") return null;
  const reliquiaDe = (o: OpcionPendiente): string | null => {
    const e = o.efectos.find((x) => x.kind === "reliquia" || x.kind === "pacto");
    return e?.kind === "reliquia" || e?.kind === "pacto" ? e.id : null;
  };
  const claseDe = (o: OpcionPendiente): ClaseReliquia | null => {
    const e = o.efectos.find((x) => x.kind === "reliquia" || x.kind === "pacto");
    return e?.kind === "pacto" ? "pacto" : e?.kind === "reliquia" ? "reliquia" : null;
  };
  // Unidades válidas para una opción que la pide: las que enumera legalActions (p. ej., sin Desánimo).
  const legales = legalActions(ctx, run);
  const validas = (id: string) =>
    run.compania.filter((u) =>
      legales.some((a) => a.type === "elegirBotin" && a.opcionId === id && a.unidad === u.key),
    );
  const config = effectiveConfig(ctx, run.ascension);
  const ensenanzaDe = (o: OpcionPendiente) => {
    const e = o.efectos.find((x) => x.kind === "ensenanza");
    return e?.kind === "ensenanza" && e.id !== "azar" && e.tipo !== "azar"
      ? { tipo: e.tipo, id: e.id }
      : null;
  };
  const conReliquias = p.opciones.some((o) => claseDe(o) !== null);
  const conPacto = p.opciones.some((o) => claseDe(o) === "pacto");
  const opcion = p.opciones.find((o) => o.id === elegida);
  const lista = opcion !== undefined && (!opcion.pideUnidad || unidad !== null);
  // Qué pasaría: la carta por la que se pasa o, si no, la elegida. Con unidad pedida y sin elegir, la primera válida.
  const foco = p.opciones.find((o) => o.id === (vista ?? elegida));
  const unidadFoco =
    foco && foco.pideUnidad
      ? foco.id === elegida && unidad !== null
        ? unidad
        : (validas(foco.id)[0]?.key ?? null)
      : null;
  const qp =
    foco && foco.disponible && (!foco.pideUnidad || unidadFoco !== null)
      ? quePasaria(
          ctx,
          run,
          unidadFoco !== null
            ? { type: "elegirBotin", opcionId: foco.id, unidad: unidadFoco }
            : { type: "elegirBotin", opcionId: foco.id },
        )
      : null;
  const elegir = (id: string) => {
    setElegida(id);
    setUnidad(null);
  };
  return (
    <section
      className="senda-botin"
      data-testid="senda-botin"
      data-origen={p.origen}
      data-elegida={elegida ?? ""}
    >
      <h2>{conReliquias ? `Botín de ${p.origen === "jefe" ? "jefe" : "élite"}` : "Botín"}</h2>
      <p>
        {conPacto
          ? "Elige una reliquia o acepta el pacto: una ventaja mayor con una contrapartida."
          : "Elige una de las cartas."}
      </p>
      <ul className="senda-cartas">
        {p.opciones.map((o, i) => {
          const clase = claseDe(o);
          const ens = ensenanzaDe(o);
          const def = ctx.config.botin.tabla.find((t) => t.id === o.id);
          // Trofeo y enseñanza de rival (BRIEF-C, C3-05): «Lo llevaba: …» sale de `descripcion` y va en su detalle.
          const trofeo = o.id === "trofeo";
          const deRival = ens !== null && esEnsenanzaDeRival(config, ens.id);
          const descripcion = deRival ? "" : o.descripcion || def?.description || "";
          const sinUnidades = o.disponible && o.pideUnidad && validas(o.id).length === 0;
          return (
            <li
              key={o.id}
              className={`senda-carta${clase === "pacto" ? " senda-tarjeta-pacto" : ""}${elegida === o.id ? " senda-carta--elegida" : ""}`}
              data-testid={`senda-botin-ficha-${i}`}
              data-opcion={o.id}
              data-clase={clase ?? ""}
              data-trofeo={trofeo ? "true" : "false"}
              onMouseEnter={() => setVista(o.id)}
              onMouseLeave={() => setVista(null)}
            >
              <span className="senda-carta-icono" aria-hidden="true">
                <Icono id={iconoOpcion(config, o)} size={48} />
              </span>
              <h3>
                {clase && <span className="senda-clase">{CLASE_TEXTO[clase]}: </span>}
                {trofeo && (
                  <span className="senda-clase" data-testid={`senda-botin-trofeo-${i}`}>
                    Trofeo:{" "}
                  </span>
                )}
                {trofeo && ens ? nombreEnsenanza(ctx, config, ens.id) : o.texto}
              </h3>
              {clase === "pacto" ? (
                <>
                  {descripcion && <p>{descripcion}</p>}
                  <DetallePacto ctx={ctx} id={o.id} />
                </>
              ) : (
                descripcion && <p>{descripcion}</p>
              )}
              {ens && (
                <DetalleEnsenanza
                  ctx={ctx}
                  config={config}
                  tipo={ens.tipo}
                  id={ens.id}
                  testid={`senda-botin-ensenanza-${i}`}
                  {...(deRival && o.descripcion ? { llevaba: o.descripcion } : {})}
                />
              )}
              <p className="senda-nota">Coste: {describirCoste(o)}</p>
              {reliquiaDe(o) !== null && (
                <button
                  type="button"
                  className="senda-enlace"
                  data-testid={`senda-botin-detalle-${i}`}
                  onClick={() => setDetalle(reliquiaDe(o))}
                >
                  Ver detalle
                </button>
              )}
              <button
                type="button"
                data-testid={`senda-botin-${i}`}
                data-opcion={o.id}
                aria-pressed={elegida === o.id}
                disabled={!o.disponible || sinUnidades}
                onClick={() => elegir(o.id)}
                onFocus={() => setVista(o.id)}
                onBlur={() => setVista(null)}
              >
                {elegida === o.id ? "Elegida" : clase === "pacto" ? "Aceptar el pacto" : "Elegir"}
              </button>
              {!o.disponible && (
                <p
                  className="senda-nota"
                  data-testid={`senda-botin-motivo-${i}`}
                  data-motivo={o.motivo ?? ""}
                >
                  {o.motivo === "ACCIONES_MAXIMAS"
                    ? `Ninguna unidad tiene un hueco de acción libre (máximo ${config.ensenanzas.accionesMax}): nadie puede aprenderla.`
                    : motivoTexto(o.motivo)}
                </p>
              )}
              {sinUnidades && (
                <p className="senda-nota" data-testid={`senda-botin-sin-unidades-${i}`}>
                  {o.efectos.some((e) => e.kind === "experiencia")
                    ? "Ninguna unidad que participó en la batalla puede recibirla: solo la gana quien participa."
                    : ens && ens.tipo !== "apoyo"
                      ? `Ninguna unidad tiene un hueco de acción libre (máximo ${config.ensenanzas.accionesMax}): nadie puede aprenderla.`
                      : "Ninguna unidad puede recibirla."}
                </p>
              )}
              {elegida === o.id && o.pideUnidad && ens && (
                <ElegirAprendiz
                  ctx={ctx}
                  run={run}
                  config={config}
                  tipo={ens.tipo}
                  validas={validas(o.id).map((u) => u.key)}
                  testid="senda-botin-unidad"
                  elegida={unidad}
                  onElegir={setUnidad}
                />
              )}
              {elegida === o.id && o.pideUnidad && !ens && (
                <div className="botones" data-testid={`senda-botin-unidades-${i}`}>
                  {validas(o.id).map((u) => (
                    <button
                      key={u.key}
                      type="button"
                      data-testid={`senda-botin-unidad-${u.key}`}
                      aria-pressed={unidad === u.key}
                      onClick={() => setUnidad(u.key)}
                    >
                      {u.nombre}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {detalle && (
        <PopupReliquia ctx={ctx} run={run} id={detalle} onCerrar={() => setDetalle(null)} />
      )}
      {qp ? (
        <QuePasariaVista ctx={ctx} run={run} qp={qp} testid="senda-botin-que-pasaria" />
      ) : (
        <p className="senda-nota" data-testid="senda-botin-que-pasaria-vacio">
          Pasa por una carta o elígela para ver qué pasaría.
        </p>
      )}
      {lista ? (
        <button
          type="button"
          className="senda-principal"
          data-testid="senda-botin-continuar"
          onClick={() =>
            opcion && onElegir(opcion.id, opcion.pideUnidad && unidad ? unidad : undefined)
          }
        >
          Continuar
        </button>
      ) : (
        <p className="senda-nota" data-testid="senda-botin-sin-eleccion">
          {opcion?.pideUnidad
            ? "Elige la unidad que la recibe para continuar."
            : "Elige una carta para continuar."}
        </p>
      )}
    </section>
  );
}

interface AscensoProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (unidad: string, attr: Attr) => void;
}

/**
 * Ascenso con previsualización (ESP-011 §5.7; BRIEF-C, C2-06 y regla cerrada 17), en tres columnas: la unidad
 * entera, las opciones de `pendiente.opciones` y «qué cambia» con `previewAscension` (atributos, PV y PM) y, para
 * armas y hechizos, daño y acierto de antes y de después contra `previewAscension(...).rivalTipo`. Pasar o enfocar
 * una opción la previsualiza; pulsarla la selecciona; nada se aplica sin «Confirmar». DEC-079.
 */
export function Ascenso({ ctx, run, onElegir }: AscensoProps) {
  const p = run.pendiente;
  const [elegida, setElegida] = useState<Attr | null>(null);
  const [vista, setVista] = useState<Attr | null>(null);
  if (p?.fase !== "ascenso") return null;
  const u = run.compania.find((x) => x.key === p.unidad);
  if (!u) return null;
  const config = effectiveConfig(ctx, run.ascension);
  const def = ctx.catalog.units[u.unitId];
  const cat = runCatalog(ctx, run, lightAt(config, run.reloj));
  const battleId = unidadEnBatalla(cat, u);
  const previas = new Map(
    p.opciones.map((a) => [a, previewAscension(ctx, run, u.key, a)] as const),
  );
  const unica = p.opciones.length === 1 ? p.opciones[0] : undefined;
  const foco = vista ?? elegida ?? unica ?? null;
  const prev = foco ? previas.get(foco) : undefined;
  const ok = prev?.ok ? prev : null;
  const attrsAhora = unitAttrs(ctx, run, u.key);
  const cambios = ok
    ? cambiosAscenso(
        cat,
        battleId,
        ok.attrsAntes,
        ok.attrsDespues,
        { antes: ok.pvMaxAntes, despues: ok.pvMaxDespues },
        ok.rivalTipo,
      )
    : [];
  const cambian = cambios.filter((c) => c.cambia);
  const iguales = cambios.filter((c) => !c.cambia);
  const ningunaAccion = ok !== null && !cambian.some((c) => c.accion);
  const confirmable = elegida ?? unica ?? null;
  const afinidad = unitAffinity(ctx, u.unitId);
  const acciones = [...new Set(cat.units[battleId]?.actions ?? [])];
  return (
    <main
      className="senda-ascenso"
      data-testid="senda-ascenso"
      data-unidad={u.key}
      data-punto={p.punto}
      data-puntos={p.puntos}
      data-elegida={elegida ?? ""}
    >
      <h2>
        {u.nombre} asciende a rango {p.rangoNuevo}
      </h2>
      <div className="senda-ascenso-columnas">
        <section className="senda-tarjeta" data-testid="senda-ascenso-unidad">
          {def && (
            <Retrato unit={def} unitId={u.unitId} bando="compania" size={88} etiqueta={def.name} />
          )}
          <h3>
            {u.nombre} <span className="senda-nota">· {def?.name ?? u.unitId}</span>
          </h3>
          <p data-testid="senda-ascenso-rango">
            <Icono id="ui.recurso.rango" size={16} /> Rango {u.rank} → {p.rangoNuevo}
          </p>
          <p>
            Afinidad de luz: {afinidad.afinidad}
            {afinidad.attr ? ` (${afinidad.attr})` : ""}
          </p>
          <p>
            <Icono id="ui.recurso.pv" size={16} /> PV {u.pv}/
            {ok ? ok.pvMaxAntes : unitMaxPv(ctx, run, u.key)}
            {ok && ok.pvMaxDespues !== ok.pvMaxAntes && (
              <strong className="senda-mejora"> → {ok.pvMaxDespues}</strong>
            )}{" "}
            · <Icono id="ui.recurso.pm" size={16} /> PM {Math.round(attrsAhora.AM * PM_PER_AM)}
          </p>
          <ul className="senda-ascenso-attrs">
            {ATTRS.map((a) => {
              const antes = ok ? ok.attrsAntes[a] : attrsAhora[a];
              const despues = ok ? ok.attrsDespues[a] : attrsAhora[a];
              return (
                <li
                  key={a}
                  className={foco === a ? "senda-ascenso-attr--foco" : undefined}
                  data-testid={`senda-ascenso-attr-${a}`}
                  data-valor={antes}
                  data-nuevo={despues}
                >
                  <Icono id={ICONO_ATRIBUTO[a]} size={16} /> {ATTR_TEXTO[a]}: {antes}
                  {despues !== antes && <strong className="senda-mejora"> → {despues}</strong>}
                </li>
              );
            })}
          </ul>
          <p className="senda-nota">
            {acciones.map((id) => cat.weapons[id]?.name ?? cat.spells[id]?.name ?? id).join(", ") ||
              "Sin acciones"}
            {def?.supportId ? ` · apoyo ${cat.supports[def.supportId]?.name ?? def.supportId}` : ""}
          </p>
          {(u.aflicciones.length > 0 || u.cicatrices.length > 0) && (
            <p className="senda-nota">
              Lleva encima:{" "}
              {[
                ...u.aflicciones.map(
                  (x) => config.aflicciones.lista.find((d) => d.id === x.id)?.name ?? x.id,
                ),
                ...u.cicatrices.map(
                  (c) => config.caidas.cicatrices.find((d) => d.id === c.id)?.name ?? c.id,
                ),
              ].join(", ")}
            </p>
          )}
        </section>
        <section className="senda-tarjeta" data-testid="senda-ascenso-eleccion">
          <h3>
            Punto {p.punto} de {p.puntos}
          </h3>
          {unica && (
            <p className="senda-nota" data-testid="senda-ascenso-unica">
              Solo puede subir {ATTR_TEXTO[unica]}: el resto de atributos que reparte su clase ya no
              puede subir más.
            </p>
          )}
          <div className="senda-ascenso-opciones">
            {p.opciones.map((a) => {
              const r = previas.get(a);
              const antes = r?.ok ? r.antes.attrs[a] : u.attrs[a];
              const despues = r?.ok ? r.despues.attrs[a] : u.attrs[a] + 1;
              return (
                <button
                  key={a}
                  type="button"
                  className={`senda-ascenso-opcion${elegida === a ? " senda-ascenso-opcion--elegida" : ""}`}
                  data-testid={`senda-ascenso-${a}`}
                  data-valor={antes}
                  data-nuevo={despues}
                  aria-pressed={elegida === a}
                  onClick={() => setElegida(a)}
                  onMouseEnter={() => setVista(a)}
                  onMouseLeave={() => setVista(null)}
                  onFocus={() => setVista(a)}
                  onBlur={() => setVista(null)}
                >
                  <Icono id={ICONO_ATRIBUTO[a]} size={28} />
                  <strong>
                    {ATTR_TEXTO[a]}: {antes} → {despues}
                  </strong>
                  <span className="senda-nota">{ayudaDe(ICONO_ATRIBUTO[a]).texto}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="senda-principal"
            data-testid="senda-ascenso-confirmar"
            disabled={confirmable === null}
            onClick={() => confirmable && onElegir(u.key, confirmable)}
          >
            {confirmable ? `Confirmar: +1 ${ATTR_TEXTO[confirmable]}` : "Elige un atributo"}
          </button>
        </section>
        <section
          className="senda-tarjeta"
          data-testid="senda-ascenso-cambios"
          data-attr={foco ?? ""}
        >
          <h3>Qué cambia</h3>
          {!ok ? (
            <p className="senda-nota">
              Pasa por una opción para ver qué cambia antes de confirmarla.
            </p>
          ) : (
            <>
              <p className="senda-nota" data-testid="senda-ascenso-rival-tipo">
                Daño y acierto contra un {ok.rivalTipo.unit.name} de rango {ok.rivalTipo.rank}.
              </p>
              <ul className="senda-ascenso-lista">
                {cambian.map((c) => (
                  <li
                    key={c.id}
                    data-testid={`senda-ascenso-cambio-${c.id}`}
                    data-antes={c.antes}
                    data-despues={c.despues}
                  >
                    {c.texto}: {c.antes} → <strong className="senda-mejora">{c.despues}</strong>
                  </li>
                ))}
              </ul>
              {ningunaAccion && (
                <p className="senda-aviso" data-testid="senda-ascenso-sin-cambios">
                  No cambia ninguna de sus acciones.
                </p>
              )}
              <h4>Lo que no cambia</h4>
              <ul className="senda-ascenso-lista senda-nota" data-testid="senda-ascenso-iguales">
                {iguales.map((c) => (
                  <li key={c.id} data-testid={`senda-ascenso-igual-${c.id}`}>
                    {c.texto}: {c.antes}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

const RESULTADO_TEXTO = {
  victoria: "Victoria: has vencido al jefe",
  derrota: "Derrota",
  abandono: "Senda abandonada",
  en_curso: "En curso",
} as const;

const CONCEPTO_TEXTO: Readonly<Record<string, string>> = {
  batalla: "Batallas ganadas",
  elite: "Élites vencidas",
  jefe: "Jefes vencidos",
  diaPerfecto: "Días perfectos",
  tramoDeMargen: "Tramos de margen antes del plazo",
  plazaSinComprar: "Plazas sin comprar",
  unidadViva: "Unidades vivas",
  cicatriz: "Cicatrices",
  maldicion: "Maldiciones",
  muerte: "Muertes",
};

interface FinProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  /** Lo que dejó la senda en la crónica (desbloqueos nuevos y si se guardó); null si no se anotó. */
  readonly cierre: { readonly nuevos: readonly string[]; readonly guardada: boolean } | null;
  readonly onOtra: () => void;
  readonly onSalir: () => void;
}

/** Texto para compartir (`shareText` del núcleo) con botón de copiar; sin portapapeles, se copia a mano. */
function Compartir({ texto }: { texto: string }) {
  const [copia, setCopia] = useState<"no" | "copiado" | "error">("no");
  const copiar = () => {
    try {
      void navigator.clipboard
        .writeText(texto)
        .then(() => setCopia("copiado"))
        .catch(() => setCopia("error"));
    } catch {
      setCopia("error");
    }
  };
  return (
    <section className="senda-tarjeta senda-compartir" data-testid="senda-compartir">
      <h3>Compartir</h3>
      <textarea
        readOnly
        rows={3}
        value={texto}
        aria-label="Texto para compartir"
        data-testid="senda-compartir-texto"
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" data-testid="senda-compartir-copiar" onClick={copiar}>
        Copiar
      </button>
      {copia === "copiado" && (
        <p role="status" data-testid="senda-compartir-copiado">
          Copiado al portapapeles.
        </p>
      )}
      {copia === "error" && (
        <p role="alert" className="senda-aviso" data-testid="senda-compartir-error">
          No se pudo copiar: selecciona el texto de arriba y cópialo a mano.
        </p>
      )}
    </section>
  );
}

export function FinSenda({ ctx, run, cierre, onOtra, onSalir }: FinProps) {
  const score = runScore(ctx, run);
  const config = effectiveConfig(ctx, run.ascension);
  const margen = deadline(ctx, run) - run.reloj;
  const desbloqueos = runUnlocks(ctx, run);
  const muertes = run.cronica.flatMap((e) => (e.tipo === "unidadMuerta" ? [e] : []));
  return (
    <main className="senda-fin" data-testid="senda-fin" data-resultado={run.resultado}>
      <h2 data-testid="senda-fin-resultado">{RESULTADO_TEXTO[run.resultado]}</h2>
      <p>
        <SelloModo muertePermanente={run.muertePermanente} />
      </p>
      <p data-testid="senda-fin-reloj" data-reloj={run.reloj}>
        Terminó el {formatMomento(config, run.reloj).toLowerCase()} ·{" "}
        {margen >= 0
          ? `${formatTramos(margen)} antes del plazo`
          : `${formatTramos(-margen)} después del plazo`}{" "}
        · tramos de margen que puntúan: {score.tramosDeMargen}
      </p>
      <table className="senda-puntos" data-testid="senda-puntuacion">
        <thead>
          <tr>
            <th scope="col">Concepto</th>
            <th scope="col">Cantidad</th>
            <th scope="col">Puntos</th>
          </tr>
        </thead>
        <tbody>
          {score.lineas.map((l) => (
            <tr
              key={l.concepto}
              data-testid={`senda-puntos-${l.concepto}`}
              data-cantidad={l.cantidad}
              data-puntos={l.puntos}
            >
              <th scope="row">{CONCEPTO_TEXTO[l.concepto] ?? l.concepto}</th>
              <td>{l.cantidad}</td>
              <td>{l.puntos}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {score.multiplicador !== 1 && (
            <tr data-testid="senda-puntos-multiplicador" data-multiplicador={score.multiplicador}>
              <th scope="row">Multiplicador del modo</th>
              <td />
              <td>× {String(score.multiplicador).replace(".", ",")}</td>
            </tr>
          )}
          <tr>
            <th scope="row">Total</th>
            <td />
            <td data-testid="senda-puntos-total" data-total={score.total}>
              {score.total}
            </td>
          </tr>
        </tfoot>
      </table>
      <p
        data-testid="senda-fin-dias"
        data-perfectos={score.diasPerfectos}
        data-cerrados={run.diasCerrados}
      >
        Días perfectos: {score.diasPerfectos} de {run.diasCerrados}{" "}
        {run.diasCerrados === 1 ? "día cerrado" : "días cerrados"}.
      </p>
      {score.sendaPerfecta ? (
        <p data-testid="senda-perfecta">¡Senda perfecta!</p>
      ) : (
        <p className="senda-nota" data-testid="senda-no-perfecta">
          No ha sido una senda perfecta: hace falta vencer al jefe final antes del plazo, sin
          muertes ni cicatrices y con todos los días perfectos.
        </p>
      )}
      <section className="senda-tarjeta" data-testid="senda-fin-cronica">
        <h3>Crónica de esta senda</h3>
        {muertes.length > 0 ? (
          <ul className="senda-lista" data-testid="senda-fin-epitafios">
            {muertes.map((m, i) => {
              const u = run.muertas.find((x) => x.key === m.unidad);
              const def = u ? ctx.catalog.units[u.unitId] : undefined;
              const parada = run.paradas[m.paradaId];
              return (
                <li
                  key={i}
                  className="senda-epitafio"
                  data-testid={`senda-fin-muerta-${m.unidad}`}
                  data-unidad={m.unidad}
                >
                  {u && def && (
                    <span className="senda-retrato-gris">
                      <Retrato
                        unit={def}
                        unitId={u.unitId}
                        bando="compania"
                        size={40}
                        etiqueta={m.nombre}
                      />
                    </span>
                  )}{" "}
                  Aquí yace <strong>{m.nombre}</strong>
                  {u ? `, ${def?.name ?? u.unitId} de rango ${u.rank}` : ""}
                  {parada ? `, caída en la etapa ${parada.etapa} del acto ${parada.acto}` : ""}
                  {u
                    ? ` tras ${u.historial.batallas} ${u.historial.batallas === 1 ? "batalla" : "batallas"}`
                    : ""}
                  .
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="senda-nota">Nadie de la compañía ha muerto.</p>
        )}
        {desbloqueos.length > 0 ? (
          <ul data-testid="senda-fin-desbloqueos">
            {desbloqueos.map((id) => (
              <li
                key={id}
                data-testid={`senda-fin-desbloqueo-${id}`}
                data-nuevo={cierre?.nuevos.includes(id) ? "true" : "false"}
              >
                {cierre?.nuevos.includes(id) ? <strong>¡Nuevo! </strong> : null}
                {nombreDesbloqueo(ctx, id)}:{" "}
                {(() => {
                  const d = ctx.config.desbloqueos.find((x) => x.id === id);
                  return d ? descripcionDesbloqueo(d) : "";
                })()}
              </li>
            ))}
          </ul>
        ) : (
          <p className="senda-nota" data-testid="senda-fin-sin-desbloqueos">
            Esta senda no desbloquea nada nuevo.
          </p>
        )}
        {cierre && !cierre.guardada && (
          <p className="senda-aviso" role="status" data-testid="senda-fin-cronica-sin-guardar">
            No se pudo guardar la crónica en este navegador.
          </p>
        )}
      </section>
      <Compartir texto={shareText(ctx, run)} />
      <div className="botones">
        <button type="button" className="senda-principal" data-testid="senda-otra" onClick={onOtra}>
          Otra senda
        </button>
        <button type="button" data-testid="senda-fin-salir" onClick={onSalir}>
          Volver al inicio
        </button>
      </div>
    </main>
  );
}

/** «ninguna baja», «1 baja como mucho», «2 bajas como mucho». */
export const bajasTexto = (max: number): string =>
  max === 0 ? "ninguna baja" : `${max} ${max === 1 ? "baja" : "bajas"} como mucho`;

interface AvisoDiaProps {
  readonly ctx: SendaCtx;
  /** Eventos de la última acción: los `diaCerrado` y las provisiones del día perfecto. */
  readonly eventos: readonly RunEvent[];
  readonly onCerrar: () => void;
}

/** Aviso al cruzar un alba (ESP-008 §7.8): cómo fue el día que se cierra y, si fue perfecto, lo ganado. */
export function AvisoDia({ ctx, eventos, onCerrar }: AvisoDiaProps) {
  const dias = eventos.flatMap((e) => (e.tipo === "diaCerrado" ? [e] : []));
  if (dias.length === 0) return null;
  const ganadas = eventos.reduce(
    (n, e) => (e.tipo === "provisionesCambiadas" && e.causa === "diaPerfecto" ? n + e.cantidad : n),
    0,
  );
  const necesarias = ctx.config.reloj.diaPerfecto.batallas;
  const maxBajas = ctx.config.reloj.diaPerfecto.maxBajas;
  return (
    <section
      className="senda-dialogo"
      role="status"
      data-testid="senda-dia-cerrado"
      data-perfecto={dias.some((d) => d.perfecto) ? "true" : "false"}
      data-provisiones={ganadas}
    >
      <ul className="senda-lista">
        {dias.map((d) => (
          <li key={d.dia} data-testid={`senda-dia-cerrado-${d.dia}`} data-perfecto={d.perfecto}>
            Amanece. {d.perfecto ? <strong>¡Día perfecto!</strong> : null} El día {d.dia} terminó
            con {d.batallas} {d.batallas === 1 ? "batalla ganada" : "batallas ganadas"} y {d.bajas}{" "}
            {d.bajas === 1 ? "baja" : "bajas"}
            {d.perfecto
              ? "."
              : ` (un día perfecto pide ${necesarias} batallas ganadas con ${bajasTexto(maxBajas)}).`}
          </li>
        ))}
      </ul>
      {ganadas > 0 && (
        <p className="senda-aviso" data-testid="senda-dia-perfecto-provisiones">
          +{ganadas} provisiones por el día perfecto.
        </p>
      )}
      <button type="button" data-testid="senda-dia-cerrado-cerrar" onClick={onCerrar}>
        Entendido
      </button>
    </section>
  );
}

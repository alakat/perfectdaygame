/**
 * Botín (con la oferta de reliquias y pacto tras élite y jefe), ascenso y fin de la senda (ESP-008 §8.2, §6.4,
 * §6.6 y §10.1). Las opciones, los atributos ofrecidos y la
 * puntuación salen del núcleo (`pendiente` y `runScore`). DEC-054, DEC-056.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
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
  sendaChronicle,
  shareText,
  type ClaseReliquia,
  type CronicaSenda,
  type OpcionPendiente,
  type RunAction,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { CLASE_TEXTO, describirCoste, iconoOpcion, reliquiaDef } from "../../game/senda/efectos";
import {
  experienciaFinal,
  quePasaria,
  textoExperienciaFinal,
  type QuePasaria,
} from "../../game/senda/botin";
import { explicacionDerrota } from "../../game/senda/tras";
import { codificarCronica, enlaceCronica } from "../../game/senda/cronicaWeb";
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
import { sobresaleSprite, SpriteUnidad, Ventana } from "../cartucho";
import { EscenaIso, Lapida } from "../cartucho/EscenaIso";
import { EscenaFondo, Objeto, useArte } from "../cartucho/Arte";
import { arteImagen } from "../../art/assets";
import { SelloModo } from "./comun";
import { PopupReliquia } from "./Reliquias";
import { DetallePacto } from "./Compania";
import { DetalleEnsenanza, ElegirAprendiz } from "./Ensenanzas";
import "./ola4-senda.css"; // Ola 4, A-20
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
  caidos,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly eventos: readonly RunEvent[];
  readonly desplegadas: readonly string[] | null;
  /** EXP-CARTUCHO carril C: lápidas de los caídos de esta batalla, al principio de la fila. */
  readonly caidos?: readonly ReactNode[];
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
  // EXP-CARTUCHO carril C (mockup cartucho-v2/07-botin-b): la compañía en fila de sprites sobre el campo ganado,
  // la Experiencia flotando sobre cada una y su barra bajo los pies; con muchas unidades, los sprites encogen y la
  // fila se parte en dos.
  const n = run.compania.length + (caidos?.length ?? 0);
  // EXP-ARTE (DEC-089): escalas 1, ¾ y ½ del sprite, proporcionadas entre sí (`alto_final`).
  const lado = n <= 4 ? 96 : n <= 7 ? 72 : 48;
  return (
    <section className="cv-experiencia" data-testid="senda-tras-experiencia" data-unidades={n}>
      {/* Miki (2026-12-03): el rótulo de la sección se ve, no solo lo lee el lector de pantalla. */}
      <h3 className="cv-exp-rotulo" data-testid="senda-tras-exp-rotulo">
        <Icono id="ui.recurso.exp" size={18} /> Experiencia
      </h3>
      <EscenaIso cols={12} filas={12} cortado={36} semilla={run.seed % 97} className="cv-campo">
        <ul className="senda-exp-lista cv-fila" style={{ ["--cv-lado" as string]: `${lado}px` }}>
          {caidos}
          {run.compania.map((u) => {
            const g = ganancias.get(u.key) ?? [];
            const total = g.reduce((k, x) => k + x.cantidad, 0);
            const antes = u.experiencia - total;
            const siguiente = config.experiencia.umbrales[String(u.rank + 1)];
            const tope = Math.max(siguiente ?? u.experiencia, u.experiencia, 1);
            const asciende = siguiente !== undefined && u.experiencia >= siguiente;
            const mvp = g.some((x) => x.causa === "masValiosa");
            const def = ctx.catalog.units[u.unitId];
            // EXP-ARTE: las minis altas sobresalen de su caja y el aro sube a todas su `pie`; lo que flota encima
            // (la Experiencia ganada, MVP, «¡Ascenso!») sube con ellas para que el sprite no lo tape (fallo
            // reportado por Miki el 2026-12-03: «la experiencia ganada no se ve»).
            const sobre = {
              marginBottom: def
                ? sobresaleSprite({
                    unit: def,
                    unitId: u.unitId,
                    bando: "compania",
                    size: lado,
                    proporcional: true,
                    rango: u.rank,
                  }) + 4
                : 0,
            };
            // Lo acumulado frente al umbral del rango siguiente (sin rango siguiente, solo lo acumulado).
            const progreso = (
              <span
                className="cv-progreso"
                data-testid={`senda-tras-exp-progreso-${u.key}`}
                aria-hidden="true"
              >
                {siguiente !== undefined ? `${u.experiencia}/${siguiente}` : u.experiencia}
              </span>
            );
            const desglose = g
              .map((x) => `+${x.cantidad} ${CAUSA_EXP[x.causa] ?? x.causa}`)
              .join(" · ");
            const sprite = (apagado: boolean) =>
              def ? (
                <SpriteUnidad
                  unit={def}
                  unitId={u.unitId}
                  bando="compania"
                  size={lado}
                  proporcional
                  rango={u.rank} // DEC-090
                  apagado={apagado}
                  etiqueta={u.nombre}
                  className={asciende ? "cv-sprite-ascenso" : undefined}
                />
              ) : null;
            if (g.length === 0) {
              const motivo = sinExp(u.key);
              return (
                <li
                  key={u.key}
                  className="senda-exp senda-apagada cv-unidad cv-unidad--apagada"
                  data-testid={`senda-tras-sin-exp-${u.key}`}
                  data-motivo={motivo}
                  title={`${u.nombre}: ${motivo}`}
                >
                  <span className="cv-sobre" style={sobre}>
                    <span className="cv-motivo">{motivo.split(":")[0]}</span>
                  </span>
                  {sprite(true)}
                  <span className="cv-barra-vacia" aria-hidden="true" />
                  {progreso}
                  <strong className="cv-nombre">{u.nombre}</strong>
                  <span className="pd-sr">{motivo}</span>
                </li>
              );
            }
            return (
              <li
                key={u.key}
                className={`senda-exp cv-unidad${asciende ? " senda-exp--asciende cv-unidad--asciende" : ""}`}
                data-testid={`senda-tras-exp-${u.key}`}
                data-total={total}
                data-antes={antes}
                data-despues={u.experiencia}
                data-siguiente={siguiente ?? ""}
                title={`${u.nombre}: +${total} de Experiencia (${desglose})`}
              >
                <span className="cv-sobre" style={sobre}>
                  {mvp && <span className="cv-mvp">MVP</span>}
                  {asciende && (
                    <span className="cv-ascenso" data-testid={`senda-tras-asciende-${u.key}`}>
                      ¡Ascenso!
                      <span className="pd-sr">
                        {" "}
                        Alcanza el rango {u.rank + 1}: elegirás su ascenso al continuar.
                      </span>
                    </span>
                  )}
                  <span className="cv-mas">+{total}</span>
                </span>
                {sprite(false)}
                <span
                  className="senda-exp-barra cv-barra"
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
                {progreso}
                <strong className="cv-nombre">{u.nombre}</strong>
                <span className="pd-sr">
                  +{total} de Experiencia ({desglose}). {u.experiencia}
                  {siguiente !== undefined ? ` de ${siguiente} para el rango ${u.rank + 1}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </EscenaIso>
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
      // P-04: «acumulada + ganada → total/umbral» y si asciende (valores del núcleo).
      if (u.experiencia) partes.push(`Experiencia ${textoExperienciaFinal(u.experiencia)}`);
      else if (u.expAntes !== u.expDespues)
        partes.push(`Experiencia ${u.expAntes} → ${u.expDespues}`);
      for (const id of u.aprende) partes.push(`aprende ${nombreEnsenanza(ctx, config, id)}`);
    }
    lineas.push({
      k: `u${u.key}`,
      testid: `${testid}-unidad-${u.key}`,
      contenido: (
        <span
          data-asciende={u.experiencia ? String(u.experiencia.asciende) : undefined}
          data-exp-despues={u.experiencia?.despues}
        >
          <strong>{u.nombre}</strong>: {partes.join(" · ")}
        </span>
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
 * P-04: experiencia final de una mini en una decisión que da experiencia («acumulada + ganada → total/umbral» y si
 * asciende), para ponerla junto a cada unidad que se puede elegir. Los valores los da el núcleo
 * (`previewExperience`, DEC-079); no pinta nada si esa unidad no ganaría experiencia.
 */
export function ExperienciaFinal({
  ctx,
  run,
  action,
  unidad,
  testid,
}: {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly action: RunAction;
  readonly unidad: string;
  readonly testid: string;
}) {
  const p = experienciaFinal(ctx, run, action, unidad);
  if (!p) return null;
  return (
    <span
      className={`sexp-final${p.asciende ? " sexp-final--asciende" : ""}`}
      data-testid={testid}
      data-antes={p.antes}
      data-ganada={p.ganada}
      data-despues={p.despues}
      data-umbral={p.umbral ?? ""}
      data-asciende={p.asciende ? "true" : "false"}
      data-rango-nuevo={p.rangoNuevo ?? ""}
    >
      <Icono id="ui.recurso.exp" size={14} /> {textoExperienciaFinal(p)}
    </span>
  );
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
      className="senda-botin c-ventana cv-botin"
      data-testid="senda-botin"
      data-origen={p.origen}
      data-elegida={elegida ?? ""}
    >
      {/* EXP-ARTE (DEC-089): el cofre del botín, cerrado hasta elegir y abierto con la carta elegida. */}
      <span className="cv-cofre" data-cofre={elegida ? "abierto" : "cerrado"} aria-hidden="true">
        <Objeto id={elegida ? "objeto-cofre-abierto" : "objeto-cofre-cerrado"} />
      </span>
      <h2 className="cv-botin-titulo">
        {conReliquias ? `Botín de ${p.origen === "jefe" ? "jefe" : "élite"}` : "Elige un botín"}
      </h2>
      <p className="cv-botin-subtitulo">
        {conPacto
          ? "Elige una reliquia o acepta el pacto: una ventaja mayor con una contrapartida."
          : "Elige una de las cartas."}
      </p>
      <ul className="senda-cartas cv-cartas">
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
              className={`senda-carta cv-carta${clase === "pacto" ? " senda-tarjeta-pacto" : ""}${elegida === o.id ? " senda-carta--elegida" : ""}`}
              data-testid={`senda-botin-ficha-${i}`}
              data-opcion={o.id}
              data-clase={clase ?? ""}
              data-trofeo={trofeo ? "true" : "false"}
              onMouseEnter={() => setVista(o.id)}
              onMouseLeave={() => setVista(null)}
            >
              <span className="senda-carta-icono cv-pedestal" aria-hidden="true">
                <Icono id={iconoOpcion(config, o)} size={56} />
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
                      <span className="sexp-nombre">{u.nombre}</span>
                      {/* P-04: experiencia final de cada mini que se puede elegir. */}
                      <ExperienciaFinal
                        ctx={ctx}
                        run={run}
                        action={{ type: "elegirBotin", opcionId: o.id, unidad: u.key }}
                        unidad={u.key}
                        testid={`senda-botin-exp-final-${u.key}`}
                      />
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
        <p className="senda-nota senda-que-pasaria" data-testid="senda-botin-que-pasaria-vacio">
          Pasa por una carta o elígela para ver qué pasaría.
        </p>
      )}
      {lista ? (
        <button
          type="button"
          className="senda-principal c-boton cv-continuar"
          data-testid="senda-botin-continuar"
          onClick={() =>
            opcion && onElegir(opcion.id, opcion.pideUnidad && unidad ? unidad : undefined)
          }
        >
          Continuar
        </button>
      ) : (
        <p className="senda-nota cv-sin-eleccion" data-testid="senda-botin-sin-eleccion">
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
  // EXP-CARTUCHO carril C (mockup pixel-A-isometrico/08-ascenso, DEC-087): el sprite grande de la unidad, de pie
  // sobre el bloque isométrico, detrás de las tres ventanas (sin retrato de busto); «Confirmar» abajo, grande.
  return (
    <main
      className="senda-ascenso ca-ascenso c-escenario"
      data-testid="senda-ascenso"
      data-unidad={u.key}
      data-punto={p.punto}
      data-puntos={p.puntos}
      data-rango-nuevo={p.rangoNuevo}
      data-elegida={elegida ?? ""}
    >
      <header className="c-ventana ca-titulo">
        <h2>
          Ascenso{" "}
          <span className="ca-titulo-sub">
            {u.nombre} asciende a rango {p.rangoNuevo}
          </span>
        </h2>
      </header>
      <div className="senda-ascenso-columnas ca-columnas">
        <section className="c-ventana ca-unidad" data-testid="senda-ascenso-unidad">
          <header className="ca-unidad-cabecera">
            <h3>{u.nombre}</h3>
            <p className="ca-unidad-clase">{def?.name ?? u.unitId}</p>
            <p className="ca-unidad-rango" data-testid="senda-ascenso-rango">
              <Icono id="ui.recurso.rango" size={16} /> Rango {u.rank} →{" "}
              <strong className="senda-mejora">{p.rangoNuevo}</strong>
            </p>
          </header>
          <ul className="senda-ascenso-attrs ca-attrs">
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
                  <Icono id={ICONO_ATRIBUTO[a]} size={18} />
                  <span className="ca-attr-nombre">{ATTR_TEXTO[a]}:</span>
                  <span className="ca-attr-valor">
                    {antes}
                    {despues !== antes && <strong className="senda-mejora"> → {despues}</strong>}
                  </span>
                </li>
              );
            })}
            <li className="ca-attr-pv">
              <Icono id="ui.recurso.pv" size={18} />
              <span className="ca-attr-nombre">PV</span>
              <span className="ca-attr-valor">
                {u.pv}/{ok ? ok.pvMaxAntes : unitMaxPv(ctx, run, u.key)}
                {ok && ok.pvMaxDespues !== ok.pvMaxAntes && (
                  <strong className="senda-mejora"> → {ok.pvMaxDespues}</strong>
                )}
              </span>
            </li>
            <li className="ca-attr-pv">
              <Icono id="ui.recurso.pm" size={18} />
              <span className="ca-attr-nombre">PM</span>
              <span className="ca-attr-valor">{Math.round(attrsAhora.AM * PM_PER_AM)}</span>
            </li>
          </ul>
          <p className="senda-nota">
            Afinidad de luz: {afinidad.afinidad}
            {afinidad.attr ? ` (${afinidad.attr})` : ""}
          </p>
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
        <section className="c-ventana ca-eleccion" data-testid="senda-ascenso-eleccion">
          <h3 className="ca-ventana-titulo">
            Punto {p.punto} de {p.puntos}
          </h3>
          {unica && (
            <p className="senda-nota" data-testid="senda-ascenso-unica">
              Solo puede subir {ATTR_TEXTO[unica]}: el resto de atributos que reparte su clase ya no
              puede subir más.
            </p>
          )}
          <div className="senda-ascenso-opciones ca-opciones">
            {p.opciones.map((a) => {
              const r = previas.get(a);
              const antes = r?.ok ? r.antes.attrs[a] : u.attrs[a];
              const despues = r?.ok ? r.despues.attrs[a] : u.attrs[a] + 1;
              return (
                <button
                  key={a}
                  type="button"
                  className={`senda-ascenso-opcion ca-opcion${elegida === a ? " senda-ascenso-opcion--elegida" : ""}`}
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
                  <span className="ca-opcion-icono" aria-hidden="true">
                    <Icono id={ICONO_ATRIBUTO[a]} size={40} />
                  </span>
                  <span className="ca-opcion-texto">
                    <strong>
                      {ATTR_TEXTO[a]}: {antes} <span className="ca-flecha">→</span> {despues}
                    </strong>
                    <span className="senda-nota">{ayudaDe(ICONO_ATRIBUTO[a]).texto}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        <div className="ca-hueco" aria-hidden="true">
          <EscenaIso cols={5} filas={5} cortado={34} semilla={7} className="ca-escena">
            {def && (
              <SpriteUnidad
                unit={def}
                unitId={u.unitId}
                size={288} // EXP-ARTE: ×3 exacto
                resolucion={32}
                bando="compania"
                rango={p.rangoNuevo} // DEC-090: luce ya el aro del rango nuevo
                className="ca-sprite-grande"
              />
            )}
          </EscenaIso>
        </div>
        <section
          className="c-ventana ca-cambios"
          data-testid="senda-ascenso-cambios"
          data-attr={foco ?? ""}
        >
          <h3 className="ca-ventana-titulo">Qué cambia</h3>
          {!ok ? (
            <p className="senda-nota">
              Pasa por una opción para ver qué cambia antes de confirmarla.
            </p>
          ) : (
            <>
              <p className="senda-nota" data-testid="senda-ascenso-rival-tipo">
                Daño y acierto contra un {ok.rivalTipo.unit.name} de rango {ok.rivalTipo.rank}.
              </p>
              <ul className="senda-ascenso-lista ca-lista">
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
              <ul
                className="senda-ascenso-lista senda-nota ca-lista ca-lista--iguales"
                data-testid="senda-ascenso-iguales"
              >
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
      <div className="ca-confirmar">
        <button
          type="button"
          className="senda-principal c-boton cv-continuar ca-confirmar-boton"
          data-testid="senda-ascenso-confirmar"
          disabled={confirmable === null}
          onClick={() => confirmable && onElegir(u.key, confirmable)}
        >
          {confirmable ? `Confirmar: +1 ${ATTR_TEXTO[confirmable]}` : "Elige un atributo"}
        </button>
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

/**
 * Compartir. EXP-CARTUCHO carril C: el botón «Compartir» copia directamente; el texto se enseña en una ventana
 * flotante solo si no se pudo copiar. Ola 4, P-12 (DEC-111 propuesta): lo copiado es el texto de `shareText` y, debajo,
 * el enlace a la web de la crónica (`/cronica#v1.…`, la senda parada a parada, sin servidor); «Ver la crónica» la abre.
 */
function Compartir({ texto, cronica }: { texto: string; cronica: CronicaSenda | null }) {
  const [copia, setCopia] = useState<"no" | "copiado" | "error">("no");
  const [enlace, setEnlace] = useState<string | null>(null);
  useEffect(() => {
    if (!cronica) return;
    let vivo = true;
    void codificarCronica(cronica)
      .then((f) => {
        if (vivo) setEnlace(enlaceCronica(window.location.origin, f));
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [cronica]);
  const todo = enlace ? `${texto}\n${enlace}` : texto;
  const copiar = () => {
    try {
      void navigator.clipboard
        .writeText(todo)
        .then(() => setCopia("copiado"))
        .catch(() => setCopia("error"));
    } catch {
      setCopia("error");
    }
  };
  return (
    <section
      className="senda-compartir cf-compartir"
      data-testid="senda-compartir"
      data-enlace={enlace ?? ""}
    >
      <button
        type="button"
        className="c-boton cf-boton"
        data-testid="senda-compartir-copiar"
        onClick={copiar}
      >
        <Icono id="ui.accion.copiar" size={22} /> Compartir
      </button>
      {enlace && (
        <a
          className="c-boton cf-boton"
          href={enlace}
          target="_blank"
          rel="noreferrer"
          data-testid="senda-compartir-ver"
        >
          <Icono id="ui.senda.ensenanza" size={22} /> Ver la crónica
        </a>
      )}
      <div
        className={`c-ventana cf-compartir-texto${copia === "error" ? " cf-compartir-texto--abierto" : ""}`}
      >
        <h3 className="pd-sr">Texto para compartir</h3>
        <textarea
          readOnly
          rows={4}
          value={todo}
          aria-label="Texto para compartir"
          data-testid="senda-compartir-texto"
          onFocus={(e) => e.currentTarget.select()}
        />
        {copia === "error" && (
          <p role="alert" className="senda-aviso" data-testid="senda-compartir-error">
            No se pudo copiar: selecciona el texto de arriba y cópialo a mano.
          </p>
        )}
      </div>
      {copia === "copiado" && (
        <p role="status" className="c-etiqueta cf-copiado" data-testid="senda-compartir-copiado">
          Copiado al portapapeles, con el enlace a la crónica.
        </p>
      )}
    </section>
  );
}

/** Héroe de la senda: la unidad (viva o caída) más veces «más valiosa»; desempata por bajas, batallas y rango. */
function heroeMvp(run: RunState) {
  const todas = [...run.compania, ...run.muertas];
  return (
    [...todas].sort(
      (a, b) =>
        b.historial.masValiosa - a.historial.masValiosa ||
        b.historial.bajas - a.historial.bajas ||
        b.historial.batallas - a.historial.batallas ||
        b.rank - a.rank,
    )[0] ?? null
  );
}

interface Logro {
  readonly id: string;
  readonly texto: string;
  readonly icono: string;
}

/**
 * Logros de esta senda (ESP-011 §5.10), derivados de lo que ya hay en el RunState y en `runScore` (sin datos nuevos
 * del motor): solo se enseñan los conseguidos.
 */
function logrosDeSenda(
  run: RunState,
  score: ReturnType<typeof runScore>,
  margen: number,
  muertes: number,
): readonly Logro[] {
  const n = (c: string) => score.lineas.find((l) => l.concepto === c)?.cantidad ?? 0;
  const batallas = n("batalla") + n("elite") + n("jefe");
  const l: Logro[] = [];
  if (run.resultado === "victoria")
    l.push({ id: "jefe-final", texto: "Jefe final vencido", icono: "ui.senda.jefe" });
  else if (n("jefe") > 0)
    l.push({ id: "jefes", texto: `Jefes vencidos: ${n("jefe")}`, icono: "ui.senda.jefe" });
  if (n("elite") > 0)
    l.push({ id: "elites", texto: `Élites vencidas: ${n("elite")}`, icono: "ui.senda.elite" });
  if (run.resultado === "victoria" && margen >= 0)
    l.push({ id: "plazo", texto: "Plazo cumplido", icono: "ui.tiempo.plazo" });
  if (batallas > 0 && muertes === 0)
    l.push({ id: "sin-bajas", texto: "Nadie se queda atrás", icono: "ui.recurso.compania" });
  if (batallas > 0 && n("cicatriz") === 0)
    l.push({ id: "sin-cicatrices", texto: "Sin cicatrices", icono: "ui.recurso.cicatriz" });
  if (score.diasPerfectos > 0)
    l.push({
      id: "dias-perfectos",
      texto: `Días perfectos: ${score.diasPerfectos}`,
      icono: "ui.tiempo.alba",
    });
  if (run.reliquias.length >= 3)
    l.push({ id: "coleccionista", texto: "Coleccionista", icono: "ui.senda.cofre" });
  if (n("plazaSinComprar") > 0)
    l.push({ id: "austero", texto: "Sin comprar plazas", icono: "ui.recurso.plaza" });
  if (score.sendaPerfecta)
    l.push({ id: "perfecta", texto: "Senda perfecta", icono: "ui.recurso.rango" });
  return l;
}

/**
 * EXP-ARTE (DEC-089): el héroe MVP de pie sobre `objeto-pedestal-mvp`, con los pies (y su aro) en el centro de la
 * cara de arriba. Sin el asset, el sprite solo.
 */
function Podio({ children }: { children: ReactNode }) {
  const img = arteImagen("objeto-pedestal-mvp");
  const disponible = useArte("objeto-pedestal-mvp");
  if (!img || !disponible) return <>{children}</>;
  const k = 1.5;
  const alto = Math.round(img.h * k);
  return (
    <span className="cf-podio" style={{ paddingBottom: Math.round(alto * 0.62) }}>
      <Objeto id="objeto-pedestal-mvp" escala={k} className="cf-podio-pedestal" />
      <span className="cf-podio-heroe">{children}</span>
    </span>
  );
}

export function FinSenda({ ctx, run, cierre, onOtra, onSalir }: FinProps) {
  const score = runScore(ctx, run);
  const config = effectiveConfig(ctx, run.ascension);
  const margen = deadline(ctx, run) - run.reloj;
  const desbloqueos = runUnlocks(ctx, run);
  const muertes = run.cronica.flatMap((e) => (e.tipo === "unidadMuerta" ? [e] : []));
  const [cronica, setCronica] = useState(false);
  // Ola 4, P-12: crónica parada a parada para el enlace de «Compartir» (null si la senda sigue en curso).
  const cronicaWeb = useMemo(
    () => (run.resultado === "en_curso" ? null : sendaChronicle(ctx, run)),
    [ctx, run],
  );
  const mvp = heroeMvp(run);
  const mvpDef = mvp ? ctx.catalog.units[mvp.unitId] : undefined;
  const logros = logrosDeSenda(run, score, margen, muertes.length);
  // EXP-ARTE (DEC-089): escala 1 o ½ de los sprites (y de lápidas y estandarte) según cuántos caben.
  const ladoFin = run.compania.length + run.muertas.length > 6 ? 48 : 96;
  const cantidad = (c: string) => score.lineas.find((l) => l.concepto === c)?.cantidad ?? 0;
  // A-07: la derrota se explica (ante quién, dónde y por qué); ya no dice «Derrota — Derrota».
  const derrota = run.resultado === "derrota" ? explicacionDerrota(run) : null;
  const titulo =
    run.resultado === "victoria"
      ? "Senda completada"
      : run.resultado === "derrota"
        ? "La senda termina aquí"
        : "Fin de la senda";
  // EXP-CARTUCHO carril C (mockup cartucho-v2/12-fin-b): escena final con la compañía superviviente y las lápidas,
  // héroe MVP con su sprite (DEC-087), caídos con su epitafio, logros de esta senda y la puntuación con el
  // multiplicador del modo; el desglose y los desbloqueos, en la ventana «Crónica».
  return (
    <main className="senda-fin cf-fin" data-testid="senda-fin" data-resultado={run.resultado}>
      {/* EXP-ARTE (DEC-089): el alba sobre la ciudadela si se completa; el campo abandonado si no. */}
      <EscenaFondo
        id={run.resultado === "victoria" ? "escena-fin-victoria" : "escena-fin-derrota"}
        atenuar={0.2}
        className="cf-fondo"
      />
      <header className="c-ventana cf-titulo">
        <Icono id="ui.recurso.muerte" size={28} />
        <h2>
          {titulo}
          <span
            className="cf-titulo-resultado"
            data-testid="senda-fin-resultado"
            data-motivo={derrota?.motivo ?? ""}
          >
            {derrota ? derrota.resumen : RESULTADO_TEXTO[run.resultado]}
          </span>
        </h2>
        <SelloModo muertePermanente={run.muertePermanente} />
      </header>
      <div className="cf-cuerpo">
        <Ventana titulo="Héroe MVP" className="cf-mvp" data-testid="senda-fin-mvp">
          {mvp && mvpDef ? (
            <div className="cf-mvp-cuerpo" data-unidad={mvp.key}>
              <span className="cf-mvp-marco">
                <Podio>
                  <SpriteUnidad
                    unit={mvpDef}
                    unitId={mvp.unitId}
                    size={144}
                    proporcional
                    resolucion={32}
                    bando="compania"
                    rango={mvp.rank} // DEC-090
                    apagado={run.muertas.some((m) => m.key === mvp.key)}
                    etiqueta={mvp.nombre}
                  />
                </Podio>
              </span>
              <p className="cf-mvp-nombre">
                {mvp.nombre} · {mvpDef.name} · Rango {mvp.rank}
              </p>
              <p className="cf-mvp-cifras" data-testid="senda-fin-mvp-cifras">
                Bajas {mvp.historial.bajas} · Batallas {mvp.historial.batallas} · Más valiosa{" "}
                {mvp.historial.masValiosa}
              </p>
            </div>
          ) : (
            <p className="senda-nota">Nadie llegó a combatir.</p>
          )}
        </Ventana>
        <EscenaIso cols={9} filas={9} cortado={44} semilla={run.seed % 89} className="cf-escena">
          <ul className="cf-supervivientes">
            {run.compania.map((u) => {
              const def = ctx.catalog.units[u.unitId];
              return def ? (
                <li key={u.key}>
                  <SpriteUnidad
                    unit={def}
                    unitId={u.unitId}
                    size={ladoFin}
                    proporcional // EXP-ARTE: altura relativa entre minis
                    bando="compania"
                    rango={u.rank} // DEC-090
                    etiqueta={u.nombre}
                  />
                </li>
              ) : null;
            })}
            {run.muertas.map((u) => (
              <li key={u.key} className="cf-lapida" title={`Aquí yace ${u.nombre}`}>
                <Lapida size={Math.round((ladoFin * 72) / 96)} />
              </li>
            ))}
            {run.resultado === "victoria" && (
              <li className="cf-estandarte">
                <Objeto
                  id="objeto-estandarte-victoria"
                  escala={ladoFin / 96}
                  etiqueta="Estandarte de victoria"
                />
              </li>
            )}
          </ul>
        </EscenaIso>
        <div className="cf-der">
          <Ventana titulo={`Caídos (${muertes.length})`} className="cf-caidos">
            {muertes.length > 0 ? (
              <ul className="senda-lista cf-caidos-lista" data-testid="senda-fin-epitafios">
                {muertes.map((m, i) => {
                  const u = run.muertas.find((x) => x.key === m.unidad);
                  const def = u ? ctx.catalog.units[u.unitId] : undefined;
                  const parada = run.paradas[m.paradaId];
                  return (
                    <li
                      key={i}
                      className="senda-epitafio cf-caido"
                      data-testid={`senda-fin-muerta-${m.unidad}`}
                      data-unidad={m.unidad}
                    >
                      {u && def && (
                        <span className="senda-retrato-gris cf-caido-sprite">
                          <SpriteUnidad
                            unit={def}
                            unitId={u.unitId}
                            size={48}
                            apagado
                            etiqueta={m.nombre}
                          />
                        </span>
                      )}
                      <span className="cf-caido-texto">
                        <strong className="cf-caido-nombre">{m.nombre}</strong>
                        <em className="cf-caido-epitafio">
                          Aquí yace {m.nombre}
                          {u ? `, ${def?.name ?? u.unitId} de rango ${u.rank}` : ""}
                          {parada
                            ? `, caída en la etapa ${parada.etapa} del acto ${parada.acto}`
                            : ""}
                          {u
                            ? ` tras ${u.historial.batallas} ${u.historial.batallas === 1 ? "batalla" : "batallas"}`
                            : ""}
                          .
                        </em>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="senda-nota">Nadie de la compañía ha muerto.</p>
            )}
          </Ventana>
          <Ventana titulo="Logros de esta senda" className="cf-logros">
            {logros.length > 0 ? (
              <ul className="cf-logros-lista" data-testid="senda-fin-logros">
                {logros.map((l) => (
                  <li key={l.id} data-testid={`senda-fin-logro-${l.id}`}>
                    <span className="cf-medalla" aria-hidden="true">
                      <Icono id={l.icono} size={26} />
                    </span>
                    <span>{l.texto}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="senda-nota" data-testid="senda-fin-sin-logros">
                Ningún logro esta vez.
              </p>
            )}
          </Ventana>
        </div>
      </div>
      <section className="cf-puntuacion">
        <p className="cf-total">
          <span className="cf-laurel" aria-hidden="true">
            ❦
          </span>
          <strong data-testid="senda-puntos-total" data-total={score.total}>
            {score.total.toLocaleString("es-ES")}
          </strong>
          <span className="cf-laurel cf-laurel--der" aria-hidden="true">
            ❦
          </span>
        </p>
        <p className="cf-resumen">
          Batallas {cantidad("batalla") + cantidad("elite") + cantidad("jefe")} · Jefes{" "}
          {cantidad("jefe")}
          {score.multiplicador !== 1
            ? ` · × ${String(score.multiplicador).replace(".", ",")} muerte permanente`
            : ""}
        </p>
        {/* Ola 4, A-20: la puntuación desglosada a la vista (antes solo en la ventana «Crónica»). */}
        <ul className="o4-desglose" data-testid="senda-fin-desglose">
          {score.lineas
            .filter((l) => l.cantidad !== 0 || l.puntos !== 0)
            .map((l) => (
              <li
                key={l.concepto}
                className={l.puntos < 0 ? "o4-desglose--menos" : "o4-desglose--mas"}
                data-testid={`senda-fin-desglose-${l.concepto}`}
                data-puntos={l.puntos}
              >
                <span>
                  {CONCEPTO_TEXTO[l.concepto] ?? l.concepto} ({l.cantidad})
                </span>
                <strong>{l.puntos > 0 ? `+${l.puntos}` : l.puntos}</strong>
              </li>
            ))}
          {score.multiplicador !== 1 && (
            <li className="o4-desglose--mas" data-testid="senda-fin-desglose-multiplicador">
              <span>Muerte permanente</span>
              <strong>× {String(score.multiplicador).replace(".", ",")}</strong>
            </li>
          )}
        </ul>
        <p
          className="senda-nota cf-dias"
          data-testid="senda-fin-dias"
          data-perfectos={score.diasPerfectos}
          data-cerrados={run.diasCerrados}
        >
          Días perfectos: {score.diasPerfectos} de {run.diasCerrados}{" "}
          {run.diasCerrados === 1 ? "día cerrado" : "días cerrados"}.{" "}
          {score.sendaPerfecta ? (
            <strong data-testid="senda-perfecta">¡Senda perfecta!</strong>
          ) : (
            <span data-testid="senda-no-perfecta">No ha sido una senda perfecta.</span>
          )}
        </p>
        {cierre && !cierre.guardada && (
          <p className="senda-aviso" role="status" data-testid="senda-fin-cronica-sin-guardar">
            No se pudo guardar la crónica en este navegador.
          </p>
        )}
      </section>
      <nav className="cf-botones" aria-label="Fin de la senda">
        <button
          type="button"
          className="c-boton cf-boton"
          data-testid="senda-fin-abrir-cronica"
          aria-expanded={cronica}
          onClick={() => setCronica((v) => !v)}
        >
          <Icono id="ui.senda.ensenanza" size={22} /> Crónica
        </button>
        <Compartir texto={shareText(ctx, run)} cronica={cronicaWeb} />
        <button
          type="button"
          className="senda-principal c-boton cv-continuar cf-boton"
          data-testid="senda-otra"
          onClick={onOtra}
        >
          <Icono id="ui.combate.espada" size={22} /> Nueva senda
        </button>
        <button
          type="button"
          className="c-boton c-boton--plano cf-salir"
          data-testid="senda-fin-salir"
          onClick={onSalir}
        >
          Volver al inicio
        </button>
      </nav>
      <section className="c-ventana cf-cronica" data-testid="senda-fin-cronica" hidden={!cronica}>
        <header className="c-ventana-cabecera">
          <h3 className="c-ventana-titulo">Crónica de esta senda</h3>
          <button
            type="button"
            className="c-boton c-boton--plano"
            aria-label="Cerrar la crónica"
            onClick={() => setCronica(false)}
          >
            <Icono id="ui.accion.cerrar" size={16} />
          </button>
        </header>
        <div className="c-ventana-cuerpo">
          <p data-testid="senda-fin-reloj" data-reloj={run.reloj}>
            Terminó el {formatMomento(config, run.reloj).toLowerCase()} ·{" "}
            {margen >= 0
              ? `${formatTramos(margen)} antes del plazo`
              : `${formatTramos(-margen)} después del plazo`}{" "}
            · tramos de margen que puntúan: {score.tramosDeMargen}
          </p>
          {!score.sendaPerfecta && (
            <p className="senda-nota">
              Una senda perfecta pide vencer al jefe final antes del plazo, sin muertes ni
              cicatrices y con todos los días perfectos.
            </p>
          )}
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
                <tr
                  data-testid="senda-puntos-multiplicador"
                  data-multiplicador={score.multiplicador}
                >
                  <th scope="row">Multiplicador del modo</th>
                  <td />
                  <td>× {String(score.multiplicador).replace(".", ",")}</td>
                </tr>
              )}
              <tr>
                <th scope="row">Total</th>
                <td />
                <td>{score.total}</td>
              </tr>
            </tfoot>
          </table>
          <h4>Desbloqueos</h4>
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
        </div>
      </section>
    </main>
  );
}

/** «ninguna baja», «1 baja como mucho», «2 bajas como mucho». */
export const bajasTexto = (max: number): string =>
  max === 0 ? "ninguna baja" : `${max} ${max === 1 ? "baja" : "bajas"} como mucho`;

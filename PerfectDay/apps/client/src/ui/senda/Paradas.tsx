/**
 * Paradas que no son de combate (ESP-008 §8.1, §8.3 y §8.4): campamento, mercado y encrucijada. Cada opción
 * enseña su coste y sus efectos antes de elegirla, y las que no están disponibles explican por qué. Las opciones,
 * los precios y las unidades válidas salen del núcleo (`pendiente` y `legalActions`). DEC-060, DEC-061.
 */
import { useState } from "react";
import {
  effectiveConfig,
  legalActions,
  slotOffer,
  type ArticuloMercado,
  type OpcionPendiente,
  type RunAction,
  type RunState,
  type SendaCtx,
  type TipoDescanso,
} from "@perfectday/senda";
import {
  describirCoste,
  describirEfecto,
  iconoEfecto,
  iconoOpcion,
  reliquiaDef,
} from "../../game/senda/efectos";
import { formatTramos, motivoTexto } from "../../game/senda/format";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import { PantallaDescanso, TarjetaDescanso } from "./Mapa";
import { ExperienciaFinal } from "./Fases";
import { BotonCartucho, Pestanas, SpriteUnidad, Ventana } from "../cartucho";
import { Bloque, DefsIso, Meseta, pts, ruido, tono } from "./isoSvg";
import { Objeto, useArte } from "../cartucho/Arte";
import { FichaReliquia, PopupReliquia } from "./Reliquias";
import type { Paso } from "../../game/senda/session";
import { DetalleEnsenanza, ElegirAprendiz } from "./Ensenanzas";

/** Motivo de un artículo o de una plaza que no se puede comprar; sin provisiones, dice cuánto falta. */
function motivoCompra(run: RunState, motivo: string | null, precio: number): string {
  const base = motivoTexto(motivo);
  return motivo === "PROVISIONES_INSUFICIENTES" && precio > run.provisiones
    ? `${base} Faltan ${precio - run.provisiones}.`
    : base;
}

/**
 * Confirmación de la compra de una plaza de despliegue (ESP-011 §5.6 y §5.8; DEC-069): número de la plaza, precio
 * y provisiones antes → después. La oferta sale de `slotOffer`.
 */
function ConfirmarPlaza({
  ctx,
  run,
  abierta,
  onComprar,
  onCerrar,
}: {
  ctx: SendaCtx;
  run: RunState;
  abierta: boolean;
  onComprar: () => void;
  onCerrar: () => void;
}) {
  const o = slotOffer(ctx, run);
  return (
    <Popup
      titulo={`Comprar la plaza ${o.siguiente ?? ""}`}
      abierto={abierta}
      onCerrar={onCerrar}
      testId="plaza-confirmar"
    >
      <p
        data-testid="plaza-confirmar-provisiones"
        data-antes={run.provisiones}
        data-precio={o.precio ?? ""}
      >
        <Icono id="ui.recurso.prov" size={16} /> Provisiones: {run.provisiones} →{" "}
        {run.provisiones - (o.precio ?? 0)}
      </p>
      <p>Una plaza más deja desplegar una unidad más en cada batalla, el resto de la senda.</p>
      <div className="botones">
        <button
          type="button"
          className="senda-principal"
          data-testid="plaza-confirmar-comprar"
          onClick={() => {
            onCerrar();
            onComprar();
          }}
        >
          Comprar por {o.precio} provisiones
        </button>
        <button type="button" data-testid="plaza-confirmar-cancelar" onClick={onCerrar}>
          No
        </button>
      </div>
    </Popup>
  );
}

/** Una elección concreta de unidad u objetivo para una opción, tal como la enumera `legalActions`. */
interface Eleccion {
  readonly unidad?: string;
  readonly objetivo?: string;
}

const nombreUnidad = (run: RunState, key: string): string =>
  run.compania.find((u) => u.key === key)?.nombre ?? key;

/**
 * Botones para elegir la unidad (y el objetivo) de una opción que la pide. P-04: con `accion`, cada botón enseña la
 * experiencia final de esa mini si la decisión da experiencia («acumulada + ganada → total/umbral» y si asciende).
 */
function Elecciones({
  ctx,
  run,
  prefijo,
  elecciones,
  onElegir,
  accion,
}: {
  ctx: SendaCtx;
  run: RunState;
  prefijo: string;
  elecciones: readonly Eleccion[];
  onElegir: (e: Eleccion) => void;
  /** La acción que se aplicaría al elegir esa unidad (para la previsión del núcleo). */
  accion?: (e: Eleccion) => RunAction | null;
}) {
  return (
    <div className="botones" data-testid={`${prefijo}-elegir`}>
      {elecciones.map((e) => {
        const sufijo = [e.unidad, e.objetivo].filter(Boolean).join("-");
        const objetivo = e.objetivo
          ? (reliquiaDef(ctx.config, e.objetivo)?.name ??
            ctx.config.aflicciones.lista.find((a) => a.id === e.objetivo)?.name ??
            e.objetivo)
          : null;
        return (
          <button
            key={sufijo}
            type="button"
            data-testid={`${prefijo}-${sufijo}`}
            onClick={() => onElegir(e)}
          >
            <span className="sexp-nombre">
              {[e.unidad ? nombreUnidad(run, e.unidad) : null, objetivo].filter(Boolean).join(": ")}
            </span>
            {(() => {
              const a = e.unidad ? accion?.(e) : null;
              return a && e.unidad ? (
                <ExperienciaFinal
                  ctx={ctx}
                  run={run}
                  action={a}
                  unidad={e.unidad}
                  testid={`${prefijo}-exp-final-${e.unidad}`}
                />
              ) : null;
            })()}
          </button>
        );
      })}
    </div>
  );
}

interface OpcionesProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly opciones: readonly OpcionPendiente[];
  /** Prefijo de los data-testid de cada opción («senda-opcion»). */
  readonly prefijo: string;
  readonly onElegir: (opcionId: string, unidad?: string) => void;
  /** Nombre de la unidad ya sorteada por el núcleo (mal encuentro), para nombrarla en los efectos. */
  readonly azar?: string;
}

/** Opciones de una encrucijada (y de un mal encuentro): coste, efectos y, si hay azar, su probabilidad. */
export function Opciones({ ctx, run, opciones, prefijo, onElegir, azar }: OpcionesProps) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const legales = legalActions(ctx, run);
  const config = effectiveConfig(ctx, run.ascension);
  const ensenanzaDe = (o: OpcionPendiente) => {
    const e = o.efectos.find((x) => x.kind === "ensenanza");
    return e?.kind === "ensenanza" && e.id !== "azar" && e.tipo !== "azar"
      ? { tipo: e.tipo, id: e.id }
      : null;
  };
  const eleccionesDe = (id: string): Eleccion[] =>
    legales.flatMap((a) =>
      a.type === "elegirOpcion" && a.opcionId === id && a.unidad !== undefined
        ? [{ unidad: a.unidad }]
        : [],
    );
  return (
    <ul className="senda-cartas">
      {opciones.map((o) => {
        const ens = ensenanzaDe(o);
        const icono = iconoOpcion(config, o);
        return (
          <li
            key={o.id}
            className={`senda-carta${o.disponible ? "" : " senda-apagada"}`}
            data-testid={`${prefijo}-ficha-${o.id}`}
            data-disponible={o.disponible ? "true" : "false"}
          >
            <span
              className="senda-carta-icono"
              aria-hidden="true"
              data-testid={`${prefijo}-icono-${o.id}`}
              data-icono={icono}
            >
              <Icono id={icono} size={40} />
            </span>
            <h3>{o.texto}</h3>
            {o.descripcion && <p>{o.descripcion}</p>}
            {ens && (
              <DetalleEnsenanza
                ctx={ctx}
                config={config}
                tipo={ens.tipo}
                id={ens.id}
                testid={`${prefijo}-ensenanza-${o.id}`}
              />
            )}
            <p
              data-testid={`${prefijo}-coste-${o.id}`}
              data-provisiones={o.coste.provisiones}
              data-tramos={o.coste.tramos}
            >
              {o.coste.provisiones > 0 && <Icono id="ui.recurso.prov" size={16} />}
              {o.coste.tramos > 0 && <Icono id="ui.tiempo.tramo" size={16} />} Coste:{" "}
              {describirCoste(o)}
            </p>
            {o.efectos.length > 0 && (
              <ul data-testid={`${prefijo}-efectos-${o.id}`}>
                {o.efectos.map((e, i) =>
                  e.kind === "azar" ? (
                    <li
                      key={i}
                      className="senda-aviso senda-efecto"
                      data-testid={`${prefijo}-azar-${o.id}`}
                      data-prob={e.prob}
                      data-icono={iconoEfecto(config, e)}
                    >
                      <Icono id={iconoEfecto(config, e)} size={16} />{" "}
                      {describirEfecto(ctx, e, azar)}
                    </li>
                  ) : (
                    <li key={i} className="senda-efecto" data-icono={iconoEfecto(config, e)}>
                      <Icono id={iconoEfecto(config, e)} size={16} />{" "}
                      {describirEfecto(ctx, e, azar)}
                    </li>
                  ),
                )}
              </ul>
            )}
            {o.efectos.length === 0 && <p className="senda-nota">Sin efectos.</p>}
            <button
              type="button"
              data-testid={`${prefijo}-${o.id}`}
              disabled={!o.disponible}
              onClick={() => (o.pideUnidad ? setPidiendo(o.id) : onElegir(o.id))}
            >
              {o.pideUnidad ? "Elegir unidad…" : "Elegir"}
            </button>
            {!o.disponible && (
              <p
                className="senda-nota"
                data-testid={`${prefijo}-motivo-${o.id}`}
                data-motivo={o.motivo ?? ""}
              >
                {motivoTexto(o.motivo)}
              </p>
            )}
            {pidiendo === o.id && ens && (
              <ElegirAprendiz
                ctx={ctx}
                run={run}
                config={config}
                tipo={ens.tipo}
                validas={eleccionesDe(o.id).flatMap((e) => (e.unidad ? [e.unidad] : []))}
                testid={`${prefijo}-${o.id}-unidad`}
                onElegir={(key) => onElegir(o.id, key)}
              />
            )}
            {pidiendo === o.id && !ens && (
              <Elecciones
                ctx={ctx}
                run={run}
                prefijo={`${prefijo}-${o.id}-unidad`}
                elecciones={eleccionesDe(o.id)}
                onElegir={(e) => onElegir(o.id, e.unidad)}
                accion={(e) =>
                  e.unidad ? { type: "elegirOpcion", opcionId: o.id, unidad: e.unidad } : null
                }
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ── Encrucijada ─────────────────────────────────────────────────────────────────────────────────

interface EncrucijadaProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (opcionId: string, unidad?: string) => void;
}

export function Encrucijada({ ctx, run, onElegir }: EncrucijadaProps) {
  const p = run.pendiente;
  if (p?.fase !== "encrucijada") return null;
  const def = ctx.config.encuentros.find((e) => e.id === p.encuentroId);
  return (
    <main
      className="senda-encrucijada"
      data-testid="senda-encrucijada"
      data-encuentro={p.encuentroId}
      data-parada={p.paradaId}
    >
      <h2>
        <Icono id="ui.senda.encrucijada" size={24} /> Encrucijada: {def?.name ?? p.encuentroId}
      </h2>
      <p data-testid="senda-encuentro-texto">{p.texto}</p>
      <Opciones
        ctx={ctx}
        run={run}
        opciones={p.opciones}
        prefijo="senda-opcion"
        onElegir={onElegir}
      />
    </main>
  );
}

// ── Campamento ──────────────────────────────────────────────────────────────────────────────────

interface CampamentoProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onAccion: (accion: TipoDescanso | "entrenar" | "seguir", unidad?: string) => void;
  /** Compras del campamento: la plaza (`comprarPlaza`) y el recluta de muerte permanente (`comprar`). */
  readonly onComprar: (action: Extract<RunAction, { type: "comprar" | "comprarPlaza" }>) => void;
  readonly onPrevisualizar?: (reloj: number | undefined) => void;
}

export function Campamento({ ctx, run, onAccion, onComprar, onPrevisualizar }: CampamentoProps) {
  const [pidiendo, setPidiendo] = useState(false);
  const [plaza, setPlaza] = useState(false);
  const [senalado, setSenalado] = useState<number | undefined>(undefined);
  const p = run.pendiente;
  if (p?.fase !== "campamento") return null;
  const quita = effectiveConfig(ctx, run.ascension).descansos.campamento.quitaAflicciones;
  const e = p.entrenar;
  const elecciones: Eleccion[] = legalActions(ctx, run).flatMap((a) =>
    a.type === "campamento" && a.accion === "entrenar" && a.unidad !== undefined
      ? [{ unidad: a.unidad }]
      : [],
  );
  const escala = Math.max(...p.descansos.map((o) => o.coste.tramos));
  // EXP-CARTUCHO (DEC-086; mockup cartucho-v2/10-descanso-a): la hoguera con la compañía, los descansos en columna
  // con su barra de tramos y la plaza y el recluta como acciones secundarias.
  return (
    <PantallaDescanso
      ctx={ctx}
      run={run}
      testid="senda-campamento"
      clase="senda-campamento"
      datos={{ "data-parada": p.paradaId }}
      titulo={
        <>
          <Icono id="ui.senda.campamento" size={24} /> Campamento
        </>
      }
      intro={
        <>
          Aquí se elige una sola cosa: un descanso seguro y más barato, entrenar o seguir de largo.
          Descansar aquí no gasta el descanso del mapa antes de la marcha siguiente. Antes puedes
          comprar una plaza de despliegue
          {p.recluta ? " o sumar un recluta a la compañía" : ""}.
        </>
      }
      senalado={senalado}
      opciones={
        <>
          {p.descansos.map((o) => (
            <TarjetaDescanso
              key={o.descanso}
              ctx={ctx}
              run={run}
              o={o}
              prefijo="senda-campamento"
              escala={escala}
              onElegir={(d) => onAccion(d)}
              onPrevisualizar={(r) => {
                setSenalado(r);
                onPrevisualizar?.(r);
              }}
              extra={
                <>
                  <li>Sin riesgo de mal encuentro</li>
                  {!o.comoAlto && o.descanso !== "alto" && quita > 0 && (
                    <li data-testid={`senda-campamento-quita-${o.descanso}`}>
                      Quita{" "}
                      {quita === 1
                        ? "la aflicción más antigua"
                        : `las ${quita} aflicciones más antiguas`}{" "}
                      a cada unidad
                    </li>
                  )}
                </>
              }
            />
          ))}
          <li
            className="senda-tarjeta cd-opcion"
            data-testid="senda-campamento-ficha-entrenar"
            data-coste={e.coste.provisiones}
            data-tramos={e.coste.tramos}
          >
            <span className="cd-icono" aria-hidden="true">
              <Icono id="ui.recurso.exp" size={44} />
            </span>
            <div className="cd-cuerpo">
              <h3>{e.texto}</h3>
              <p className="cd-resumen">
                {describirCoste(e)}
                {e.efectos.map((x, i) => (
                  <span key={i}> · {describirEfecto(ctx, x)}</span>
                ))}
              </p>
              {!e.disponible && (
                <p className="senda-nota" data-testid="senda-campamento-motivo-entrenar">
                  {motivoTexto(e.motivo)}
                </p>
              )}
              {pidiendo && (
                <Elecciones
                  ctx={ctx}
                  run={run}
                  prefijo="senda-campamento-entrenar-unidad"
                  elecciones={elecciones}
                  onElegir={(x) => onAccion("entrenar", x.unidad)}
                  accion={(x) =>
                    x.unidad ? { type: "campamento", accion: "entrenar", unidad: x.unidad } : null
                  }
                />
              )}
            </div>
            <button
              type="button"
              className="cd-elegir c-boton--principal"
              data-testid="senda-campamento-entrenar"
              disabled={!e.disponible}
              onClick={() => setPidiendo(true)}
            >
              Elegir unidad…
            </button>
          </li>
        </>
      }
      secundarias={
        <>
          <span
            className="cd-secundaria"
            data-testid="senda-campamento-ficha-plaza"
            data-precio={p.plaza?.coste.provisiones ?? ""}
            data-disponible={p.plaza?.disponible ? "true" : "false"}
          >
            {p.plaza ? (
              <>
                <BotonCartucho
                  icono="ui.recurso.plaza"
                  data-testid="senda-campamento-plaza"
                  disabled={!p.plaza.disponible}
                  coste={p.plaza.coste.provisiones}
                  title={p.plaza.texto}
                  onClick={() => setPlaza(true)}
                >
                  Comprar plaza
                </BotonCartucho>
                {!p.plaza.disponible && (
                  <span className="senda-nota" data-testid="senda-campamento-motivo-plaza">
                    {motivoCompra(run, p.plaza.motivo, p.plaza.coste.provisiones)}
                  </span>
                )}
              </>
            ) : (
              <span className="senda-nota" data-testid="plazas-maximo">
                Máximo de plazas
              </span>
            )}
            <ConfirmarPlaza
              ctx={ctx}
              run={run}
              abierta={plaza}
              onCerrar={() => setPlaza(false)}
              onComprar={() => onComprar({ type: "comprarPlaza" })}
            />
          </span>
          {p.recluta && (
            <span
              className="cd-secundaria"
              data-testid="senda-campamento-ficha-recluta"
              data-precio={p.recluta.coste.provisiones}
              data-vendido={p.recluta.vendido ? "true" : "false"}
              title={detalleArticulo(ctx, p.recluta)}
            >
              {p.recluta.vendido ? (
                <span className="senda-nota">Ya se ha unido a la compañía.</span>
              ) : (
                <BotonCartucho
                  data-testid="senda-campamento-recluta"
                  disabled={!p.recluta.disponible}
                  coste={p.recluta.coste.provisiones}
                  onClick={() =>
                    p.recluta && onComprar({ type: "comprar", articuloId: p.recluta.id })
                  }
                >
                  <ImagenArticulo ctx={ctx} a={p.recluta} size={32} /> Recluta: {p.recluta.texto}
                </BotonCartucho>
              )}
              {!p.recluta.disponible && !p.recluta.vendido && (
                <span className="senda-nota" data-testid="senda-campamento-motivo-recluta">
                  {motivoCompra(run, p.recluta.motivo, p.recluta.coste.provisiones)}
                </span>
              )}
            </span>
          )}
        </>
      }
      pie={
        <BotonCartucho
          className="senda-principal cd-volver"
          data-testid="senda-campamento-seguir"
          onClick={() => onAccion("seguir")}
        >
          Seguir de largo (no gasta tramos ni provisiones)
        </BotonCartucho>
      }
    />
  );
}

// ── Mercado ─────────────────────────────────────────────────────────────────────────────────────

const ARTICULO_TIPO: Readonly<Record<ArticuloMercado["tipo"], string>> = {
  recluta: "Recluta",
  reliquia: "Reliquia",
  ensenanza: "Enseñanza",
  curar: "Curar",
  quitarAfliccion: "Quitar una aflicción",
  quitarMaldicion: "Quitar una maldición",
  quitarCicatriz: "Quitar una cicatriz",
  plaza: "Plaza de despliegue",
};

function detalleArticulo(ctx: SendaCtx, a: ArticuloMercado): string {
  if (a.tipo === "recluta" && a.unidad) {
    const u = ctx.catalog.units[a.unidad.unitId];
    const clase = u ? ctx.catalog.classes[u.classId]?.name : undefined;
    const nombre = u?.name ?? a.unidad.unitId;
    const deClase = clase && clase !== nombre ? ` (${clase})` : "";
    return `Se une a la compañía: ${nombre}${deClase} de rango ${a.unidad.rank}.`;
  }
  if (a.tipo === "reliquia" && a.reliquiaId)
    return reliquiaDef(ctx.config, a.reliquiaId)?.description ?? a.descripcion;
  if (a.tipo === "curar") return "Una unidad herida recupera todos sus PV.";
  if (a.tipo === "plaza")
    return "Una plaza de despliegue más: una unidad más en cada batalla, el resto de la senda.";
  if (a.tipo === "quitarAfliccion") return "Quita la aflicción que elijas a una unidad.";
  if (a.tipo === "quitarMaldicion") return "Quita la maldición que elijas.";
  if (a.tipo === "quitarCicatriz")
    return "Quita la cicatriz más antigua de una unidad y le devuelve su punto.";
  return a.descripcion;
}

interface MercadoProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  /** Aplica una compra y devuelve el resultado del núcleo (null sin senda). */
  readonly onComprar: (
    action: Extract<RunAction, { type: "comprar" | "comprarPlaza" }>,
  ) => Paso | null;
  readonly onSalir: () => void;
  /** Ids descubiertos (`cronica.reliquiasVistas`), para el detalle de una reliquia (C2-09). */
  readonly vistas?: readonly string[];
}

/** Puestos del mercado (ESP-011 §5.8): con muerte permanente, los reclutas van los primeros. */
type Puesto = "reclutas" | "reliquias" | "ensenanzas" | "intendencia" | "cuidados";

const PUESTO_TEXTO: Readonly<Record<Puesto, string>> = {
  reclutas: "Reclutas",
  reliquias: "Reliquias",
  ensenanzas: "Enseñanzas",
  intendencia: "Intendencia",
  cuidados: "Cuidados",
};

const PUESTO_ICONO: Readonly<Record<Puesto, string>> = {
  reclutas: "ui.senda.recluta",
  reliquias: "ui.senda.reliquia",
  ensenanzas: "ui.senda.ensenanza",
  intendencia: "ui.recurso.plaza",
  cuidados: "ui.senda.curar",
};

const PUESTO_DE: Readonly<Record<ArticuloMercado["tipo"], Puesto>> = {
  recluta: "reclutas",
  reliquia: "reliquias",
  ensenanza: "ensenanzas",
  plaza: "intendencia",
  curar: "cuidados",
  quitarAfliccion: "cuidados",
  quitarMaldicion: "cuidados",
  quitarCicatriz: "cuidados",
};

const ICONO_ARTICULO: Readonly<Record<ArticuloMercado["tipo"], string>> = {
  recluta: "ui.senda.recluta",
  reliquia: "ui.senda.reliquia",
  ensenanza: "ui.senda.ensenanza",
  curar: "ui.senda.curar",
  quitarAfliccion: "ui.recurso.afliccion",
  quitarMaldicion: "ui.senda.maldicion",
  quitarCicatriz: "ui.recurso.cicatriz",
  plaza: "ui.recurso.plaza",
};

/** Una compra: el artículo y, si la pide, su unidad u objetivo. */
interface Compra extends Eleccion {
  readonly articuloId: string;
}

const accionDe = (c: Compra): Extract<RunAction, { type: "comprar" | "comprarPlaza" }> =>
  c.articuloId === "plaza"
    ? { type: "comprarPlaza" }
    : {
        type: "comprar",
        articuloId: c.articuloId,
        ...(c.unidad !== undefined ? { unidad: c.unidad } : {}),
        ...(c.objetivo !== undefined ? { objetivo: c.objetivo } : {}),
      };

/** Imagen de un artículo: el sprite del recluta, la ficha de la reliquia o el icono de su tipo. */
function ImagenArticulo({
  ctx,
  a,
  size = 48,
}: {
  ctx: SendaCtx;
  a: ArticuloMercado;
  size?: number;
}) {
  if (a.tipo === "recluta" && a.unidad) {
    const u = ctx.catalog.units[a.unidad.unitId];
    if (u)
      return (
        <SpriteUnidad
          unit={u}
          unitId={a.unidad.unitId}
          size={Math.round(size * 1.3)}
          bando="compania"
          rango={a.unidad.rank} // DEC-090
          etiqueta={u.name}
        />
      );
  }
  if (a.tipo === "reliquia" && a.reliquiaId) {
    const def = reliquiaDef(ctx.config, a.reliquiaId);
    if (def) return <FichaReliquia def={def} estado="descubierta" size={size} />;
  }
  return <Icono id={ICONO_ARTICULO[a.tipo]} size={size} />;
}

/** A quién afecta un artículo, antes de elegir destinatario. */
function aQuien(a: ArticuloMercado): string {
  if (a.tipo === "recluta") return "Se une a la compañía";
  if (a.tipo === "reliquia" || a.tipo === "plaza") return "Toda la compañía";
  if (a.tipo === "quitarMaldicion") return "La maldición que elijas";
  return "La unidad que elijas";
}

/** Frase del mercader según el puesto (escena del mercado). */
const PUESTO_FRASE: Readonly<Record<Puesto, string>> = {
  reclutas: "Brazos para la senda.",
  reliquias: "Reliquias para el camino.",
  ensenanzas: "Lo que se aprende no se pierde.",
  intendencia: "Una plaza más en la línea.",
  cuidados: "Vendas, ungüentos y rezos.",
};

/**
 * EXP-CARTUCHO (mockup cartucho-v3/09-mercado): el puesto del mercader sobre un bloque de piedra flotante con
 * cortado, y la compañía (sus sprites) delante. Decorativo.
 * EXP-ARTE (DEC-089): con los assets aprobados, el puesto es `objeto-puesto-mercado` con el mercader
 * (`sprite-mercader`, personaje neutral, sin color de bando) de pie en el hueco de la derecha bajo el toldo.
 */
const ESCALA_MERCADO = 0.75;
function EscenaMercado({ ctx, run, frase }: { ctx: SendaCtx; run: RunState; frase: string }) {
  const W = 560;
  const H = 230;
  const hw = 26;
  const hh = 13;
  const centro = { x: W / 2, y: 120 };
  const celdas: { c: { x: number; y: number }; k: number; color: number }[] = [];
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) {
      if (Math.abs(i) + Math.abs(j) > 6) continue;
      const k = (i + 10) * 31 + j + 10;
      celdas.push({
        c: { x: centro.x + (i - j) * hw, y: centro.y + (i + j) * hh },
        k,
        color: tono(0x6d665e, -0.05 - 0.15 * ruido(i, j, 2)),
      });
    }
  const t = { x: centro.x + 10, y: centro.y - 30 };
  const quienes = run.compania.slice(0, 3);
  const conArte = useArte("objeto-puesto-mercado"); // DEC-089
  return (
    <div className="cmk-escena c-escenario" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} className="cmk-svg">
        <DefsIso id="cmk" />
        <Meseta
          celdas={celdas}
          hw={hw}
          hh={hh}
          caida={90}
          id="cmk"
          color={0x6d665e}
          hierba={0x4f6b36}
        />
        {/* Puesto: mostrador, postes y toldo a rayas (respaldo procedural) */}
        <g display={conArte ? "none" : undefined}>
          <Bloque c={{ x: t.x, y: t.y + 24 }} hw={64} hh={20} alto={22} color={0x6a2f7a} />
          <rect x={t.x - 70} y={t.y - 50} width={5} height={70} fill="#5a3b1e" />
          <rect x={t.x + 64} y={t.y - 50} width={5} height={70} fill="#5a3b1e" />
          {Array.from({ length: 8 }, (_, i) => (
            <polygon
              key={i}
              points={pts([
                { x: t.x - 78 + i * 19, y: t.y - 52 },
                { x: t.x - 59 + i * 19, y: t.y - 52 },
                { x: t.x - 55 + i * 19, y: t.y - 34 },
                { x: t.x - 74 + i * 19, y: t.y - 34 },
              ])}
              fill={i % 2 === 0 ? "#8e3fa3" : "#e8d9b0"}
            />
          ))}
          <rect x={t.x - 10} y={t.y - 30} width={20} height={18} fill="#c8a27a" />
          <rect x={t.x - 12} y={t.y - 36} width={24} height={8} fill="#5b2f6e" />
          <circle cx={t.x - 30} cy={t.y - 2} r={5} fill="#ffcf5a" className="cmk-vela" />
          <circle cx={t.x + 34} cy={t.y - 2} r={5} fill="#ffcf5a" className="cmk-vela" />
        </g>
      </svg>
      {conArte && (
        <span
          className="cmk-puesto-arte"
          style={{ left: `${(t.x / W) * 100}%`, top: `${((t.y + 40) / H) * 100}%` }}
        >
          <Objeto id="objeto-puesto-mercado" escala={ESCALA_MERCADO} />
          <Objeto id="sprite-mercader" escala={ESCALA_MERCADO} className="cmk-mercader" />
        </span>
      )}
      {quienes.map((u, i) => {
        const def = ctx.catalog.units[u.unitId];
        if (!def) return null;
        const x = [centro.x - 130, centro.x - 40, centro.x + 110][i] ?? centro.x;
        const y = [centro.y + 30, centro.y + 58, centro.y + 40][i] ?? centro.y;
        return (
          <span
            key={u.key}
            className="cmk-unidad"
            style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
          >
            <SpriteUnidad
              unit={def}
              unitId={u.unitId}
              size={conArte ? 72 : 58}
              proporcional={conArte}
              espejo={i === 2}
            />
          </span>
        );
      })}
      <p className="cmk-bocadillo">{frase}</p>
    </div>
  );
}

/**
 * Mercado (ESP-011 §5.8; DEC-088): puestos por categoría en pestañas y, en cada uno, sus artículos con imagen,
 * efecto, a quién afecta y precio. Sin cesta: «Comprar» cobra y entrega al momento con la acción del núcleo
 * (`comprar` o `comprarPlaza`, las mismas que pagaba la cesta, una a una) y no se deshace. Antes de comprar se ve el
 * precio y las provisiones que quedarían; si no alcanza, el botón está apagado con el motivo. Si pide unidad u
 * objetivo, se elige y se compra. El mercado no tiene descanso. DEC-069, DEC-079.
 */
export function Mercado({ ctx, run, onComprar, onSalir, vistas = [] }: MercadoProps) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [hecha, setHecha] = useState<{ readonly texto: string; readonly precio: number } | null>(
    null,
  );
  const [detalle, setDetalle] = useState<string | null>(null);
  const [puestoVisto, setPuestoVisto] = useState<Puesto | null>(null);
  const p = run.pendiente;
  if (p?.fase !== "mercado") return null;
  const config = effectiveConfig(ctx, run.ascension);
  const legales = legalActions(ctx, run);
  const eleccionesDe = (id: string): Eleccion[] =>
    legales.flatMap((x) =>
      x.type === "comprar" && x.articuloId === id && (x.unidad ?? x.objetivo) !== undefined
        ? [
            {
              ...(x.unidad !== undefined ? { unidad: x.unidad } : {}),
              ...(x.objetivo !== undefined ? { objetivo: x.objetivo } : {}),
            },
          ]
        : [],
    );
  const conEleccion = (a: ArticuloMercado) =>
    a.pideUnidad || a.tipo === "quitarMaldicion" || a.tipo === "quitarAfliccion";
  const nombreDe = (c: Compra): string => {
    const a = p.articulos.find((x) => x.id === c.articuloId);
    const destino = [
      c.unidad ? nombreUnidad(run, c.unidad) : null,
      c.objetivo
        ? (reliquiaDef(ctx.config, c.objetivo)?.name ??
          ctx.config.aflicciones.lista.find((x) => x.id === c.objetivo)?.name ??
          c.objetivo)
        : null,
    ]
      .filter(Boolean)
      .join(": ");
    return `${a?.texto ?? c.articuloId}${destino ? ` (${destino})` : ""}`;
  };
  const comprar = (c: Compra) => {
    const precio = p.articulos.find((x) => x.id === c.articuloId)?.coste.provisiones ?? 0;
    setPidiendo(null);
    const r = onComprar(accionDe(c));
    if (!r?.ok) {
      setHecha(null);
      setFallo(
        `No se pudo comprar ${nombreDe(c)}: ${r ? motivoTexto(r.code) || r.message : "sin senda"}`,
      );
      return;
    }
    setFallo(null);
    setHecha({ texto: nombreDe(c), precio });
  };
  const orden: readonly Puesto[] = run.muertePermanente
    ? ["reclutas", "reliquias", "ensenanzas", "intendencia", "cuidados"]
    : ["reliquias", "ensenanzas", "intendencia", "cuidados", "reclutas"];
  const deUnPuesto = (puesto: Puesto) => p.articulos.filter((a) => PUESTO_DE[a.tipo] === puesto);
  const activo: Puesto =
    puestoVisto ?? orden.find((x) => deUnPuesto(x).length > 0) ?? orden[0] ?? "reliquias";
  const sprites = (keys: readonly string[]) =>
    keys.slice(0, 4).map((k) => {
      const u = run.compania.find((x) => x.key === k);
      const def = u ? ctx.catalog.units[u.unitId] : undefined;
      return u && def ? <SpriteUnidad key={k} unit={def} unitId={u.unitId} size={30} /> : null;
    });
  return (
    <main
      className="senda-mercado cmk-mercado"
      data-testid="senda-mercado"
      data-parada={p.paradaId}
    >
      <h2 className="cmk-titulo">
        <Icono id="ui.senda.mercado" size={24} /> Mercado
      </h2>
      <div className="cmk-arriba">
        <EscenaMercado ctx={ctx} run={run} frase={PUESTO_FRASE[activo]} />
        <Ventana
          como="aside"
          className="cmk-bolsa"
          data-testid="senda-mercado-bolsa"
          data-provisiones={run.provisiones}
          titulo={
            <>
              <Icono id="ui.recurso.prov" size={18} /> Provisiones
            </>
          }
        >
          <p className="cmk-provisiones" data-testid="senda-mercado-provisiones">
            {run.provisiones}
          </p>
          <p className="senda-nota">
            Cada compra se paga y se entrega al momento. No se puede deshacer.
          </p>
          {hecha && (
            <p
              role="status"
              className="cmk-hecha"
              data-testid="senda-mercado-comprado"
              data-precio={hecha.precio}
            >
              Comprado: {hecha.texto} (−{hecha.precio}).
            </p>
          )}
          {fallo && (
            <p className="aviso-error" role="alert" data-testid="senda-mercado-fallo">
              {fallo}
            </p>
          )}
          <BotonCartucho
            variante="principal"
            className="senda-principal"
            data-testid="senda-mercado-salir"
            onClick={onSalir}
          >
            Salir del mercado
          </BotonCartucho>
        </Ventana>
      </div>
      <Pestanas
        className="cmk-pestanas"
        etiqueta="Puestos del mercado"
        activa={activo}
        onCambiar={(id) => {
          setPuestoVisto(id as Puesto);
          setPidiendo(null);
        }}
        pestanas={orden.map((x) => ({
          id: x,
          icono: PUESTO_ICONO[x],
          texto: `${PUESTO_TEXTO[x]} (${deUnPuesto(x).length})`,
        }))}
      />
      {orden.map((puesto) => {
        const articulos = deUnPuesto(puesto);
        return (
          <section
            key={puesto}
            className="senda-puesto cmk-puesto"
            role="tabpanel"
            aria-label={PUESTO_TEXTO[puesto]}
            hidden={puesto !== activo}
            data-testid={`senda-puesto-${puesto}`}
            data-cantidad={articulos.length}
          >
            {articulos.length === 0 ? (
              <p className="senda-nota" data-testid={`senda-puesto-vacio-${puesto}`}>
                Hoy no hay
              </p>
            ) : (
              <ul className="cmk-articulos">
                {articulos.map((a) => {
                  const precio = a.coste.provisiones;
                  const quedarian = run.provisiones - precio;
                  // DEC-088: apagado con el motivo si el núcleo no lo ofrece o si ya no alcanzan las provisiones.
                  const puede = a.disponible && quedarian >= 0;
                  const motivo = a.disponible ? "PROVISIONES_INSUFICIENTES" : a.motivo;
                  const validas = eleccionesDe(a.id).flatMap((e) => (e.unidad ? [e.unidad] : []));
                  const destinatarios =
                    a.tipo === "reliquia" || a.tipo === "plaza"
                      ? run.compania.map((u) => u.key)
                      : validas;
                  return (
                    <li
                      key={a.id}
                      className={`c-ventana senda-articulo cmk-articulo${!puede && !a.vendido ? " senda-apagada cmk-articulo--apagado" : ""}${a.vendido ? " cmk-articulo--vendido" : ""}`}
                      data-testid={`senda-articulo-${a.id}`}
                      data-tipo={a.tipo}
                      data-precio={precio}
                      data-vendido={a.vendido ? "true" : "false"}
                      data-disponible={a.disponible ? "true" : "false"}
                    >
                      <span className="senda-articulo-imagen cmk-imagen">
                        <ImagenArticulo ctx={ctx} a={a} size={56} />
                      </span>
                      <h3 className="cmk-nombre">
                        {a.tipo === "recluta" || a.tipo === "reliquia" || a.tipo === "ensenanza"
                          ? `${ARTICULO_TIPO[a.tipo]}: ${a.texto}`
                          : a.texto}
                      </h3>
                      <div className="cmk-efecto">
                        {a.tipo === "ensenanza" && a.ensenanza ? (
                          <DetalleEnsenanza
                            ctx={ctx}
                            config={config}
                            tipo={a.ensenanza.tipo}
                            id={a.ensenanza.id}
                            testid={`senda-articulo-ensenanza-${a.id}`}
                          />
                        ) : (
                          <p>{detalleArticulo(ctx, a)}</p>
                        )}
                      </div>
                      <p className="cmk-destino" data-testid={`senda-articulo-destino-${a.id}`}>
                        <span className="cmk-destino-sprites">{sprites(destinatarios)}</span>
                        {aQuien(a)}
                      </p>
                      {a.tipo === "reliquia" && a.reliquiaId && (
                        <button
                          type="button"
                          className="senda-enlace c-boton--plano"
                          data-testid={`senda-articulo-detalle-${a.id}`}
                          onClick={() => setDetalle(a.reliquiaId ?? null)}
                        >
                          Ver detalle
                        </button>
                      )}
                      {a.tipo === "plaza" && (
                        <p className="senda-nota">
                          Más plazas o más fuerza: piénsalo con la comparación «¿Potenciar o
                          añadir?» de la pantalla de despliegue.
                        </p>
                      )}
                      <div className="cmk-pie">
                        {a.vendido ? (
                          <p
                            className="senda-nota cmk-vendido"
                            data-testid={`senda-articulo-vendido-${a.id}`}
                          >
                            Vendido.
                          </p>
                        ) : (
                          <>
                            <BotonCartucho
                              variante={puede ? "principal" : "normal"}
                              data-testid={`senda-comprar-${a.id}`}
                              disabled={!puede}
                              aria-expanded={conEleccion(a) ? pidiendo === a.id : undefined}
                              coste={
                                <>
                                  <Icono id="ui.recurso.prov" size={14} /> {precio}
                                </>
                              }
                              onClick={() =>
                                conEleccion(a)
                                  ? setPidiendo((x) => (x === a.id ? null : a.id))
                                  : comprar({ articuloId: a.id })
                              }
                            >
                              {conEleccion(a) ? "Comprar para…" : "Comprar"}
                            </BotonCartucho>
                            {puede && (
                              <span
                                className="senda-nota cmk-quedarian"
                                data-testid={`senda-articulo-quedarian-${a.id}`}
                                data-quedarian={quedarian}
                              >
                                Quedarían {quedarian}
                              </span>
                            )}
                          </>
                        )}
                        {!puede && !a.vendido && (
                          <p
                            className="senda-nota"
                            data-testid={`senda-articulo-motivo-${a.id}`}
                            data-motivo={motivo ?? ""}
                          >
                            {motivoCompra(run, motivo, precio)}
                          </p>
                        )}
                      </div>
                      {pidiendo === a.id && puede && a.tipo === "ensenanza" && a.ensenanza && (
                        <ElegirAprendiz
                          ctx={ctx}
                          run={run}
                          config={config}
                          tipo={a.ensenanza.tipo}
                          validas={validas}
                          testid={`senda-comprar-${a.id}`}
                          onElegir={(key) => comprar({ articuloId: a.id, unidad: key })}
                        />
                      )}
                      {pidiendo === a.id && puede && a.tipo !== "ensenanza" && (
                        <Elecciones
                          ctx={ctx}
                          run={run}
                          prefijo={`senda-comprar-${a.id}`}
                          elecciones={eleccionesDe(a.id)}
                          onElegir={(e) => comprar({ articuloId: a.id, ...e })}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      {detalle && (
        <PopupReliquia
          ctx={ctx}
          run={run}
          id={detalle}
          vistas={vistas}
          onCerrar={() => setDetalle(null)}
        />
      )}
    </main>
  );
}

// ── Mal encuentro ───────────────────────────────────────────────────────────────────────────────

const DESCANSO_TEXTO = {
  alto: "un alto",
  acamparAlba: "la acampada hasta el alba",
  acamparOcaso: "la acampada hasta el ocaso",
} as const;

interface MalEncuentroProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly onElegir: (opcionId: string, unidad?: string) => void;
}

/**
 * Mal encuentro (ESP-008 §8.5): sale sin elegirlo al marchar de noche o al acampar al raso. Enseña el texto, la
 * unidad afectada (sorteada por el núcleo) y las dos opciones con su efecto; después se completa lo que quedó en
 * curso (la marcha o el descanso). DEC-061.
 */
export function MalEncuentro({ ctx, run, onElegir }: MalEncuentroProps) {
  const p = run.pendiente;
  if (p?.fase !== "malEncuentro") return null;
  const def = ctx.config.malosEncuentros.lista.find((e) => e.id === p.encuentroId);
  const afectada = p.unidadAzar ? run.compania.find((u) => u.key === p.unidadAzar) : undefined;
  const destino = p.destino ? run.paradas[p.destino] : undefined;
  return (
    <main
      className="senda-mal-encuentro"
      data-testid="senda-mal-encuentro"
      data-encuentro={p.encuentroId}
      data-origen={p.origen}
      data-unidad={p.unidadAzar ?? ""}
    >
      <h2>
        <Icono id="ui.senda.malencuentro" size={24} /> Mal encuentro: {def?.name ?? p.encuentroId}
      </h2>
      <p className="senda-nota" data-testid="senda-mal-encuentro-origen">
        {p.origen === "marcha"
          ? `Te ha salido al marchar de noche${destino ? ` hacia la etapa ${destino.etapa}` : ""}; tras resolverlo, la marcha sigue (${formatTramos(p.enCurso.tramos)}).`
          : `Te ha salido al acampar al raso; tras resolverlo, termina ${p.descanso ? DESCANSO_TEXTO[p.descanso] : "el descanso"}${p.enCurso.pagado ? "" : " (sin provisiones: no cura)"}.`}
      </p>
      <p data-testid="senda-encuentro-texto">{p.texto}</p>
      {afectada && (
        <p
          className="senda-aviso"
          data-testid="senda-mal-encuentro-unidad"
          data-unidad={afectada.key}
        >
          Afecta a {afectada.nombre} ({ctx.catalog.units[afectada.unitId]?.name ?? afectada.unitId}
          ).
        </p>
      )}
      <p>Elige el mal menor:</p>
      <Opciones
        ctx={ctx}
        run={run}
        opciones={p.opciones}
        prefijo="senda-opcion"
        onElegir={onElegir}
        {...(afectada ? { azar: afectada.nombre } : {})}
      />
    </main>
  );
}

/**
 * Paradas que no son de combate (ESP-008 §8.1, §8.3 y §8.4): campamento, mercado y encrucijada. Cada opción
 * enseña su coste y sus efectos antes de elegirla, y las que no están disponibles explican por qué. Las opciones,
 * los precios y las unidades válidas salen del núcleo (`pendiente` y `legalActions`). DEC-060, DEC-061.
 */
import { useState, type ReactNode } from "react";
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
import { describirCoste, describirEfecto, reliquiaDef } from "../../game/senda/efectos";
import { formatTramos, motivoTexto } from "../../game/senda/format";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import { TarjetaDescanso } from "./Mapa";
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

/** Botones para elegir la unidad (y el objetivo) de una opción que la pide. */
function Elecciones({
  ctx,
  run,
  prefijo,
  elecciones,
  onElegir,
}: {
  ctx: SendaCtx;
  run: RunState;
  prefijo: string;
  elecciones: readonly Eleccion[];
  onElegir: (e: Eleccion) => void;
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
            {[e.unidad ? nombreUnidad(run, e.unidad) : null, objetivo].filter(Boolean).join(": ")}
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
    <ul className="senda-lista">
      {opciones.map((o) => {
        const ens = ensenanzaDe(o);
        return (
          <li
            key={o.id}
            className="senda-tarjeta"
            data-testid={`${prefijo}-ficha-${o.id}`}
            data-disponible={o.disponible ? "true" : "false"}
          >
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
              Coste: {describirCoste(o)}
            </p>
            {o.efectos.length > 0 && (
              <ul data-testid={`${prefijo}-efectos-${o.id}`}>
                {o.efectos.map((e, i) =>
                  e.kind === "azar" ? (
                    <li
                      key={i}
                      className="senda-aviso"
                      data-testid={`${prefijo}-azar-${o.id}`}
                      data-prob={e.prob}
                    >
                      {describirEfecto(ctx, e, azar)}
                    </li>
                  ) : (
                    <li key={i}>{describirEfecto(ctx, e, azar)}</li>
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
      <h2>Encrucijada: {def?.name ?? p.encuentroId}</h2>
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
  const p = run.pendiente;
  if (p?.fase !== "campamento") return null;
  const quita = effectiveConfig(ctx, run.ascension).descansos.campamento.quitaAflicciones;
  const e = p.entrenar;
  const elecciones: Eleccion[] = legalActions(ctx, run).flatMap((a) =>
    a.type === "campamento" && a.accion === "entrenar" && a.unidad !== undefined
      ? [{ unidad: a.unidad }]
      : [],
  );
  return (
    <main className="senda-campamento" data-testid="senda-campamento" data-parada={p.paradaId}>
      <h2>Campamento</h2>
      <p>
        Aquí se elige una sola cosa: un descanso seguro y más barato, entrenar o seguir de largo.
        Descansar aquí no gasta el descanso del mapa antes de la marcha siguiente. Antes puedes
        comprar una plaza de despliegue
        {p.recluta ? " o sumar un recluta a la compañía" : ""}.
      </p>
      <ul className="senda-lista">
        {p.descansos.map((o) => (
          <TarjetaDescanso
            key={o.descanso}
            ctx={ctx}
            run={run}
            o={o}
            prefijo="senda-campamento"
            onElegir={(d) => onAccion(d)}
            onPrevisualizar={onPrevisualizar}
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
          className="senda-tarjeta"
          data-testid="senda-campamento-ficha-entrenar"
          data-coste={e.coste.provisiones}
          data-tramos={e.coste.tramos}
        >
          <h3>{e.texto}</h3>
          <ul>
            <li>Coste: {describirCoste(e)}</li>
            {e.efectos.map((x, i) => (
              <li key={i}>{describirEfecto(ctx, x)}</li>
            ))}
          </ul>
          <button
            type="button"
            data-testid="senda-campamento-entrenar"
            disabled={!e.disponible}
            onClick={() => setPidiendo(true)}
          >
            Elegir unidad…
          </button>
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
            />
          )}
        </li>
        <li
          className="senda-tarjeta"
          data-testid="senda-campamento-ficha-plaza"
          data-precio={p.plaza?.coste.provisiones ?? ""}
          data-disponible={p.plaza?.disponible ? "true" : "false"}
        >
          <h3>
            <Icono id="ui.recurso.plaza" size={18} /> Plaza de despliegue
          </h3>
          {p.plaza ? (
            <>
              <p>
                {p.plaza.texto} · Precio: {p.plaza.coste.provisiones} provisiones
              </p>
              <button
                type="button"
                data-testid="senda-campamento-plaza"
                disabled={!p.plaza.disponible}
                onClick={() => setPlaza(true)}
              >
                Comprar plaza
              </button>
              {!p.plaza.disponible && (
                <p className="senda-nota" data-testid="senda-campamento-motivo-plaza">
                  {motivoCompra(run, p.plaza.motivo, p.plaza.coste.provisiones)}
                </p>
              )}
            </>
          ) : (
            <p className="senda-nota" data-testid="plazas-maximo">
              Máximo de plazas
            </p>
          )}
          <ConfirmarPlaza
            ctx={ctx}
            run={run}
            abierta={plaza}
            onCerrar={() => setPlaza(false)}
            onComprar={() => onComprar({ type: "comprarPlaza" })}
          />
        </li>
        {p.recluta && (
          <li
            className="senda-tarjeta"
            data-testid="senda-campamento-ficha-recluta"
            data-precio={p.recluta.coste.provisiones}
            data-vendido={p.recluta.vendido ? "true" : "false"}
          >
            <h3>
              <Icono id="ui.senda.recluta" size={18} /> Recluta: {p.recluta.texto}
            </h3>
            <p>{detalleArticulo(ctx, p.recluta)}</p>
            <p>Precio: {p.recluta.coste.provisiones} provisiones</p>
            {p.recluta.vendido ? (
              <p className="senda-nota">Ya se ha unido a la compañía.</p>
            ) : (
              <button
                type="button"
                data-testid="senda-campamento-recluta"
                disabled={!p.recluta.disponible}
                onClick={() =>
                  p.recluta && onComprar({ type: "comprar", articuloId: p.recluta.id })
                }
              >
                Reclutar
              </button>
            )}
            {!p.recluta.disponible && !p.recluta.vendido && (
              <p className="senda-nota" data-testid="senda-campamento-motivo-recluta">
                {motivoCompra(run, p.recluta.motivo, p.recluta.coste.provisiones)}
              </p>
            )}
          </li>
        )}
      </ul>
      <button
        type="button"
        className="senda-principal"
        data-testid="senda-campamento-seguir"
        onClick={() => onAccion("seguir")}
      >
        Seguir de largo (no gasta tramos ni provisiones)
      </button>
    </main>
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

function detalleArticulo(ctx: SendaCtx, a: ArticuloMercado): ReactNode {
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
  readonly onComprar: (action: Extract<RunAction, { type: "comprar" | "comprarPlaza" }>) => void;
  readonly onSalir: () => void;
}

export function Mercado({ ctx, run, onComprar, onSalir }: MercadoProps) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const [plaza, setPlaza] = useState(false);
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
  return (
    <main className="senda-mercado" data-testid="senda-mercado" data-parada={p.paradaId}>
      <h2>Mercado</h2>
      <p>Con tus {run.provisiones} provisiones no alcanza para todo: elige qué compras.</p>
      <ul className="senda-lista">
        {p.articulos.map((a) => (
          <li
            key={a.id}
            className="senda-tarjeta"
            data-testid={`senda-articulo-${a.id}`}
            data-tipo={a.tipo}
            data-precio={a.coste.provisiones}
            data-vendido={a.vendido ? "true" : "false"}
            data-disponible={a.disponible ? "true" : "false"}
          >
            <h3>
              {a.tipo === "recluta" || a.tipo === "reliquia" || a.tipo === "ensenanza"
                ? `${ARTICULO_TIPO[a.tipo]}: ${a.texto}`
                : a.texto}
            </h3>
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
            <p>Precio: {a.coste.provisiones} provisiones</p>
            {a.vendido ? (
              <p className="senda-nota" data-testid={`senda-articulo-vendido-${a.id}`}>
                Vendido.
              </p>
            ) : (
              <button
                type="button"
                data-testid={`senda-comprar-${a.id}`}
                disabled={!a.disponible}
                onClick={() =>
                  a.tipo === "plaza"
                    ? setPlaza(true)
                    : conEleccion(a)
                      ? setPidiendo(a.id)
                      : onComprar({ type: "comprar", articuloId: a.id })
                }
              >
                {conEleccion(a) ? "Comprar para…" : "Comprar"}
              </button>
            )}
            {!a.disponible && !a.vendido && (
              <p
                className="senda-nota"
                data-testid={`senda-articulo-motivo-${a.id}`}
                data-motivo={a.motivo ?? ""}
              >
                {motivoCompra(run, a.motivo, a.coste.provisiones)}
              </p>
            )}
            {pidiendo === a.id && a.disponible && a.tipo === "ensenanza" && a.ensenanza && (
              <ElegirAprendiz
                ctx={ctx}
                run={run}
                config={config}
                tipo={a.ensenanza.tipo}
                validas={eleccionesDe(a.id).flatMap((e) => (e.unidad ? [e.unidad] : []))}
                testid={`senda-comprar-${a.id}`}
                onElegir={(key) => {
                  setPidiendo(null);
                  onComprar({ type: "comprar", articuloId: a.id, unidad: key });
                }}
              />
            )}
            {pidiendo === a.id && a.disponible && a.tipo !== "ensenanza" && (
              <Elecciones
                ctx={ctx}
                run={run}
                prefijo={`senda-comprar-${a.id}`}
                elecciones={eleccionesDe(a.id)}
                onElegir={(e) => {
                  setPidiendo(null);
                  onComprar({ type: "comprar", articuloId: a.id, ...e });
                }}
              />
            )}
          </li>
        ))}
      </ul>
      <ConfirmarPlaza
        ctx={ctx}
        run={run}
        abierta={plaza}
        onCerrar={() => setPlaza(false)}
        onComprar={() => onComprar({ type: "comprarPlaza" })}
      />
      <button
        type="button"
        className="senda-principal"
        data-testid="senda-mercado-salir"
        onClick={onSalir}
      >
        Salir del mercado
      </button>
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
      <h2>Mal encuentro: {def?.name ?? p.encuentroId}</h2>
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

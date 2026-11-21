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
import { TarjetaDescanso } from "./Mapa";
import { Retrato } from "../base/Retrato";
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
      <h2>
        <Icono id="ui.senda.campamento" size={24} /> Campamento
      </h2>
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
          <h3>
            <Icono id="ui.recurso.exp" size={18} /> {e.texto}
          </h3>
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
            <ImagenArticulo ctx={ctx} a={p.recluta} />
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

/** Una línea de la cesta: el artículo y, si la pide, su unidad u objetivo. */
interface EnCesta extends Eleccion {
  readonly articuloId: string;
}

const accionDe = (c: EnCesta): Extract<RunAction, { type: "comprar" | "comprarPlaza" }> =>
  c.articuloId === "plaza"
    ? { type: "comprarPlaza" }
    : {
        type: "comprar",
        articuloId: c.articuloId,
        ...(c.unidad !== undefined ? { unidad: c.unidad } : {}),
        ...(c.objetivo !== undefined ? { objetivo: c.objetivo } : {}),
      };

/** Imagen de un artículo: el retrato del recluta, la ficha de la reliquia o el icono de su tipo. */
function ImagenArticulo({ ctx, a }: { ctx: SendaCtx; a: ArticuloMercado }) {
  if (a.tipo === "recluta" && a.unidad) {
    const u = ctx.catalog.units[a.unidad.unitId];
    if (u)
      return (
        <Retrato unit={u} unitId={a.unidad.unitId} bando="compania" size={48} etiqueta={u.name} />
      );
  }
  if (a.tipo === "reliquia" && a.reliquiaId) {
    const def = reliquiaDef(ctx.config, a.reliquiaId);
    if (def) return <FichaReliquia def={def} estado="descubierta" size={40} />;
  }
  return <Icono id={ICONO_ARTICULO[a.tipo]} size={40} />;
}

/** A quién afecta un artículo, antes de elegir destinatario. */
function aQuien(a: ArticuloMercado): string {
  if (a.tipo === "recluta") return "Se une a la compañía";
  if (a.tipo === "reliquia" || a.tipo === "plaza") return "Toda la compañía";
  if (a.tipo === "quitarMaldicion") return "La maldición que elijas";
  return "La unidad que elijas";
}

/**
 * Mercado (ESP-011 §5.8; BRIEF-C, C2-08 y regla cerrada 18): puestos por categoría con imagen, destinatario y precio,
 * y una cesta. Pulsar un artículo lo mete o lo saca de la cesta (si pide unidad u objetivo, se elige al meterlo); la
 * cesta enseña provisiones − total = resto y avisa si no alcanza. Al pagar se aplican las compras en orden con el
 * núcleo; si una falla, se detiene y lo dice. El mercado no tiene descanso. DEC-069, DEC-079.
 */
export function Mercado({ ctx, run, onComprar, onSalir, vistas = [] }: MercadoProps) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const [cesta, setCesta] = useState<readonly EnCesta[]>([]);
  const [fallo, setFallo] = useState<string | null>(null);
  const [pagadas, setPagadas] = useState<number | null>(null);
  const [detalle, setDetalle] = useState<string | null>(null);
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
  const precio = (id: string) => p.articulos.find((a) => a.id === id)?.coste.provisiones ?? 0;
  const enCesta = (id: string) => cesta.find((c) => c.articuloId === id);
  const meter = (c: EnCesta) => {
    setCesta((xs) => [...xs.filter((x) => x.articuloId !== c.articuloId), c]);
    setPidiendo(null);
    setFallo(null);
    setPagadas(null);
  };
  const sacar = (id: string) => {
    setCesta((xs) => xs.filter((x) => x.articuloId !== id));
    setFallo(null);
    setPagadas(null);
  };
  const total = cesta.reduce((n, c) => n + precio(c.articuloId), 0);
  const resto = run.provisiones - total;
  const nombreDe = (c: EnCesta): string => {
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
  const pagar = () => {
    let hechas = 0;
    for (const c of cesta) {
      const r = onComprar(accionDe(c));
      if (!r?.ok) {
        setFallo(
          `No se pudo comprar ${nombreDe(c)}: ${r ? motivoTexto(r.code) || r.message : "sin senda"} Se ${hechas === 1 ? "ha comprado 1 artículo" : `han comprado ${hechas} artículos`} y la compra se ha detenido.`,
        );
        setCesta(cesta.slice(hechas));
        setPagadas(hechas);
        return;
      }
      hechas++;
    }
    setCesta([]);
    setFallo(null);
    setPagadas(hechas);
  };
  const orden: readonly Puesto[] = run.muertePermanente
    ? ["reclutas", "reliquias", "ensenanzas", "intendencia", "cuidados"]
    : ["reliquias", "ensenanzas", "intendencia", "cuidados", "reclutas"];
  return (
    <main className="senda-mercado" data-testid="senda-mercado" data-parada={p.paradaId}>
      <h2>
        <Icono id="ui.senda.mercado" size={24} /> Mercado
      </h2>
      <p>Con tus {run.provisiones} provisiones no alcanza para todo: llena la cesta y paga.</p>
      <div className="senda-mercado-cuerpo">
        <div className="senda-puestos">
          {orden.map((puesto) => {
            const articulos = p.articulos.filter((a) => PUESTO_DE[a.tipo] === puesto);
            return (
              <section
                key={puesto}
                className="senda-puesto"
                data-testid={`senda-puesto-${puesto}`}
                data-cantidad={articulos.length}
              >
                <h3>
                  <Icono id={PUESTO_ICONO[puesto]} size={20} /> {PUESTO_TEXTO[puesto]}
                </h3>
                {articulos.length === 0 ? (
                  <p className="senda-nota" data-testid={`senda-puesto-vacio-${puesto}`}>
                    Hoy no hay
                  </p>
                ) : (
                  <ul className="senda-lista">
                    {articulos.map((a) => {
                      const c = enCesta(a.id);
                      return (
                        <li
                          key={a.id}
                          className={`senda-tarjeta senda-articulo${c ? " senda-articulo--en-cesta" : ""}${!a.disponible && !a.vendido ? " senda-apagada" : ""}`}
                          data-testid={`senda-articulo-${a.id}`}
                          data-tipo={a.tipo}
                          data-precio={a.coste.provisiones}
                          data-vendido={a.vendido ? "true" : "false"}
                          data-disponible={a.disponible ? "true" : "false"}
                          data-en-cesta={c ? "true" : "false"}
                        >
                          <span className="senda-articulo-imagen">
                            <ImagenArticulo ctx={ctx} a={a} />
                          </span>
                          <div>
                            <h4>
                              {a.tipo === "recluta" ||
                              a.tipo === "reliquia" ||
                              a.tipo === "ensenanza"
                                ? `${ARTICULO_TIPO[a.tipo]}: ${a.texto}`
                                : a.texto}
                            </h4>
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
                            <p
                              className="senda-nota"
                              data-testid={`senda-articulo-destino-${a.id}`}
                            >
                              {c && (c.unidad || c.objetivo) ? `Para: ${nombreDe(c)}` : aQuien(a)}
                            </p>
                            <p>
                              <Icono id="ui.recurso.prov" size={16} /> {a.coste.provisiones}{" "}
                              provisiones
                            </p>
                            {a.tipo === "reliquia" && a.reliquiaId && (
                              <button
                                type="button"
                                className="senda-enlace"
                                data-testid={`senda-articulo-detalle-${a.id}`}
                                onClick={() => setDetalle(a.reliquiaId ?? null)}
                              >
                                Ver detalle
                              </button>
                            )}
                            {a.vendido ? (
                              <p
                                className="senda-nota"
                                data-testid={`senda-articulo-vendido-${a.id}`}
                              >
                                Vendido.
                              </p>
                            ) : c ? (
                              <button
                                type="button"
                                data-testid={`senda-comprar-${a.id}`}
                                aria-pressed="true"
                                onClick={() => sacar(a.id)}
                              >
                                Sacar de la cesta
                              </button>
                            ) : (
                              <button
                                type="button"
                                data-testid={`senda-comprar-${a.id}`}
                                aria-pressed="false"
                                disabled={!a.disponible}
                                onClick={() =>
                                  conEleccion(a) ? setPidiendo(a.id) : meter({ articuloId: a.id })
                                }
                              >
                                {conEleccion(a) ? "A la cesta para…" : "A la cesta"}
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
                            {a.tipo === "plaza" && (
                              <p className="senda-nota">
                                Más plazas o más fuerza: piénsalo con la comparación «¿Potenciar o
                                añadir?» de la pantalla de despliegue.
                              </p>
                            )}
                            {pidiendo === a.id &&
                              !c &&
                              a.disponible &&
                              a.tipo === "ensenanza" &&
                              a.ensenanza && (
                                <ElegirAprendiz
                                  ctx={ctx}
                                  run={run}
                                  config={config}
                                  tipo={a.ensenanza.tipo}
                                  validas={eleccionesDe(a.id).flatMap((e) =>
                                    e.unidad ? [e.unidad] : [],
                                  )}
                                  testid={`senda-comprar-${a.id}`}
                                  onElegir={(key) => meter({ articuloId: a.id, unidad: key })}
                                />
                              )}
                            {pidiendo === a.id && !c && a.disponible && a.tipo !== "ensenanza" && (
                              <Elecciones
                                ctx={ctx}
                                run={run}
                                prefijo={`senda-comprar-${a.id}`}
                                elecciones={eleccionesDe(a.id)}
                                onElegir={(e) => meter({ articuloId: a.id, ...e })}
                              />
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
        <aside
          className="senda-tarjeta senda-cesta"
          data-testid="senda-cesta"
          data-cantidad={cesta.length}
          data-total={total}
          data-resto={resto}
        >
          <h3>
            <Icono id="ui.senda.cofre" size={20} /> Cesta
          </h3>
          {cesta.length === 0 ? (
            <p className="senda-nota" data-testid="senda-cesta-vacia">
              La cesta está vacía: pulsa un artículo para meterlo.
            </p>
          ) : (
            <ul className="senda-lista">
              {cesta.map((c) => (
                <li key={c.articuloId} data-testid={`senda-cesta-${c.articuloId}`}>
                  {nombreDe(c)} · {precio(c.articuloId)}{" "}
                  <button
                    type="button"
                    className="senda-enlace"
                    data-testid={`senda-cesta-sacar-${c.articuloId}`}
                    aria-label={`Sacar ${nombreDe(c)} de la cesta`}
                    onClick={() => sacar(c.articuloId)}
                  >
                    <Icono id="ui.accion.menos" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p data-testid="senda-cesta-cuenta">
            <Icono id="ui.recurso.prov" size={16} /> {run.provisiones} − {total} ={" "}
            <strong className={resto < 0 ? "senda-empeora" : undefined}>{resto}</strong>
          </p>
          {resto < 0 && (
            <p
              className="senda-aviso senda-empeora"
              role="alert"
              data-testid="senda-cesta-no-alcanza"
            >
              No alcanza: faltan {-resto} provisiones. Al pagar se compra en orden hasta donde
              llegue.
            </p>
          )}
          {cesta.length > 0 && (
            <button
              type="button"
              className="senda-principal"
              data-testid="senda-cesta-pagar"
              onClick={pagar}
            >
              Pagar {total} provisiones
            </button>
          )}
          {fallo && (
            <p className="aviso-error" role="alert" data-testid="senda-cesta-fallo">
              {fallo}
            </p>
          )}
          {!fallo && pagadas !== null && pagadas > 0 && (
            <p role="status" data-testid="senda-cesta-pagada">
              Compra hecha: {pagadas === 1 ? "1 artículo" : `${pagadas} artículos`}.
            </p>
          )}
        </aside>
      </div>
      {detalle && (
        <PopupReliquia
          ctx={ctx}
          run={run}
          id={detalle}
          vistas={vistas}
          onCerrar={() => setDetalle(null)}
        />
      )}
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

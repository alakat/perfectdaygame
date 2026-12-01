/**
 * Antes, durante y después de una batalla de La Senda (ESP-008 §11.1; ESP-011 §5.6 y §5.8). La pantalla previa
 * enseña el rival del asalto en curso, el mapa, la luz con sus ajustes en los dos bandos y las plazas de
 * despliegue; la batalla es la pantalla de partida de siempre con el marco del color de la franja y el medidor del
 * tramo; al terminar se llama una vez a `resolveBattle` y se enseñan los tramos gastados, la Experiencia por unidad
 * y las muertes o caídas. DEC-054, DEC-059, DEC-065, DEC-066, DEC-069, DEC-079, DEC-080.
 */
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { profileById } from "@perfectday/ai";
import type { Attrs, GameMap } from "@perfectday/content";
import { deployableCells } from "@perfectday/protocol";
import type { Cell, DomainEvent, MatchState } from "@perfectday/rules-core";
import {
  battleStretches,
  effectiveConfig,
  rivalCatalog,
  rivalDeployment,
  runCatalog,
  slotAt,
  slotOffer,
  typicalRecruit,
  unitMaxPv,
  utPerStretch,
  type BattleSetup,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { BattleReport } from "../../game/battleReport";
import {
  COLOR_FRANJA,
  formatAjuste,
  formatMomento,
  formatTramos,
  LUZ_TEXTO,
  motivoTexto,
} from "../../game/senda/format";
import { Icono } from "../base/Icono";
import { Popup } from "../base/Popup";
import { Ajustes, AsaltosRival, AvisosRival, IconoLuz, RelojTramos, SelloModo } from "./comun";
import { Retrato } from "../base/Retrato";
import { bajasTexto, ExperienciaGanada } from "./Fases";
import { Ventana } from "../cartucho"; // EXP-CARTUCHO carril C (tras la batalla)
import { EscenaIso, Lapida } from "../cartucho/EscenaIso"; // EXP-CARTUCHO carril C
import { eventosUltimaBatalla } from "../../game/senda/botin";
import type { StorageLike } from "../../game/dailyChallenge";
import {
  alcancePerdido,
  describirEnsenanza,
  ensenanzasEnBatalla,
  numerosEntrada,
  unidadEnBatalla,
} from "../../game/senda/ensenanzas";
import { sendaConnectionOptions } from "../../game/senda/session";
import { loadBattleLog, saveBattleLog } from "../../game/senda/storage";
import type { MatchOptions } from "../../game/setup";
import { LocalConnection } from "../../net/LocalConnection";
import { BattleReportTable } from "../BattleReportTable";

const MatchScreen = lazy(() => import("../MatchScreen").then((m) => ({ default: m.MatchScreen })));

const TIPO_TEXTO = { batalla: "Batalla", elite: "Élite", jefe: "Jefe del acto" } as const;
const ICONO_PARADA_COMBATE = {
  batalla: "ui.senda.batalla",
  elite: "ui.senda.elite",
  jefe: "ui.senda.jefe",
} as const;

interface DespliegueProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  /** Sin `casillas`, el núcleo coloca las unidades con el despliegue automático. */
  readonly onDesplegar: (unidades: readonly string[], casillas?: readonly Cell[]) => void;
  /** Abre la ficha de una unidad de la compañía. */
  readonly onFicha?: (key: string) => void;
  /** Abre la ficha de una unidad rival. */
  readonly onFichaRival?: (unitId: string, rank: number) => void;
}

/** Unidades de la compañía que la pantalla propone desplegar (BRIEF-C, regla cerrada 21). */
export function propuestaDespliegue(run: RunState): readonly string[] {
  const p = run.pendiente;
  if (p?.fase !== "despliegue") return [];
  return run.compania
    .filter((u) => !p.bloqueadas.includes(u.key))
    .slice(0, p.maximo)
    .map((u) => u.key);
}

export function Despliegue({ ctx, run, onDesplegar, onFicha, onFichaRival }: DespliegueProps) {
  const p = run.pendiente;
  const [elegidas, setElegidas] = useState<readonly string[]>(() => propuestaDespliegue(run));
  const [colocadas, setColocadas] = useState<Readonly<Record<string, Cell>>>({});
  const [llenas, setLlenas] = useState(false);
  const [candado, setCandado] = useState(false);
  if (p?.fase !== "despliegue") return null;
  const perfil = profileById(p.rival.profileId);
  const mapa = ctx.maps.find((m) => m.id === p.mapId);
  const asaltoActual = p.rival.asaltos[p.asalto - 1];
  const unidadesRival = asaltoActual?.units ?? [];
  const rcat = rivalCatalog(ctx);
  const oferta = slotOffer(ctx, run);
  const relevo = p.asalto > 1;
  const alternar = (key: string) => {
    if (p.bloqueadas.includes(key)) return;
    if (!elegidas.includes(key) && elegidas.length >= p.maximo) {
      setLlenas(true);
      return;
    }
    setLlenas(false);
    setElegidas((xs) => (xs.includes(key) ? xs.filter((k) => k !== key) : [...xs, key]));
    setColocadas((c) => Object.fromEntries(Object.entries(c).filter(([k]) => k !== key)));
  };
  const orden = run.compania.map((u) => u.key).filter((k) => elegidas.includes(k));
  const nColocadas = orden.filter((k) => colocadas[k]).length;
  const aMano = nColocadas > 0;
  const completo = nColocadas === orden.length;
  const modificador = p.modificador
    ? ctx.config.modificadores.find((m) => m.id === p.modificador)
    : undefined;
  // Catálogo con el que se librará la batalla (enseñanzas de luz con los números de esta luz y, de noche, el
  // alcance reducido); de noche se compara con el de día para avisar de qué armas pierden alcance (ESP-008 §7.4).
  const config = effectiveConfig(ctx, run.ascension);
  const cat = runCatalog(ctx, run, p.luz);
  const catDia = p.luz === "noche" ? runCatalog(ctx, run, "dia") : null;
  const perdidoPropio = (key: string) => {
    const u = run.compania.find((x) => x.key === key);
    return u && catDia ? alcancePerdido(catDia, cat, unidadEnBatalla(cat, u)) : [];
  };
  const perdidoRival = (unitId: string) => (catDia ? alcancePerdido(catDia, cat, unitId) : []);
  const avisoAlcance = (lista: ReturnType<typeof perdidoPropio>, testid: string) =>
    lista.length === 0 ? null : (
      <span className="senda-aviso senda-alcance-noche" data-testid={testid}>
        {" "}
        <IconoLuz luz="noche" /> de noche se ve peor:{" "}
        {lista.map((w, i) => (
          <span key={w.id} data-arma={w.id} data-antes={w.antes} data-ahora={w.ahora}>
            {w.nombre} alcance máximo {w.antes} → {w.ahora}
            {i < lista.length - 1 ? ", " : ""}
          </span>
        ))}
      </span>
    );
  const conAlcancePerdido =
    catDia !== null &&
    (run.compania.some((u) => perdidoPropio(u.key).length > 0) ||
      unidadesRival.some((u) => perdidoRival(u.unitId).length > 0));
  const precioDe = (n: number) => oferta.precios.find((x) => x.plaza === n)?.precio ?? null;
  const motivoEmpezar =
    orden.length === 0
      ? motivoTexto("DESPLIEGUE_VACIO")
      : aMano && !completo
        ? "Coloca todas las unidades elegidas o pulsa «Despliegue automático»."
        : null;

  return (
    <main
      className="senda-despliegue"
      data-testid="senda-despliegue"
      data-luz={p.luz}
      data-parada={p.paradaId}
      data-tipo={p.tipo}
      data-asalto={p.asalto}
      data-asaltos={p.asaltos}
      data-relevo={relevo ? "true" : "false"}
    >
      <h2>
        <Icono id={ICONO_PARADA_COMBATE[p.tipo]} size={28} /> {TIPO_TEXTO[p.tipo]}: {p.rival.name}
        {relevo && " · relevo"}
      </h2>
      {p.asaltos > 1 && (
        <p
          className={relevo ? "senda-aviso" : undefined}
          data-testid={`asalto-${p.asalto}`}
          data-asalto={p.asalto}
          data-asaltos={p.asaltos}
        >
          <Icono id="ui.senda.asalto" size={18} /> Asalto {p.asalto} de {p.asaltos}
          {relevo
            ? ": relevo. Las caídas en esta parada no pueden volver a entrar; las demás conservan sus PV."
            : ": los PV y las bajas se arrastran de un asalto al siguiente."}
        </p>
      )}
      <p data-testid="senda-batalla-luz" data-luz={p.luz} data-reloj={p.reloj}>
        Empieza el {formatMomento(config, p.reloj).toLowerCase()} con <IconoLuz luz={p.luz} /> luz
        de {LUZ_TEXTO[p.luz]}; la luz no cambia mientras dure la batalla.
      </p>
      <p className="senda-aviso senda-en-juego" data-testid="senda-en-juego">
        <Icono id="ui.combate.peligro" size={18} /> Si pierdes, la senda termina
        {run.muertePermanente ? " y quien caiga no vuelve" : ""}.{" "}
        <SelloModo muertePermanente={run.muertePermanente} />
      </p>
      {conAlcancePerdido && (
        <p className="senda-aviso" data-testid="senda-alcance-noche">
          <IconoLuz luz="noche" /> La batalla empieza de noche: de noche se ve peor y las armas de
          largo alcance de los dos bandos pierden alcance (marcadas abajo).
        </p>
      )}
      {p.rival.refuerzosPlazo > 0 && (
        <p
          className="senda-aviso"
          role="alert"
          data-testid="senda-aviso-recargo"
          data-refuerzos={p.rival.refuerzosPlazo}
        >
          <Icono id="ui.tiempo.plazo" size={18} /> Has pasado el plazo: el rival trae{" "}
          {p.rival.refuerzosPlazo} {p.rival.refuerzosPlazo === 1 ? "refuerzo" : "refuerzos"}.
        </p>
      )}
      <div className="senda-previa">
        <section className="senda-tarjeta senda-previa-rival" data-testid="senda-previa-rival">
          <h3>Rival</h3>
          <p data-testid="senda-rival" data-perfil={p.rival.profileId}>
            <strong>{p.rival.name}</strong> · perfil {perfil.name}: {perfil.description}
          </p>
          <AvisosRival ctx={ctx} rival={p.rival} testid="senda-previa-avisos" />
          <AsaltosRival
            ctx={ctx}
            rival={p.rival}
            testid="senda-previa-asaltos"
            actual={p.asalto}
            {...(onFichaRival ? { onFicha: onFichaRival } : {})}
          />
          <p data-testid="senda-mapa-batalla" data-mapa={p.mapId}>
            Mapa: {mapa?.name ?? p.mapId}
          </p>
          <p data-testid="senda-modificador" data-modificador={p.modificador ?? ""}>
            Modificador de la batalla:{" "}
            {modificador ? (
              <>
                <strong>{modificador.name}</strong> · {modificador.description}
              </>
            ) : (
              "ninguno"
            )}
          </p>
          <h4 data-testid="senda-rival-numero" data-unidades={unidadesRival.length}>
            {p.asaltos > 1 ? `Asalto ${p.asalto}: ` : "En el campo: "}
            {unidadesRival.length} {unidadesRival.length === 1 ? "unidad" : "unidades"}
            {asaltoActual && asaltoActual.despliegue !== "zona"
              ? " · despliega fuera de su zona"
              : ""}
          </h4>
          <ul className="senda-unidades senda-rival-lista" data-testid="senda-rival-unidades">
            {unidadesRival.map((u, i) => {
              const def = rcat.units[u.unitId];
              const pv = p.pvRival?.[String(i)];
              return (
                <li
                  key={i}
                  data-testid={`senda-rival-${i}`}
                  data-unidad={u.unitId}
                  data-sentencia={u.sentencia ? "true" : "false"}
                  data-pv={pv ?? ""}
                >
                  {def && <Retrato unit={def} unitId={u.unitId} bando="rival" size={32} />}{" "}
                  {def?.name ?? u.unitId} R{u.rank}
                  {pv !== undefined && (
                    <span className="senda-nota" data-testid={`senda-rival-pv-${i}`}>
                      {" "}
                      · <Icono id="ui.recurso.pv" size={14} /> {pv} PV (viene del asalto anterior)
                    </span>
                  )}
                  {u.sentencia && (
                    <span
                      className="senda-etiqueta-aviso"
                      data-testid={`senda-rival-sentencia-${i}`}
                    >
                      {" "}
                      · Lleva Sentencia
                    </span>
                  )}{" "}
                  · <Ajustes lista={p.ajustesRival[i] ?? []} testid={`senda-ajustes-rival-${i}`} />
                  {avisoAlcance(perdidoRival(u.unitId), `senda-alcance-rival-${i}`)}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="senda-tarjeta" data-testid="senda-plazas-despliegue">
          <h3>
            <Icono id="ui.recurso.plaza" size={18} /> Plazas de despliegue
          </h3>
          <ol className="senda-plazas-fila" data-testid="senda-plazas-fila" data-plazas={p.plazas}>
            {Array.from({ length: config.compania.plazasMax }, (_, i) => i + 1).map((n) => {
              const comprada = n <= p.plazas;
              const siguiente = !comprada && oferta.siguiente === n;
              const precio = comprada ? null : precioDe(n);
              const estado = comprada
                ? n <= orden.length
                  ? "ocupada"
                  : "vacia"
                : siguiente
                  ? "siguiente"
                  : "bloqueada";
              return (
                <li
                  key={n}
                  className={`senda-plaza senda-plaza--${estado}`}
                  data-testid={`plaza-${n}`}
                  data-estado={estado}
                  data-precio={precio ?? ""}
                >
                  {siguiente ? (
                    <button
                      type="button"
                      className="senda-plaza-candado"
                      data-testid="plaza-candado"
                      aria-label={`Plaza ${n}: cuesta ${oferta.precio ?? 0} provisiones`}
                      onClick={() => setCandado(true)}
                    >
                      <Icono id="ui.accion.candado" size={18} /> {oferta.precio}
                    </button>
                  ) : (
                    <>
                      <Icono
                        id={comprada ? "ui.recurso.plaza" : "ui.accion.candado"}
                        size={18}
                        etiqueta={`Plaza ${n}: ${comprada ? (estado === "ocupada" ? "ocupada" : "vacía") : `sin comprar${precio !== null ? `, ${precio} provisiones` : ""}`}`}
                      />
                      {precio !== null && <span className="senda-plaza-precio">{precio}</span>}
                    </>
                  )}
                </li>
              );
            })}
          </ol>
          <p
            data-testid="senda-despliegue-contador"
            data-elegidas={orden.length}
            data-maximo={p.maximo}
          >
            En batalla: {orden.length} de {p.maximo}
            {oferta.siguiente === null && (
              <span data-testid="plazas-maximo"> · Máximo de plazas</span>
            )}
          </p>
          {llenas && (
            <p className="senda-aviso" role="alert" data-testid="senda-plazas-llenas">
              No quedan plazas libres: saca a otra unidad. La siguiente plaza se compra en un
              mercado o un campamento.
            </p>
          )}
          <PotenciarOAnadir ctx={ctx} run={run} oferta={oferta} />
        </section>
      </div>
      <Popup
        titulo={`Plaza ${oferta.siguiente ?? ""}`}
        abierto={candado}
        onCerrar={() => setCandado(false)}
        testId="plaza-candado-info"
      >
        <p data-testid="plaza-candado-precio" data-precio={oferta.precio ?? ""}>
          Cuesta {oferta.precio} provisiones: tienes {run.provisiones} y te quedarían{" "}
          {run.provisiones - (oferta.precio ?? 0)}.
        </p>
        <p>Las plazas se compran en un mercado o en un campamento, no antes de la batalla.</p>
      </Popup>
      <section className="senda-tarjeta">
        <h3>
          <Icono id="ui.recurso.compania" size={18} /> Tu compañía: despliega hasta {p.maximo} (
          {orden.length} elegidas)
        </h3>
        <ul className="senda-unidades senda-despliegue-tarjetas">
          {run.compania.map((u) => {
            const ajustes = p.ajustes[u.key] ?? [];
            const desfavorable = ajustes.some((a) => a.causa === "afinidad" && a.delta < 0);
            const malherida = p.malheridas.includes(u.key);
            const on = elegidas.includes(u.key);
            const bloqueada = p.bloqueadas.includes(u.key);
            const def = ctx.catalog.units[u.unitId];
            const max = unitMaxPv(ctx, run, u.key);
            return (
              <li
                key={u.key}
                className={`senda-despliegue-tarjeta senda-despliegue-tarjeta--${bloqueada ? "bloqueada" : on ? "batalla" : "reserva"}`}
                data-testid={`senda-despliegue-${u.key}`}
                data-estado={bloqueada ? "bloqueada" : on ? "batalla" : "reserva"}
              >
                <label>
                  <input
                    type="checkbox"
                    data-testid={`senda-desplegar-${u.key}`}
                    checked={on}
                    disabled={bloqueada}
                    onChange={() => alternar(u.key)}
                  />
                  {def && (
                    <Retrato
                      unit={def}
                      unitId={u.unitId}
                      bando="compania"
                      size={36}
                      apagado={bloqueada}
                    />
                  )}
                  <strong>{u.nombre}</strong> {def?.name ?? u.unitId} R{u.rank} ·{" "}
                  <Icono id="ui.recurso.pv" size={14} /> {u.pv}/{max}
                  {u.pv < max && !bloqueada && (
                    <span className="senda-etiqueta-aviso" data-testid={`senda-herida-${u.key}`}>
                      {" "}
                      · herida
                    </span>
                  )}
                </label>{" "}
                <span className="senda-nota" data-testid={`senda-despliegue-estado-${u.key}`}>
                  {bloqueada
                    ? run.muertePermanente
                      ? "Muerta en esta parada: no vuelve"
                      : "Caída: no vuelve hasta terminar la parada"
                    : on
                      ? "En batalla · ganará Experiencia si participa"
                      : "Reserva · no gana Experiencia"}
                </span>{" "}
                · <Ajustes lista={ajustes} testid={`senda-ajustes-${u.key}`} />
                {avisoAlcance(perdidoPropio(u.key), `senda-alcance-${u.key}`)}
                {onFicha && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="senda-enlace"
                      data-testid={`senda-despliegue-ficha-${u.key}`}
                      aria-label={`Ficha de ${u.nombre}`}
                      onClick={() => onFicha(u.key)}
                    >
                      Ficha
                    </button>
                  </>
                )}
                {desfavorable && (
                  <p
                    className="senda-aviso senda-luz-desfavorable"
                    data-testid={`senda-luz-desfavorable-${u.key}`}
                  >
                    <IconoLuz luz={p.luz} /> La luz de {LUZ_TEXTO[p.luz]} no le conviene:{" "}
                    {ajustes
                      .filter((a) => a.causa === "afinidad" && a.delta < 0)
                      .map(formatAjuste)
                      .join(", ")}
                    . Puedes desplegarla igual.
                  </p>
                )}
                {u.ensenanzas.length > 0 && (
                  <ul className="senda-nota" data-testid={`senda-ensenanzas-batalla-${u.key}`}>
                    {ensenanzasEnBatalla(ctx, cat, u).map((e, i) => {
                      const numeros = numerosEntrada(cat, e.enBatalla);
                      return (
                        <li
                          key={`${e.id}-${i}`}
                          data-testid={`senda-ensenanza-batalla-${u.key}-${i}`}
                          data-id={e.id}
                          data-luz={p.luz}
                          data-numeros={numeros}
                        >
                          {describirEnsenanza(ctx, config, e.tipo, e.id)} con{" "}
                          <IconoLuz luz={p.luz} /> luz de {LUZ_TEXTO[p.luz]}: {numeros}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {malherida && (
                  <p className="senda-aviso" data-testid={`senda-aviso-cicatriz-${u.key}`}>
                    Está malherida: si cae, se llevará una cicatriz.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {mapa && (
        <Casillas
          ctx={ctx}
          run={run}
          mapa={mapa}
          orden={orden}
          colocadas={colocadas}
          fueraDeZona={asaltoActual !== undefined && asaltoActual.despliegue !== "zona"}
          rivalReal={
            asaltoActual !== undefined && asaltoActual.despliegue !== "zona"
              ? rivalDeployment(
                  rivalCatalog(ctx),
                  mapa,
                  asaltoActual.despliegue,
                  asaltoActual.units.length,
                )
              : []
          }
          onColocar={(key, cell) =>
            setColocadas((c) => ({
              ...Object.fromEntries(
                Object.entries(c).filter(
                  ([k, v]) => k !== key && !(v[0] === cell[0] && v[1] === cell[1]),
                ),
              ),
              [key]: cell,
            }))
          }
          onAutomatico={() => setColocadas({})}
        />
      )}
      {aMano && !completo && (
        <p className="senda-aviso" data-testid="senda-despliegue-incompleto">
          Coloca todas las unidades elegidas o pulsa «Despliegue automático».
        </p>
      )}
      <button
        type="button"
        className="senda-principal"
        data-testid="senda-desplegar"
        disabled={motivoEmpezar !== null}
        aria-describedby={motivoEmpezar !== null ? "senda-desplegar-motivo" : undefined}
        onClick={() =>
          aMano
            ? onDesplegar(
                orden,
                orden.map((k) => colocadas[k] as Cell),
              )
            : onDesplegar(orden)
        }
      >
        {relevo ? "Desplegar y empezar el asalto" : "Desplegar y empezar la batalla"}
      </button>
      {orden.length === 0 && (
        <p className="senda-nota" id="senda-desplegar-motivo" data-testid="senda-desplegar-motivo">
          {motivoEmpezar}
        </p>
      )}
    </main>
  );
}

/**
 * «¿Potenciar o añadir?» (ESP-011 §5.6): informativo. Las provisiones de ahora y, lado a lado, lo que cuesta la
 * siguiente plaza (`slotOffer`) y lo que se podría comprar con ellas en un mercado o un campamento (precios de
 * partida de la configuración). Las plazas no se compran aquí.
 */
function PotenciarOAnadir({
  ctx,
  run,
  oferta,
}: {
  ctx: SendaCtx;
  run: RunState;
  oferta: ReturnType<typeof slotOffer>;
}) {
  const config = effectiveConfig(ctx, run.ascension);
  const m = config.mercado;
  // N3-01: recluta tipo (un soldado de rango 1) al precio que tendría en el mercado de esta senda.
  const recluta = typicalRecruit(ctx, run);
  const nombreRecluta = ctx.catalog.units[recluta.unitId]?.name ?? recluta.unitId;
  const alternativas: readonly { id: string; icono: string; texto: string; precio: string }[] = [
    {
      id: "reliquia",
      icono: "ui.senda.reliquia",
      texto: "Una reliquia",
      precio: `${m.reliquias.precioMin}–${m.reliquias.precioMax}`,
    },
    {
      id: "ensenanza",
      icono: "ui.senda.ensenanza",
      texto: "Una enseñanza (arma, hechizo o apoyo)",
      precio: `${Math.min(m.ensenanzas.arma, m.ensenanzas.hechizo, m.ensenanzas.apoyo)}–${Math.max(m.ensenanzas.arma, m.ensenanzas.hechizo, m.ensenanzas.apoyo)}`,
    },
    { id: "curar", icono: "ui.senda.curar", texto: "Curar a una unidad", precio: String(m.curar) },
    {
      id: "entrenar",
      icono: "ui.recurso.exp",
      texto: "Entrenar en un campamento",
      precio: String(config.descansos.campamento.entrenar.coste),
    },
  ];
  return (
    <div
      className="senda-potenciar"
      data-testid="senda-potenciar"
      data-provisiones={run.provisiones}
      data-precio-plaza={oferta.precio ?? ""}
    >
      <h4>¿Potenciar o añadir?</h4>
      <p>
        <Icono id="ui.recurso.prov" size={16} /> Tienes {run.provisiones} provisiones.
      </p>
      <div className="senda-potenciar-lados">
        <div data-testid="senda-potenciar-anadir">
          <strong>Añadir</strong>
          <p>
            <Icono id="ui.recurso.plaza" size={16} />{" "}
            {oferta.siguiente === null
              ? "Ya tienes el máximo de plazas."
              : `La plaza ${oferta.siguiente} cuesta ${oferta.precio} provisiones.`}
          </p>
          <p data-testid="senda-potenciar-recluta" data-precio={recluta.precio}>
            <Icono id="ui.senda.recluta" size={16} /> Un recluta ({nombreRecluta} de rango{" "}
            {recluta.rank}): {recluta.precio} provisiones en un mercado.
          </p>
        </div>
        <div data-testid="senda-potenciar-potenciar">
          <strong>Potenciar</strong>
          <ul>
            {alternativas.map((a) => (
              <li key={a.id} data-testid={`senda-potenciar-${a.id}`} data-precio={a.precio}>
                <Icono id={a.icono} size={16} /> {a.texto}: {a.precio} provisiones
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="senda-nota">
        Es solo para comparar: la plaza se compra en un mercado o un campamento, a precio de
        partida.
      </p>
    </div>
  );
}

const CELDA = 30;

interface CasillasProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly mapa: GameMap;
  /** Unidades elegidas, en el orden en que se despliegan. */
  readonly orden: readonly string[];
  readonly colocadas: Readonly<Record<string, Cell>>;
  readonly onColocar: (key: string, cell: Cell) => void;
  readonly onAutomatico: () => void;
  /** El asalto en curso despliega fuera de su zona. */
  readonly fueraDeZona?: boolean;
  /** Casillas reales del rival fuera de su zona (`rivalDeployment`, N3-01), en el orden de sus unidades. */
  readonly rivalReal?: readonly Cell[];
}

/**
 * Despliegue manual (ESP-008 §11.1): se elige una unidad y después una casilla de la zona de despliegue propia
 * (`deployableCells` de protocol, la misma que valida el núcleo). Fuera de la zona no se acepta. Sin colocar
 * ninguna, el núcleo hace el despliegue automático.
 */
function Casillas({
  ctx,
  run,
  mapa,
  orden,
  colocadas,
  onColocar,
  onAutomatico,
  fueraDeZona = false,
  rivalReal = [],
}: CasillasProps) {
  const [unidad, setUnidad] = useState<string | null>(null);
  const [rechazada, setRechazada] = useState<Cell | null>(null);
  const zona = deployableCells(ctx.catalog, mapa, "A");
  const zonaB = new Set(mapa.deployZones.B.map(([x, y]) => `${x},${y}`));
  const enZona = (x: number, y: number) => zona.some(([a, b]) => a === x && b === y);
  const activa =
    unidad && orden.includes(unidad) ? unidad : (orden.find((k) => !colocadas[k]) ?? null);
  const rivalEn = (x: number, y: number) => rivalReal.findIndex(([a, b]) => a === x && b === y);
  const quien = (x: number, y: number) =>
    orden.find((k) => colocadas[k]?.[0] === x && colocadas[k]?.[1] === y) ?? null;
  const nombre = (k: string) => run.compania.find((u) => u.key === k)?.nombre ?? k;
  const pulsar = (x: number, y: number) => {
    if (!enZona(x, y)) {
      setRechazada([x, y]);
      return;
    }
    setRechazada(null);
    if (!activa) return;
    onColocar(activa, [x, y]);
    setUnidad(orden.find((k) => k !== activa && !colocadas[k]) ?? null);
  };
  return (
    <section className="senda-tarjeta" data-testid="senda-casillas">
      <h3>Dónde despliegas</h3>
      <p className="senda-nota">
        Elige una unidad y pulsa una casilla de tu zona (azul). La zona del rival va en rojo. Si no
        colocas ninguna, el despliegue es automático.
      </p>
      {fueraDeZona && (
        <p
          className="senda-aviso"
          data-testid="senda-casillas-fuera-de-zona"
          data-casillas={rivalReal.length}
        >
          Este asalto despliega fuera de su zona: sus unidades empiezan en las casillas marcadas en
          rojo con su número.
        </p>
      )}
      <div className="botones">
        {orden.map((k) => (
          <button
            key={k}
            type="button"
            data-testid={`senda-colocar-${k}`}
            aria-pressed={activa === k}
            data-colocada={colocadas[k] ? `${colocadas[k][0]},${colocadas[k][1]}` : ""}
            onClick={() => setUnidad(k)}
          >
            {nombre(k)}
            {colocadas[k] ? ` (${colocadas[k][0]},${colocadas[k][1]})` : ""}
          </button>
        ))}
        <button type="button" data-testid="senda-despliegue-automatico" onClick={onAutomatico}>
          Despliegue automático
        </button>
      </div>
      <div className="senda-tabla-scroll">
        <svg
          className="senda-casillas-svg"
          viewBox={`0 0 ${mapa.width * CELDA} ${mapa.height * CELDA}`}
          role="img"
          aria-label={`Casillas de ${mapa.name}`}
        >
          {mapa.terrain.map((fila, y) =>
            fila.map((t, x) => {
              const z = enZona(x, y);
              const q = quien(x, y);
              const r = rivalEn(x, y);
              const paso = ctx.catalog.terrains[t]?.passable === true;
              // C3-01: las casillas de la zona propia son botones (Tabulador, Intro y Espacio).
              const boton = z
                ? {
                    role: "button",
                    tabIndex: 0,
                    "aria-label": `Casilla ${x},${y}${q ? `: ${nombre(q)}` : ""}`,
                    onKeyDown: (ev: KeyboardEvent<SVGGElement>) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        pulsar(x, y);
                      }
                    },
                  }
                : {};
              return (
                <g
                  key={`${x}-${y}`}
                  data-testid={`senda-casilla-${x}-${y}`}
                  data-zona={z ? "A" : zonaB.has(`${x},${y}`) ? "B" : ""}
                  data-unidad={q ?? ""}
                  data-rival={r >= 0 ? String(r + 1) : ""}
                  onClick={() => pulsar(x, y)}
                  {...boton}
                  className={`senda-casilla${z ? " senda-casilla-zona" : ""}${paso ? "" : " senda-casilla-muro"}${zonaB.has(`${x},${y}`) ? " senda-casilla-rival" : ""}${r >= 0 ? " senda-casilla-rival-real" : ""}`}
                >
                  <rect x={x * CELDA + 1} y={y * CELDA + 1} width={CELDA - 2} height={CELDA - 2} />
                  {q && (
                    <text x={x * CELDA + CELDA / 2} y={y * CELDA + CELDA / 2 + 4}>
                      {nombre(q).slice(0, 2)}
                    </text>
                  )}
                  {r >= 0 && (
                    <text x={x * CELDA + CELDA / 2} y={y * CELDA + CELDA / 2 + 4}>
                      {r + 1}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </svg>
      </div>
      {rechazada && (
        <p
          className="senda-aviso"
          role="alert"
          data-testid="senda-casilla-rechazada"
          data-casilla={`${rechazada[0]},${rechazada[1]}`}
        >
          La casilla ({rechazada[0]},{rechazada[1]}) está fuera de tu zona de despliegue: no se
          acepta.
        </p>
      )}
    </section>
  );
}

/**
 * Cabecera sobre el tablero (BRIEF-C, C1-08): reloj de la senda al empezar, rival y su número de unidades, luz,
 * sello del modo y medidor del tramo: la barra de `ut mod utPerStretch` sobre `utPerStretch` y los tramos que ya
 * gasta la batalla (`battleStretches` con las UT de la partida y las de los asaltos anteriores). DEC-065.
 */
function CabeceraBatalla({
  ctx,
  run,
  setup,
  conn,
}: {
  ctx: SendaCtx;
  run: RunState;
  setup: BattleSetup;
  conn: LocalConnection;
}) {
  const [ut, setUt] = useState(() => conn.getState().time);
  useEffect(() => {
    setUt(conn.getState().time);
    return conn.subscribe(() => setUt(conn.getState().time));
  }, [conn]);
  const config = effectiveConfig(ctx, run.ascension);
  const previas = run.pendiente?.fase === "batalla" ? run.pendiente.utPrevias : 0;
  const porTramo = utPerStretch(ctx, run);
  const total = previas + ut;
  const tramos = battleStretches(ctx, run, total);
  const resto = total % porTramo;
  const unidadesRival = setup.armies.find((a) => a.side === "B")?.units.length ?? 0;
  const fueraDeZona =
    run.pendiente?.fase === "batalla" && run.pendiente.rival.avisos.includes("fueraDeZona");
  return (
    <div
      className="senda-batalla-cabecera"
      data-testid="senda-batalla-cabecera"
      data-reloj={setup.reloj}
      data-luz={setup.luz}
    >
      <RelojTramos config={config} reloj={setup.reloj} compacto />
      <span data-testid="senda-batalla-rival" data-unidades={unidadesRival}>
        {setup.rival.name} · {unidadesRival} {unidadesRival === 1 ? "unidad" : "unidades"}
      </span>
      {setup.asaltos > 1 && (
        <span className="senda-asalto" data-testid={`asalto-${setup.asalto}`}>
          <Icono id="ui.senda.asalto" size={16} /> Asalto {setup.asalto} de {setup.asaltos}
        </span>
      )}
      {fueraDeZona && (
        <span className="senda-aviso" data-testid="senda-batalla-fuera-de-zona">
          <Icono id="ui.combate.peligro" size={16} /> Despliega fuera de su zona
        </span>
      )}
      <span data-testid="senda-batalla-luz-actual" data-luz={setup.luz}>
        <IconoLuz luz={setup.luz} /> luz de {LUZ_TEXTO[setup.luz]}
      </span>
      <SelloModo muertePermanente={run.muertePermanente} />
      <span
        className="senda-medidor"
        data-testid="medidor-tramo"
        data-ut={ut}
        data-ut-total={total}
        data-ut-por-tramo={porTramo}
        data-resto={resto}
        data-tramos={tramos}
      >
        <Icono id="ui.tiempo.tramo" size={16} />
        <span
          className="senda-medidor-barra"
          role="meter"
          aria-label="UT del tramo en curso"
          aria-valuemin={0}
          aria-valuemax={porTramo}
          aria-valuenow={resto}
        >
          <span
            className="senda-medidor-relleno"
            style={{ width: `${Math.round((resto / porTramo) * 100)}%` }}
          />
        </span>
        <span data-testid="senda-batalla-tramos">
          UT {total} · {formatTramos(tramos)} del reloj de la senda
        </span>
      </span>
    </div>
  );
}

export interface FinBatalla {
  readonly state: MatchState;
  readonly events: readonly DomainEvent[];
}

interface BatallaProps {
  readonly ctx: SendaCtx;
  /** La senda tal como estaba al empezar la batalla (fase «batalla»). */
  readonly run: RunState;
  readonly setup: BattleSetup;
  readonly options: MatchOptions;
  /** Almacenamiento del registro de la batalla (batalla retomable); null sin almacenamiento. */
  readonly storage: StorageLike | null;
  /** Se llama cada vez que la conexión informa de una partida terminada; quien lo recibe es idempotente. */
  readonly onTerminada: (fin: FinBatalla) => void;
  /** «Continuar» en la pantalla de fin de la partida. */
  readonly onContinuar: (fin: FinBatalla) => void;
  /** C2-12: «Ficha completa» de una unidad propia abre su ficha (clave de la compañía). */
  readonly onFicha?: (key: string) => void;
  /** C2-12: «Ficha completa» de una rival abre su ficha con los atributos con los que combate. */
  readonly onFichaRival?: (unitId: string, rank: number, attrs?: Attrs) => void;
}

/** Texto de la insignia de la rival que lleva Sentencia (ESP-011 §5.1; BRIEF-C, C2-12). */
export const AVISO_SENTENCIA = "Lleva Sentencia";

/**
 * Avisos de `MatchScreen` para el asalto en curso: cada rival con Sentencia, por su id de la partida (`B<n>`, el
 * mismo orden que `battleSetup` da a las unidades del asalto). DEC-077.
 */
export function avisosAsalto(run: RunState, setup: BattleSetup): Readonly<Record<string, string>> {
  const p = run.pendiente;
  const units = p?.fase === "batalla" ? (p.rival.asaltos[setup.asalto - 1]?.units ?? []) : [];
  return Object.fromEntries(
    units.flatMap((u, i) => (u.sentencia ? [[`B${i + 1}`, AVISO_SENTENCIA] as const] : [])),
  );
}

/**
 * Patrón de Puzles.tsx: la conexión se crea en un efecto con limpieza (StrictMode lo monta dos veces). Batalla
 * retomable (ESP-009 §4.5): al crearla se lee el registro guardado de esa parada y semilla (`resume`) y, en la
 * suscripción, se guarda el registro tras cada actualización. Si no cabe, se avisa y se sigue jugando.
 */
export function BatallaSenda({
  ctx,
  run,
  setup,
  options,
  storage,
  onTerminada,
  onContinuar,
  onFicha,
  onFichaRival,
}: BatallaProps) {
  const avisos = useMemo(() => avisosAsalto(run, setup), [run, setup]);
  // «Ficha completa» (C2-12): la unidad de la partida se traduce a la de la compañía o a la rival del asalto.
  const onUnitInfo = useCallback(
    (mid: string) => {
      const key = setup.unidades[mid];
      if (key) {
        onFicha?.(key);
        return;
      }
      const p = run.pendiente;
      const units = p?.fase === "batalla" ? (p.rival.asaltos[setup.asalto - 1]?.units ?? []) : [];
      const i = mid.startsWith("B") ? Number(mid.slice(1)) - 1 : -1;
      const x = units[i];
      const attrs = setup.armies.find((a) => a.side === "B")?.units[i]?.attrs;
      if (x) onFichaRival?.(x.unitId, x.rank, attrs);
    },
    [run, setup, onFicha, onFichaRival],
  );
  const [conn, setConn] = useState<LocalConnection | null>(null);
  const [retomada, setRetomada] = useState(false);
  // Bytes del último registro guardado; null si la última escritura falló o no hay almacenamiento.
  const [bytes, setBytes] = useState<number | null>(null);
  const [sinGuardar, setSinGuardar] = useState(false);
  useEffect(() => {
    const resume = loadBattleLog(storage, setup);
    const c = new LocalConnection(sendaConnectionOptions(setup, options.aiDelayMs, resume));
    const leer = () => {
      const fin = c.getState().status === "ended";
      if (storage) {
        const n = saveBattleLog(storage, {
          paradaId: setup.paradaId,
          asalto: setup.asalto,
          seed: setup.seed,
          eventos: c.eventLog(),
        });
        setBytes(n);
        setSinGuardar(n === null);
      }
      if (fin) onTerminada({ state: c.getState(), events: c.eventLog() });
    };
    const off = c.subscribe(leer);
    setConn(c);
    setRetomada(resume !== null);
    if (c.getState().status === "ended") onTerminada({ state: c.getState(), events: c.eventLog() });
    return () => {
      off();
      c.close();
    };
    // onTerminada es estable para cada batalla (la crea el padre con useCallback).
  }, [setup, options.aiDelayMs, onTerminada, storage]);
  const matchOptions: MatchOptions = { ...options, modo: "senda", seed: setup.seed };
  return (
    <div
      className="senda-batalla"
      data-testid="senda-batalla"
      data-luz={setup.luz}
      data-retomada={retomada ? "true" : "false"}
      data-bytes={bytes ?? ""}
    >
      {sinGuardar && (
        <p className="senda-aviso" role="status" data-testid="senda-batalla-sin-guardado">
          No se puede guardar esta batalla: si recargas la página, empezará de nuevo.
        </p>
      )}
      {retomada && (
        <p className="senda-nota" data-testid="senda-batalla-retomada">
          Batalla retomada donde la dejaste.
        </p>
      )}
      {conn && (
        <Suspense fallback={<p>Cargando tablero…</p>}>
          <MatchScreen
            connection={conn}
            options={matchOptions}
            exitLabel="Continuar"
            frameColor={COLOR_FRANJA[slotAt(effectiveConfig(ctx, run.ascension), setup.reloj)]}
            avisos={avisos}
            {...(onFicha || onFichaRival ? { onUnitInfo } : {})}
            header={<CabeceraBatalla ctx={ctx} run={run} setup={setup} conn={conn} />}
            onExit={() => onContinuar({ state: conn.getState(), events: conn.eventLog() })}
          />
        </Suspense>
      )}
    </div>
  );
}

export interface DatosTras {
  readonly eventos: readonly RunEvent[];
  /** Informe de la partida; null si ya no está (tras recargar en el botín). */
  readonly informe: BattleReport | null;
  readonly relojAntes: number;
  /** La senda al empezar la batalla; null si ya no está (tras recargar en el botín). */
  readonly runAntes: RunState | null;
}

/** «Tras la batalla» a partir de la crónica de la senda (al retomar una senda guardada en el botín). */
export function datosTrasDeCronica(run: RunState): DatosTras | null {
  const eventos = eventosUltimaBatalla(run);
  const r = eventos[0];
  if (r?.tipo !== "batallaResuelta") return null;
  return { eventos, informe: null, relojAntes: r.reloj, runAntes: null };
}

interface TrasProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly datos: DatosTras;
  /** Botín de la batalla (C2-07): va debajo de la Experiencia y trae su propio «Continuar». */
  readonly botin?: ReactNode;
  readonly onContinuar: () => void;
}

/**
 * Tras la batalla (ESP-011 §5.8, primera parte): UT y tramos gastados, muertes con su epitafio (muerte permanente)
 * o caídas (modo clásico), Experiencia por unidad con su desglose y el motivo de las que no ganan, provisiones e
 * informe. Todo sale de los eventos de la senda (`batallaResuelta`, `experienciaGanada`…). DEC-066, DEC-080.
 */
export function TrasBatalla({ ctx, run, datos, botin, onContinuar }: TrasProps) {
  const ev = datos.eventos;
  const config = effectiveConfig(ctx, run.ascension);
  const resuelta = ev.find((e) => e.tipo === "batallaResuelta");
  const nombre = (key: string) =>
    run.compania.find((u) => u.key === key)?.nombre ??
    run.muertas.find((u) => u.key === key)?.nombre ??
    datos.runAntes?.compania.find((u) => u.key === key)?.nombre ??
    key;
  const cicatriz = (id: string) =>
    ctx.config.caidas.cicatrices.find((c) => c.id === id)?.name ?? id;
  const ganada = resuelta?.tipo === "batallaResuelta" && resuelta.ganada;
  const ut = resuelta?.tipo === "batallaResuelta" ? resuelta.ut : 0;
  const tramos = resuelta?.tipo === "batallaResuelta" ? resuelta.tramos : 0;
  const pAntes = datos.runAntes?.pendiente;
  const desplegadas = pAntes?.fase === "batalla" ? pAntes.desplegadas : null;
  const muertas = ev.flatMap((e) => (e.tipo === "unidadMuerta" ? [e] : []));
  const lineas: { k: string; t: string; testid: string }[] = [];
  ev.forEach((e, i) => {
    switch (e.tipo) {
      case "unidadCaida":
        lineas.push({
          k: `c${i}`,
          testid: `senda-tras-caida-${e.unidad}`,
          t: `${nombre(e.unidad)} cayó y vuelve con ${e.pv} PV${e.malherida ? " (había entrado malherida)" : ""}.`,
        });
        break;
      case "cicatrizRecibida":
        lineas.push({
          k: `s${i}`,
          testid: `senda-tras-cicatriz-${e.unidad}`,
          t: `${nombre(e.unidad)} se lleva una cicatriz: ${cicatriz(e.cicatrizId)}${e.attr ? ` (−1 ${e.attr})` : " (sin efecto)"}.`,
        });
        break;
      case "unidadMuerta":
        if (e.causa === "cicatrices")
          lineas.push({
            k: `m${i}`,
            testid: `senda-tras-muerte-${e.unidad}`,
            t: `${e.nombre} ha muerto por sus cicatrices.`,
          });
        break;
      case "afliccionPasada":
        lineas.push({
          k: `a${i}`,
          testid: `senda-tras-afliccion-${e.unidad}-${e.afliccionId}`,
          t: `A ${nombre(e.unidad)} se le pasa ${ctx.config.aflicciones.lista.find((a) => a.id === e.afliccionId)?.name ?? e.afliccionId}.`,
        });
        break;
      case "provisionesCambiadas":
        lineas.push({
          k: `p${i}`,
          testid: "senda-tras-provisiones",
          t: `Provisiones ${e.cantidad >= 0 ? "+" : ""}${e.cantidad} (ahora ${e.provisiones}).`,
        });
        break;
      default:
        break;
    }
  });
  // EXP-CARTUCHO carril C (mockup cartucho-v2/07-botin-b): título «Victoria · UT · tramos», la compañía en fila
  // sobre el campo ganado (los caídos, como lápida con su epitafio) y el parte de la batalla en una ventana aparte.
  const permanentes = muertas.filter((m) => m.causa === "muertePermanente");
  const lapidas = permanentes.map((m) => {
    const u = run.muertas.find((x) => x.key === m.unidad);
    const parada = run.paradas[m.paradaId];
    return (
      <li
        key={m.unidad}
        data-testid={`muerta-${m.unidad}`}
        data-unidad={m.unidad}
        className="senda-muerta cv-unidad cv-unidad--caida"
      >
        <span className="cv-sobre" />
        <Lapida size={64} />
        <strong className="cv-nombre cv-nombre--lapida">{m.nombre}</strong>
        <span className="cv-epitafio">
          Aquí yace <strong>{m.nombre}</strong>
          {u ? `, ${ctx.catalog.units[u.unitId]?.name ?? u.unitId} de rango ${u.rank}` : ""}, caída
          en{" "}
          {parada
            ? (TIPO_TEXTO[parada.tipo as keyof typeof TIPO_TEXTO] ?? parada.tipo)
            : m.paradaId}
          {u
            ? ` tras ${u.historial.batallas} ${u.historial.batallas === 1 ? "batalla" : "batallas"}`
            : ""}
          .
        </span>
      </li>
    );
  });
  return (
    <main
      className="senda-tras cv-tras"
      data-testid="senda-tras"
      data-ganada={ganada ? "true" : "false"}
    >
      <header className={`c-ventana cv-titulo${ganada ? "" : " cv-titulo--derrota"}`}>
        <h2>
          {ganada ? "Victoria" : "Derrota"}
          {ganada && (
            <span className="cv-titulo-cifras">
              {" "}
              · {ut} UT · {formatTramos(tramos)}
            </span>
          )}{" "}
          <span className="cv-titulo-rival">
            ante {resuelta?.tipo === "batallaResuelta" ? resuelta.rival : "el rival"}
          </span>
        </h2>
      </header>
      {ganada ? (
        <ExperienciaGanada
          ctx={ctx}
          run={run}
          eventos={ev}
          desplegadas={desplegadas}
          caidos={lapidas}
        />
      ) : (
        lapidas.length > 0 && (
          <section className="senda-muertas cv-experiencia" data-testid="senda-tras-muertas">
            <h3 className="pd-sr">Caídas para siempre</h3>
            <EscenaIso cols={10} filas={10} cortado={36} tono="piedra" className="cv-campo">
              <ul className="cv-fila" style={{ ["--cv-lado" as string]: "72px" }}>
                {lapidas}
              </ul>
            </EscenaIso>
          </section>
        )
      )}
      <Ventana titulo="Parte de la batalla" como="aside" className="cv-parte">
        <p
          data-testid="senda-tras-tiempo"
          data-ut={ut}
          data-tramos={tramos}
          data-reloj-antes={datos.relojAntes}
          data-reloj-despues={run.reloj}
        >
          <Icono id="ui.tiempo.ut" size={16} /> La batalla duró UT {ut}
          {ganada ? `: ${formatTramos(tramos)} del reloj de la senda` : ""}. Empezó el{" "}
          {formatMomento(config, datos.relojAntes).toLowerCase()}
          {ganada ? `; ahora es el ${formatMomento(config, run.reloj).toLowerCase()}` : ""}.
        </p>
        <p
          data-testid="senda-tras-dia"
          data-dia={run.diaEnCurso.dia}
          data-batallas={run.diaEnCurso.batallas}
          data-bajas={run.diaEnCurso.bajas}
        >
          Día en curso (el {run.diaEnCurso.dia}, de alba a alba): {run.diaEnCurso.batallas}{" "}
          {run.diaEnCurso.batallas === 1 ? "batalla ganada" : "batallas ganadas"} y{" "}
          {run.diaEnCurso.bajas} {run.diaEnCurso.bajas === 1 ? "baja" : "bajas"}.{" "}
          {run.diaEnCurso.bajas > config.reloj.diaPerfecto.maxBajas
            ? "Con tantas bajas ya no puede ser un día perfecto."
            : `Un día perfecto pide ${config.reloj.diaPerfecto.batallas} batallas ganadas con ${bajasTexto(config.reloj.diaPerfecto.maxBajas)} antes del alba.`}
        </p>
        <details className="senda-tras-informe" data-testid="senda-tras-informe" open={!botin}>
          <summary>Informe de la batalla</summary>
          {lineas.length > 0 && (
            <ul className="senda-lista-eventos">
              {lineas.map((l) => (
                <li key={l.k} data-testid={l.testid}>
                  {l.t}
                </li>
              ))}
            </ul>
          )}
          {datos.informe ? (
            <BattleReportTable report={datos.informe} controlledSides={["A"]} />
          ) : (
            <p className="senda-nota" data-testid="senda-tras-sin-informe">
              El informe detallado de la partida ya no está disponible.
            </p>
          )}
        </details>
      </Ventana>
      {botin ?? (
        <button
          type="button"
          className="senda-principal c-boton c-boton--principal cv-continuar"
          data-testid="senda-tras-continuar"
          onClick={onContinuar}
        >
          Continuar
        </button>
      )}
    </main>
  );
}

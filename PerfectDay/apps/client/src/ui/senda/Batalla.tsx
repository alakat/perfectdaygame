/**
 * Antes, durante y después de una batalla de La Senda (ESP-008 §11.1, BRIEF-C §4). La pantalla previa enseña
 * el rival, el mapa y la luz con sus ajustes en los dos bandos (`pendiente.ajustes` y `ajustesRival`); la batalla
 * es la pantalla de partida de siempre dentro de un contenedor que tiñe el tablero según la luz; al terminar se
 * llama una vez a `resolveBattle`. DEC-054, DEC-055, DEC-059.
 */
import { lazy, Suspense, useEffect, useState } from "react";
import { profileById } from "@perfectday/ai";
import type { GameMap } from "@perfectday/content";
import { deployableCells } from "@perfectday/protocol";
import type { Cell, DomainEvent, MatchState } from "@perfectday/rules-core";
import {
  battleMinutes,
  effectiveConfig,
  minutesPerUt,
  runCatalog,
  unitMaxPv,
  type AjusteAtributo,
  type BattleSetup,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { BattleReport } from "../../game/battleReport";
import {
  formatAjuste,
  formatDuracion,
  formatEquivalencia,
  formatReloj,
  LUZ_ICONO,
  LUZ_TEXTO,
  pct,
} from "../../game/senda/format";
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

function Ajustes({ lista, testid }: { lista: readonly AjusteAtributo[]; testid: string }) {
  if (lista.length === 0)
    return (
      <span className="senda-ajustes" data-testid={testid} data-ajustes="0">
        sin cambios por la luz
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

interface DespliegueProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  /** Sin `casillas`, el núcleo coloca las unidades con el despliegue automático. */
  readonly onDesplegar: (unidades: readonly string[], casillas?: readonly Cell[]) => void;
  /** Abre la ficha de una unidad de la compañía. */
  readonly onFicha?: (key: string) => void;
}

export function Despliegue({ ctx, run, onDesplegar, onFicha }: DespliegueProps) {
  const p = run.pendiente;
  const [elegidas, setElegidas] = useState<readonly string[]>(() =>
    p?.fase === "despliegue" ? run.compania.slice(0, p.maximo).map((u) => u.key) : [],
  );
  const [colocadas, setColocadas] = useState<Readonly<Record<string, Cell>>>({});
  if (p?.fase !== "despliegue") return null;
  const perfil = profileById(p.rival.profileId);
  const mapa = ctx.maps.find((m) => m.id === p.mapId);
  const alternar = (key: string) => {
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
        ☾ de noche se ve peor:{" "}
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
      p.rival.units.some((u) => perdidoRival(u.unitId).length > 0));

  return (
    <main
      className="senda-despliegue"
      data-testid="senda-despliegue"
      data-luz={p.luz}
      data-parada={p.paradaId}
      data-tipo={p.tipo}
    >
      <h2>
        {TIPO_TEXTO[p.tipo]}: {p.rival.name}
      </h2>
      <p data-testid="senda-batalla-luz" data-luz={p.luz} data-reloj={p.reloj}>
        Empieza el {formatReloj(p.reloj).toLowerCase()} con {LUZ_ICONO[p.luz]} luz de{" "}
        {LUZ_TEXTO[p.luz]}; la luz no cambia mientras dure la batalla.
      </p>
      {conAlcancePerdido && (
        <p className="senda-aviso" data-testid="senda-alcance-noche">
          ☾ La batalla empieza de noche: de noche se ve peor y las armas de largo alcance de los dos
          bandos pierden alcance (marcadas abajo).
        </p>
      )}
      {p.rival.recargoPlazo > 0 && (
        <p
          className="senda-aviso"
          role="alert"
          data-testid="senda-aviso-recargo"
          data-recargo={p.rival.recargoPlazo}
        >
          Has pasado el plazo: el rival llega reforzado con el recargo del plazo, +
          {pct(p.rival.recargoPlazo)} de presupuesto.
        </p>
      )}
      <section className="senda-tarjeta">
        <h3>Rival</h3>
        <p data-testid="senda-rival" data-perfil={p.rival.profileId}>
          {p.rival.name} · perfil {perfil.name}: {perfil.description} · presupuesto{" "}
          {p.rival.presupuesto}
        </p>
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
        <ul className="senda-unidades" data-testid="senda-rival-unidades">
          {p.rival.units.map((u, i) => (
            <li key={i} data-testid={`senda-rival-${i}`}>
              {ctx.catalog.units[u.unitId]?.name ?? u.unitId} R{u.rank} ·{" "}
              <Ajustes lista={p.ajustesRival[i] ?? []} testid={`senda-ajustes-rival-${i}`} />
              {avisoAlcance(perdidoRival(u.unitId), `senda-alcance-rival-${i}`)}
            </li>
          ))}
        </ul>
      </section>
      <section className="senda-tarjeta">
        <h3>
          Tu compañía: despliega hasta {p.maximo} ({orden.length} elegidas)
        </h3>
        <ul className="senda-unidades">
          {run.compania.map((u) => {
            const ajustes = p.ajustes[u.key] ?? [];
            const desfavorable = ajustes.some((a) => a.causa === "afinidad" && a.delta < 0);
            const malherida = p.malheridas.includes(u.key);
            const on = elegidas.includes(u.key);
            return (
              <li key={u.key} data-testid={`senda-despliegue-${u.key}`}>
                <label>
                  <input
                    type="checkbox"
                    data-testid={`senda-desplegar-${u.key}`}
                    checked={on}
                    disabled={!on && elegidas.length >= p.maximo}
                    onChange={() => alternar(u.key)}
                  />{" "}
                  <strong>{u.nombre}</strong> {ctx.catalog.units[u.unitId]?.name ?? u.unitId} R
                  {u.rank} · PV {u.pv}/{unitMaxPv(ctx, run, u.key)}
                </label>{" "}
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
                    {LUZ_ICONO[p.luz]} La luz de {LUZ_TEXTO[p.luz]} no le conviene:{" "}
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
                          {describirEnsenanza(ctx, config, e.tipo, e.id)} con {LUZ_ICONO[p.luz]} luz
                          de {LUZ_TEXTO[p.luz]}: {numeros}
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
        disabled={orden.length === 0 || (aMano && !completo)}
        onClick={() =>
          aMano
            ? onDesplegar(
                orden,
                orden.map((k) => colocadas[k] as Cell),
              )
            : onDesplegar(orden)
        }
      >
        Desplegar y empezar la batalla
      </button>
    </main>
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
}

/**
 * Despliegue manual (ESP-008 §11.1): se elige una unidad y después una casilla de la zona de despliegue propia
 * (`deployableCells` de protocol, la misma que valida el núcleo). Fuera de la zona no se acepta. Sin colocar
 * ninguna, el núcleo hace el despliegue automático.
 */
function Casillas({ ctx, run, mapa, orden, colocadas, onColocar, onAutomatico }: CasillasProps) {
  const [unidad, setUnidad] = useState<string | null>(null);
  const [rechazada, setRechazada] = useState<Cell | null>(null);
  const zona = deployableCells(ctx.catalog, mapa, "A");
  const zonaB = new Set(mapa.deployZones.B.map(([x, y]) => `${x},${y}`));
  const enZona = (x: number, y: number) => zona.some(([a, b]) => a === x && b === y);
  const activa =
    unidad && orden.includes(unidad) ? unidad : (orden.find((k) => !colocadas[k]) ?? null);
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
        Elige una unidad y pulsa una casilla de tu zona (resaltada). Si no colocas ninguna, el
        despliegue es automático.
      </p>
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
              const paso = ctx.catalog.terrains[t]?.passable === true;
              return (
                <g
                  key={`${x}-${y}`}
                  data-testid={`senda-casilla-${x}-${y}`}
                  data-zona={z ? "A" : zonaB.has(`${x},${y}`) ? "B" : ""}
                  data-unidad={q ?? ""}
                  onClick={() => pulsar(x, y)}
                  className={`senda-casilla${z ? " senda-casilla-zona" : ""}${paso ? "" : " senda-casilla-muro"}${zonaB.has(`${x},${y}`) ? " senda-casilla-rival" : ""}`}
                >
                  <rect x={x * CELDA + 1} y={y * CELDA + 1} width={CELDA - 2} height={CELDA - 2} />
                  {q && (
                    <text x={x * CELDA + CELDA / 2} y={y * CELDA + CELDA / 2 + 4}>
                      {nombre(q).slice(0, 2)}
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

/** Cabecera sobre el tablero: día, hora y luz con que empezó la batalla y su coste en el reloj de la senda. */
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
  const minutos = battleMinutes(ctx, run, ut);
  return (
    <div
      className="senda-batalla-cabecera"
      data-testid="senda-batalla-cabecera"
      data-reloj={setup.reloj}
      data-luz={setup.luz}
    >
      <strong>{formatReloj(setup.reloj)}</strong> · {LUZ_ICONO[setup.luz]} luz de{" "}
      {LUZ_TEXTO[setup.luz]} · rival {setup.rival.name} · llevas{" "}
      <span data-testid="senda-batalla-minutos" data-ut={ut} data-minutos={minutos}>
        UT {ut} = {formatDuracion(minutos)} del reloj de la senda
      </span>{" "}
      ({formatEquivalencia(minutesPerUt(ctx, run))})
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
}: BatallaProps) {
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
  readonly informe: BattleReport;
  readonly relojAntes: number;
  readonly runAntes: RunState;
}

interface TrasProps {
  readonly ctx: SendaCtx;
  readonly run: RunState;
  readonly datos: DatosTras;
  readonly onContinuar: () => void;
}

/** Tras la batalla: informe, caídas, cicatrices, muertes, galones, provisiones y tiempo gastado (eventos de la senda). */
export function TrasBatalla({ ctx, run, datos, onContinuar }: TrasProps) {
  const ev = datos.eventos;
  const resuelta = ev.find((e) => e.tipo === "batallaResuelta");
  const avance = ev.find((e) => e.tipo === "relojAvanzado" && e.causa === "batalla");
  const nombre = (key: string) =>
    run.compania.find((u) => u.key === key)?.nombre ??
    run.muertas.find((u) => u.key === key)?.nombre ??
    datos.runAntes.compania.find((u) => u.key === key)?.nombre ??
    key;
  const cicatriz = (id: string) =>
    ctx.config.caidas.cicatrices.find((c) => c.id === id)?.name ?? id;
  const ganada = resuelta?.tipo === "batallaResuelta" && resuelta.ganada;
  const ut = resuelta?.tipo === "batallaResuelta" ? resuelta.ut : 0;
  const minutos = avance?.tipo === "relojAvanzado" ? avance.minutos : 0;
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
        lineas.push({
          k: `m${i}`,
          testid: `senda-tras-muerte-${e.unidad}`,
          t: `${e.nombre} ha muerto.`,
        });
        break;
      case "galonesGanados":
        lineas.push({
          k: `g${i}`,
          testid: `senda-tras-galones-${e.unidad}-${e.causa}`,
          t: `${nombre(e.unidad)} gana ${e.cantidad} ${e.cantidad === 1 ? "galón" : "galones"}${e.causa === "masValiosa" ? " por ser la más valiosa" : ""}.`,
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
  return (
    <main className="senda-tras" data-testid="senda-tras" data-ganada={ganada ? "true" : "false"}>
      <h2>
        {ganada ? "Victoria" : "Derrota"} ante{" "}
        {resuelta?.tipo === "batallaResuelta" ? resuelta.rival : "el rival"}
      </h2>
      <p
        data-testid="senda-tras-tiempo"
        data-ut={ut}
        data-minutos={minutos}
        data-reloj-antes={datos.relojAntes}
        data-reloj-despues={run.reloj}
      >
        La batalla duró UT {ut}
        {avance ? `: ${formatDuracion(minutos)} del reloj de la senda` : ""} (
        {formatEquivalencia(minutesPerUt(ctx, datos.runAntes))}). Empezó el{" "}
        {formatReloj(datos.relojAntes).toLowerCase()}; ahora es el{" "}
        {formatReloj(run.reloj).toLowerCase()}.
      </p>
      <p
        data-testid="senda-tras-dia"
        data-dia={run.diaEnCurso.dia}
        data-batallas={run.diaEnCurso.batallas}
        data-caidas={run.diaEnCurso.caidas}
      >
        Día en curso (el {run.diaEnCurso.dia}, de alba a alba): {run.diaEnCurso.batallas}{" "}
        {run.diaEnCurso.batallas === 1 ? "batalla ganada" : "batallas ganadas"} y{" "}
        {run.diaEnCurso.caidas} {run.diaEnCurso.caidas === 1 ? "caída" : "caídas"}.{" "}
        {run.diaEnCurso.caidas > 0
          ? "Con alguna caída ya no puede ser un día perfecto."
          : `Un día perfecto pide ${ctx.config.reloj.diaPerfecto.batallas} batallas ganadas sin caídas antes del alba.`}
      </p>
      {lineas.length > 0 && (
        <ul className="senda-lista-eventos">
          {lineas.map((l) => (
            <li key={l.k} data-testid={l.testid}>
              {l.t}
            </li>
          ))}
        </ul>
      )}
      <BattleReportTable report={datos.informe} controlledSides={["A"]} />
      <button
        type="button"
        className="senda-principal"
        data-testid="senda-tras-continuar"
        onClick={onContinuar}
      >
        Continuar
      </button>
    </main>
  );
}

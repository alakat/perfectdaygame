/**
 * Antes, durante y después de una batalla de La Senda (ESP-008 §11.1; ESP-011 §5.6 y §5.8). La pantalla previa
 * enseña el rival del asalto en curso, el mapa, la luz con sus ajustes en los dos bandos y las plazas de
 * despliegue; la batalla es la pantalla de partida de siempre con el marco del color de la franja y el medidor del
 * tramo; al terminar se llama una vez a `resolveBattle` y se enseñan los tramos gastados, la Experiencia por unidad
 * y las muertes o caídas. DEC-054, DEC-059, DEC-065, DEC-066, DEC-069, DEC-079, DEC-080.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { profileById } from "@perfectday/ai";
import type { Attrs } from "@perfectday/content";
import { autoDeploy, deployableCells } from "@perfectday/protocol";
import type { Cell, DomainEvent, MatchState } from "@perfectday/rules-core";
import {
  battleParticipants, // A-15 (ola 6)
  battleStretches,
  effectiveConfig,
  fallRisks, // A-16 (ola 6)
  previewBattleReward, // A-05 (ola 6)
  strikeSources,
  rivalCatalog,
  rivalDeployment,
  runCatalog,
  slotAt,
  slotOffer,
  typicalRecruit,
  unitMaxPv,
  utPerStretch,
  type AjusteAtributo,
  type BattleSetup,
  type Luz,
  type RiesgoCaida,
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
import {
  Ajustes,
  AsaltosRival,
  AVISO_DERROTA,
  AvisosRival,
  ChipModificador,
  IconoLuz,
  RelojTramos,
  SelloModo,
} from "./comun";
import { Ayuda } from "../base/Ayuda";
import { explicacionDerrota, lineasTrasBatalla } from "../../game/senda/tras";
import { BotonCartucho, Flotante, SelloMuerte, SpriteUnidad } from "../cartucho";
import { TableroDespliegue, type PiezaTablero } from "./TableroDespliegue";
import { regionDeActo, type Region } from "../../board/arteTablero"; // EXP-ARTE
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
import { estadosDeUnidad, type EstadoVisible } from "../../game/estados"; // P-17
import { BattleReportTable } from "../BattleReportTable";
import { AvisoRelevo } from "./AvisoRelevo"; // Ola 4, A-19
import { reglaParticipacion, textoRecompensa, textoRiesgo } from "../../game/senda/textosBatalla"; // Ola 6: A-05, A-15, A-16

const MatchScreen = lazy(() => import("../MatchScreen").then((m) => ({ default: m.MatchScreen })));

const TIPO_TEXTO = { batalla: "Batalla", elite: "Élite", jefe: "Jefe del acto" } as const;

/** EXP-ARTE: región que viste el tablero de una parada (la de su acto: La Marca, El Paso o La Ciudadela). */
export function regionDeParada(ctx: SendaCtx, run: RunState, paradaId: string | undefined): Region {
  const acto = paradaId ? run.paradas[paradaId]?.acto : undefined;
  return regionDeActo(acto ? effectiveConfig(ctx, run.ascension).actos[acto - 1]?.id : undefined);
}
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

/** Estado del despliegue que se puede deshacer. */
interface Disposicion {
  readonly elegidas: readonly string[];
  readonly colocadas: Readonly<Record<string, Cell>>;
}

const mismaCasilla = (a: Cell | undefined, b: Cell | undefined) =>
  !!a && !!b && a[0] === b[0] && a[1] === b[1];

/**
 * Plazas de despliegue y despliegue (ESP-011 §5.6). EXP-CARTUCHO (DEC-086, mockup cartucho-v3/04-despliegue): el
 * tablero isométrico domina la pantalla, con la zona propia en azul y la del rival en rojo; arriba, los
 * estandartes de las plazas y el rival; abajo, la compañía (sprites) y «Empezar la batalla». Pulsar una unidad del
 * tablero la señala y abre su menú (Intercambiar, Quitar, Automático, Deshacer); pulsar una casilla de la zona la
 * mueve allí. Pulsar una unidad de la compañía la mete o la saca de la batalla.
 */
export function Despliegue({ ctx, run, onDesplegar, onFicha, onFichaRival }: DespliegueProps) {
  const p = run.pendiente;
  const [disp, setDisp] = useState<Disposicion>(() => ({
    elegidas: propuestaDespliegue(run),
    colocadas: {},
  }));
  const [historial, setHistorial] = useState<readonly Disposicion[]>([]);
  const [llenas, setLlenas] = useState(false);
  const [candado, setCandado] = useState(false);
  const [potenciar, setPotenciar] = useState(false);
  // Señalada de entrada: la primera unidad con algo que avisar (luz en contra, malherida, enseñanzas o alcance de
  // noche), para que su ventana se vea sin buscarla.
  const [senalada, setSenalada] = useState<string | null>(() => {
    const q = run.pendiente;
    if (q?.fase !== "despliegue") return null;
    return (
      run.compania.find(
        (u) =>
          !q.bloqueadas.includes(u.key) &&
          ((q.ajustes[u.key] ?? []).some((a) => a.causa === "afinidad" && a.delta < 0) ||
            q.malheridas.includes(u.key) ||
            u.ensenanzas.length > 0 ||
            q.luz === "noche"),
      )?.key ?? null
    );
  });
  const [intercambiando, setIntercambiando] = useState(false);
  const [rechazada, setRechazada] = useState<Cell | null>(null);
  if (p?.fase !== "despliegue") return null;
  const { elegidas, colocadas } = disp;
  const perfil = profileById(p.rival.profileId);
  const mapa = ctx.maps.find((m) => m.id === p.mapId);
  const asaltoActual = p.rival.asaltos[p.asalto - 1];
  const unidadesRival = asaltoActual?.units ?? [];
  const rcat = rivalCatalog(ctx);
  const oferta = slotOffer(ctx, run);
  const relevo = p.asalto > 1;
  const cambiar = (nueva: Disposicion) => {
    setHistorial((h) => [...h, disp].slice(-30));
    setDisp(nueva);
  };
  const orden = run.compania.map((u) => u.key).filter((k) => elegidas.includes(k));
  const alternar = (key: string) => {
    if (p.bloqueadas.includes(key)) return;
    if (!elegidas.includes(key) && elegidas.length >= p.maximo) {
      setLlenas(true);
      return;
    }
    setLlenas(false);
    cambiar({
      elegidas: elegidas.includes(key) ? elegidas.filter((k) => k !== key) : [...elegidas, key],
      colocadas: Object.fromEntries(Object.entries(colocadas).filter(([k]) => k !== key)),
    });
    if (elegidas.includes(key) && senalada === key) setSenalada(null);
  };
  const nColocadas = orden.filter((k) => colocadas[k]).length;
  const aMano = nColocadas > 0;
  const completo = nColocadas === orden.length;
  // Catálogo con el que se librará la batalla (enseñanzas de luz con los números de esta luz y, de noche, el
  // alcance reducido); de noche se compara con el de día para avisar de qué armas pierden alcance (ESP-008 §7.4).
  const config = effectiveConfig(ctx, run.ascension);
  // Ola 6: A-16, qué les pasa a las malheridas si caen (modo clásico); A-05, la recompensa de ganar (con 0 UT).
  const riesgos = fallRisks(ctx, run);
  const recompensa = previewBattleReward(ctx, run, 0);
  const textoPremio = recompensa ? textoRecompensa(recompensa) : null;
  const enRiesgo = orden.filter((k) => riesgos[k] === "muerte");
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

  // Tablero: casillas válidas, vista previa del automático (la del núcleo: autoDeploy por orden) y rival.
  const zona = mapa ? deployableCells(ctx.catalog, mapa, "A") : [];
  const enZona = (c: Cell) => zona.some((z) => mismaCasilla(z, c));
  const previa = mapa ? autoDeploy(ctx.catalog, mapa, "A", orden.length) : [];
  const posicion = (key: string): Cell | undefined =>
    aMano ? colocadas[key] : previa[orden.indexOf(key)];
  const fueraDeZona = asaltoActual !== undefined && asaltoActual.despliegue !== "zona";
  const rivalCasillas =
    mapa && asaltoActual
      ? rivalDeployment(rcat, mapa, asaltoActual.despliegue, asaltoActual.units.length)
      : [];
  const nombre = (key: string) => run.compania.find((u) => u.key === key)?.nombre ?? key;
  /** Mueve `key` a `cell` (intercambia con quien la ocupe). Desde el automático, fija primero la vista previa. */
  const mover = (key: string, cell: Cell) => {
    const base: Record<string, Cell> = aMano
      ? { ...colocadas }
      : Object.fromEntries(orden.flatMap((k, i) => (previa[i] ? [[k, previa[i]]] : [])));
    const otra = orden.find((k) => k !== key && mismaCasilla(base[k], cell));
    const antes = base[key];
    const nueva = Object.fromEntries(Object.entries(base).filter(([k]) => k !== otra));
    nueva[key] = cell;
    if (otra && antes) nueva[otra] = antes;
    cambiar({ elegidas, colocadas: nueva });
  };
  const intercambiar = (a: string, b: string) => {
    const pa = posicion(a);
    const pb = posicion(b);
    if (!pa || !pb) return;
    const base: Record<string, Cell> = aMano
      ? { ...colocadas }
      : Object.fromEntries(orden.flatMap((k, i) => (previa[i] ? [[k, previa[i]]] : [])));
    base[a] = pb;
    base[b] = pa;
    cambiar({ elegidas, colocadas: base });
  };
  /** Cambia una unidad del tablero por una de la reserva, en la misma casilla. */
  const relevar = (sale: string, entra: string) => {
    const cell = posicion(sale);
    const base: Record<string, Cell> = aMano
      ? { ...colocadas }
      : Object.fromEntries(orden.flatMap((k, i) => (previa[i] ? [[k, previa[i]]] : [])));
    const nueva = Object.fromEntries(Object.entries(base).filter(([k]) => k !== sale));
    if (cell) nueva[entra] = cell;
    cambiar({ elegidas: [...elegidas.filter((k) => k !== sale), entra], colocadas: nueva });
  };
  const pulsarPieza = (key: string) => {
    setRechazada(null);
    if (intercambiando && senalada && senalada !== key) {
      intercambiar(senalada, key);
      setIntercambiando(false);
      return;
    }
    setIntercambiando(false);
    setSenalada((s) => (s === key ? null : key));
  };
  const pulsarCasilla = (cell: Cell) => {
    if (!enZona(cell)) {
      setRechazada(cell);
      return;
    }
    setRechazada(null);
    // Pulsar la casilla de una unidad propia sin otra señalada la señala (como pulsar su sprite).
    const encima = orden.find((k) => mismaCasilla(posicion(k), cell));
    if (encima && (!senalada || senalada === encima || !orden.includes(senalada))) {
      pulsarPieza(encima);
      return;
    }
    // Sin unidad señalada, se coloca la primera elegida que aún no está a mano (como antes).
    const activa =
      senalada && orden.includes(senalada) ? senalada : (orden.find((k) => !colocadas[k]) ?? null);
    if (!activa) return;
    mover(activa, cell);
    if (!senalada) setSenalada(null);
  };
  const pulsarCompania = (key: string) => {
    if (intercambiando && senalada && orden.includes(senalada) && !elegidas.includes(key)) {
      relevar(senalada, key);
      setIntercambiando(false);
      setSenalada(key);
      return;
    }
    alternar(key);
    setSenalada(key);
  };
  const deshacer = () => {
    const ultimo = historial[historial.length - 1];
    if (!ultimo) return;
    setHistorial((h) => h.slice(0, -1));
    setDisp(ultimo);
  };
  const automatico = () => {
    if (aMano) cambiar({ elegidas, colocadas: {} });
  };

  const piezas: PiezaTablero[] = [
    ...orden.flatMap((key, i) => {
      const u = run.compania.find((x) => x.key === key);
      const def = u ? ctx.catalog.units[u.unitId] : undefined;
      const cell = posicion(key);
      if (!u || !def || !cell) return [];
      return [
        {
          key,
          cell,
          unit: def,
          unitId: u.unitId,
          nombre: u.nombre,
          marca: `A${i + 1}`,
          bando: "compania" as const,
          vida: u.pv / Math.max(1, unitMaxPv(ctx, run, key)),
          rango: u.rank, // EXP-ARTE (DEC-090)
        },
      ];
    }),
    ...unidadesRival.flatMap((u, i) => {
      const def = rcat.units[u.unitId];
      const cell = rivalCasillas[i];
      if (!def || !cell) return [];
      return [
        {
          key: `r${i}`,
          cell,
          unit: def,
          unitId: u.unitId,
          nombre: def.name,
          marca: `B${i + 1}`,
          bando: "rival" as const,
          vida: null,
          rango: u.rank, // EXP-ARTE (DEC-090)
        },
      ];
    }),
  ];
  const sel = senalada ? run.compania.find((u) => u.key === senalada) : undefined;
  const selEnTablero = senalada !== null && orden.includes(senalada);

  return (
    <main
      className="senda-despliegue cdp-despliegue"
      data-testid="senda-despliegue"
      data-luz={p.luz}
      data-parada={p.paradaId}
      data-tipo={p.tipo}
      data-asalto={p.asalto}
      data-asaltos={p.asaltos}
      data-relevo={relevo ? "true" : "false"}
    >
      <h2 className="cdp-titulo">
        <Icono id={ICONO_PARADA_COMBATE[p.tipo]} size={26} /> Despliegue ·{" "}
        <span className="cdp-titulo-rival">
          {TIPO_TEXTO[p.tipo]}: {p.rival.name}
          {relevo && " · relevo"}
        </span>
      </h2>
      <div className="c-escenario cdp-escenario">
        {mapa && (
          <TableroDespliegue
            mapa={mapa}
            zona={zona}
            zonaRival={fueraDeZona ? rivalCasillas : mapa.deployZones.B}
            piezas={piezas}
            region={regionDeParada(ctx, run, p.paradaId)}
            senalada={selEnTablero ? senalada : null}
            automatico={!aMano}
            onPieza={pulsarPieza}
            onCasilla={pulsarCasilla}
            etiquetaCasilla={(c) => {
              const q = orden.find((k) => mismaCasilla(posicion(k), c));
              return `Casilla ${c[0]},${c[1]}${q ? `: ${nombre(q)}` : ""}`;
            }}
            menu={
              selEnTablero ? (
                <div
                  className="c-ventana cdp-menu"
                  role="menu"
                  aria-label={`Acciones de ${nombre(senalada)}`}
                >
                  <BotonCartucho
                    role="menuitem"
                    icono="ui.accion.flecha"
                    data-testid="senda-menu-intercambiar"
                    aria-pressed={intercambiando}
                    onClick={() => setIntercambiando((v) => !v)}
                  >
                    Intercambiar
                  </BotonCartucho>
                  <BotonCartucho
                    role="menuitem"
                    icono="ui.accion.cerrar"
                    data-testid="senda-menu-quitar"
                    onClick={() => alternar(senalada)}
                  >
                    Quitar
                  </BotonCartucho>
                  <BotonCartucho
                    role="menuitem"
                    icono="ui.recurso.compania"
                    data-testid="senda-menu-automatico"
                    disabled={!aMano}
                    onClick={automatico}
                  >
                    Automático
                  </BotonCartucho>
                  <BotonCartucho
                    role="menuitem"
                    icono="ui.accion.menos"
                    data-testid="senda-menu-deshacer"
                    disabled={historial.length === 0}
                    onClick={deshacer}
                  >
                    Deshacer
                  </BotonCartucho>
                  {intercambiando && (
                    <p className="senda-nota cdp-menu-nota">
                      Pulsa otra unidad del tablero o de la reserva.
                    </p>
                  )}
                </div>
              ) : undefined
            }
          />
        )}

        {/* Plazas: estandartes (ESP-011 §5.6) */}
        <section
          className="cdp-plazas"
          data-testid="senda-plazas-despliegue"
          aria-label="Plazas de despliegue"
        >
          <ol
            className="senda-plazas-fila cdp-estandartes"
            data-testid="senda-plazas-fila"
            data-plazas={p.plazas}
          >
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
              const quien = comprada ? orden[n - 1] : undefined;
              const u = quien ? run.compania.find((x) => x.key === quien) : undefined;
              const def = u ? ctx.catalog.units[u.unitId] : undefined;
              return (
                <li
                  key={n}
                  className={`senda-plaza cdp-estandarte cdp-estandarte--${estado}`}
                  data-testid={`plaza-${n}`}
                  data-estado={estado}
                  data-precio={precio ?? ""}
                >
                  {siguiente ? (
                    <button
                      type="button"
                      className="senda-plaza-candado cdp-candado"
                      data-testid="plaza-candado"
                      aria-label={`Plaza ${n}: cuesta ${oferta.precio ?? 0} provisiones`}
                      onClick={() => setCandado(true)}
                    >
                      <Icono id="ui.accion.candado" size={20} />
                      <span>{oferta.precio}</span>
                    </button>
                  ) : comprada && u && def ? (
                    <SpriteUnidad
                      unit={def}
                      unitId={u.unitId}
                      size={46}
                      etiqueta={`Plaza ${n}: ocupada por ${u.nombre}`}
                    />
                  ) : (
                    <>
                      <Icono
                        id={comprada ? "ui.recurso.plaza" : "ui.accion.candado"}
                        size={20}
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
            className="cdp-contador"
            data-testid="senda-despliegue-contador"
            data-elegidas={orden.length}
            data-maximo={p.maximo}
          >
            En batalla: {orden.length} de {p.maximo}
            {oferta.siguiente === null && (
              <span data-testid="plazas-maximo"> · Máximo de plazas</span>
            )}
          </p>{" "}
          <button
            type="button"
            className="c-boton--plano senda-enlace"
            data-testid="senda-potenciar-abrir"
            onClick={() => setPotenciar(true)}
          >
            ¿Potenciar o añadir?
          </button>
          {llenas && (
            <p className="senda-aviso" role="alert" data-testid="senda-plazas-llenas">
              No quedan plazas libres: saca a otra unidad. La siguiente plaza se compra en un
              mercado o un campamento.
            </p>
          )}
        </section>

        {/* Rival del asalto (ESP-011 §5.6) */}
        <Flotante
          esquina="sup-der"
          variante="rival"
          como="section"
          className="senda-previa-rival cdp-rival"
          data-testid="senda-previa-rival"
          titulo={
            <span data-testid="senda-rival" data-perfil={p.rival.profileId}>
              {p.rival.name}
              {p.asaltos > 1 && (
                <span
                  className="cdp-asalto"
                  data-testid={`asalto-${p.asalto}`}
                  data-asalto={p.asalto}
                  data-asaltos={p.asaltos}
                >
                  {" "}
                  · asalto {p.asalto} de {p.asaltos}
                  {relevo && " · relevo"}
                </span>
              )}
            </span>
          }
        >
          <p className="cdp-rival-cifras">
            <span data-testid="senda-rival-numero" data-unidades={unidadesRival.length}>
              {unidadesRival.length} {unidadesRival.length === 1 ? "unidad" : "unidades"}
              {fueraDeZona ? " · despliega fuera de su zona" : ""}
            </span>{" "}
            · <IconoLuz luz={p.luz} /> luz de {LUZ_TEXTO[p.luz]}
          </p>
          {/* Ola 4, A-19: la parada sigue y qué se arrastra al siguiente asalto, a la vista. */}
          {relevo && <AvisoRelevo ctx={ctx} run={run} />}
          <AvisosRival ctx={ctx} rival={p.rival} testid="senda-previa-avisos" />
          {/* A-06: el modificador de la batalla, siempre a la vista (antes iba en el desplegable). */}
          <p
            className="cdp-modificador"
            data-testid="senda-modificador"
            data-modificador={p.modificador ?? ""}
          >
            {p.modificador ? (
              <ChipModificador config={config} id={p.modificador} testid="senda-modificador-chip" />
            ) : (
              <span className="senda-nota">Sin modificador de batalla.</span>
            )}
          </p>
          {/* A-05 (ola 6): lo que da ganar, con el bono de rapidez y el botín nocturno (previewBattleReward). */}
          {recompensa && textoPremio && (
            <div
              className="cdp-recompensa"
              data-testid="senda-recompensa-prevista"
              data-total={recompensa.total}
              data-rapidez={recompensa.rapidez}
              data-rapidez-hasta={recompensa.rapidezHastaUt ?? ""}
              data-noche={recompensa.noche ? "true" : "false"}
              data-nocturno={recompensa.nocturno}
            >
              <p className="cdp-recompensa-titulo">
                <Icono id="ui.recurso.prov" size={16} /> Ganar da hasta{" "}
                <strong>{recompensa.total}</strong> provisiones
              </p>
              <ul className="cdp-recompensa-lineas">
                {textoPremio.lineas.slice(1).map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          )}
          {p.rival.refuerzosPlazo > 0 && (
            <p
              className="senda-aviso"
              role="alert"
              data-testid="senda-aviso-recargo"
              data-refuerzos={p.rival.refuerzosPlazo}
            >
              <Icono id="ui.tiempo.plazo" size={16} /> Has pasado el plazo: el rival trae{" "}
              {p.rival.refuerzosPlazo} {p.rival.refuerzosPlazo === 1 ? "refuerzo" : "refuerzos"}.
            </p>
          )}
          {conAlcancePerdido && (
            <p className="senda-aviso" data-testid="senda-alcance-noche">
              <IconoLuz luz="noche" /> De noche se ve peor: las armas de largo alcance de los dos
              bandos pierden alcance.
            </p>
          )}
          <AsaltosRival
            ctx={ctx}
            rival={p.rival}
            testid="senda-previa-asaltos"
            actual={p.asalto}
            {...(onFichaRival ? { onFicha: onFichaRival } : {})}
          />
          <details className="cdp-mas">
            <summary>Perfil, unidades, mapa y luz</summary>
            <p className="senda-nota">
              Perfil {perfil.name}: {perfil.description}
            </p>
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
                    B{i + 1} {def?.name ?? u.unitId} R{u.rank}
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
                    ·{" "}
                    <Ajustes lista={p.ajustesRival[i] ?? []} testid={`senda-ajustes-rival-${i}`} />
                    {avisoAlcance(perdidoRival(u.unitId), `senda-alcance-rival-${i}`)}
                  </li>
                );
              })}
            </ul>
            <p data-testid="senda-mapa-batalla" data-mapa={p.mapId}>
              Mapa: {mapa?.name ?? p.mapId}
            </p>
            <p data-testid="senda-batalla-luz" data-luz={p.luz} data-reloj={p.reloj}>
              Empieza el {formatMomento(config, p.reloj).toLowerCase()} con <IconoLuz luz={p.luz} />{" "}
              luz de {LUZ_TEXTO[p.luz]}; la luz no cambia mientras dure la batalla.
            </p>
          </details>
        </Flotante>

        {/* Unidad señalada: lo que ESP-011 §5.6 pide por tarjeta de unidad. */}
        <Flotante
          esquina="inf-izq"
          className="cdp-senalada"
          data-testid="senda-despliegue-senalada"
          data-unidad={sel?.key ?? ""}
          style={sel ? undefined : { display: "none" }}
          titulo={
            sel ? (
              <>
                {sel.nombre}{" "}
                <span className="senda-nota">
                  {ctx.catalog.units[sel.unitId]?.name ?? sel.unitId} R{sel.rank}
                </span>
              </>
            ) : undefined
          }
          acciones={
            <button
              type="button"
              className="c-boton--plano"
              aria-label="Cerrar"
              onClick={() => setSenalada(null)}
            >
              <Icono id="ui.accion.cerrar" size={14} />
            </button>
          }
        >
          {/* Una sección por unidad (solo se ve la señalada): lo que ESP-011 §5.6 pide en cada tarjeta. */}
          {run.compania.map((u) => (
            <div key={u.key} style={u.key === senalada ? undefined : { display: "none" }}>
              <DetalleUnidad
                ctx={ctx}
                run={run}
                u={u}
                enBatalla={elegidas.includes(u.key)}
                bloqueada={p.bloqueadas.includes(u.key)}
                malherida={p.malheridas.includes(u.key)}
                riesgo={riesgos[u.key] ?? null}
                participaApoyo={config.experiencia.participaApoyo === true}
                ajustes={p.ajustes[u.key] ?? []}
                luz={p.luz}
                config={config}
                cat={cat}
                alcance={avisoAlcance(perdidoPropio(u.key), `senda-alcance-${u.key}`)}
              />
            </div>
          ))}
        </Flotante>

        {rechazada && (
          <p
            className="senda-aviso cdp-rechazada"
            role="alert"
            data-testid="senda-casilla-rechazada"
            data-casilla={`${rechazada[0]},${rechazada[1]}`}
          >
            {/* A-14 (ola 6): sin coordenadas; la casilla se ve en el tablero. */}
            Esa casilla está fuera de tu zona de despliegue: no se acepta.
          </p>
        )}
        {fueraDeZona && (
          <p
            className="senda-aviso cdp-fuera"
            data-testid="senda-casillas-fuera-de-zona"
            data-casillas={rivalCasillas.length}
          >
            Este asalto despliega fuera de su zona: sus unidades empiezan en las casillas rojas.
          </p>
        )}

        {/* Compañía: reserva y en batalla (sprites); pulsar mete o saca. */}
        <section className="c-ventana cdp-compania" aria-label="Tu compañía">
          <span className="cdp-compania-titulo">
            Compañía
            <span className="senda-nota"> · hasta {p.maximo}</span>
          </span>
          <ul className="senda-unidades senda-despliegue-tarjetas cdp-reserva">
            {run.compania.map((u) => {
              const on = elegidas.includes(u.key);
              const bloqueada = p.bloqueadas.includes(u.key);
              const def = ctx.catalog.units[u.unitId];
              const max = unitMaxPv(ctx, run, u.key);
              const estadoTexto = bloqueada
                ? run.muertePermanente
                  ? "Muerta en esta parada: no vuelve"
                  : "Caída: no vuelve hasta terminar la parada"
                : on
                  ? "En batalla · ganará Experiencia si participa"
                  : "Reserva · no gana Experiencia";
              return (
                <li
                  key={u.key}
                  className={`senda-despliegue-tarjeta cdp-miembro cdp-miembro--${bloqueada ? "bloqueada" : on ? "batalla" : "reserva"}${senalada === u.key ? " cdp-miembro--senalada" : ""}`}
                  data-testid={`senda-despliegue-${u.key}`}
                  data-estado={bloqueada ? "bloqueada" : on ? "batalla" : "reserva"}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    className="cdp-miembro-boton"
                    data-testid={`senda-desplegar-${u.key}`}
                    disabled={bloqueada}
                    title={`${u.nombre}: ${estadoTexto}`}
                    aria-label={`${u.nombre}, ${def?.name ?? u.unitId} R${u.rank}: ${estadoTexto}`}
                    onClick={() => pulsarCompania(u.key)}
                    onFocus={() => setSenalada(u.key)}
                  >
                    {def && (
                      <SpriteUnidad
                        unit={def}
                        unitId={u.unitId}
                        size={54}
                        apagado={bloqueada}
                        rango={u.rank} // DEC-090
                      />
                    )}
                    <span className="cdp-miembro-nombre">{u.nombre}</span>
                    {u.pv < max && !bloqueada && (
                      <span
                        className="senda-etiqueta-aviso cdp-herida"
                        data-testid={`senda-herida-${u.key}`}
                      >
                        herida
                      </span>
                    )}
                    {bloqueada && <SelloMuerte permanente={run.muertePermanente} compacto />}
                    {/* A-16 (ola 6): calavera si caer en esta batalla la mata (modo clásico). */}
                    {!bloqueada && riesgos[u.key] === "muerte" && (
                      <span
                        className="cdp-riesgo-muerte"
                        data-testid={`senda-riesgo-muerte-${u.key}`}
                        title={textoRiesgo("muerte")}
                      >
                        <Icono id="ui.recurso.muerte" size={14} etiqueta={textoRiesgo("muerte")} />
                      </span>
                    )}
                  </button>
                  <span className="pd-sr" data-testid={`senda-despliegue-estado-${u.key}`}>
                    {estadoTexto}
                  </span>
                  {onFicha && (
                    <button
                      type="button"
                      className="cdp-ficha"
                      data-testid={`senda-despliegue-ficha-${u.key}`}
                      aria-label={`Ficha de ${u.nombre}`}
                      onClick={() => onFicha(u.key)}
                    >
                      <Icono id="ui.accion.info" size={12} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="cdp-herramientas">
            <BotonCartucho
              icono="ui.recurso.compania"
              data-testid="senda-despliegue-automatico"
              aria-pressed={!aMano}
              onClick={automatico}
            >
              Automático
            </BotonCartucho>
            <BotonCartucho
              icono="ui.accion.menos"
              data-testid="senda-despliegue-deshacer"
              disabled={historial.length === 0}
              onClick={deshacer}
            >
              Deshacer
            </BotonCartucho>
          </div>
        </section>

        {/* Empezar (y lo que está en juego) */}
        <div className="cdp-empezar">
          <p className="senda-aviso senda-en-juego cdp-en-juego" data-testid="senda-en-juego">
            <Icono id="ui.combate.peligro" size={16} /> Si pierdes, la senda termina
            {run.muertePermanente ? " y quien caiga no vuelve" : ""}.{" "}
            <SelloModo muertePermanente={run.muertePermanente} />
            {/* A-07: el empate y la batalla atascada cuentan como derrota. */}
            <span className="sderrota-aviso" data-testid="senda-aviso-empate">
              {" "}
              Un empate o una batalla sin vencedor también cuentan como derrota.
            </span>
          </p>
          {/* A-16 (ola 6): en el modo clásico, quién de las elegidas muere si cae en esta batalla. */}
          {enRiesgo.length > 0 && (
            <p
              className="senda-aviso cdp-aviso-muerte"
              role="alert"
              data-testid="senda-aviso-riesgo-muerte"
              data-unidades={enRiesgo.join(",")}
            >
              <Icono id="ui.recurso.muerte" size={16} />{" "}
              {enRiesgo.map((k) => run.compania.find((x) => x.key === k)?.nombre ?? k).join(", ")}{" "}
              {enRiesgo.length === 1 ? "está malherida" : "están malheridas"} y con las cicatrices
              llenas: si {enRiesgo.length === 1 ? "cae" : "caen"} en esta batalla,{" "}
              {enRiesgo.length === 1 ? "muere" : "mueren"}.
            </p>
          )}
          {aMano && !completo && (
            <p className="senda-aviso" data-testid="senda-despliegue-incompleto">
              Coloca todas las unidades elegidas o pulsa «Despliegue automático».
            </p>
          )}
          <BotonCartucho
            variante="principal"
            icono={ICONO_PARADA_COMBATE[p.tipo]}
            className="senda-principal cdp-empezar-boton"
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
            {relevo ? "Desplegar y empezar el asalto" : "Empezar la batalla"}
          </BotonCartucho>
          {orden.length === 0 && (
            <p
              className="senda-nota"
              id="senda-desplegar-motivo"
              data-testid="senda-desplegar-motivo"
            >
              {motivoEmpezar}
            </p>
          )}
        </div>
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
        <PotenciarOAnadir ctx={ctx} run={run} oferta={oferta} />
      </Popup>
      <Popup
        titulo="¿Potenciar o añadir?"
        abierto={potenciar && !candado}
        onCerrar={() => setPotenciar(false)}
        testId="senda-potenciar-popup"
      >
        <PotenciarOAnadir ctx={ctx} run={run} oferta={oferta} />
      </Popup>
    </main>
  );
}

/** Detalle de una unidad en el despliegue: estado, PV, luz, alcance de noche, enseñanzas y cicatriz. */
function DetalleUnidad({
  ctx,
  run,
  u,
  enBatalla,
  bloqueada,
  malherida,
  riesgo,
  participaApoyo,
  ajustes,
  luz,
  config,
  cat,
  alcance,
}: {
  ctx: SendaCtx;
  run: RunState;
  u: RunState["compania"][number];
  enBatalla: boolean;
  bloqueada: boolean;
  malherida: boolean;
  /** A-16 (ola 6): qué le pasa si cae (modo clásico); null si no está malherida o hay muerte permanente. */
  riesgo: RiesgoCaida | null;
  participaApoyo: boolean;
  ajustes: readonly AjusteAtributo[];
  luz: Luz;
  config: ReturnType<typeof effectiveConfig>;
  cat: ReturnType<typeof runCatalog>;
  alcance: ReactNode;
}) {
  const max = unitMaxPv(ctx, run, u.key);
  const desfavorable = ajustes.filter((a) => a.causa === "afinidad" && a.delta < 0);
  return (
    <>
      <p className="cdp-senalada-linea">
        <Icono id="ui.recurso.pv" size={14} /> {u.pv}/{max} ·{" "}
        {bloqueada
          ? run.muertePermanente
            ? "Muerta en esta parada: no vuelve"
            : "Caída: no vuelve hasta terminar la parada"
          : enBatalla
            ? "En batalla · ganará Experiencia si participa"
            : "Reserva · no gana Experiencia"}
      </p>
      {/* A-15 (ola 6): qué cuenta como participar (de la configuración: participaApoyo). */}
      {!bloqueada && (
        <p
          className="senda-nota cdp-participa-regla"
          data-testid={`senda-participa-regla-${u.key}`}
        >
          <Icono id="ui.recurso.exp" size={14} /> {reglaParticipacion(participaApoyo)}
        </p>
      )}
      <p className="cdp-senalada-linea">
        <IconoLuz luz={luz} /> <Ajustes lista={ajustes} testid={`senda-ajustes-${u.key}`} />
        {alcance}
      </p>
      {desfavorable.length > 0 && (
        <p
          className="senda-aviso senda-luz-desfavorable"
          data-testid={`senda-luz-desfavorable-${u.key}`}
        >
          <IconoLuz luz={luz} /> La luz de {LUZ_TEXTO[luz]} no le conviene:{" "}
          {desfavorable.map(formatAjuste).join(", ")}. Puedes desplegarla igual.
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
                data-luz={luz}
                data-numeros={numeros}
              >
                {describirEnsenanza(ctx, config, e.tipo, e.id)} con <IconoLuz luz={luz} /> luz de{" "}
                {LUZ_TEXTO[luz]}: {numeros}
              </li>
            );
          })}
        </ul>
      )}
      {/* A-16 (ola 6): con las cicatrices llenas, caer es la muerte (lo dice el núcleo con fallRisks). */}
      {malherida && riesgo === "muerte" ? (
        <p
          className="senda-aviso cdp-aviso-muerte"
          data-testid={`senda-aviso-muerte-${u.key}`}
          data-riesgo="muerte"
        >
          <Icono id="ui.recurso.muerte" size={14} /> {textoRiesgo("muerte")}
        </p>
      ) : (
        malherida && (
          <p className="senda-aviso" data-testid={`senda-aviso-cicatriz-${u.key}`}>
            {run.muertePermanente
              ? "Está malherida: si cae, muere (muerte permanente)."
              : textoRiesgo("cicatriz")}
          </p>
        )
      )}
    </>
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
  // A-05 (ola 6): lo que daría ganar ahora (UT de esta partida más las de los asaltos anteriores).
  const premio = previewBattleReward(ctx, run, ut);
  const textoPremio = premio ? textoRecompensa(premio) : null;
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
      {/* DEC-121 (ola 5): como la cabecera de la senda (DEC-084), los avisos van en icono; el texto completo, en su
          tooltip y para el lector de pantalla. Así el chip cabe en una o dos filas a 960×640. */}
      {fueraDeZona && (
        <Ayuda
          titulo="Despliega fuera de su zona"
          contenido="El rival de esta batalla despliega fuera de su zona habitual."
          lado="abajo"
          fijo
        >
          <span className="senda-aviso" data-testid="senda-batalla-fuera-de-zona">
            <Icono id="ui.combate.peligro" size={16} />
            <span className="pd-sr"> Despliega fuera de su zona</span>
          </span>
        </Ayuda>
      )}
      <Ayuda titulo={`Luz de ${LUZ_TEXTO[setup.luz]}`} lado="abajo" fijo>
        <span data-testid="senda-batalla-luz-actual" data-luz={setup.luz}>
          <IconoLuz luz={setup.luz} />
          <span className="pd-sr"> luz de {LUZ_TEXTO[setup.luz]}</span>
        </span>
      </Ayuda>
      {/* A-06: el modificador de esta batalla; su efecto, en el tooltip (DEC-121). */}
      <ChipModificador
        config={config}
        id={setup.modificador}
        testid="senda-batalla-modificador"
        prefijo=""
        compacto
      />
      {/* A-07: perder, empatar o atascarse termina la senda. */}
      <Ayuda titulo="Solo vale ganar" contenido={AVISO_DERROTA} lado="abajo" fijo>
        <span className="senda-nota" data-testid="senda-batalla-aviso-derrota">
          <Icono id="ui.recurso.muerte" size={14} />
          <span className="pd-sr"> Perder o empatar termina la senda</span>
        </span>
      </Ayuda>
      <SelloModo muertePermanente={run.muertePermanente} />
      {/* A-05 (ola 6): recompensa prevista con el bono de rapidez y el botín nocturno; el desglose, en su ayuda. */}
      {premio && textoPremio && (
        <Ayuda
          titulo={`Ganar ahora: ${premio.total} provisiones`}
          contenido={
            <span className="senda-recompensa-ayuda">
              {textoPremio.lineas.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
          }
          lado="abajo"
          fijo
        >
          <span
            className="senda-batalla-recompensa"
            data-testid="senda-batalla-recompensa"
            data-total={premio.total}
            data-rapidez={premio.rapidez}
            data-rapidez-hasta={premio.rapidezHastaUt ?? ""}
            data-noche={premio.noche ? "true" : "false"}
            data-nocturno={premio.nocturno}
          >
            <Icono id="ui.recurso.prov" size={16} />
            {textoPremio.corto}
            {premio.rapidez > 0 && (
              <small className="senda-batalla-rapidez" data-testid="senda-batalla-rapidez">
                <Icono id="ui.tiempo.ut" size={12} />+{premio.rapidez}
              </small>
            )}
            <span className="pd-sr"> {textoPremio.frase}</span>
          </span>
        </Ayuda>
      )}
      <span
        className="senda-medidor"
        data-testid="medidor-tramo"
        data-ut={ut}
        data-ut-total={total}
        data-ut-por-tramo={porTramo}
        data-resto={resto}
        data-tramos={tramos}
      >
        {/* A-10: la ayuda del medidor cita las UT por tramo efectivas de esta senda. */}
        <Ayuda id="ui.tiempo.ut" lado="abajo" fijo>
          <Icono id="ui.tiempo.tramo" size={16} />
        </Ayuda>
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
          UT {total} · {formatTramos(tramos)}
          <span className="pd-sr"> del reloj de la senda</span>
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
  /** DEC-120: la pantalla ya enseña el final de la batalla (el tablero terminó de animarlo). */
  readonly onFinMostrado?: () => void;
  /** C2-12: «Ficha completa» de una unidad propia abre su ficha (clave de la compañía). */
  readonly onFicha?: (
    key: string,
    estados?: readonly EstadoVisible[],
    estadosCompania?: Readonly<Record<string, readonly EstadoVisible[]>>,
  ) => void;
  /** C2-12: «Ficha completa» de una rival abre su ficha con los atributos con los que combate. */
  readonly onFichaRival?: (
    unitId: string,
    rank: number,
    attrs?: Attrs,
    estados?: readonly EstadoVisible[],
  ) => void;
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
  onFinMostrado,
  onFicha,
  onFichaRival,
}: BatallaProps) {
  const avisos = useMemo(() => avisosAsalto(run, setup), [run, setup]);
  // D-8 (DEC-095): orígenes de La Senda (rango, reliquias, luz, enseñanzas…) para el desglose del pronóstico.
  const fuentes = useMemo(() => strikeSources(ctx, run, setup), [ctx, run, setup]);
  const [conn, setConn] = useState<LocalConnection | null>(null);
  // «Ficha completa» (C2-12): la unidad de la partida se traduce a la de la compañía o a la rival del asalto.
  const onUnitInfo = useCallback(
    (mid: string) => {
      const key = setup.unidades[mid];
      // P-17: los estados alterados que tiene ahora en la batalla (la ficha de la compañía no los conoce).
      const estados = conn ? estadosDeUnidad(conn.getState(), setup.catalog, mid) : [];
      if (key) {
        // DEC-120: los de toda la compañía en la batalla, para las flechas de la ficha.
        const st = conn?.getState();
        const estadosCompania = Object.fromEntries(
          Object.entries(setup.unidades).map(([m, k]) => [
            k,
            st ? estadosDeUnidad(st, setup.catalog, m) : [],
          ]),
        );
        onFicha?.(key, estados, estadosCompania);
        return;
      }
      const p = run.pendiente;
      const units = p?.fase === "batalla" ? (p.rival.asaltos[setup.asalto - 1]?.units ?? []) : [];
      const i = mid.startsWith("B") ? Number(mid.slice(1)) - 1 : -1;
      const x = units[i];
      const attrs = setup.armies.find((a) => a.side === "B")?.units[i]?.attrs;
      if (x) onFichaRival?.(x.unitId, x.rank, attrs, estados);
    },
    [run, setup, onFicha, onFichaRival, conn],
  );
  // A-15 (ola 6): quién ya cuenta como participante (lo da el núcleo con los eventos de la partida).
  const [participan, setParticipan] = useState<readonly string[]>([]);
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
  // A-15 (ola 6): se relee con cada actualización de la conexión (la senda de la fase «batalla» no cambia durante ella).
  useEffect(() => {
    if (!conn) return;
    const leer = () => {
      const keys = new Set(battleParticipants(run, setup, conn.eventLog()));
      const ids = Object.entries(setup.unidades)
        .filter(([, k]) => keys.has(k))
        .map(([mid]) => mid);
      setParticipan((prev) => (prev.join() === ids.join() ? prev : ids));
    };
    leer();
    return conn.subscribe(leer);
  }, [conn, run, setup]);
  const participacion = useMemo(
    () => ({
      ids: participan,
      regla: reglaParticipacion(
        effectiveConfig(ctx, run.ascension).experiencia.participaApoyo === true,
      ),
    }),
    [participan, ctx, run.ascension],
  );
  const matchOptions: MatchOptions = {
    ...options,
    modo: "senda",
    seed: setup.seed,
    region: regionDeParada(ctx, run, setup.paradaId), // EXP-ARTE
  };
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
            {...(onFinMostrado ? { onFinMostrado } : {})}
            frameColor={COLOR_FRANJA[slotAt(effectiveConfig(ctx, run.ascension), setup.reloj)]}
            avisos={avisos}
            fuentes={fuentes}
            participacion={participacion}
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
  const ganada = resuelta?.tipo === "batallaResuelta" && resuelta.ganada;
  const ut = resuelta?.tipo === "batallaResuelta" ? resuelta.ut : 0;
  const tramos = resuelta?.tipo === "batallaResuelta" ? resuelta.tramos : 0;
  const pAntes = datos.runAntes?.pendiente;
  const desplegadas = pAntes?.fase === "batalla" ? pAntes.desplegadas : null;
  const muertas = ev.flatMap((e) => (e.tipo === "unidadMuerta" ? [e] : []));
  // A-04: consecuencias de la batalla, siempre a la vista (antes iban en un desplegable cerrado).
  const lineas = lineasTrasBatalla(ctx, run, ev, nombre);
  const recompensa = ev.find((e) => e.tipo === "recompensaBatalla");
  // A-07: por qué termina la senda y ante quién.
  const derrota = ganada ? null : explicacionDerrota(run, ev);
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
        <h2 data-testid="senda-tras-titulo">
          {ganada ? "Victoria" : (derrota?.titulo ?? "Derrota")}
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
        {/* A-07: fin de batalla propio de la senda, con el motivo de `batallaResuelta`. */}
        {derrota && (
          <p
            className="cv-derrota"
            data-testid="senda-tras-derrota"
            data-motivo={derrota.motivo}
            data-etapa={derrota.etapa ?? ""}
            data-acto={derrota.acto ?? ""}
          >
            <strong>{derrota.texto}</strong>
            {derrota.nota && <span data-testid="senda-tras-derrota-nota"> {derrota.nota}</span>}
          </p>
        )}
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
        {/* A-04: caídas, cicatrices, aflicciones, provisiones con su desglose, curas y plazo o vigilia cruzados. */}
        {lineas.length > 0 && (
          <ul
            className="senda-lista-eventos cv-consecuencias"
            data-testid="senda-tras-consecuencias"
            {...(recompensa?.tipo === "recompensaBatalla"
              ? {
                  "data-recompensa-base": recompensa.base,
                  "data-recompensa-rapidez": recompensa.rapidez,
                  "data-recompensa-reliquias": recompensa.reliquias,
                  "data-recompensa-nocturno": recompensa.nocturno,
                  "data-recompensa-total": recompensa.total,
                }
              : {})}
          >
            {lineas.map((l) => (
              <li
                key={l.k}
                data-testid={l.testid}
                data-tono={l.tono}
                className={`cv-linea--${l.tono}`}
              >
                <Icono id={l.icono} size={16} /> {l.t}
              </li>
            ))}
          </ul>
        )}
        <details className="senda-tras-informe" data-testid="senda-tras-informe" open={!botin}>
          <summary>Informe de la batalla</summary>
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

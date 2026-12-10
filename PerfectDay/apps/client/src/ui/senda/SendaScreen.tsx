/**
 * La Senda en el navegador (ESP-008 §11, BRIEF-C): inicio, elección de compañía y la senda en juego. La
 * interfaz pregunta al núcleo y pinta el RunState; no pone reglas. DEC-054.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Attr, Attrs } from "@perfectday/content";
import {
  effectiveConfig,
  utPerStretch,
  type BattleSetup,
  type RunState,
  type SendaCtx,
  type TipoDescanso,
} from "@perfectday/senda";
import { battleReport } from "../../game/battleReport";
import { browserStorage, utcDay, type StorageLike } from "../../game/dailyChallenge";
import { sendaContext } from "../../game/senda/context";
import { loadCronica } from "../../game/senda/cronica";
import { cambiarFicha, fichaVigente, type FichaAbierta } from "../../game/senda/ficha";
import { runDeCabecera } from "../../game/senda/tras"; // DEC-120
import type { EstadoVisible } from "../../game/estados"; // P-17
import { generarParte, parteDeDia, type Parte as DatosParte } from "../../game/senda/parte";
import { prepararBatalla } from "../../game/senda/session";
import {
  avisoDescarteVisto,
  clearBattleLog,
  descartarSendaV1,
  loadRun,
} from "../../game/senda/storage";
import { useSenda, type SendaSesion } from "../../game/senda/useSenda";
import type { MatchOptions } from "../../game/setup";
import { LESSONS, loadCompleted } from "../../game/tutorial";
import {
  BatallaSenda,
  datosTrasDeCronica,
  Despliegue,
  TrasBatalla,
  type DatosTras,
  type FinBatalla,
} from "./Batalla";
import { Cabecera } from "./Cabecera";
import { FichaUnidad } from "./Compania";
import { Ascenso, Botin, FinSenda } from "./Fases";
import { ElegirCompania, InicioSenda, type Arranque } from "./Inicio";
import { Descansar, Mapa } from "./Mapa";
import { Campamento, Encrucijada, MalEncuentro, Mercado } from "./Paradas";
import { Parte } from "./Parte";
import { InventarioReliquias } from "./Reliquias";
import { ContextoAyuda } from "../base/Ayuda";
import { Icono } from "../base/Icono";

interface Props {
  readonly options: MatchOptions;
  /** EXP-CARTUCHO carril C: entra directamente en la senda guardada («Continuar senda» de la portada). */
  readonly continuar?: boolean;
  readonly onExit: () => void;
}

export function SendaScreen({ options, continuar = false, onExit }: Props) {
  const res = useMemo(() => sendaContext(), []);
  if (!res.ok) {
    return (
      <main className="senda-inicio" data-testid="senda-config-error">
        <h2>La Senda no está disponible</h2>
        <p className="aviso-error" role="alert">
          La configuración de La Senda no es válida:
        </p>
        <ul>
          {res.errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
        <button type="button" data-testid="senda-salir" onClick={onExit}>
          Volver al inicio
        </button>
      </main>
    );
  }
  return <Senda ctx={res.ctx} options={options} continuar={continuar} onExit={onExit} />;
}

type Vista =
  | { readonly kind: "inicio" }
  | { readonly kind: "compania"; readonly arranque: Arranque }
  | { readonly kind: "juego" };

function Senda({
  ctx,
  options,
  continuar,
  onExit,
}: {
  ctx: SendaCtx;
  options: MatchOptions;
  continuar: boolean;
  onExit: () => void;
}) {
  const storage = useMemo<StorageLike | null>(() => browserStorage(), []);
  // BRIEF-C, regla cerrada 6: una senda v1 se borra sin leerla antes de leer el guardado, y se avisa una vez.
  const [descartada, setDescartada] = useState(() => descartarSendaV1(storage));
  useEffect(() => {
    if (descartada) avisoDescarteVisto(storage);
  }, [descartada, storage]);
  const sesion = useSenda(ctx, storage);
  const [vista, setVista] = useState<Vista>({ kind: "inicio" });
  // Se vuelve a leer el guardado cada vez que se entra en el inicio.
  const [lectura, setLectura] = useState(0);
  const guardado = useMemo(() => loadRun(storage, ctx), [storage, ctx, lectura]);
  const cronica = useMemo(() => loadCronica(storage), [storage, lectura]);
  const tutorialPendiente = useMemo(
    () => loadCompleted(storage).length < LESSONS.length,
    [storage],
  );
  const hoy = useMemo(() => utcDay(new Date()), []);
  // EXP-CARTUCHO carril C: «Continuar senda» desde la portada retoma la guardada una sola vez.
  const [porContinuar, setPorContinuar] = useState(continuar);
  if (porContinuar) {
    setPorContinuar(false);
    if (guardado.kind === "valido" && guardado.run.fase !== "fin") {
      sesion.retomar(guardado.run);
      setVista({ kind: "juego" });
    }
  }

  if (vista.kind === "compania") {
    return (
      <ElegirCompania
        ctx={ctx}
        arranque={vista.arranque}
        desbloqueos={cronica.cronica.desbloqueos}
        onElegir={(run) => {
          sesion.empezar(run);
          setVista({ kind: "juego" });
        }}
        onVolver={() => {
          setLectura((n) => n + 1);
          setVista({ kind: "inicio" });
        }}
      />
    );
  }
  if (vista.kind === "juego" && sesion.run) {
    return (
      <Juego
        storage={storage}
        key={`${sesion.run.seed}-${sesion.run.companyId}`}
        ctx={ctx}
        sesion={sesion}
        run={sesion.run}
        options={options}
        onOtra={() => {
          setLectura((n) => n + 1);
          setVista({ kind: "inicio" });
        }}
        onSalir={onExit}
      />
    );
  }
  return (
    <>
      {descartada && (
        <p className="senda-aviso" role="status" data-testid="senda-descartada">
          Había una senda guardada de una versión anterior y se ha descartado{" "}
          <button
            type="button"
            className="senda-enlace"
            data-testid="senda-descartada-cerrar"
            onClick={() => setDescartada(false)}
          >
            Entendido
          </button>
        </p>
      )}
      <InicioSenda
        ctx={ctx}
        guardado={guardado}
        sinAlmacenamiento={storage === null}
        semillaUrl={options.semillaTexto ?? null}
        diaUrl={options.dia ?? null}
        hoy={hoy}
        cronica={cronica}
        tutorialPendiente={tutorialPendiente}
        onContinuar={(run) => {
          sesion.retomar(run);
          setVista({ kind: "juego" });
        }}
        onNueva={(arranque) => setVista({ kind: "compania", arranque })}
        onSalir={onExit}
      />
    </>
  );
}

interface BatallaEnCurso {
  readonly runAntes: RunState;
  readonly setup: BattleSetup;
  /** Datos de «Tras la batalla» en cuanto la senda la resuelve. */
  readonly tras: DatosTras | null;
  /** DEC-120: la pantalla ya enseña el final (el tablero terminó de animar el último golpe). */
  readonly finMostrado: boolean;
}

interface JuegoProps {
  readonly storage: StorageLike | null;
  readonly ctx: SendaCtx;
  readonly sesion: SendaSesion;
  readonly run: RunState;
  readonly options: MatchOptions;
  readonly onOtra: () => void;
  readonly onSalir: () => void;
}

function Juego({ ctx, storage, sesion, run, options, onOtra, onSalir }: JuegoProps) {
  // La batalla se calcula una sola vez al entrar en la fase «batalla» (al desplegar o al retomar una senda
  // guardada en esa fase, que retoma su registro: ESP-009 §4.5). Se mantiene montada hasta «Continuar».
  const [batalla, setBatalla] = useState<BatallaEnCurso | null>(() => {
    const setup = prepararBatalla(ctx, run);
    return setup ? { runAntes: run, setup, tras: null, finMostrado: false } : null;
  });
  const [tras, setTras] = useState<DatosTras | null>(null);
  // Asalto recién ganado (para el aviso de la pantalla de relevo); null si no hay.
  const [relevo, setRelevo] = useState<number | null>(null);
  const [descansando, setDescansando] = useState(false);
  const [abandonando, setAbandonando] = useState(false);
  const [inventario, setInventario] = useState(false);
  const [ficha, setFicha] = useState<FichaAbierta | null>(null);
  // ESP-011 §5.2: si la unidad de la ficha ya no existe (murió), la ficha se cierra y se avisa.
  const [avisoFicha, setAvisoFicha] = useState<string | null>(null);
  const vigente = fichaVigente(run, ficha);
  if (ficha && !vigente.ficha) {
    setFicha(null);
    setAvisoFicha(vigente.aviso);
  }
  // P-17: desde la batalla, la ficha recibe también los estados alterados que la unidad tiene en ese momento.
  // DEC-120: y los de toda la compañía, para que las flechas de la ficha no los pierdan.
  const abrirFicha = useCallback(
    (
      key: string,
      estados?: readonly EstadoVisible[],
      estadosCompania?: Readonly<Record<string, readonly EstadoVisible[]>>,
    ) =>
      setFicha({
        kind: "propia",
        key,
        ...(estados ? { estados } : {}),
        ...(estadosCompania ? { estadosCompania } : {}),
      }),
    [],
  );
  const abrirFichaRival = useCallback(
    (unitId: string, rank: number, attrs?: Attrs, estados?: readonly EstadoVisible[]) =>
      setFicha({
        kind: "rival",
        unitId,
        rank,
        ...(attrs ? { attrs } : {}),
        ...(estados ? { estados } : {}),
      }),
    [],
  );
  // Reloj de llegada que se previsualiza en la cabecera (marcha o descanso); se borra al cambiar de fase.
  const [llegada, setLlegada] = useState<number | undefined>(undefined);
  const [faseVista, setFaseVista] = useState(run.fase);
  if (faseVista !== run.fase) {
    setFaseVista(run.fase);
    setLlegada(undefined);
  }
  // A-03: parte de la última acción (antes → después, por recurso y por unidad); `n` reinicia su temporizador.
  const [parte, setParte] = useState<{ readonly n: number; readonly datos: DatosParte } | null>(
    null,
  );
  const mostrarParte = useCallback(
    (datos: DatosParte | null) => setParte((v) => (datos ? { n: (v?.n ?? 0) + 1, datos } : null)),
    [],
  );
  // A-10: los textos de ayuda citan las cifras de la configuración efectiva de esta senda.
  const ctxAyuda = useMemo(
    () => ({ config: effectiveConfig(ctx, run.ascension), utPorTramo: utPerStretch(ctx, run) }),
    [ctx, run],
  );

  const resolverBatalla = sesion.resolverBatalla;
  const resolver = useCallback(
    (setup: BattleSetup, runAntes: RunState, fin: FinBatalla): DatosTras | null => {
      const p = resolverBatalla(setup.paradaId, fin);
      if (!p?.ok) return null;
      // El registro de la batalla se borra al pulsar «Continuar», no aquí: en desarrollo React monta la batalla dos
      // veces y la segunda debe poder retomar el mismo registro ya terminado (ESP-009 §4.5).
      return {
        eventos: p.eventos,
        informe: battleReport(fin.events, fin.state),
        relojAntes: setup.reloj,
        runAntes,
      };
    },
    [resolverBatalla],
  );

  // Estable mientras dure la batalla (depende solo de su preparación): si cambiara, la conexión se volvería a
  // crear. La resolución es idempotente: tras la primera, la sesión devuelve null y no se toca nada.
  const setupActual = batalla?.setup ?? null;
  const runAntes = batalla?.runAntes ?? null;
  const onTerminada = useCallback(
    (fin: FinBatalla) => {
      if (!setupActual || !runAntes) return;
      const datos = resolver(setupActual, runAntes, fin);
      if (datos) setBatalla((b) => (b && b.setup === setupActual ? { ...b, tras: datos } : b));
    },
    [setupActual, runAntes, resolver],
  );

  const actuar = (action: Parameters<SendaSesion["actuar"]>[0]) => {
    const p = sesion.actuar(action);
    // A-03: toda acción aceptada deja su parte (o lo quita si no cambió nada que contar).
    if (p?.ok) mostrarParte(generarParte(ctx, run, p.run, p.eventos, action));
    if (p?.ok) setRelevo(null);
    if (p?.ok && action.type === "desplegar") {
      const setup = prepararBatalla(ctx, p.run);
      if (setup) setBatalla({ runAntes: p.run, setup, tras: null, finMostrado: false });
    }
    return p;
  };

  const abandonar = () => {
    const p = sesion.actuar({ type: "abandonar" });
    if (p?.ok) {
      clearBattleLog(storage);
      setBatalla(null);
      setTras(null);
      setDescansando(false);
      mostrarParte(null);
    }
    setAbandonando(false);
  };

  let cuerpo;
  if (batalla) {
    cuerpo = (
      <BatallaSenda
        storage={storage}
        ctx={ctx}
        run={batalla.runAntes}
        setup={batalla.setup}
        options={options}
        onTerminada={onTerminada}
        onFinMostrado={() =>
          setBatalla((b) => (b && !b.finMostrado ? { ...b, finMostrado: true } : b))
        }
        onFicha={abrirFicha}
        onFichaRival={abrirFichaRival}
        onContinuar={(fin) => {
          const datos = batalla.tras ?? resolver(batalla.setup, batalla.runAntes, fin);
          clearBattleLog(storage); // ESP-009 §4.5: la batalla resuelta ya no se retoma.
          setBatalla(null);
          // Asalto ganado que no es el último: no hay «Tras la batalla»; se pasa al relevo (BRIEF-C, regla cerrada 9).
          if (datos && !datos.eventos.some((e) => e.tipo === "batallaResuelta")) {
            setTras(null);
            setRelevo(batalla.setup.asalto);
          } else {
            setTras(datos);
            // A-03/P-03: si la batalla ganada cruzó un alba, el cambio de día se avisa al salir de ella; lo demás
            // (PV, provisiones, plazo, vigilia) lo enseña «Tras la batalla» (A-04).
            const ganada = datos?.eventos.some((e) => e.tipo === "batallaResuelta" && e.ganada);
            mostrarParte(datos && ganada ? parteDeDia(ctx, run, datos.eventos) : null);
          }
        }}
      />
    );
  } else if (tras && run.fase !== "botin") {
    cuerpo = <TrasBatalla ctx={ctx} run={run} datos={tras} onContinuar={() => setTras(null)} />;
  } else if (run.fase === "mapa" && descansando) {
    cuerpo = (
      <Descansar
        ctx={ctx}
        run={run}
        onElegir={(d: TipoDescanso) => {
          if (actuar({ type: "descansar", descanso: d })?.ok) setDescansando(false);
          setLlegada(undefined);
        }}
        onVolver={() => {
          setDescansando(false);
          setLlegada(undefined);
        }}
        onPrevisualizar={setLlegada}
      />
    );
  } else if (run.fase === "mapa") {
    cuerpo = (
      <Mapa
        ctx={ctx}
        run={run}
        onElegir={(paradaId) => {
          setLlegada(undefined);
          actuar({ type: "elegirParada", paradaId });
        }}
        onDescansar={() => {
          setLlegada(undefined);
          setDescansando(true);
        }}
        onPrevisualizar={setLlegada}
        onFicha={abrirFicha}
        onFichaRival={abrirFichaRival}
      />
    );
  } else if (run.fase === "despliegue") {
    cuerpo = (
      <Despliegue
        key={
          run.pendiente?.fase === "despliegue"
            ? `${run.pendiente.paradaId}-${run.pendiente.asalto}`
            : ""
        }
        ctx={ctx}
        run={run}
        onDesplegar={(unidades, casillas) =>
          actuar(
            casillas ? { type: "desplegar", unidades, casillas } : { type: "desplegar", unidades },
          )
        }
        onFicha={abrirFicha}
        onFichaRival={abrirFichaRival}
      />
    );
  } else if (run.fase === "botin") {
    // C2-07: una sola pantalla con la Experiencia arriba y el botín abajo. Tras recargar, los datos salen de la crónica.
    const datos = tras ?? datosTrasDeCronica(run);
    const botin = (
      <Botin
        key={run.pendiente?.fase === "botin" ? run.pendiente.paradaId : ""}
        ctx={ctx}
        run={run}
        onElegir={(opcionId, unidad) => {
          const p = actuar(
            unidad === undefined
              ? { type: "elegirBotin", opcionId }
              : { type: "elegirBotin", opcionId, unidad },
          );
          if (p?.ok) setTras(null);
        }}
      />
    );
    cuerpo = datos ? (
      <TrasBatalla
        ctx={ctx}
        run={run}
        datos={datos}
        botin={botin}
        onContinuar={() => setTras(null)}
      />
    ) : (
      <main className="senda-tras">{botin}</main>
    );
  } else if (run.fase === "ascenso") {
    cuerpo = (
      <Ascenso
        key={
          run.pendiente?.fase === "ascenso" ? `${run.pendiente.unidad}-${run.pendiente.punto}` : ""
        }
        ctx={ctx}
        run={run}
        onElegir={(unidad: string, attr: Attr) => actuar({ type: "asignarAscenso", unidad, attr })}
      />
    );
  } else if (run.fase === "campamento") {
    cuerpo = (
      <Campamento
        key={run.pendiente?.fase === "campamento" ? run.pendiente.paradaId : ""}
        ctx={ctx}
        run={run}
        onAccion={(accion, unidad) =>
          actuar(
            unidad === undefined
              ? { type: "campamento", accion }
              : { type: "campamento", accion, unidad },
          )
        }
        onComprar={(a) => actuar(a)}
        onPrevisualizar={setLlegada}
      />
    );
  } else if (run.fase === "mercado") {
    cuerpo = (
      <Mercado
        key={run.pendiente?.fase === "mercado" ? run.pendiente.paradaId : ""}
        ctx={ctx}
        run={run}
        onComprar={(a) => actuar(a)}
        onSalir={() => actuar({ type: "salirDelMercado" })}
        vistas={loadCronica(storage).cronica.reliquiasVistas}
      />
    );
  } else if (run.fase === "encrucijada") {
    cuerpo = (
      <Encrucijada
        key={run.pendiente?.fase === "encrucijada" ? run.pendiente.paradaId : ""}
        ctx={ctx}
        run={run}
        onElegir={(opcionId, unidad) =>
          actuar(
            unidad === undefined
              ? { type: "elegirOpcion", opcionId }
              : { type: "elegirOpcion", opcionId, unidad },
          )
        }
      />
    );
  } else if (run.fase === "fin") {
    cuerpo = (
      <FinSenda ctx={ctx} run={run} cierre={sesion.cierre} onOtra={onOtra} onSalir={onSalir} />
    );
  } else if (run.fase === "malEncuentro") {
    cuerpo = (
      <MalEncuentro
        ctx={ctx}
        run={run}
        onElegir={(opcionId, unidad) =>
          actuar(
            unidad === undefined
              ? { type: "elegirOpcion", opcionId }
              : { type: "elegirOpcion", opcionId, unidad },
          )
        }
      />
    );
  }

  return (
    <ContextoAyuda.Provider value={ctxAyuda}>
      <div
        className={`senda${options.animSpeed === 0 ? " senda--sin-animacion" : ""}`}
        data-testid="senda-juego"
        data-fase={run.fase}
      >
        <Cabecera
          ctx={ctx}
          run={runDeCabecera(run, batalla)} // DEC-120: espera a que se vea el final de la batalla
          sinGuardado={sesion.sinGuardado}
          onAbandonar={run.fase === "fin" ? null : () => setAbandonando(true)}
          onFicha={abrirFicha}
          llegada={llegada}
          onInventario={() => setInventario(true)}
        />
        {parte && <Parte key={parte.n} parte={parte.datos} onCerrar={() => setParte(null)} />}
        {avisoFicha && (
          <p className="senda-aviso" role="status" data-testid="senda-ficha-muerta">
            {avisoFicha}{" "}
            <button type="button" onClick={() => setAvisoFicha(null)} aria-label="Cerrar aviso">
              <Icono id="ui.accion.cerrar" size={14} />
            </button>
          </p>
        )}
        {inventario && (
          <InventarioReliquias
            ctx={ctx}
            run={run}
            vistas={loadCronica(storage).cronica.reliquiasVistas}
            onCerrar={() => setInventario(false)}
          />
        )}
        {vigente.ficha && (
          <FichaUnidad
            ctx={ctx}
            run={run}
            ficha={vigente.ficha}
            onCerrar={() => setFicha(null)}
            onCambiar={(key) => setFicha((f) => (f ? cambiarFicha(f, key) : f))} // DEC-120
          />
        )}
        {relevo !== null && run.fase === "despliegue" && (
          <p className="senda-aviso" role="status" data-testid="senda-asalto-ganado">
            Asalto {relevo} ganado: la parada sigue. Elige quién entra en el siguiente; abajo, qué
            se arrastra.
          </p>
        )}
        {sesion.error && (
          <p className="aviso-error" role="alert" data-testid="senda-error">
            {sesion.error}{" "}
            <button type="button" onClick={sesion.cerrarError} aria-label="Cerrar aviso">
              <Icono id="ui.accion.cerrar" size={14} />
            </button>
          </p>
        )}
        {abandonando && (
          <div
            className="senda-dialogo"
            role="dialog"
            aria-label="Abandonar la senda"
            data-testid="senda-abandonar-dialogo"
          >
            <p>¿Abandonar la senda? Se termina aquí y se puntúa lo conseguido hasta ahora.</p>
            <div className="botones">
              <button type="button" data-testid="senda-abandonar-confirmar" onClick={abandonar}>
                Abandonar
              </button>
              <button
                type="button"
                data-testid="senda-abandonar-cancelar"
                onClick={() => setAbandonando(false)}
              >
                Seguir
              </button>
            </div>
          </div>
        )}
        {cuerpo}
      </div>
    </ContextoAyuda.Provider>
  );
}

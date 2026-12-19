// Ola 3, carril C (R1): sesión de La Senda en el cliente, adaptador a LocalConnection, guardado, unidad más
// valiosa y formato del reloj de la senda en tramos (DEC-054, DEC-065). Sin números de balance: todo se lee del
// núcleo o de una configuración de prueba fijada en el propio test.
import { describe, expect, it } from "vitest";
import {
  applyAction,
  battleSetup,
  clockParts,
  createRun,
  legalActions,
  mostValuable,
  lightAt,
  parseRun,
  playBattle,
  runScore,
  runUnlocks,
  serializeRun,
  slotAt,
  type BattleSetup,
  type Efecto,
  type EfectoReliquia,
  type RunState,
  type SendaConfig,
  type SendaCtx,
} from "@perfectday/senda";
import { stableHash } from "@perfectday/content";
import type { DomainEvent } from "@perfectday/rules-core";
import { battleReport } from "../src/game/battleReport";
import type { StorageLike } from "../src/game/dailyChallenge";
import { sendaContext } from "../src/game/senda/context";
import {
  CRONICA_VACIA,
  loadCronica,
  parseCronica,
  registrarSenda,
  saveCronica,
  SENDA_CRONICA_KEY,
} from "../src/game/senda/cronica";
import {
  describirCoste,
  describirEfecto,
  describirEfectoReliquia,
} from "../src/game/senda/efectos";
import {
  FRANJA_NOMBRE,
  formatFranja,
  formatMomento,
  formatTramos,
  parseSemilla,
} from "../src/game/senda/format";
import {
  aplicar,
  prepararBatalla,
  resolver,
  sendaConnectionOptions,
} from "../src/game/senda/session";
import {
  avisoDescarteVisto,
  descartarSendaV1,
  loadRun,
  saveRun,
  SENDA_BATALLA_KEY,
  SENDA_RUN_KEY,
  SENDA_RUN_KEY_V2,
} from "../src/game/senda/storage";
import { LocalConnection } from "../src/net/LocalConnection";
import * as fx from "../../../tests/e2e/senda-fixtures";
import { fichaVigente } from "../src/game/senda/ficha";
import { evidence, manualScheduler } from "./support";

function contexto(): SendaCtx {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}

function nueva(
  ctx: SendaCtx,
  seed: number,
  companyId = ctx.config.companias[0]?.id ?? "",
): RunState {
  const r = createRun(ctx, { seed, companyId });
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

function act(ctx: SendaCtx, run: RunState, action: Parameters<typeof applyAction>[2]): RunState {
  const r = applyAction(ctx, run, action);
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.run;
}

/** Marcha a la primera parada y despliega a toda la compañía que quepa. */
function enBatalla(ctx: SendaCtx, run: RunState): RunState {
  const marcha = legalActions(ctx, run).find((a) => a.type === "elegirParada");
  if (!marcha) throw new Error("sin parada elegible");
  const r = act(ctx, run, marcha);
  const desp = legalActions(ctx, r).filter((a) => a.type === "desplegar");
  const mayor = desp.reduce((m, a) =>
    a.type === "desplegar" && m.type === "desplegar" && a.unidades.length > m.unidades.length
      ? a
      : m,
  );
  return act(ctx, r, mayor);
}

/** Almacenamiento en memoria; con `lanza`, cada escritura lanza (cuota agotada). */
function memoria(lanza = false): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      if (lanza) throw new DOMException("cuota", "QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  } as StorageLike & { data: Map<string, string> };
}

describe("TC-473 La Senda en el cliente: adaptador, sesión, guardado, unidad más valiosa y reloj", () => {
  const ctx = contexto();

  it("TC-473 el adaptador da a la partida los PV iniciales de la compañía y los atributos de battleSetup", () => {
    // Una unidad herida para que los PV iniciales no sean los máximos.
    const base = nueva(ctx, 4242);
    const herida: RunState = {
      ...base,
      compania: base.compania.map((u, i) => (i === 0 ? { ...u, pv: Math.max(1, u.pv - 3) } : u)),
    };
    const run = enBatalla(ctx, herida);
    const setup = prepararBatalla(ctx, run);
    expect(setup).not.toBeNull();
    if (!setup) return;
    const conn = new LocalConnection({
      ...sendaConnectionOptions(setup, 0),
      scheduler: manualScheduler(),
    });
    const s = conn.getState();
    const filas: unknown[] = [];
    for (const army of setup.armies) {
      army.units.forEach((u, i) => {
        const id = `${army.side}${i + 1}`;
        const mu = s.units[id];
        expect(mu, id).toBeDefined();
        if (!mu) return;
        expect(mu.attrs).toEqual(u.attrs);
        expect(mu.maxPv - mu.damage).toBe(setup.pvIniciales[id]);
        filas.push({ id, pv: mu.maxPv - mu.damage, attrs: mu.attrs });
      });
    }
    // Bando A: los PV iniciales son los de la compañía (RunUnit.pv).
    for (const [id, key] of Object.entries(setup.unidades)) {
      const u = run.compania.find((x) => x.key === key);
      const mu = s.units[id];
      expect(mu && mu.maxPv - mu.damage).toBe(u?.pv);
    }
    expect(conn.controlledSides).toEqual(["A"]);
    conn.close();
    evidence("TC-473", "adaptador.json", { paradaId: setup.paradaId, luz: setup.luz, filas });
  });

  it("TC-473 sin almacenamiento y con uno que lanza al escribir, la senda sigue y avisa de que no guarda", () => {
    const run = nueva(ctx, 7);
    const marcha = legalActions(ctx, run).find((a) => a.type === "elegirParada");
    if (!marcha) throw new Error("sin parada");

    const sin = aplicar(ctx, run, marcha, null);
    expect(sin.ok && sin.guardado).toBe(false);
    expect(sin.ok && sin.run.reloj).toBeGreaterThan(run.reloj);
    expect(saveRun(null, run)).toBe(false);
    expect(loadRun(null, ctx)).toEqual({ kind: "vacio" });

    const lanza = memoria(true);
    const conCuota = aplicar(ctx, run, marcha, lanza);
    expect(conCuota.ok).toBe(true);
    expect(conCuota.ok && conCuota.guardado).toBe(false);
    expect(lanza.data.size).toBe(0);
    const lecturaRota: StorageLike = {
      getItem: () => {
        throw new DOMException("denegado", "SecurityError");
      },
      setItem: () => undefined,
    };
    expect(loadRun(lecturaRota, ctx)).toEqual({ kind: "vacio" });

    const bien = memoria();
    const ok = aplicar(ctx, run, marcha, bien);
    expect(ok.ok && ok.guardado).toBe(true);
    const leido = loadRun(bien, ctx);
    expect(leido.kind).toBe("valido");
    expect(leido.kind === "valido" && serializeRun(leido.run)).toBe(ok.ok && serializeRun(ok.run));

    // Un rechazo del núcleo no guarda nada.
    const rechazo = aplicar(ctx, run, { type: "elegirParada", paradaId: "no-existe" }, bien);
    expect(rechazo.ok).toBe(false);

    // Guardados que no se pueden cargar.
    const roto = memoria();
    roto.data.set(SENDA_RUN_KEY, "{roto");
    expect(loadRun(roto, ctx)).toEqual({ kind: "invalido", code: "FORMATO" });
    roto.data.set(SENDA_RUN_KEY, JSON.stringify({ ...run, configHash: "sha256:otra" }));
    expect(loadRun(roto, ctx)).toEqual({ kind: "invalido", code: "CONFIG_DISTINTA" });
    evidence("TC-473", "sesion-sin-guardado.json", {
      sinAlmacenamiento: sin.ok && { guardado: sin.guardado, reloj: sin.run.reloj },
      cuotaAgotada: conCuota.ok && { guardado: conCuota.guardado },
      rechazo: !rechazo.ok && rechazo.code,
    });
  });

  it("TC-473 [alternativo] DEC-137: la senda se guarda en run.v3 y una guardada en run.v2 se descarta con su batalla", () => {
    expect(SENDA_RUN_KEY).toBe("perfectday.senda.run.v3");
    const store = memoria();
    store.data.set(SENDA_RUN_KEY_V2, "{senda con plazo}");
    store.data.set(SENDA_BATALLA_KEY, "{batalla de esa senda}");
    expect(descartarSendaV1(store)).toBe(true);
    expect(store.data.has(SENDA_RUN_KEY_V2)).toBe(false);
    expect(store.data.has(SENDA_BATALLA_KEY)).toBe(false);
    avisoDescarteVisto(store);
    // Sin guardado antiguo no hay descarte ni aviso.
    expect(descartarSendaV1(memoria())).toBe(false);
    evidence("TC-473", "descarte-run-v2.json", {
      clave: SENDA_RUN_KEY,
      claves: [...store.data.keys()],
    });
  });

  it("TC-473 resolver dos veces la misma batalla no cambia el estado la segunda", () => {
    const run = enBatalla(ctx, nueva(ctx, 99));
    const setup = prepararBatalla(ctx, run);
    if (!setup) throw new Error("sin batalla");
    const { state, events } = playBattle(ctx, setup);
    const store = memoria();
    const primera = resolver(ctx, run, setup.paradaId, { state, events }, store);
    expect(primera?.ok).toBe(true);
    if (!primera?.ok) return;
    const guardadoTrasPrimera = store.data.get(SENDA_RUN_KEY);
    const segunda = resolver(ctx, primera.run, setup.paradaId, { state, events }, store);
    expect(segunda).toBeNull();
    expect(store.data.get(SENDA_RUN_KEY)).toBe(guardadoTrasPrimera);
    // Otra parada: tampoco resuelve.
    expect(resolver(ctx, run, "otra-parada", { state, events }, store)).toBeNull();
    expect(prepararBatalla(ctx, primera.run)).toBeNull();
    evidence("TC-473", "resolver-dos-veces.json", {
      paradaId: setup.paradaId,
      faseTrasPrimera: primera.run.fase,
      segunda,
    });
  });

  it("TC-473 mostValuable coincide con battleReport().mvp.A en 20 batallas jugadas con playBattle", () => {
    const filas: {
      seed: number;
      companyId: string;
      mostValuable: string | null;
      mvp: string | null;
    }[] = [];
    // Solo las compañías sin desbloqueo: las bloqueadas las rechaza createRun (COMPANIA_BLOQUEADA).
    const companias = ctx.config.companias.filter((c) => !c.desbloqueo).map((c) => c.id);
    for (let i = 0; i < 20; i++) {
      const seed = 1000 + i;
      const companyId = companias[i % companias.length] ?? "";
      const run = enBatalla(ctx, nueva(ctx, seed, companyId));
      const setup = prepararBatalla(ctx, run);
      if (!setup) throw new Error("sin batalla");
      const { state, events } = playBattle(ctx, setup);
      const mv = mostValuable(events, state, "A");
      const mvp = battleReport(events, state).mvp.A;
      expect(mv, `semilla ${seed}`).toBe(mvp);
      filas.push({ seed, companyId, mostValuable: mv, mvp });
    }
    evidence("TC-473", "unidad-mas-valiosa.json", filas);
  }, 120_000);

  it("TC-473 el día, la franja y el tramo de la cabecera en los cambios de franja y de día", () => {
    const config = ctx.config;
    const T = config.reloj.tramosPorFranja;
    const franjas = config.reloj.franjas;
    const casos: { reloj: number; texto: string; franja: string }[] = [];
    const anotar = (reloj: number) =>
      casos.push({ reloj, texto: formatMomento(config, reloj), franja: slotAt(config, reloj) });
    for (const dia of [0, 1, 2]) {
      franjas.forEach((f, i) => {
        const reloj = dia * 4 * T + i * T;
        if (reloj > 0) anotar(reloj - 1);
        anotar(reloj);
        expect(slotAt(config, reloj)).toBe(f.id);
        expect(formatMomento(config, reloj)).toBe(
          `Día ${dia + 1} · ${FRANJA_NOMBRE[f.id]} · tramo 1`,
        );
        expect(formatMomento(config, reloj + T - 1)).toBe(
          `Día ${dia + 1} · ${FRANJA_NOMBRE[f.id]} · tramo ${T}`,
        );
      });
      expect(formatMomento(config, (dia + 1) * 4 * T)).toBe(`Día ${dia + 2} · Alba · tramo 1`);
    }
    expect(formatMomento(config, 0)).toBe("Día 1 · Alba · tramo 1");
    expect(parseSemilla("0")).toBe(0);
    expect(parseSemilla("4294967295")).toBe(4294967295);
    expect(parseSemilla("4294967296")).toBeNull();
    expect(parseSemilla("12ab")).toBeNull();
    expect(parseSemilla("-3")).toBeNull();
    expect(parseSemilla("1.5")).toBeNull();
    expect(parseSemilla("")).toBeNull();
    evidence("TC-473", "formato-reloj-tramos.json", casos);
  });
});

describe("TC-524 batalla retomable: LocalConnection con resume", () => {
  const ctx = contexto();

  /** Conexión de la batalla con la IA en los dos bandos y planificador manual (la partida avanza al pedirlo). */
  function conexion(setup: BattleSetup, resume?: readonly DomainEvent[]) {
    const sched = manualScheduler();
    const conn = new LocalConnection({
      ...sendaConnectionOptions(setup, 0, resume ?? null),
      controllers: { A: "ia", B: "ia" },
      scheduler: sched,
    });
    return { conn, sched };
  }

  /** Avanza `n` intenciones de la IA (o hasta que no quede ninguna). */
  const avanzar = (sched: ReturnType<typeof manualScheduler>, n: number) => {
    for (let k = 0; k < n && sched.pending() > 0; k++) sched.run();
  };

  it("TC-524 una conexión retomada del registro de otra a medias tiene el mismo estado, los PV iniciales y continúa el registro", () => {
    const base = nueva(ctx, 5150);
    // Heridas para que los PV iniciales (prepare) no sean los máximos: el ajuste no es un evento.
    const herida: RunState = {
      ...base,
      compania: base.compania.map((u) => ({ ...u, pv: Math.max(1, Math.floor(u.pv / 2)) })),
    };
    const setup = prepararBatalla(ctx, enBatalla(ctx, herida));
    if (!setup) throw new Error("sin batalla");

    const a = conexion(setup);
    avanzar(a.sched, 4);
    expect(a.conn.getState().status).toBe("playing");
    const registro = [...a.conn.eventLog()];

    const b = conexion(setup, registro);
    expect(stableHash(b.conn.getState())).toBe(stableHash(a.conn.getState()));
    expect(b.conn.eventLog()).toEqual(registro);

    // Los PV iniciales se conservan: retomar justo tras el inicio da los PV de battleSetup.
    const inicio = registro.findIndex((e) => e.type === "MatchStarted");
    const c = conexion(setup, registro.slice(0, inicio + 1));
    for (const [id, pv] of Object.entries(setup.pvIniciales)) {
      const u = c.conn.getState().units[id];
      expect(u && u.maxPv - u.damage, id).toBe(pv);
    }

    // El registro continúa: las dos conexiones siguen igual y el de la retomada empieza por el original.
    avanzar(a.sched, 6);
    avanzar(b.sched, 6);
    expect(stableHash(b.conn.getState())).toBe(stableHash(a.conn.getState()));
    expect(b.conn.eventLog().slice(0, registro.length)).toEqual(registro);
    expect(b.conn.eventLog().length).toBeGreaterThan(registro.length);
    expect(b.conn.eventLog()).toEqual(a.conn.eventLog());

    for (const x of [a, b, c]) x.conn.close();
    evidence("TC-524", "retomada.json", {
      paradaId: setup.paradaId,
      eventosAlRetomar: registro.length,
      eventosAlFinal: b.conn.eventLog().length,
      hash: stableHash(b.conn.getState()),
      pvIniciales: setup.pvIniciales,
    });
  });

  it("TC-524 sin resume, la conexión empieza la partida como siempre", () => {
    const setup = prepararBatalla(ctx, enBatalla(ctx, nueva(ctx, 5151)));
    if (!setup) throw new Error("sin batalla");
    const con = conexion(setup);
    const sin = new LocalConnection({
      ...sendaConnectionOptions(setup, 0),
      controllers: { A: "ia", B: "ia" },
      scheduler: manualScheduler(),
    });
    expect(stableHash(sin.getState())).toBe(stableHash(con.conn.getState()));
    expect(sin.eventLog().filter((e) => e.type === "MatchStarted")).toHaveLength(1);
    con.conn.close();
    sin.close();
  });
});

describe("TC-569 crónica entre sendas: mejores puntuaciones, epitafios y desbloqueos acumulados", () => {
  const ctx = contexto();

  /** Senda terminada por abandono a partir de `run` (el núcleo cierra la senda y la puntúa). */
  const abandonada = (run: RunState): RunState => act(ctx, run, { type: "abandonar" });

  /** Senda con la victoria sobre el jefe del primer acto anotada en su crónica de eventos. */
  function conJefeDelPrimerActo(run: RunState): RunState {
    const jefe = Object.values(run.paradas).find((p) => p.tipo === "jefe" && p.acto === 1);
    if (!jefe) throw new Error("sin jefe del primer acto");
    return {
      ...run,
      cronica: [
        ...run.cronica,
        {
          tipo: "batallaResuelta",
          paradaId: jefe.id,
          ganada: true,
          motivo: "victoria",
          ut: 40,
          rival: "jefe",
          masValiosa: null,
          reloj: run.reloj,
          luz: lightAt(ctx.config, run.reloj),
          tramos: 1,
          asaltos: 1,
          plantillaId: "jefe",
          unidadesRival: 3,
          participantes: [],
        },
      ],
    };
  }

  /** Senda con la primera unidad muerta (en `muertas` y con su evento `unidadMuerta`). */
  function conMuerte(run: RunState): RunState {
    const [u, ...resto] = run.compania;
    if (!u) throw new Error("compañía vacía");
    return {
      ...run,
      compania: resto,
      muertas: [...run.muertas, { ...u, pv: 0 }],
      cronica: [
        ...run.cronica,
        {
          tipo: "unidadMuerta",
          unidad: u.key,
          nombre: u.nombre,
          paradaId: "a1e1p0",
          causa: "muertePermanente",
        },
      ],
    };
  }

  it("TC-569 registra cada senda una sola vez y ordena las mejores puntuaciones", () => {
    const a = abandonada(nueva(ctx, 11));
    const b = abandonada(conMuerte(nueva(ctx, 12)));
    const puntosA = runScore(ctx, a).total;
    const puntosB = runScore(ctx, b).total;
    expect(puntosA).not.toBe(puntosB);
    const r1 = registrarSenda(ctx, CRONICA_VACIA, b);
    const r2 = registrarSenda(ctx, r1.cronica, a);
    const otraVez = registrarSenda(ctx, r2.cronica, a);
    expect(otraVez.cambiada).toBe(false);
    expect(otraVez.cronica).toBe(r2.cronica);
    expect(r2.cronica.sendas).toBe(2);
    expect(r2.cronica.mejores.map((e) => e.puntos)).toEqual(
      [puntosA, puntosB].sort((x, y) => y - x),
    );
    // Una senda en curso no se registra.
    expect(registrarSenda(ctx, r2.cronica, nueva(ctx, 13)).cambiada).toBe(false);
    evidence("TC-569", "mejores.json", r2.cronica.mejores);
  });

  it("TC-569 anota los epitafios de las unidades muertas", () => {
    const run = abandonada(conMuerte(nueva(ctx, 21)));
    const muerta = run.muertas[0];
    if (!muerta) throw new Error("sin muerte");
    const { cronica } = registrarSenda(ctx, CRONICA_VACIA, run);
    expect(cronica.epitafios).toHaveLength(1);
    expect(cronica.epitafios[0]).toMatchObject({
      nombre: muerta.nombre,
      unitId: muerta.unitId,
      rank: muerta.rank,
      companyId: run.companyId,
      seed: run.seed,
    });
    evidence("TC-569", "epitafios.json", cronica.epitafios);
  });

  it("TC-569 acumula los desbloqueos de runUnlocks sin repetirlos y con los nuevos de cada senda", () => {
    const primera = abandonada(conJefeDelPrimerActo(nueva(ctx, 31)));
    const ganados1 = runUnlocks(ctx, primera);
    expect(ganados1.length).toBeGreaterThan(0);
    const r1 = registrarSenda(ctx, CRONICA_VACIA, primera);
    expect(r1.nuevos).toEqual(ganados1);
    expect(r1.cronica.desbloqueos).toEqual(ganados1);

    // Una victoria final (fase fin, resultado victoria) gana más desbloqueos; los ya conseguidos no se repiten.
    const base = conJefeDelPrimerActo(nueva(ctx, 32));
    const victoria: RunState = { ...base, fase: "fin", resultado: "victoria", pendiente: null };
    const ganados2 = runUnlocks(ctx, victoria);
    const r2 = registrarSenda(ctx, r1.cronica, victoria);
    expect(r2.nuevos).toEqual(ganados2.filter((d) => !ganados1.includes(d)));
    expect(new Set(r2.cronica.desbloqueos)).toEqual(new Set([...ganados1, ...ganados2]));
    expect(r2.cronica.desbloqueos).toHaveLength(new Set(r2.cronica.desbloqueos).size);
    expect(r2.cronica.victorias).toBe(1);
    // Los desbloqueos abren compañías bloqueadas: createRun las acepta con ellos y las rechaza sin ellos.
    const bloqueada = ctx.config.companias.find(
      (c) => c.desbloqueo !== undefined && r2.cronica.desbloqueos.includes(c.desbloqueo),
    );
    if (bloqueada) {
      expect(createRun(ctx, { seed: 1, companyId: bloqueada.id }).ok).toBe(false);
      expect(
        createRun(ctx, {
          seed: 1,
          companyId: bloqueada.id,
          desbloqueos: r2.cronica.desbloqueos,
        }).ok,
      ).toBe(true);
    }
    evidence("TC-569", "desbloqueos.json", {
      primera: r1.nuevos,
      segunda: r2.nuevos,
      acumulados: r2.cronica.desbloqueos,
    });
  });

  it("TC-569 guarda la mejor puntuación local de la senda del día", () => {
    const dia = "2026-11-19";
    const r = createRun(ctx, { seed: 0, companyId: ctx.config.companias[0]?.id ?? "", dia });
    if (!r.ok) throw new Error(r.code);
    const peor = abandonada(conMuerte(r.run));
    const mejor = abandonada(r.run);
    const puntos = [runScore(ctx, peor).total, runScore(ctx, mejor).total];
    const c1 = registrarSenda(ctx, CRONICA_VACIA, mejor).cronica;
    const c2 = registrarSenda(ctx, c1, peor).cronica;
    expect(c2.mejoresDelDia[dia]).toBe(Math.max(...puntos));
    evidence("TC-569", "senda-del-dia.json", c2.mejoresDelDia);
  });

  it("TC-569 una crónica dañada, de otra versión o sin almacenamiento se lee vacía y no lanza", () => {
    const rota = memoria();
    rota.data.set(SENDA_CRONICA_KEY, "{no es json");
    expect(loadCronica(rota)).toEqual({ kind: "danada", cronica: CRONICA_VACIA });
    const otra = memoria();
    otra.data.set(SENDA_CRONICA_KEY, JSON.stringify({ version: 3 }));
    expect(loadCronica(otra).kind).toBe("danada");
    expect(loadCronica(null).kind).toBe("sinAlmacenamiento");
    const lanza: StorageLike = {
      getItem: () => {
        throw new DOMException("bloqueado", "SecurityError");
      },
      setItem: () => {
        throw new DOMException("bloqueado", "SecurityError");
      },
    };
    expect(loadCronica(lanza).kind).toBe("sinAlmacenamiento");
    expect(saveCronica(lanza, CRONICA_VACIA)).toBe(false);
    // Una crónica guardada se vuelve a leer igual.
    const ok = memoria();
    const { cronica } = registrarSenda(ctx, CRONICA_VACIA, abandonada(nueva(ctx, 41)));
    expect(saveCronica(ok, cronica)).toBe(true);
    expect(loadCronica(ok)).toEqual({ kind: "ok", cronica });
    evidence("TC-569", "lecturas.json", {
      danada: loadCronica(rota).kind,
      otraVersion: loadCronica(otra).kind,
      sinAlmacenamiento: loadCronica(null).kind,
      lanza: loadCronica(lanza).kind,
      ok: loadCronica(ok).kind,
    });
  });
});

describe("TC-620 formatos de La Senda v2: tramos, momento del reloj y efectos nuevos", () => {
  const ctx = contexto();
  /** Configuración de prueba con 10 tramos por franja (ESP-012 §8.1: el test fija el número). */
  const config: SendaConfig = {
    ...ctx.config,
    reloj: { ...ctx.config.reloj, tramosPorFranja: 10 },
  };

  it("TC-620 formatTramos, formatMomento y formatFranja componen el reloj en tramos", () => {
    expect(formatTramos(1)).toBe("1 tramo");
    expect(formatTramos(3)).toBe("3 tramos");
    expect(formatTramos(0)).toBe("0 tramos");
    expect(formatMomento(config, 0)).toBe("Día 1 · Alba · tramo 1");
    expect(formatMomento(config, 9)).toBe("Día 1 · Alba · tramo 10");
    expect(formatMomento(config, 10)).toBe("Día 1 · Día · tramo 1");
    expect(formatMomento(config, 62)).toBe("Día 2 · Ocaso · tramo 3");
    expect(formatMomento(config, 79)).toBe("Día 2 · Noche · tramo 10");
    expect(formatFranja(config, 62)).toBe("Día 2 · Ocaso");
    expect(formatFranja(config, 80)).toBe("Día 3 · Alba");
    evidence("TC-620", "formatos.json", {
      tramos: [1, 3].map(formatTramos),
      momentos: [0, 9, 10, 62, 79].map((r) => formatMomento(config, r)),
      franjas: [62, 80].map((r) => formatFranja(config, r)),
    });
  });

  it("TC-620 cada efecto nuevo tiene su descripción, en tramos y con «Experiencia»", () => {
    const efectos: readonly Efecto[] = [
      { kind: "reloj", tramos: 1 },
      { kind: "reloj", tramos: 4 },
      { kind: "experiencia", cantidad: 10, a: "elegida" },
      { kind: "experiencia", cantidad: 5, a: "todas" },
    ];
    const textos = efectos.map((e) => describirEfecto(ctx, e));
    expect(textos).toEqual([
      "+1 tramo en el reloj de la senda",
      "+4 tramos en el reloj de la senda",
      "+10 de Experiencia a la unidad que elijas",
      "+5 de Experiencia a cada unidad",
    ]);
    const reliquias: readonly EfectoReliquia[] = [
      { kind: "experienciaMasValiosa", cantidad: 5 },
      { kind: "marcha", tramos: 1, factor: 1 },
      { kind: "marcha", tramos: -1, factor: 0.5 },
      { kind: "utPorTramo", delta: -5 },
      { kind: "tramosBatalla", gratis: 1, extra: 0 },
      { kind: "tramosBatalla", gratis: 0, extra: 1 },
      { kind: "plazas", delta: 1 },
      { kind: "plazas", delta: 1, solo: "jefe" },
      { kind: "plazas", delta: -1 },
      { kind: "provisionesBatallaFactor", factor: 0.7 },
      { kind: "ultimoAliento" },
    ];
    const frases = reliquias.map((e) => describirEfectoReliquia(ctx, e));
    expect(frases).toEqual([
      "la unidad más valiosa gana 5 de Experiencia más",
      "las marchas: +1 tramo",
      "las marchas: −1 tramo y un 50 % de su duración",
      "cada tramo de batalla dura 5 UT menos: las batallas gastan más tramos",
      "cada batalla gasta 1 tramo menos del reloj de la senda",
      "cada batalla gasta 1 tramo más del reloj de la senda",
      "+1 plaza de despliegue",
      "+1 plaza de despliegue en las batallas contra jefes",
      "−1 plaza de despliegue",
      "las provisiones de cada batalla ganada: un 70 % de lo normal",
      "la primera unidad que cae en cada batalla ganada sobrevive con 1 PV",
    ]);
    expect(describirCoste({ coste: { provisiones: 8, tramos: 3 } })).toBe(
      "8 provisiones y 3 tramos",
    );
    expect(describirCoste({ coste: { provisiones: 0, tramos: 1 } })).toBe("1 tramo");
    expect(describirCoste({ coste: { provisiones: 0, tramos: 0 } })).toBe("sin coste");
    // Ningún texto habla de galones, horas ni minutos.
    for (const t of [...textos, ...frases]) expect(t).not.toMatch(/gal[oó]n|hora|min\b/i);
    // Todos los efectos de reliquia de senda.json tienen descripción.
    for (const r of ctx.config.reliquias.lista)
      for (const e of r.efectos) expect(describirEfectoReliquia(ctx, e)).not.toBe("");
    evidence("TC-620", "efectos.json", { efectos: textos, reliquias: frases });
  });
});

describe("TC-1427 y TC-1429 textos de precioMercado y sinCicatrices (DEC-149)", () => {
  const ctx = contexto();
  it("TC-1427 precioMercado dice cuánto menos (o más) cobran en el mercado, desde el factor", () => {
    const frases = [0.9, 0.85, 1.2].map((factor) =>
      describirEfectoReliquia(ctx, { kind: "precioMercado", factor }),
    );
    expect(frases).toEqual([
      "en el mercado cobran un 10 % menos",
      "en el mercado cobran un 15 % menos",
      "en el mercado cobran un 20 % más",
    ]);
    evidence("TC-1427", "texto-precio-mercado.json", frases);
  });

  it("TC-1429 sinCicatrices habla de cicatrices negativas", () => {
    const frase = describirEfectoReliquia(ctx, { kind: "sinCicatrices" });
    expect(frase).toBe("tus unidades no reciben cicatrices negativas");
    evidence("TC-1429", "texto-sin-cicatrices.json", frase);
  });
});

describe("TC-639 fixtures de los E2E de La Senda v2: cada guardado lo acepta parseRun", () => {
  const ctx = contexto();
  const acepta = (run: RunState) => {
    const r = parseRun(ctx, serializeRun(run));
    if (!r.ok) throw new Error(r.code);
    return r.run;
  };

  it("TC-639 nueva, enModo, enTramo, conPlazas, conMuerta, despliegues y botín se pueden cargar", () => {
    const casos: Record<string, RunState> = {
      nueva: fx.nueva(),
      clasico: fx.enModo(true),
      permanente: fx.enModo(false),
      enTramoOcaso3: fx.enTramo("ocaso", 3, 2),
      enFranjaNoche: fx.enFranja("noche"),
      deNoche: fx.deNoche(),
      conPlazas: fx.conPlazas(fx.nueva(), ctx.config.compania.plazasMax),
      conMuerta: fx.conMuerta(fx.nueva()),
      // DEC-137: sin plazoVencido ni enVigilia.
      victoriaSegura: fx.victoriaSegura(),
      derrotaSegura: fx.derrotaSegura(),
      enBotin: fx.enBotin(),
      enParadaMercado: fx.enParada("mercado"),
      enParadaCampamento: fx.enParada("campamento"),
      conJefe: fx.conJefeDelPrimerActo(),
    };
    for (const [nombre, run] of Object.entries(casos)) {
      expect(acepta(run), nombre).toEqual(run);
      expect(run.version).toBe(3); // DEC-137
    }
    expect(casos.clasico?.muertePermanente).toBe(false);
    expect(casos.permanente?.muertePermanente).toBe(true);
    expect(casos.nueva?.companyId).toBe("guardia");
    // enTramo: día, franja y tramo pedidos, según clockParts.
    const t = casos.enTramoOcaso3;
    if (!t) throw new Error("sin enTramo");
    expect(clockParts(ctx.config, t.reloj)).toMatchObject({ dia: 2, franja: "ocaso", tramo: 3 });
    expect(casos.conMuerta?.compania).toHaveLength((casos.nueva?.compania.length ?? 0) - 1);
    expect(casos.conMuerta?.muertas).toHaveLength(1);
    // La crónica completa trae todos los desbloqueos y la lee la crónica del cliente.
    const cronica = parseCronica(fx.cronicaCompleta());
    expect(cronica?.desbloqueos).toEqual(ctx.config.desbloqueos.map((d) => d.id));
    // La batalla terminada se puede retomar: su registro es de esa parada y esa semilla.
    const b = fx.batallaTerminada((r) => r.ganada);
    const setup = battleSetup(ctx, acepta(b.run));
    const reg = JSON.parse(b.registro) as { paradaId: string; seed: number };
    expect(reg).toMatchObject({ paradaId: setup.paradaId, seed: setup.seed });
    evidence(
      "TC-639",
      "fixtures.json",
      Object.fromEntries(
        Object.entries(casos).map(([k, r]) => [
          k,
          { fase: r.fase, reloj: r.reloj, plazas: r.plazas, modo: r.muertePermanente },
        ]),
      ),
    );
  }, 120_000);
});

describe("TC-715 [alternativo] ficha de una unidad que ya no existe: se cierra y avisa", () => {
  it("TC-715 [alternativo] la ficha de una unidad muerta se cierra con un aviso; la de una viva o una rival sigue abierta", () => {
    const viva = fx.nueva();
    const u = viva.compania[0];
    if (!u) throw new Error("sin unidades");
    const muerta = fx.conMuerta(viva, u.key);
    const abierta = { kind: "propia", key: u.key } as const;
    // Viva: la ficha sigue abierta y no hay aviso.
    expect(fichaVigente(viva, abierta)).toEqual({ ficha: abierta, aviso: null });
    // Muerta: se cierra y el aviso la nombra.
    const r = fichaVigente(muerta, abierta);
    expect(r.ficha).toBeNull();
    expect(r.aviso).toContain(u.nombre);
    expect(r.aviso).toContain("su ficha se ha cerrado");
    // La de una rival no depende de la compañía; sin ficha, nada.
    const rival = { kind: "rival", unitId: "unit.soldier", rank: 1 } as const;
    expect(fichaVigente(muerta, rival)).toEqual({ ficha: rival, aviso: null });
    expect(fichaVigente(muerta, null)).toEqual({ ficha: null, aviso: null });
    evidence("TC-715", "ficha-vigente.json", { viva: fichaVigente(viva, abierta), muerta: r });
  });
});

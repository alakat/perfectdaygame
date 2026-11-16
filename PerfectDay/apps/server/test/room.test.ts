// T2.2: caminos de error de la sala `match` con servidor real en memoria y clientes falsos de protocolo.
// TC-142, TC-143 (parte sala), TC-147 y la parte servidor de TC-103, TC-105 y TC-122.
// F3: los jugadores entran con el proveedor de identidad falso y recorren la preparación (REQ-032) antes de jugar.
import { Client } from "@colyseus/sdk";
import { chooseIntent } from "@perfectday/ai";
import { stableHash } from "@perfectday/content";
import { PROTOCOL_VERSION, replayMatchEvents } from "@perfectday/protocol";
import { step, type Intent } from "@perfectday/rules-core";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { resolverFor } from "../src/content";
import type { MatchSession } from "../src/match/MatchSession";
import { replayRecord } from "../src/match/record";
import { evidence } from "./support/evidence";
import { FakePlayer, sleep } from "./support/FakePlayer";
import { playThroughPrep } from "./support/prep";
import { startTestServer, type TestServer } from "./support/server";

let ts: TestServer;
beforeAll(async () => {
  ts = await startTestServer({ reconnectWindowS: 2 });
});
afterAll(async () => {
  await ts.gs.close();
});

interface Match {
  ana: FakePlayer;
  bruno: FakePlayer;
  session: MatchSession;
  /** Jugador con la unidad activa y su rival. */
  active(): FakePlayer;
  idle(): FakePlayer;
}

async function newMatch(seed: number, tc: string): Promise<Match> {
  const { catalog } = ts.gs.content;
  const ana = await new FakePlayer(`ana${seed}`, ts.url, catalog).login();
  const bruno = await new FakePlayer(`bruno${seed}`, ts.url, catalog).login();
  onTestFinished(() => {
    evidence(tc, "ana.log", ana.trace.join("\n"));
    evidence(tc, "bruno.log", bruno.trace.join("\n"));
  });
  await playThroughPrep(ana, bruno, ts.gs.content.map, { seed });
  await ana.waitFor(() => ana.state?.status === "playing", "inicio (Ana)");
  await bruno.waitFor(() => bruno.state?.status === "playing", "inicio (Bruno)");
  const session = ts.gs.sessions.get(ana.matchId);
  if (!session) throw new Error("sesión no encontrada");
  const sideOfActive = () => {
    const s = session.state;
    return s?.active ? s.units[s.active.unitId]?.side : undefined;
  };
  return {
    ana,
    bruno,
    session,
    active: () => (sideOfActive() === ana.side ? ana : bruno),
    idle: () => (sideOfActive() === ana.side ? bruno : ana),
  };
}

/** Juega con la IA hasta que la intención elegida por el jugador activo cumpla `pred`; deja la partida parada ahí. */
async function playUntil(m: Match, pred: (i: Intent) => boolean): Promise<FakePlayer> {
  const { catalog } = ts.gs.content;
  return new Promise<FakePlayer>((resolve) => {
    let done = false;
    const hook = (p: FakePlayer) => {
      if (done) return true;
      if (!p.myTurn || !p.state) return false;
      if (pred(chooseIntent(p.state, catalog))) {
        done = true;
        m.ana.autoplay = m.bruno.autoplay = false;
        resolve(p);
        return true;
      }
      return false;
    };
    m.ana.hook = m.bruno.hook = hook;
    m.ana.autoplay = m.bruno.autoplay = true;
    m.ana.resume();
    m.bruno.resume();
  });
}

const leaveAll = async (m: Match) => {
  await m.ana.room.leave().catch(() => undefined);
  await m.bruno.room.leave().catch(() => undefined);
  await sleep(30);
};

describe("T2.2 sala match: caminos de error", () => {
  it("TC-142 el servidor rechaza intenciones fuera de turno y con unidad rival, e ignora el duplicado devolviendo lastSeq", async () => {
    const m = await newMatch(11, "TC-142");
    const act = m.active();
    const idle = m.idle();
    const s0 = m.session.state;
    if (!s0?.active) throw new Error("sin activación");
    const ownIdle = Object.values(s0.units).find((u) => u.side === idle.side);
    const activeUnit = s0.active.unitId;
    const before = { hash: m.session.stateHash(), events: m.session.events.length };

    const seqTurn = idle.sendIntent({ type: "Move", unitId: ownIdle?.id, to: ownIdle?.pos });
    const seqUnit = idle.sendIntent({
      type: "Attack",
      unitId: activeUnit,
      actionId: "weapon.blade",
      target: ownIdle?.pos,
    });
    await idle.waitFor(() => idle.rejected.length >= 2, "dos rechazos");
    const afterRejects = { hash: m.session.stateHash(), events: m.session.events.length };

    // Duplicado: el jugador activo envía una intención válida y la repite con el MISMO seq.
    const intent = chooseIntent(s0, ts.gs.content.catalog);
    const seq = act.sendIntent(intent);
    await act.waitFor(() => act.accepted.some((a) => a.seq === seq), "aceptación");
    const afterFirst = { hash: m.session.stateHash(), events: m.session.events.length };
    act.sendIntent(intent, seq);
    await act.waitFor(() => act.accepted.some((a) => a.duplicate), "respuesta al duplicado");
    const afterDup = { hash: m.session.stateHash(), events: m.session.events.length };

    const dup = act.accepted.find((a) => a.duplicate);
    evidence("TC-142", "resultado.json", {
      matchId: m.ana.matchId,
      semilla: 11,
      jugadorActivo: `${act.name} (${act.side})`,
      jugadorRival: `${idle.name} (${idle.side})`,
      rechazos: idle.rejected,
      respuestaDuplicado: dup,
      estado: {
        antes: before,
        trasRechazos: afterRejects,
        trasAceptada: afterFirst,
        trasDuplicado: afterDup,
      },
    });
    expect(idle.rejected.find((r) => r.seq === seqTurn)?.code).toBe("NO_ES_TU_TURNO");
    expect(idle.rejected.find((r) => r.seq === seqUnit)?.code).toBe("NO_ES_TU_UNIDAD");
    expect(afterRejects).toEqual(before);
    expect(dup).toEqual({ seq, lastSeq: seq, duplicate: true });
    expect(afterDup).toEqual(afterFirst);
    await leaveAll(m);
  });

  it("TC-143 [sala] versión incompatible, sobre sin payload y objeto serializado arbitrario se rechazan sin afectar a la sala", async () => {
    const m = await newMatch(12, "TC-143");
    const act = m.active();
    const s0 = m.session.state;
    if (!s0?.active) throw new Error("sin activación");
    const before = { hash: m.session.stateHash(), events: m.session.events.length };
    const unitId = s0.active.unitId;

    act.send("intent", { intent: { type: "EndActivation", unitId } }, undefined, { v: 99 });
    act.log("→ intent (sobre sin payload)");
    act.room.send("intent", {
      v: PROTOCOL_VERSION,
      matchId: act.matchId,
      seq: ++act.seq,
      type: "intent",
    });
    act.sendIntent({
      type: "EndActivation",
      unitId,
      "@class": "java.lang.ProcessBuilder",
      command: ["rm", "-rf", "/"],
    });
    act.send("intent", { intent: { type: "EndActivation", unitId } }, undefined, {
      matchId: "otra-partida",
    });
    act.log("→ intent (texto que no es JSON)");
    act.room.send("intent", "{no es json");
    act.send("resync", { fromSeq: 0 }, undefined, { type: "intent" }); // canal ≠ tipo del sobre
    await act.waitFor(() => act.rejected.length >= 6, "seis rechazos");
    const afterRejects = { hash: m.session.stateHash(), events: m.session.events.length };

    const seq = act.sendIntent(chooseIntent(s0, ts.gs.content.catalog));
    await act.waitFor(() => act.accepted.some((a) => a.seq === seq), "intención válida aceptada");
    evidence("TC-143", "resultado.json", {
      matchId: m.ana.matchId,
      rechazos: act.rejected,
      estado: { antes: before, trasRechazos: afterRejects, final: m.session.events.length },
      sigueConectado: act.room.connection.isOpen,
    });
    expect(act.rejected.map((r) => r.code)).toEqual([
      "VERSION",
      "ESQUEMA",
      "ESQUEMA",
      "PARTIDA_DESCONOCIDA",
      "ESQUEMA",
      "ESQUEMA",
    ]);
    expect(afterRejects).toEqual(before);
    expect(m.session.events.length).toBeGreaterThan(before.events);
    expect(act.room.connection.isOpen).toBe(true); // nunca la desconexión 4002 de la validación nativa
    await leaveAll(m);
  });

  it("TC-103 [servidor] un coste en UT declarado por el cliente se rechaza por esquema y el servidor calcula el suyo", async () => {
    const m = await newMatch(13, "TC-103");
    const { catalog } = ts.gs.content;
    const act = await playUntil(m, (i) => i.type === "Move");
    const s0 = m.session.state;
    if (!s0?.active) throw new Error("sin activación");
    const move = chooseIntent(s0, catalog);
    const n0 = act.rejected.length;
    const bad = act.sendIntent({ ...move, utCost: 1 });
    await act.waitFor(() => act.rejected.length > n0, "rechazo del coste declarado");
    const unchanged = m.session.events.length;

    // Referencia: lo que calcula el núcleo con el estado del servidor.
    const moved = step(s0, move, catalog);
    const end: Intent = { type: "EndActivation", unitId: s0.active.unitId };
    const ref = moved.ok ? step(moved.state, end, catalog) : null;
    const seqMove = act.sendIntent(move);
    await act.waitFor(() => act.accepted.some((a) => a.seq === seqMove), "Move aceptado");
    const seqEnd = act.sendIntent(end);
    await act.waitFor(() => act.accepted.some((a) => a.seq === seqEnd), "EndActivation aceptado");
    const ended = m.session.events.find(
      (e, i) => i >= unchanged && e.type === "ActivationEnded" && e.unitId === s0.active?.unitId,
    );
    const refEnded = ref?.ok ? ref.events.find((e) => e.type === "ActivationEnded") : undefined;
    evidence("TC-103", "resultado.json", {
      intencionConCosteDeclarado: { ...move, utCost: 1 },
      rechazo: act.rejected.find((r) => r.seq === bad),
      eventosTrasRechazo: unchanged,
      activationEndedServidor: ended,
      activationEndedReferencia: refEnded,
      tiempoAntes: s0.time,
    });
    expect(act.rejected.find((r) => r.seq === bad)?.code).toBe("ESQUEMA");
    expect(ended).toBeDefined();
    expect(ended).toEqual(refEnded);
    if (ended?.type === "ActivationEnded") expect(ended.turnTime).not.toBe(1);
    await leaveAll(m);
  });

  it("TC-105 [servidor] una tirada enviada por el cliente se rechaza y las tiradas del ataque son las del servidor", async () => {
    const m = await newMatch(14, "TC-105");
    const { catalog } = ts.gs.content;
    const act = await playUntil(m, (i) => i.type === "Attack");
    const s0 = m.session.state;
    if (!s0) throw new Error("sin estado");
    const attack = chooseIntent(s0, catalog);
    const n0 = act.rejected.length;
    const bad = act.sendIntent({ ...attack, rolls: [0.99, 0.99] });
    await act.waitFor(() => act.rejected.length > n0, "rechazo de la tirada");
    const ref = step(s0, attack, catalog); // ejecución de referencia con el generador del servidor
    const from = m.session.events.length;
    const seq = act.sendIntent(attack);
    await act.waitFor(() => act.accepted.some((a) => a.seq === seq), "ataque aceptado");
    const resolved = m.session.events.slice(from).find((e) => e.type === "AttackResolved");
    const refResolved = ref.ok ? ref.events.find((e) => e.type === "AttackResolved") : undefined;
    evidence("TC-105", "resultado.json", {
      intencionConTirada: { ...attack, rolls: [0.99, 0.99] },
      rechazo: act.rejected.find((r) => r.seq === bad),
      attackResolvedServidor: resolved,
      attackResolvedReferencia: refResolved,
    });
    expect(act.rejected.find((r) => r.seq === bad)?.code).toBe("ESQUEMA");
    expect(resolved).toBeDefined();
    expect(resolved).toEqual(refResolved);
    if (resolved?.type === "AttackResolved") expect(resolved.rolls).not.toEqual([0.99, 0.99]);
    await leaveAll(m);
  });

  it("TC-122 [servidor] tras el fin de partida el fin llega a ambos clientes y las intenciones se rechazan con PARTIDA_TERMINADA", async () => {
    const m = await newMatch(15, "TC-122");
    m.ana.autoplay = m.bruno.autoplay = true;
    m.ana.resume();
    m.bruno.resume();
    await m.ana.waitFor(() => m.ana.ended !== null, "fin (Ana)", 20_000);
    await m.bruno.waitFor(() => m.bruno.ended !== null, "fin (Bruno)", 20_000);
    const before = { hash: m.session.stateHash(), events: m.session.events.length };
    const s = m.session.state;
    const own = s && Object.values(s.units).find((u) => u.side === m.ana.side && u.alive);
    const anyOwn = own ?? (s && Object.values(s.units).find((u) => u.side === m.ana.side));
    const seq = m.ana.sendIntent({ type: "Move", unitId: anyOwn?.id, to: [5, 5] });
    await m.ana.waitFor(() => m.ana.rejected.some((r) => r.seq === seq), "rechazo tras el fin");
    evidence("TC-122", "resultado.json", {
      nota: "vertical slice sin veneno: el fin llega por aniquilación con ataques (el tick de veneno se cubre en rules-core)",
      finAna: m.ana.ended,
      finBruno: m.bruno.ended,
      rechazo: m.ana.rejected.find((r) => r.seq === seq),
      estado: {
        antes: before,
        despues: { hash: m.session.stateHash(), events: m.session.events.length },
      },
    });
    expect(m.ana.ended).toEqual(m.bruno.ended);
    expect(m.ana.rejected.find((r) => r.seq === seq)?.code).toBe("PARTIDA_TERMINADA");
    expect({ hash: m.session.stateHash(), events: m.session.events.length }).toEqual(before);
    await leaveAll(m);
  });

  it("TC-147 al expirar la ventana de reconexión (2 s) gana el rival por abandono y la reconexión posterior se rechaza", async () => {
    const m = await newMatch(16, "TC-147");
    const t0 = Date.now();
    const token = await m.bruno.dropForever();
    await m.ana.waitFor(
      () => m.ana.presence.some((p) => p.side === "B" && !p.connected),
      "Bruno desconectado",
    );
    await sleep(3000);
    await m.ana.waitFor(() => m.ana.ended !== null, "fin por abandono");
    let reconnectError = "";
    try {
      await new Client(ts.url).reconnect(token);
    } catch (e) {
      reconnectError = e instanceof Error ? e.message : String(e);
    }
    await ts.gs.store.flush();
    const json = (await ts.gs.store.load(m.ana.matchId)) ?? "";
    const replay = replayRecord(json, resolverFor(ts.gs.content));
    const last = m.session.events.at(-1);
    evidence("TC-147", "resultado.json", {
      ventanaS: 2,
      esperaMs: Date.now() - t0,
      finRecibidoPorAna: m.ana.ended,
      ultimoEventoDelRegistro: last,
      errorReconexion: reconnectError,
      repeticionDelRegistro: replay.ok ? { ok: true, stateHash: replay.stateHash } : replay,
      estadoAnaIgualServidor: m.ana.stateHash() === m.session.publicStateHash(),
    });
    evidence("TC-147", "registro-partida.json", json);
    expect(m.ana.ended).toMatchObject({ winner: "A", reason: "abandono" });
    expect(last).toEqual({ type: "MatchAbandoned", side: "B", winner: "A", reason: "abandono" });
    expect(reconnectError).not.toBe("");
    expect(m.ana.stateHash()).toBe(m.session.publicStateHash());
    expect(stableHash(replayMatchEvents(m.session.events))).toBe(m.session.stateHash());
    expect(replay.ok && replay.stateHash).toBe(m.session.stateHash());
    await m.ana.room.leave();
  }, 15_000);
});

describe("T2.2 sala match: asientos y presencia", () => {
  it("un tercer cliente no entra en una sala llena y el nombre se valida", async () => {
    const m = await newMatch(17, "T2.2-asientos");
    const carla = await new FakePlayer("carla17", ts.url, ts.gs.content.catalog).login();
    let full = "";
    try {
      await new Client(ts.url).joinById(m.ana.room.roomId, { token: carla.token });
    } catch (e) {
      full = e instanceof Error ? e.message : String(e);
    }
    let noToken = "";
    try {
      await new Client(ts.url).create("match", { visibility: "publica", playerName: "<script>" });
    } catch (e) {
      noToken = e instanceof Error ? e.message : String(e);
    }
    expect(full).not.toBe("");
    expect(noToken).toBe("NO_AUTENTICADO");
    expect(m.ana.presence).toContainEqual({ side: "B", connected: true, playerName: "bruno17" });
    expect(m.bruno.welcomes[0]).toMatchObject({ side: "B", playerName: "bruno17", lastSeq: -1 });
    await leaveAll(m);
  });

  it("salir voluntariamente con la partida en juego es abandono inmediato", async () => {
    const m = await newMatch(18, "T2.2-salida-voluntaria");
    await m.bruno.room.leave(true);
    await m.ana.waitFor(() => m.ana.ended !== null, "fin por abandono");
    expect(m.ana.ended).toMatchObject({ winner: "A", reason: "abandono" });
    await m.ana.room.leave();
  });
});

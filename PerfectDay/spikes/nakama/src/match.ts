// T2.0 (ESP-005): match handler autoritativo de Nakama que ejecuta rules-core dentro de goja.
/* eslint-disable @typescript-eslint/no-non-null-assertion -- código de spike (T2.0), no de producción */
// Se empaqueta con esbuild a un único JS (build.ts). Tipos de Nakama mínimos y laxos a propósito.
import { mirrorArmies } from "@perfectday/ai";
import type { Catalog, GameMap, Side } from "@perfectday/content";
import {
  advance,
  applyAll,
  initMatch,
  step,
  type DomainEvent,
  type Intent,
  type MatchState,
} from "@perfectday/rules-core";
import data from "../build/data.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Nk = any;
interface Presence {
  userId: string;
  sessionId: string;
  username: string;
}

const OP = {
  EVENTS: 1,
  INTENT: 2,
  REJECTED: 3,
  ACK: 4,
  SNAPSHOT: 5,
  WELCOME: 6,
  ENDED: 7,
  RESYNC: 8,
  CHAT: 9,
  PEER: 10,
};
const ARMY = ["unit.soldier", "unit.archer", "unit.lancer", "unit.goliath", "unit.healer"];
const RECONNECT_WINDOW_TICKS = 10 * 5; // 10 s a 5 ticks/s
const SNAPSHOT_EVERY = 20;

interface Seat {
  side: Side;
  lastSeq: number;
  presence: Presence | null;
  leftAtTick: number | null;
}

interface PdState {
  seed: number;
  seats: Record<string, Seat>; // por userId: la identidad sobrevive a la sesión
  log: DomainEvent[];
  match: MatchState | null;
  snapshots: { index: number; state: MatchState }[];
  accepted: number;
  emptyTicks: number;
}

const catalog = (data as any).catalog as Catalog;
const map = (data as any).map as GameMap;

function presences(s: PdState): Presence[] {
  return Object.values(s.seats)
    .map((x) => x.presence)
    .filter((p): p is Presence => p !== null);
}

function send(d: Nk, op: number, payload: unknown, to: Presence[] | null) {
  d.broadcastMessage(op, JSON.stringify(payload), to, null, true);
}

function commit(d: Nk, s: PdState, events: readonly DomainEvent[], st: MatchState) {
  const from = s.log.length;
  for (const e of events) s.log.push(e);
  s.match = st;
  const last = s.snapshots.length ? s.snapshots[s.snapshots.length - 1]!.index : 0;
  if (s.log.length - last >= SNAPSHOT_EVERY) s.snapshots.push({ index: s.log.length, state: st });
  send(d, OP.EVENTS, { from, events }, presences(s));
  if (st.status === "ended")
    send(d, OP.ENDED, { winner: st.winner, eventCount: s.log.length }, presences(s));
}

function catchUp(d: Nk, s: PdState, p: Presence, lastIndex: number) {
  const snap = s.snapshots.length ? s.snapshots[s.snapshots.length - 1]! : null;
  if (snap && snap.index > lastIndex + 1) {
    send(d, OP.SNAPSHOT, { index: snap.index, state: snap.state }, [p]);
    send(d, OP.EVENTS, { from: snap.index, events: s.log.slice(snap.index) }, [p]);
  } else {
    send(d, OP.EVENTS, { from: lastIndex + 1, events: s.log.slice(lastIndex + 1) }, [p]);
  }
  if (s.match && s.match.status === "ended")
    send(d, OP.ENDED, { winner: s.match.winner, eventCount: s.log.length }, [p]);
}

export const handlers = {
  matchInit(_ctx: Nk, logger: Nk, _nk: Nk, params: Record<string, string>) {
    const state: PdState = {
      seed: Number(params.seed ?? 1),
      seats: {},
      log: [],
      match: null,
      snapshots: [],
      accepted: 0,
      emptyTicks: 0,
    };
    logger.info("pd_match creada, semilla %d", state.seed);
    // tickRate: los mensajes se procesan una vez por tick → latencia por intención ≤ 1/tickRate s.
    return { state, tickRate: Number(params.tickRate ?? 5), label: JSON.stringify({ kind: "pd" }) };
  },

  matchJoinAttempt(_c: Nk, _l: Nk, _nk: Nk, _d: Nk, _t: number, s: PdState, p: Presence) {
    const seat = s.seats[p.userId];
    if (seat) return { state: s, accept: true }; // reconexión del mismo usuario
    const accept = Object.keys(s.seats).length < 2;
    return { state: s, accept, rejectMessage: accept ? undefined : "sala llena" };
  },

  matchJoin(_c: Nk, logger: Nk, _nk: Nk, d: Nk, _t: number, s: PdState, ps: Presence[]) {
    for (const p of ps) {
      let seat = s.seats[p.userId];
      if (seat) {
        seat.presence = p;
        seat.leftAtTick = null;
        logger.info("%s vuelve (%s)", p.username, seat.side);
        send(d, OP.PEER, { side: seat.side, connected: true }, null);
      } else {
        const taken = Object.values(s.seats).some((x) => x.side === "A");
        seat = { side: taken ? "B" : "A", lastSeq: -1, presence: p, leftAtTick: null };
        s.seats[p.userId] = seat;
        logger.info("%s entra como %s", p.username, seat.side);
      }
      send(d, OP.WELCOME, { side: seat.side, lastSeq: seat.lastSeq }, [p]);
      if (s.match) catchUp(d, s, p, -1);
    }
    if (Object.keys(s.seats).length === 2 && !s.match) {
      const init = initMatch(catalog, map, mirrorArmies(map, ARMY), s.seed);
      const first = advance(init.state, catalog);
      commit(d, s, [...init.events, ...first], applyAll(init.state, first));
      logger.info("partida iniciada: %d eventos", s.log.length);
    }
    return { state: s };
  },

  matchLeave(_c: Nk, logger: Nk, _nk: Nk, d: Nk, tick: number, s: PdState, ps: Presence[]) {
    for (const p of ps) {
      const seat = s.seats[p.userId];
      if (!seat) continue;
      seat.presence = null;
      seat.leftAtTick = tick;
      logger.info(
        "%s se desconecta (%s); ventana %d ticks",
        p.username,
        seat.side,
        RECONNECT_WINDOW_TICKS,
      );
      send(d, OP.PEER, { side: seat.side, connected: false }, presences(s));
    }
    return { state: s };
  },

  matchLoop(_c: Nk, logger: Nk, nk: Nk, d: Nk, tick: number, s: PdState, messages: Nk[]) {
    // Nakama entrega los mensajes del tick en orden: cola serie implícita por partida.
    for (const m of messages) {
      const p: Presence = m.sender;
      const seat = s.seats[p.userId];
      let body: any;
      try {
        body = JSON.parse(nk.binaryToString(m.data));
      } catch {
        send(d, OP.REJECTED, { seq: -1, code: "MENSAJE_INVALIDO" }, [p]);
        continue;
      }
      if (m.opCode === OP.RESYNC) {
        catchUp(d, s, p, Number(body.lastIndex ?? -1));
        continue;
      }
      if (m.opCode === OP.CHAT) {
        send(d, OP.CHAT, { from: seat?.side, text: String(body.text).slice(0, 200) }, null);
        continue;
      }
      if (m.opCode !== OP.INTENT || !seat) continue;
      const seq = Number(body.seq);
      const intent = body.payload as Intent;
      if (!s.match) {
        send(d, OP.REJECTED, { seq, code: "PARTIDA_NO_INICIADA" }, [p]);
        continue;
      }
      if (!intent || typeof intent.type !== "string" || typeof intent.unitId !== "string") {
        send(d, OP.REJECTED, { seq, code: "MENSAJE_INVALIDO" }, [p]);
        continue;
      }
      if (seq <= seat.lastSeq) {
        send(d, OP.ACK, { seq, duplicate: true }, [p]);
        continue;
      }
      const u = s.match.units[intent.unitId];
      if (u && u.side !== seat.side) {
        send(d, OP.REJECTED, { seq, code: "NO_ES_TU_UNIDAD" }, [p]);
        continue;
      }
      const r = step(s.match, intent, catalog);
      if (!r.ok) {
        send(d, OP.REJECTED, { seq, code: r.reason, message: r.message }, [p]);
        continue;
      }
      seat.lastSeq = seq;
      s.accepted++;
      send(d, OP.ACK, { seq }, [p]);
      commit(d, s, r.events, r.state);
    }
    // Ventana de reconexión y cierre
    for (const seat of Object.values(s.seats)) {
      if (
        seat.leftAtTick !== null &&
        tick - seat.leftAtTick > RECONNECT_WINDOW_TICKS &&
        !(s.match && s.match.status === "ended")
      ) {
        logger.info("%s no volvió: abandono", seat.side);
        seat.leftAtTick = null;
      }
    }
    if (presences(s).length === 0) s.emptyTicks++;
    else s.emptyTicks = 0;
    if (s.emptyTicks > RECONNECT_WINDOW_TICKS) {
      logger.info("partida cerrada: %d eventos, %d intenciones", s.log.length, s.accepted);
      return null;
    }
    return { state: s };
  },

  matchTerminate(_c: Nk, _l: Nk, _nk: Nk, _d: Nk, _t: number, s: PdState) {
    return { state: s };
  },

  matchSignal(_c: Nk, _l: Nk, _nk: Nk, _d: Nk, _t: number, s: PdState, data: string) {
    // Señal de depuración: devuelve el registro completo para verificar replay() fuera.
    if (data === "log")
      return { state: s, data: JSON.stringify({ events: s.log, accepted: s.accepted }) };
    return { state: s, data: "" };
  },
};

export function rpcCreateMatch(_ctx: Nk, _logger: Nk, nk: Nk, payload: string): string {
  const p = payload ? JSON.parse(payload) : {};
  const matchId = nk.matchCreate("pd_match", {
    seed: String(p.seed ?? 1),
    tickRate: String(p.tickRate ?? 5),
  });
  return JSON.stringify({ matchId });
}

export function rpcMatchLog(_ctx: Nk, _logger: Nk, nk: Nk, payload: string): string {
  const p = JSON.parse(payload);
  return nk.matchSignal(p.matchId, "log");
}

// T2.0 (ESP-005): clientes falsos Node contra Nakama (docker compose) que juegan con chooseIntent.
/* eslint-disable @typescript-eslint/no-non-null-assertion -- código de spike (T2.0), no de producción */
// Uso: EVIDENCE_DIR=... pnpm e2e
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client, type Session, type Socket } from "@heroiclabs/nakama-js";
import { chooseIntent, mirrorArmies, simulate } from "@perfectday/ai";
import { stableHash, type Catalog, type GameMap, type Side } from "@perfectday/content";
import { applyAll, replay, type DomainEvent, type MatchState } from "@perfectday/rules-core";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.EVIDENCE_DIR ?? resolve(HERE, "../../../tests/evidence/spike-nakama");
mkdirSync(OUT, { recursive: true });
const logFile = createWriteStream(join(OUT, "clients.log"));
const log = (s: string) => {
  const line = `[${new Date().toISOString()}] ${s}`;
  logFile.write(`${line}\n`);
  console.log(line);
};
const data = JSON.parse(readFileSync(join(HERE, "../build/data.json"), "utf8")) as {
  catalog: Catalog;
  map: GameMap;
};
const { catalog, map } = data;
const ARMY = ["unit.soldier", "unit.archer", "unit.lancer", "unit.goliath", "unit.healer"];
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
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const checks: { escenario: string; comprobacion: string; ok: boolean; detalle?: unknown }[] = [];
const check = (escenario: string, comprobacion: string, ok: boolean, detalle?: unknown) => {
  checks.push({ escenario, comprobacion, ok, detalle });
  log(
    `${ok ? "OK  " : "FALLO"} [${escenario}] ${comprobacion}${detalle !== undefined ? ` → ${JSON.stringify(detalle)}` : ""}`,
  );
};
const client = new Client("defaultkey", "127.0.0.1", "7350", false);
const TICK = Number(process.env.TICK_RATE ?? 5);

class NPlayer {
  session!: Session;
  socket!: Socket;
  side: Side | null = null;
  matchId = "";
  base: MatchState | null = null;
  baseIndex = 0;
  tail: DomainEvent[] = [];
  state: MatchState | null = null;
  seq = 0;
  rejections: string[] = [];
  ended: { winner: Side | null; eventCount: number } | null = null;
  snapshots = 0;
  chat: unknown[] = [];
  hook: ((p: NPlayer) => boolean) | null = null;
  quiet = false;
  constructor(readonly name: string) {}
  get nextIndex() {
    return this.baseIndex + this.tail.length;
  }
  get myTurn() {
    const s = this.state;
    return !!s?.active && s.units[s.active.unitId]?.side === this.side;
  }
  say(m: string) {
    if (!this.quiet) log(`${this.name}${this.side ? `(${this.side})` : ""}: ${m}`);
  }
  async login() {
    // Identidad "custom": en producción sería authenticateGoogle / Discord vía custom (DEC-017).
    this.session = await client.authenticateCustom(`pd-spike-${this.name}-${Date.now()}`, true);
  }
  async connect() {
    this.socket = client.createSocket(false, false);
    this.socket.onmatchdata = (md) => this.onData(md.op_code, new TextDecoder().decode(md.data));
    this.socket.ondisconnect = () => this.say("socket desconectado");
    await this.socket.connect(this.session, true);
  }
  async join(matchId: string) {
    this.matchId = matchId;
    await this.socket.joinMatch(matchId);
  }
  onData(op: number, raw: string) {
    const m = JSON.parse(raw);
    if (op === OP.WELCOME) {
      this.side = m.side;
      this.seq = Math.max(this.seq, m.lastSeq);
      this.say(`bienvenida: bando ${m.side}`);
    } else if (op === OP.SNAPSHOT) {
      this.snapshots++;
      this.base = m.state;
      this.baseIndex = m.index;
      this.tail = [];
      this.state = m.state;
      this.say(`instantánea en el índice ${m.index}`);
    } else if (op === OP.EVENTS) {
      if (m.from > this.nextIndex) {
        this.say(`hueco ${this.nextIndex}→${m.from}; resync`);
        void this.socket.sendMatchState(
          this.matchId,
          OP.RESYNC,
          JSON.stringify({ lastIndex: this.nextIndex - 1 }),
        );
        return;
      }
      const fresh = (m.events as DomainEvent[]).slice(this.nextIndex - m.from);
      if (!fresh.length) return;
      this.tail.push(...fresh);
      this.state = this.state
        ? applyAll(this.state, fresh)
        : applyAll(this.base ?? replay([]), this.tail);
      this.play();
    } else if (op === OP.REJECTED) {
      this.rejections.push(m.code);
      this.say(`RECHAZADA seq=${m.seq} ${m.code}`);
    } else if (op === OP.ENDED) {
      this.ended = m;
      this.say(`FIN: gana ${m.winner} (${m.eventCount} eventos)`);
    } else if (op === OP.CHAT) {
      this.chat.push(m);
    } else if (op === OP.PEER) {
      this.say(`rival ${JSON.stringify(m)}`);
    }
  }
  play() {
    const s = this.state;
    if (!s || s.status !== "playing" || !s.active) return;
    if (this.hook?.(this)) return;
    if (!this.myTurn) return;
    this.send(chooseIntent(s, catalog));
  }
  send(payload: unknown, seq = ++this.seq) {
    void this.socket.sendMatchState(this.matchId, OP.INTENT, JSON.stringify({ seq, payload }));
    return seq;
  }
  async until(pred: () => boolean, ms = 30_000, what = "condición") {
    const t0 = Date.now();
    while (!pred()) {
      if (Date.now() - t0 > ms) throw new Error(`${this.name}: timeout esperando ${what}`);
      await sleep(20);
    }
  }
}

async function scenarioFull() {
  const E = "N1-partida";
  const SEED = 7;
  const A = new NPlayer("A");
  const B = new NPlayer("B");
  await Promise.all([A.login(), B.login()]);
  await Promise.all([A.connect(), B.connect()]);
  const rpc = await client.rpc(A.session, "create_match", { seed: SEED, tickRate: TICK });
  const { matchId } = rpc.payload as { matchId: string };
  log(`partida autoritativa creada: ${matchId}`);
  let invalidDone = false;
  let bDropped = false;
  A.hook = (p) => {
    if (p.myTurn && !invalidDone) {
      invalidDone = true;
      const s = p.state!;
      const active = s.active!.unitId;
      const enemy = Object.values(s.units).find((u) => u.side !== p.side)!.id;
      p.send({ nope: true });
      p.send({ type: "EndActivation", unitId: enemy });
      p.send({ type: "Move", unitId: active, to: [200, 200] });
      p.send({ type: "Attack", unitId: active, actionId: "weapon.inexistente", target: [0, 0] });
      void p.socket.sendMatchState(p.matchId, OP.CHAT, JSON.stringify({ text: "hola desde A" }));
      setTimeout(() => p.play(), 300);
      return true;
    }
    return false;
  };
  B.hook = (p) => {
    if (!p.myTurn && !bDropped && p.nextIndex >= 80) {
      bDropped = true;
      void (async () => {
        p.say(`CAÍDA provocada en el índice ${p.nextIndex}`);
        p.socket.disconnect(false);
        await sleep(1500);
        p.base = null;
        p.baseIndex = 0;
        p.tail = [];
        p.state = null;
        await p.connect();
        await p.join(p.matchId); // matchJoin re-envía instantánea + eventos (catchUp)
        p.say("reconectado (socket nuevo + joinMatch con el mismo usuario)");
      })();
      return true;
    }
    return false;
  };
  const t0 = performance.now();
  await A.join(matchId);
  await B.join(matchId);
  await A.until(() => A.ended !== null, 60_000, "fin");
  await B.until(() => B.ended !== null && B.nextIndex >= A.ended!.eventCount, 30_000, "fin B");
  const ms = performance.now() - t0;
  const res = await client.rpc(A.session, "match_log", { matchId });
  const srv = (typeof res.payload === "string" ? JSON.parse(res.payload) : res.payload) as {
    events: DomainEvent[];
    accepted: number;
  };
  const replayHash = stableHash(replay(srv.events));
  check(E, "partida terminada", A.ended!.winner !== null, A.ended);
  check(
    E,
    "estado local de A == replay(registro del servidor)",
    stableHash(A.state) === replayHash,
  );
  check(
    E,
    "estado local de B (instantánea + eventos) == replay(registro del servidor)",
    stableHash(B.state) === replayHash,
  );
  const sim = simulate(catalog, map, mirrorArmies(map, ARMY), SEED);
  check(
    E,
    "registro del servidor (goja) == simulate() en Node con la misma semilla",
    stableHash(srv.events) === sim.logHash,
    {
      eventos: srv.events.length,
    },
  );
  for (const c of ["MENSAJE_INVALIDO", "NO_ES_TU_UNIDAD", "FUERA_DEL_CAMPO", "ACCION_INVALIDA"]) {
    check(E, `intención inválida rechazada con ${c}`, A.rejections.includes(c));
  }
  check(E, "B reconectado recibió instantánea", B.snapshots > 0);
  check(E, "chat de sala difundido", A.chat.length > 0 && B.chat.length > 0);
  await Promise.all([A.socket.disconnect(true), B.socket.disconnect(true)]);
  return { ms: Math.round(ms), eventos: srv.events.length, intenciones: srv.accepted };
}

async function scenarioLoad(n: number) {
  const t0 = performance.now();
  const r = await Promise.all(
    Array.from({ length: n }, async (_, k) => {
      const A = new NPlayer(`L${k}A`);
      const B = new NPlayer(`L${k}B`);
      A.quiet = B.quiet = true;
      await Promise.all([A.login(), B.login()]);
      await Promise.all([A.connect(), B.connect()]);
      const { matchId } = (
        await client.rpc(A.session, "create_match", { seed: 100 + k, tickRate: TICK })
      ).payload as { matchId: string };
      await A.join(matchId);
      await B.join(matchId);
      await A.until(() => A.ended !== null, 120_000, "fin");
      await B.until(() => B.ended !== null && B.nextIndex >= A.ended!.eventCount, 30_000, "fin");
      const ok = stableHash(A.state) === stableHash(B.state);
      A.socket.disconnect(true);
      B.socket.disconnect(true);
      return { ok, eventos: A.ended!.eventCount };
    }),
  );
  const ms = performance.now() - t0;
  check(
    "N3-carga",
    `${n} partidas simultáneas con estado coherente`,
    r.every((x) => x.ok),
    { ms: Math.round(ms) },
  );
  return { salas: n, ms: Math.round(ms), eventos: r.reduce((a, x) => a + x.eventos, 0) };
}

const metrics: Record<string, unknown> = { tickRate: TICK, bundle: process.env.BUNDLE ?? "?" };
try {
  metrics.n1 = await scenarioFull();
  metrics.n3 = await scenarioLoad(25);
} catch (e) {
  check("general", "excepción", false, String(e));
}
const failed = checks.filter((c) => !c.ok).length;
writeFileSync(
  join(OUT, "resultados.json"),
  JSON.stringify({ fecha: new Date().toISOString(), metrics, checks }, null, 2),
);
log(`RESUMEN: ${checks.length - failed}/${checks.length} comprobaciones OK`);
logFile.end();
process.exit(failed ? 1 : 0);

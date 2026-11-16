// T3.5 (HU-031, REQ-040, DEC-003): partida contra la IA. El bot del servidor ocupa el asiento B, recorre la
// preparación y juega con packages/ai pasando por la MISMA validación que un humano. TC-162 (parte servidor) y TC-163.
import { stableHash } from "@perfectday/content";
import type { Army } from "@perfectday/protocol";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { resolverFor } from "../src/content";
import { AiBot, type BotOptions, type RoomBot } from "../src/match/AiBot";
import type { OutMessage } from "../src/match/PrepSession";
import { replayRecord } from "../src/match/record";
import { evidence } from "./support/evidence";
import { FakePlayer } from "./support/FakePlayer";
import { startTestServer, type TestServer } from "./support/server";

type Mode = "normal" | "mudo" | "tramposo";
let mode: Mode = "normal";
const cheat: {
  sent: unknown[];
  rejected: { seq: number | null; code: string; message: string }[];
  hashBefore: string | null;
  hashAtRejection: (string | null)[];
} = { sent: [], rejected: [], hashBefore: null, hashAtRejection: [] };

let ts: TestServer;

/** Bot mudo (nunca responde) o tramposo (antes de su primera intención envía un Move imposible y uno con unidad ajena). */
function testBot(o: BotOptions): RoomBot {
  if (mode === "mudo") return { receive: () => undefined, stop: () => undefined };
  if (mode === "normal") return new AiBot(o);
  let cheated = false;
  const session = () => ts.gs.sessions.get(o.matchId);
  const inner: AiBot = new AiBot({
    ...o,
    send: (raw) => {
      const env = JSON.parse(raw) as {
        type: string;
        seq: number;
        payload: { intent?: { unitId: string } };
      };
      if (env.type === "intent" && !cheated && env.payload.intent) {
        cheated = true;
        cheat.hashBefore = session()?.stateHash() ?? null;
        const unitId = env.payload.intent.unitId;
        const rivalUnit =
          Object.values(session()?.state?.units ?? {}).find((u) => u.side === "A")?.id ?? "A1";
        const bad = [
          { type: "Move", unitId, to: [0, 0] }, // fuera del alcance de movimiento
          { type: "Move", unitId: rivalUnit, to: [5, 5] }, // unidad del rival
        ];
        for (const [k, intent] of bad.entries()) {
          const e = {
            v: 1,
            matchId: o.matchId,
            seq: 900_000 + k,
            type: "intent",
            payload: { intent },
          };
          cheat.sent.push(e);
          o.send(JSON.stringify(e));
        }
      }
      o.send(raw);
    },
  });
  return {
    receive(msg: OutMessage) {
      if (msg.type === "rejected" && (msg.payload.seq ?? 0) >= 900_000) {
        cheat.rejected.push(msg.payload);
        cheat.hashAtRejection.push(session()?.stateHash() ?? null);
        return; // no es una intención del AiBot
      }
      inner.receive(msg);
    },
    stop: () => inner.stop(),
  };
}

beforeAll(async () => {
  ts = await startTestServer({ prepTimeoutsMs: { INVITADO: 1500 } }, { createBot: testBot });
});
afterAll(async () => {
  await ts.gs.close();
});

const ARMY4: Army = {
  units: [
    { unitId: "unit.soldier", rank: 2 },
    { unitId: "unit.archer", rank: 1 },
    { unitId: "unit.lancer", rank: 1 },
    { unitId: "unit.healer", rank: 1 },
  ],
};

async function vsAi(name: string, tc: string, seed: number): Promise<FakePlayer> {
  const ana = await new FakePlayer(name, ts.url, ts.gs.content.catalog).login();
  onTestFinished(() => {
    evidence(tc, `${name}.log`, ana.trace.join("\n"));
    evidence(tc, "server.log", ts.serverLog.join("\n"));
  });
  await ana.create({ visibility: "publica", vsAi: true, seed });
  return ana;
}

async function playToEnd(ana: FakePlayer) {
  await ana.waitPhase("EJERCITOS");
  ana.submitArmy(ARMY4);
  await ana.waitPhase("MAPA");
  ana.chooseMap(ts.gs.content.map.id);
  await ana.waitPhase("DESPLIEGUE");
  ana.autoDeploy();
  await ana.waitPhase("LISTOS");
  ana.ready();
  await ana.waitPhase("EN_PARTIDA");
  ana.autoplay = true;
  ana.resume();
  await ana.waitPhase("TERMINADA", 30_000);
}

describe("T3.5 partida contra la IA", () => {
  it("TC-162 [servidor] Ana juega contra la IA: el bot acepta, compone, despliega, juega sus turnos y la partida termina", async () => {
    mode = "normal";
    const ana = await vsAi("ana162", "TC-162", 3);
    const listed = ts.gs.hub.state().rooms.some((r) => r.roomId === ana.room.roomId);
    await playToEnd(ana);
    const session = ts.gs.sessions.get(ana.matchId);
    const record = session?.record();
    const replay = record ? replayRecord(record, resolverFor(ts.gs.content)) : null;
    const lastPrep = ana.prep;
    const botIntents = record?.intents.filter((i) => i.side === "B").length ?? 0;
    evidence("TC-162", "resultado.json", {
      semilla: 3,
      fases: ana.phases,
      salaListadaEnLobby: listed,
      rival: lastPrep?.rival,
      ejercitoIA: lastPrep?.rival?.army,
      intencionesIA: botIntents,
      intencionesAna: record?.intents.filter((i) => i.side === "A").length,
      rechazosRecibidosPorAna: ana.rejected,
      fin: ana.ended,
      repeticion: replay?.ok ? { ok: true, stateHash: replay.stateHash } : replay,
    });
    if (record) evidence("TC-162", "registro-partida.json", record);
    expect(listed).toBe(false); // contra la IA no se lista
    expect(ana.phases).toEqual([
      "LOBBY",
      "INVITADO",
      "ACEPTADO",
      "EJERCITOS",
      "MAPA",
      "DESPLIEGUE",
      "LISTOS",
      "EN_PARTIDA",
      "TERMINADA",
    ]);
    expect(lastPrep?.rival).toMatchObject({
      alias: "IA",
      isAi: true,
      accepted: true,
      deployed: true,
      ready: true,
    });
    expect(botIntents).toBeGreaterThan(0);
    expect(ana.ended?.winner).not.toBeUndefined();
    expect(record?.players).toEqual({ A: "ana162", B: "IA" });
    expect(replay?.ok && replay.stateHash).toBe(session?.stateHash());
    expect(ana.stateHash()).toBe(session?.publicStateHash());
    await ana.room.leave();
  }, 40_000);

  it("TC-163 un bot que no responde agota el tiempo límite como un humano y la sala vuelve al lobby", async () => {
    mode = "mudo";
    const ana = await vsAi("ana163a", "TC-163", 4);
    const t0 = Date.now();
    await ana.waitFor(() => !!ana.prep?.cancelled, "cancelación por tiempo", 5000);
    const elapsed = Date.now() - t0;
    evidence("TC-163", "bot-mudo.json", {
      tiempoLimiteINVITADOms: 1500,
      msHastaCancelar: elapsed,
      prep: ana.prep,
    });
    expect(ana.prep).toMatchObject({
      phase: "LOBBY",
      cancelled: { by: "tiempo" },
      rival: { isAi: true, accepted: false },
    });
    expect(elapsed).toBeGreaterThan(1000);
    expect(ts.gs.hub.activeRoomOf(ana.userId)).toBeUndefined();
  });

  it("TC-163 las intenciones inválidas de la IA se rechazan como las de cualquier cliente y el estado no cambia", async () => {
    mode = "tramposo";
    const ana = await vsAi("ana163b", "TC-163", 5);
    await playToEnd(ana);
    const session = ts.gs.sessions.get(ana.matchId);
    const record = session?.record();
    evidence("TC-163", "bot-tramposo.json", {
      intencionesTramposas: cheat.sent,
      rechazos: cheat.rejected,
      hashAntes: cheat.hashBefore,
      hashAlRechazar: cheat.hashAtRejection,
      intencionesAceptadasIA: record?.intents.filter((i) => i.side === "B").length,
      fin: ana.ended,
    });
    expect(cheat.rejected).toHaveLength(2);
    expect(cheat.rejected[1]?.code).toBe("NO_ES_TU_UNIDAD");
    expect(cheat.rejected[0]?.code).not.toBe("NO_ES_TU_UNIDAD");
    expect(cheat.hashAtRejection).toEqual([cheat.hashBefore, cheat.hashBefore]);
    expect(record?.intents.some((i) => i.seq >= 900_000)).toBe(false);
    expect(stableHash(record?.events ?? [])).toBe(stableHash(session?.events ?? []));
    expect(ana.ended).not.toBeNull();
    await ana.room.leave();
  }, 40_000);
});

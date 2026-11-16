// T2.2: partida completa del vertical slice con dos clientes IA y caídas/vueltas a mitad (base de TC-141/TC-146)
// y repetición del registro (TC-144). F3: entran con el proveedor OAuth falso y pasan por la preparación (REQ-032)
// con el ejército del vertical slice y el despliegue de mirrorArmies, así que el resultado sigue siendo == simulate().
import { mirrorArmies, simulate } from "@perfectday/ai";
import { stableHash } from "@perfectday/content";
import { replayMatchEvents } from "@perfectday/protocol";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { VERTICAL_SLICE_UNITS, resolverFor } from "../src/content";
import { replayRecord } from "../src/match/record";
import { evidence } from "./support/evidence";
import { FakePlayer, sleep } from "./support/FakePlayer";
import { playThroughPrep } from "./support/prep";
import { startTestServer, type TestServer } from "./support/server";

let ts: TestServer;
/** Registro en disco de la partida del primer test (dato de prueba de TC-144). */
let played: { matchId: string; json: string; serverHash: string; eventCount: number } | null = null;

beforeAll(async () => {
  ts = await startTestServer({ snapshotEvery: 10 });
});
afterAll(async () => {
  await ts.gs.close();
});

describe("T2.2 partida completa por red", () => {
  it("TC-146 [sala; base de TC-141] dos clientes IA juegan hasta el final; Bruno recarga a mitad y Ana se reconecta sola; replay == servidor == clientes", async () => {
    const SEED = 7;
    const { catalog, map } = ts.gs.content;
    const ana = await new FakePlayer("ana", ts.url, catalog).login();
    const bruno = await new FakePlayer("bruno", ts.url, catalog).login();
    ana.autoplay = bruno.autoplay = true;
    let brunoDropped = false;
    let anaDropped = false;
    onTestFinished(() => {
      evidence("TC-146", "ana.log", ana.trace.join("\n"));
      evidence("TC-146", "bruno.log", bruno.trace.join("\n"));
      evidence("TC-146", "server.log", ts.serverLog.join("\n"));
    });
    // Bruno cierra la pestaña cuando no es su turno (índice ≥ 12) y vuelve 600 ms después con el token,
    // sin su copia local: debe recuperar el estado con instantánea + eventos.
    bruno.hook = (p) => {
      if (!brunoDropped && !p.myTurn && p.nextIndex >= 12) {
        brunoDropped = true;
        void p.dropAndReturnWithToken(600);
        return true;
      }
      return false;
    };
    // Ana se cae más tarde y el SDK la reconecta solo (conserva su copia y pide lo que falta).
    ana.hook = (p) => {
      if (brunoDropped && !anaDropped && !p.myTurn && p.nextIndex >= 30) {
        anaDropped = true;
        void p.dropWithSdkAutoReconnect();
        return true;
      }
      return false;
    };

    await playThroughPrep(ana, bruno, map, { seed: SEED });
    await ana.waitFor(
      () => ana.presence.some((x) => x.side === "B" && !x.connected),
      "Bruno desconectado",
      20_000,
    );
    await Promise.all([
      ana.waitFor(() => ana.ended !== null, "fin de partida (Ana)", 30_000),
      bruno.waitFor(() => bruno.ended !== null, "fin de partida (Bruno)", 30_000),
    ]);
    const total = (ana.ended?.lastEventSeq ?? -1) + 1;
    await ana.waitFor(() => ana.nextIndex >= total, "eventos finales (Ana)");
    await bruno.waitFor(() => bruno.nextIndex >= total, "eventos finales (Bruno)");

    const session = ts.gs.sessions.get(ana.matchId);
    expect(session).toBeDefined();
    const serverHash = session?.stateHash() ?? "";
    const events = session?.events ?? [];
    const replayHash = stableHash(replayMatchEvents(events));
    const sim = simulate(catalog, map, mirrorArmies(map, VERTICAL_SLICE_UNITS), SEED);
    await ts.gs.store.flush();
    const json = (await ts.gs.store.load(ana.matchId)) ?? "";
    played = { matchId: ana.matchId, json, serverHash, eventCount: events.length };

    evidence("TC-146", "resultado.json", {
      matchId: ana.matchId,
      semilla: SEED,
      ventanaReconexionS: 2,
      eventos: events.length,
      intencionesAceptadas: session?.acceptedCount,
      fin: ana.ended,
      hashes: {
        servidor: serverHash,
        replayDelRegistro: replayHash,
        ana: ana.stateHash(),
        bruno: bruno.stateHash(),
        simulateLocalMismaSemilla: stableHash(sim.state),
      },
      registroIgualASimulate: stableHash(events) === sim.logHash,
      instantaneasRecibidas: { ana: ana.snapshots, bruno: bruno.snapshots },
      huecosDetectados: { ana: ana.gaps, bruno: bruno.gaps },
      presenciaDeBrunoVistaPorAna: ana.presence.filter((x) => x.side === "B"),
      bienvenidasBruno: bruno.welcomes,
      bienvenidasAna: ana.welcomes,
    });

    expect(ana.ended?.reason).toBe("aniquilacion");
    expect(bruno.ended).toEqual(ana.ended);
    expect(replayHash).toBe(serverHash);
    // DEC-008: los clientes tienen la vista pública (sin semilla ni generador) del estado del servidor.
    expect(ana.stateHash()).toBe(session?.publicStateHash());
    expect(bruno.stateHash()).toBe(session?.publicStateHash());
    expect(ana.state?.seed).toBe(0); // la semilla real no sale del servidor
    expect(stableHash(events)).toBe(sim.logHash); // determinismo: servidor == simulate() local
    // Ana vio a Bruno desconectado y de vuelta; Bruno volvió con instantánea (había perdido su copia).
    expect(ana.presence.some((x) => x.side === "B" && !x.connected)).toBe(true);
    expect(ana.presence.filter((x) => x.side === "B" && x.connected).length).toBeGreaterThanOrEqual(
      2,
    );
    expect(bruno.snapshots).toBeGreaterThanOrEqual(1);
    expect(bruno.welcomes.at(-1)?.lastSeq).toBeGreaterThanOrEqual(0);
    expect(ana.trace.some((l) => l.includes("reconexión automática del SDK"))).toBe(true);
    await ana.room.leave();
    await bruno.room.leave();
    await sleep(50);
  }, 60_000);

  it("TC-144 reproducir el registro guardado de la partida completa da los mismos eventos y el mismo estado final", () => {
    expect(played).not.toBeNull();
    if (!played) return;
    const json = played.json;
    const t0 = performance.now();
    const r = replayRecord(json, resolverFor(ts.gs.content));
    const ms = performance.now() - t0;
    const rec = JSON.parse(json) as { seed: number; catalogHash: string; intents: unknown[] };
    evidence("TC-144", "registro-partida.json", json);
    evidence("TC-144", "resultado.json", {
      registro: `SQLite matches.id=${played.matchId}`,
      semilla: rec.seed,
      catalogHash: rec.catalogHash,
      intenciones: rec.intents.length,
      eventosRegistrados: played.eventCount,
      repeticion: r.ok
        ? { ok: true, eventos: r.events.length, stateHash: r.stateHash, ms: Math.round(ms) }
        : r,
      estadoServidor: played.serverHash,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.events.length).toBe(played.eventCount);
    expect(r.stateHash).toBe(played.serverHash);
  });
});

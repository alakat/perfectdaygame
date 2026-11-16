// T2.0 (ESP-005): escenarios del spike Colyseus contra un servidor real en otro proceso.
/* eslint-disable @typescript-eslint/no-non-null-assertion -- código de spike (T2.0), no de producción */
// Uso: EVIDENCE_DIR=... pnpm e2e   (escribe server.log, clients.log y resultados.json)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, createWriteStream } from "node:fs";
import { join } from "node:path";
import { Client } from "@colyseus/sdk";
import { mirrorArmies, simulate } from "@perfectday/ai";
import { stableHash } from "@perfectday/content";
import { FakePlayer, sleep } from "./FakePlayer";
import { ARMY, PROJECT, loadContent, now } from "./shared";

const PORT = Number(process.env.PORT ?? 2568);
const URL = `ws://localhost:${PORT}`;
const OUT = process.env.EVIDENCE_DIR ?? join(PROJECT, "tests/evidence/spike-colyseus");
mkdirSync(OUT, { recursive: true });

const clientLog = createWriteStream(join(OUT, "clients.log"));
const origLog = console.log;
console.log = (...a: unknown[]) => {
  clientLog.write(`${a.join(" ")}\n`);
  origLog(...a);
};

const { catalog, map } = loadContent();
const checks: { escenario: string; comprobacion: string; ok: boolean; detalle?: unknown }[] = [];
const check = (escenario: string, comprobacion: string, ok: boolean, detalle?: unknown) => {
  checks.push({ escenario, comprobacion, ok, detalle });
  console.log(
    `${ok ? "OK  " : "FALLO"} [${escenario}] ${comprobacion}${detalle !== undefined ? ` → ${JSON.stringify(detalle)}` : ""}`,
  );
};

// ── Servidor en un proceso aparte ────────────────────────────────────────────
const serverLog = createWriteStream(join(OUT, "server.log"));
const tSpawn = performance.now();
const srv = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
  cwd: join(PROJECT, "spikes/colyseus"),
  env: { ...process.env, PORT: String(PORT) },
});
srv.stdout.pipe(serverLog);
srv.stderr.pipe(serverLog);
await new Promise<void>((resolve, reject) => {
  const t = setTimeout(() => reject(new Error("el servidor no arrancó en 20 s")), 20_000);
  srv.stdout.on("data", (d: Buffer) => {
    if (d.toString().includes("escuchando")) {
      clearTimeout(t);
      resolve();
    }
  });
});
const bootMs = performance.now() - tSpawn;
console.log(`[${now()}] servidor listo en ${bootMs.toFixed(0)} ms (proceso Node nuevo + tsx)`);

const metrics: Record<string, unknown> = { bootMs: Math.round(bootMs) };

try {
  await scenarioFullMatch();
  await scenarioWindowExpired();
  await scenarioNativeValidation();
  await scenarioLoad(25);
} catch (e) {
  check("general", "excepción no controlada", false, String(e));
} finally {
  srv.kill("SIGTERM");
  await sleep(500);
}

const failed = checks.filter((c) => !c.ok).length;
writeFileSync(
  join(OUT, "resultados.json"),
  JSON.stringify({ fecha: now(), metrics, checks }, null, 2),
);
console.log(`\nRESUMEN: ${checks.length - failed}/${checks.length} comprobaciones OK`);
clientLog.end();
process.exit(failed ? 1 : 0);

// ── Escenario 1: partida completa con intenciones inválidas y dos reconexiones ─
async function scenarioFullMatch() {
  const E = "S1-partida";
  const SEED = 7;
  const A = new FakePlayer("A", URL, catalog, 2);
  const B = new FakePlayer("B", URL, catalog, 2);
  let invalidDone = false;
  let bDropped = false;
  let aDropped = false;

  A.hook = (p) => {
    if (p.myTurn && !invalidDone) {
      invalidDone = true;
      void invalidIntents(p, B).then(() => p.resume());
      return true;
    }
    if (!p.myTurn && invalidDone && !aDropped && p.nextIndex >= 200) {
      aDropped = true;
      void p.dropWithSdkAutoReconnect();
      return true;
    }
    return false;
  };
  B.hook = (p) => {
    if (!p.myTurn && !bDropped && p.nextIndex >= 80) {
      bDropped = true;
      void p.dropAndReturnWithToken(1500);
      return true;
    }
    return false;
  };

  const t0 = performance.now();
  await A.join({ seed: SEED, reconnectWindowS: 10, snapshotEvery: 20 });
  await B.join({}, A.room.roomId);
  await Promise.all([
    A.waitFor(() => A.ended !== null, 60_000, "fin de partida"),
    B.waitFor(() => B.ended !== null, 60_000, "fin de partida"),
  ]);
  // B puede ir por detrás si estaba reconectando: espera a tener todos los eventos.
  const total = A.ended!.eventCount;
  await B.waitFor(() => B.nextIndex >= total, 10_000, "eventos finales");
  await A.waitFor(() => A.nextIndex >= total, 10_000, "eventos finales");
  const ms = performance.now() - t0;
  const srvLog = await A.fetchLog();

  check(E, "partida terminada por aniquilación", A.ended!.winner !== null, A.ended);
  check(
    E,
    "replay(registro del servidor) == estado final del servidor",
    srvLog.replayHash === srvLog.stateHash,
    {
      replayHash: srvLog.replayHash.slice(0, 16),
      stateHash: srvLog.stateHash.slice(0, 16),
    },
  );
  check(E, "estado local de A (solo eventos) == servidor", A.localStateHash() === srvLog.stateHash);
  check(
    E,
    "estado local de B (instantánea + eventos) == servidor",
    B.localStateHash() === srvLog.stateHash,
  );
  const sim = simulate(catalog, map, mirrorArmies(map, ARMY), SEED);
  check(
    E,
    "registro del servidor == simulate() local con la misma semilla (determinismo)",
    stableHash(srvLog.events) === sim.logHash,
    {
      eventos: srvLog.events.length,
      simEventos: sim.eventCount,
    },
  );
  const codes = A.rejections.map((r) => r.code).concat(B.rejections.map((r) => r.code));
  for (const c of [
    "MENSAJE_INVALIDO",
    "NO_ES_TU_UNIDAD",
    "FUERA_DEL_CAMPO",
    "ACCION_INVALIDA",
    "PARTIDA_DESCONOCIDA",
    "NO_ES_SU_ACTIVACION",
  ]) {
    check(E, `intención inválida rechazada con ${c}`, codes.includes(c));
  }
  check(
    E,
    "seq duplicada → ack idempotente sin re-aplicar",
    A.acks.some((a) => a.duplicate),
  );
  check(E, "B se reconectó con token y recibió instantánea", B.snapshotsReceived > 0, {
    instantaneas: B.snapshotsReceived,
  });
  check(
    E,
    "A se reconectó automáticamente (SDK)",
    A.trace.some((l) => l.includes("reconexión automática del SDK")),
  );
  check(E, "chat válido difundido a ambos", A.chat.length >= 1 && B.chat.length >= 1, {
    A: A.chat,
    B: B.chat,
  });
  metrics.s1 = {
    seed: SEED,
    ms: Math.round(ms),
    eventos: total,
    intencionesAceptadas: srvLog.accepted,
    rechazos: codes,
    bytesEventosJSON_A: A.bytesIn,
    huecosDetectados: { A: A.gapsDetected, B: B.gapsDetected },
  };
  await A.room.leave();
  await B.room.leave();
}

async function invalidIntents(a: FakePlayer, b: FakePlayer) {
  const s = a.state!;
  const active = s.active!.unitId;
  const enemy = Object.values(s.units).find((u) => u.side !== a.side)!.id;
  const n0 = a.rejections.length;
  a.sendIntent({ type: "Teleport", unitId: active }); // esquema
  a.sendIntent({ type: "EndActivation", unitId: enemy }); // autorización
  await b.waitFor(() => b.side !== null, 5000, "bando de B");
  a.sendIntent({ type: "Move", unitId: active, to: [200, 200] }); // regla
  a.sendIntent({ type: "Attack", unitId: active, actionId: "weapon.inexistente", target: [0, 0] }); // regla
  a.room.send("intent", {
    v: 1,
    matchId: "otra-partida",
    seq: ++a.seq,
    type: "intent",
    payload: { type: "Wait", unitId: active },
  });
  // B intenta jugar fuera de su activación con su propia unidad
  const own = Object.values(s.units).find((u) => u.side !== a.side)!.id;
  b.sendIntent({ type: "EndActivation", unitId: own });
  await a.waitFor(() => a.rejections.length >= n0 + 5, 5000, "5 rechazos");
  await b.waitFor(() => b.rejections.length >= 1, 5000, "rechazo de B");
  // Chat válido (el inválido se prueba en S4: la validación nativa desconecta)
  a.sendRaw("chat", { text: "hola desde A" });
  await a.waitFor(() => a.chat.length >= 1, 5000, "chat");
  // Duplicado: reenvía la primera intención válida con la misma seq tras su ack
  const intent = (await import("@perfectday/ai")).chooseIntent(a.state!, catalog);
  const seq = a.sendIntent(intent);
  await a.waitFor(() => a.acks.some((k) => k.seq === seq), 5000, "ack");
  a.sendIntent(intent, seq);
  await a.waitFor(() => a.acks.some((k) => k.duplicate), 5000, "ack duplicado");
}

// ── Escenario 2: la ventana de reconexión caduca ──────────────────────────────
async function scenarioWindowExpired() {
  const E = "S2-ventana";
  const A = new FakePlayer("A2", URL, catalog);
  const B = new FakePlayer("B2", URL, catalog);
  A.autoplay = false;
  B.autoplay = false;
  await A.join({ seed: 3, reconnectWindowS: 1 });
  await B.join({}, A.room.roomId);
  await B.waitFor(() => B.state !== null, 5000, "inicio");
  const token = B.room.reconnectionToken;
  B.room.reconnection.enabled = false;
  await B.room.leave(false);
  await sleep(2500);
  let error = "";
  try {
    await new Client(URL).reconnect(token);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  check(E, "reconexión rechazada tras caducar la ventana de 1 s", error !== "", error);
  await A.room.leave();
}

// ── Escenario 4: validación nativa (Standard Schema) de Colyseus ante un mensaje inválido ─
async function scenarioNativeValidation() {
  const E = "S4-validacion-nativa";
  const A = new FakePlayer("A4", URL, catalog);
  A.autoplay = false;
  await A.join({ seed: 5 });
  let leaveCode = -1;
  A.room.onLeave((code) => {
    leaveCode = code;
  });
  A.sendRaw("chat", { text: "" });
  await sleep(500);
  check(
    E,
    "mensaje que no cumple el esquema nativo → el servidor DESCONECTA al cliente (4002), no responde un error",
    leaveCode === 4002,
    { leaveCode },
  );
}

// ── Escenario 3: carga, N salas simultáneas jugando partidas completas ───────
async function scenarioLoad(n: number) {
  const E = "S3-carga";
  const t0 = performance.now();
  const results = await Promise.all(
    Array.from({ length: n }, async (_, k) => {
      const A = new FakePlayer(`L${k}A`, URL, catalog);
      const B = new FakePlayer(`L${k}B`, URL, catalog);
      const quiet = () => undefined;
      A.log = quiet;
      B.log = quiet;
      await A.join({ seed: 100 + k });
      await B.join({}, A.room.roomId);
      await A.waitFor(() => A.ended !== null, 120_000, "fin");
      await B.waitFor(() => B.ended !== null && B.nextIndex >= A.ended!.eventCount, 120_000, "fin");
      const ok =
        A.localStateHash() === A.ended!.stateHash && B.localStateHash() === A.ended!.stateHash;
      await A.room.leave();
      await B.room.leave();
      return { ok, events: A.ended!.eventCount };
    }),
  );
  const ms = performance.now() - t0;
  const events = results.reduce((s, r) => s + r.events, 0);
  check(
    E,
    `${n} partidas simultáneas terminadas con estado coherente en ambos clientes`,
    results.every((r) => r.ok),
    {
      ms: Math.round(ms),
      eventos: events,
    },
  );
  metrics.s3 = { salas: n, ms: Math.round(ms), eventos: events };
}

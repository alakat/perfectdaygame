// Ola 1, carril C (DEC-046, DEC-047): clasificación Elo y unidades más usadas. Servidor real en memoria + clientes
// falsos de protocolo y HTTP. TC-370 a TC-376. Evidencias: logs HTTP y JSON en tests/evidence/<fecha>/<TC>/.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  MeSchema,
  MyRankingSchema,
  PopularUnitsResponseSchema,
  PublishUnitResponseSchema,
  RankingResponseSchema,
  type Army,
} from "@perfectday/protocol";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { MIGRATIONS } from "../src/db/schema";
import { PROJECT, evidence } from "./support/evidence";
import { FakePlayer, sleep } from "./support/FakePlayer";
import { api, fakeLogin } from "./support/http";
import { playThroughPrep, type PrepPlan } from "./support/prep";
import { startTestServer, type TestServer } from "./support/server";

let ts: TestServer;
beforeAll(async () => {
  ts = await startTestServer();
});
afterAll(async () => {
  await ts.gs.close();
});

function traced(tc: string) {
  const trace: string[] = [];
  onTestFinished(() => {
    evidence(tc, "http.log", trace.join("\n"));
    evidence(tc, "server.log", ts.serverLog.join("\n"));
  });
  return trace;
}

async function pair(a: string, b: string, tc: string) {
  const catalog = ts.gs.catalogs.vigente().catalog;
  const ana = await new FakePlayer(a, ts.url, catalog).login();
  const bruno = await new FakePlayer(b, ts.url, catalog).login();
  onTestFinished(() => {
    evidence(tc, `${a}.log`, ana.trace.join("\n"));
    evidence(tc, `${b}.log`, bruno.trace.join("\n"));
  });
  return { ana, bruno };
}

/** Partida entre dos personas que termina porque `bruno` la abandona (salida voluntaria): gana Ana (bando A). */
async function matchWithAbandon(ana: FakePlayer, bruno: FakePlayer, seed: number, plan?: PrepPlan) {
  await playThroughPrep(ana, bruno, ts.gs.content.map, { visibility: "privada", seed }, plan);
  await ana.waitFor(() => ana.state?.status === "playing", "inicio (Ana)");
  const matchId = ana.matchId;
  await bruno.room.leave(true);
  await ana.waitFor(() => ana.ended !== null, "fin por abandono");
  await ana.room.leave();
  await sleep(50);
  return matchId;
}

const myRanking = async (cookie: string, trace: string[]) =>
  MyRankingSchema.parse((await api(ts.url, "/ranking/me", { cookie, trace })).body);

const ratedCount = (): number =>
  (ts.gs.database.raw.prepare("SELECT COUNT(*) AS n FROM rated_matches").get() as { n: number }).n;

async function publish(cookie: string, trace: string[], name: string) {
  const body = JSON.parse(
    readFileSync(join(PROJECT, "tests/data/f4/unit-bundle-valido.json"), "utf8"),
  ) as { unit: { name: string } };
  body.unit.name = name;
  const r = await api(ts.url, "/units", { method: "POST", cookie, body, trace });
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return PublishUnitResponseSchema.parse(r.body);
}

describe("DEC-046 clasificación Elo", () => {
  it("la migración 4 crea las tablas de clasificación y de usos sin tocar las anteriores", () => {
    expect(MIGRATIONS).toHaveLength(4);
    const v = ts.gs.database.raw.prepare("PRAGMA user_version").get() as { user_version: number };
    expect(v.user_version).toBe(4);
    const tables = (
      ts.gs.database.raw
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as unknown as { name: string }[]
    ).map((t) => t.name);
    expect(tables).toEqual(expect.arrayContaining(["ratings", "rated_matches", "unit_uses"]));
  });

  it("TC-370 una partida en línea jugada hasta el final entre dos personas puntúa: +16 al ganador y −16 al perdedor", async () => {
    const trace = traced("TC-370");
    const { ana, bruno } = await pair("ana370", "bruno370", "TC-370");
    const before = await myRanking(ana.cookie, trace);
    expect(before).toMatchObject({ position: null, rating: 1000, games: 0, last: null });
    ana.autoplay = bruno.autoplay = true;
    await playThroughPrep(ana, bruno, ts.gs.content.map, { visibility: "privada", seed: 5 });
    await Promise.all([
      ana.waitFor(() => ana.ended !== null, "fin (Ana)", 30_000),
      bruno.waitFor(() => bruno.ended !== null, "fin (Bruno)", 30_000),
    ]);
    const winnerSide = ana.ended?.winner;
    expect(winnerSide === "A" || winnerSide === "B").toBe(true);
    const [winner, loser] = winnerSide === "A" ? [ana, bruno] : [bruno, ana];
    const w = await myRanking(winner.cookie, trace);
    const l = await myRanking(loser.cookie, trace);
    const ranking = RankingResponseSchema.parse((await api(ts.url, "/ranking", { trace })).body);
    const me = MeSchema.parse((await api(ts.url, "/me", { cookie: winner.cookie, trace })).body);
    evidence("TC-370", "clasificacion.json", {
      fin: ana.ended,
      ganador: w,
      perdedor: l,
      clasificacion: ranking,
      me,
    });
    expect(w).toMatchObject({ rating: 1016, wins: 1, losses: 0, games: 1 });
    expect(w.last).toMatchObject({ matchId: ana.matchId, delta: 16, result: "victoria" });
    expect(l).toMatchObject({ rating: 984, wins: 0, losses: 1, games: 1 });
    expect(l.last).toMatchObject({ matchId: ana.matchId, delta: -16, result: "derrota" });
    // La clasificación es pública (sin cookie), ordenada por puntuación, con posición, alias, victorias y derrotas.
    const rowW = ranking.find((r) => r.alias === winner.name);
    const rowL = ranking.find((r) => r.alias === loser.name);
    expect(rowW).toMatchObject({ rating: 1016, wins: 1, losses: 0 });
    expect(rowL).toMatchObject({ rating: 984, wins: 0, losses: 1 });
    expect(rowW?.position).toBe(w.position);
    expect((rowW?.position ?? 99) < (rowL?.position ?? 0)).toBe(true);
    expect(ranking.map((r) => r.position)).toEqual(ranking.map((_, i) => i + 1));
    // /me incluye la puntuación como campo opcional añadido (el resto del contrato no cambia).
    expect(me).toMatchObject({ alias: winner.name, provider: "fake", rating: 1016 });
    await ana.room.leave();
    await bruno.room.leave();
    await sleep(50);
  }, 60_000);

  it("TC-371 una partida contra la IA no puntúa ni aparece en la clasificación", async () => {
    const trace = traced("TC-371");
    const ana = await new FakePlayer("ana371", ts.url, ts.gs.content.catalog).login();
    onTestFinished(() => {
      evidence("TC-371", "ana371.log", ana.trace.join("\n"));
    });
    const ratedBefore = ratedCount();
    await ana.create({ visibility: "publica", vsAi: true, seed: 3 });
    await ana.waitPhase("EJERCITOS");
    ana.submitArmy({
      units: [
        { unitId: "unit.soldier", rank: 2 },
        { unitId: "unit.archer", rank: 1 },
        { unitId: "unit.lancer", rank: 1 },
        { unitId: "unit.healer", rank: 1 },
      ],
    });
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
    const mine = await myRanking(ana.cookie, trace);
    const ranking = RankingResponseSchema.parse(
      (await api(ts.url, "/ranking?limit=50", { trace })).body,
    );
    evidence("TC-371", "resultado.json", { fin: ana.ended, propia: mine, clasificacion: ranking });
    expect(ana.ended).not.toBeNull();
    expect(mine).toMatchObject({ position: null, rating: 1000, games: 0, last: null });
    expect(ranking.some((r) => r.alias === "ana371" || r.alias === "IA")).toBe(false);
    expect(ratedCount()).toBe(ratedBefore);
    await ana.room.leave();
    await sleep(50);
  }, 60_000);

  it("TC-372 abandonar una partida en línea cuenta como derrota y el rival suma la victoria", async () => {
    const trace = traced("TC-372");
    const { ana, bruno } = await pair("ana372", "bruno372", "TC-372");
    const matchId = await matchWithAbandon(ana, bruno, 21);
    const a = await myRanking(ana.cookie, trace);
    const b = await myRanking(bruno.cookie, trace);
    evidence("TC-372", "resultado.json", { fin: ana.ended, ana: a, bruno: b });
    expect(ana.ended).toMatchObject({ winner: "A", reason: "abandono" });
    expect(a).toMatchObject({ rating: 1016, wins: 1, losses: 0 });
    expect(a.last).toMatchObject({ matchId, delta: 16, result: "victoria" });
    expect(b).toMatchObject({ rating: 984, wins: 0, losses: 1 });
    expect(b.last).toMatchObject({ matchId, delta: -16, result: "derrota" });
  }, 30_000);

  it("TC-373 cerrar dos veces la misma partida no puntúa dos veces; el empate reparte según Elo", async () => {
    const trace = traced("TC-373");
    const { ana, bruno } = await pair("ana373", "bruno373", "TC-373");
    const matchId = await matchWithAbandon(ana, bruno, 22);
    const first = {
      ana: await myRanking(ana.cookie, trace),
      bruno: await myRanking(bruno.cookie, trace),
    };
    const ratedBefore = ratedCount();
    // Segundo cierre de la MISMA partida (p. ej. la sala se destruye después): con cualquier resultado, nada cambia.
    const again = ts.gs.ranking.rate({
      matchId,
      userA: ana.userId,
      userB: bruno.userId,
      winner: "A",
    });
    const flipped = ts.gs.ranking.rate({
      matchId,
      userA: ana.userId,
      userB: bruno.userId,
      winner: "B",
    });
    const second = {
      ana: await myRanking(ana.cookie, trace),
      bruno: await myRanking(bruno.cookie, trace),
    };
    const ratedAfter = ratedCount();
    // Una cuenta no puntúa contra sí misma.
    const self = ts.gs.ranking.rate({
      matchId: "partida-373-sola",
      userA: ana.userId,
      userB: ana.userId,
      winner: "A",
    });
    // Empate entre desiguales (Ana 1016, Bruno 984): Bruno gana lo que Ana pierde.
    const draw = ts.gs.ranking.rate({
      matchId: "partida-373-empate",
      userA: ana.userId,
      userB: bruno.userId,
      winner: null,
    });
    const third = {
      ana: await myRanking(ana.cookie, trace),
      bruno: await myRanking(bruno.cookie, trace),
    };
    evidence("TC-373", "resultado.json", { first, again, flipped, second, self, draw, third });
    expect(again).toBeNull();
    expect(flipped).toBeNull();
    expect(second).toEqual(first);
    expect(ratedAfter).toBe(ratedBefore);
    expect(self).toBeNull();
    expect(draw).toMatchObject({ a: { delta: -1, rating: 1015 }, b: { delta: 1, rating: 985 } });
    expect(third.ana).toMatchObject({ rating: 1015, wins: 1, losses: 0, draws: 1, games: 2 });
    expect(third.bruno).toMatchObject({ rating: 985, wins: 0, losses: 1, draws: 1, games: 2 });
    expect(third.ana.last).toMatchObject({ result: "empate", delta: -1 });
  }, 30_000);

  it("TC-374 GET /ranking acota el límite (20 por defecto, 50 como máximo) y GET /ranking/me exige sesión", async () => {
    const trace = traced("TC-374");
    // 60 cuentas puntuadas directamente en el servicio (30 partidas), sin jugar.
    const ids: string[] = [];
    for (let i = 0; i < 60; i++) ids.push((await fakeLogin(ts.url, `rk374-${i}`)).userId);
    for (let i = 0; i < 60; i += 2) {
      ts.gs.ranking.rate({
        matchId: `partida-374-${i}`,
        userA: ids[i] ?? "",
        userB: ids[i + 1] ?? "",
        winner: "A",
      });
    }
    const len = async (q: string) => {
      const r = await api(ts.url, `/ranking${q}`, { trace });
      expect(r.status).toBe(200);
      return RankingResponseSchema.parse(r.body).length;
    };
    const sizes = {
      porDefecto: await len(""),
      cinco: await len("?limit=5"),
      mil: await len("?limit=1000"),
      cero: await len("?limit=0"),
      negativo: await len("?limit=-4"),
      texto: await len("?limit=abc"),
    };
    const noSession = await api(ts.url, "/ranking/me", { trace });
    const full = RankingResponseSchema.parse(
      (await api(ts.url, "/ranking?limit=50", { trace })).body,
    );
    evidence("TC-374", "limites.json", { sizes, sinSesion: noSession, primeras: full.slice(0, 5) });
    expect(sizes).toEqual({ porDefecto: 20, cinco: 5, mil: 50, cero: 20, negativo: 20, texto: 20 });
    expect(noSession.status).toBe(401);
    const ratings = full.map((r) => r.rating);
    expect(ratings).toEqual([...ratings].sort((x, y) => y - x));
  }, 30_000);
});

describe("DEC-047 unidades más usadas", () => {
  it("TC-375 las unidades publicadas que se llevan a una partida en línea cuentan; las originales no", async () => {
    const trace = traced("TC-375");
    const empty = await api(ts.url, "/units/popular", { trace });
    expect(PopularUnitsResponseSchema.parse(empty.body)).toEqual([]);
    const author = await fakeLogin(ts.url, "eva375", trace);
    const pub = await publish(author.cookie, trace, "Ballestero 375");
    const { ana, bruno } = await pair("ana375", "bruno375", "TC-375");
    const army: Army = {
      units: [
        { unitId: pub.unitId, rank: 1 },
        { unitId: "unit.archer", rank: 1 },
      ],
    };
    // Ana y Bruno llevan la unidad de Eva (más un arquero original cada uno).
    const matchId = await matchWithAbandon(ana, bruno, 31, { armyA: army, armyB: army });
    const res = await api(ts.url, "/units/popular", { trace }); // sin cookie: pública
    const popular = PopularUnitsResponseSchema.parse(res.body);
    const rows = ts.gs.database.raw
      .prepare("SELECT match_id, user_id, unit_id FROM unit_uses WHERE match_id = ?")
      .all(matchId);
    evidence("TC-375", "populares.json", { publicada: pub, populares: popular, filas: rows });
    expect(res.status).toBe(200);
    expect(popular).toEqual([
      {
        unitId: pub.unitId,
        name: "Ballestero 375",
        authorAlias: "eva375",
        version: 1,
        matches: 1,
        players: 2,
      },
    ]);
    // Las originales (unit.archer) no se anotan.
    expect(rows).toHaveLength(2);
    expect(JSON.stringify(rows)).not.toContain("unit.archer");
  }, 30_000);

  it("TC-376 repetir jugador o anotación no infla el recuento, la versión es la vigente y el límite se acota", async () => {
    const trace = traced("TC-376");
    const author = await fakeLogin(ts.url, "eva376", trace);
    const pub = await publish(author.cookie, trace, "Ballestero 376");
    const { ana, bruno } = await pair("ana376", "bruno376", "TC-376");
    // Bruno lleva DOS copias de la unidad publicada en dos partidas distintas; Ana, solo originales.
    const armyB: Army = {
      units: [
        { unitId: pub.unitId, rank: 1 },
        { unitId: pub.unitId, rank: 1 },
      ],
    };
    const m1 = await matchWithAbandon(ana, bruno, 41, { armyB });
    await matchWithAbandon(ana, bruno, 42, { armyB });
    // Anotar otra vez la primera partida (doble arranque) no añade filas.
    const dup = ts.gs.usage.record(m1, [{ userId: bruno.userId, unitIds: [pub.unitId] }]);
    // Una unidad original o desconocida nunca se anota, aunque se pida.
    const originals = ts.gs.usage.record("partida-376-x", [
      { userId: ana.userId, unitIds: ["unit.soldier", "unit.no_existe"] },
    ]);
    // Eva publica la versión 2: la lista muestra la versión vigente.
    const body = JSON.parse(
      readFileSync(join(PROJECT, "tests/data/f4/unit-bundle-valido.json"), "utf8"),
    ) as { unit: { name: string } };
    body.unit.name = "Ballestero 376 bis";
    const v2 = await api(ts.url, `/units/${pub.unitId}`, {
      method: "PUT",
      cookie: author.cookie,
      body,
      trace,
    });
    expect(v2.status, JSON.stringify(v2.body)).toBe(201);
    const popular = PopularUnitsResponseSchema.parse(
      (await api(ts.url, "/units/popular?limit=999", { trace })).body,
    );
    const one = PopularUnitsResponseSchema.parse(
      (await api(ts.url, "/units/popular?limit=1", { trace })).body,
    );
    const bad = await api(ts.url, "/units/popular?limit=abc", { trace });
    evidence("TC-376", "populares.json", { populares: popular, limite1: one, dup, originals });
    expect(dup).toBe(0);
    expect(originals).toBe(0);
    const row = popular.find((p) => p.unitId === pub.unitId);
    expect(row).toEqual({
      unitId: pub.unitId,
      name: "Ballestero 376 bis",
      authorAlias: "eva376",
      version: 2,
      matches: 2,
      players: 1,
    });
    // La más usada primero (2 partidas) y el límite 1 devuelve solo esa.
    expect(popular[0]?.unitId).toBe(pub.unitId);
    expect(one).toHaveLength(1);
    expect(one[0]?.unitId).toBe(pub.unitId);
    expect(bad.status).toBe(200);
    expect(popular.length).toBeLessThanOrEqual(50);
  }, 40_000);
});

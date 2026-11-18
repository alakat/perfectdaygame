// F4 carril S (ESP-006 T4.1/T4.5, DEC-036, DEC-037, DEC-038): API de unidades, catálogo vigente, instantánea de
// catálogo, repetición por hash y revalidación del ejército. Servidor real en memoria + clientes HTTP y falsos.
// Data sets DS-006/DS-007 (tests/data/f4/). Evidencias: logs HTTP y JSON en tests/evidence/<fecha>/<TC>/.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  catalogHash,
  minUnitCost,
  validateUnitBundle,
  withBundle,
  type Catalog,
} from "@perfectday/content";
import {
  CatalogResponseSchema,
  MyUnitsResponseSchema,
  PublicationHistoryResponseSchema,
  PublishUnitResponseSchema,
  UnitErrorResponseSchema,
  UnitVersionsResponseSchema,
  ValidateUnitResponseSchema,
  type Army,
} from "@perfectday/protocol";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { AiBot, type BotOptions } from "../src/match/AiBot";
import { replayRecord } from "../src/match/record";
import { snapshotResolver } from "../src/units/CatalogService";
import { PROJECT, evidence } from "./support/evidence";
import { FakePlayer, sleep } from "./support/FakePlayer";
import { api, fakeLogin } from "./support/http";
import { playThroughPrep } from "./support/prep";
import { startTestServer, type TestServer } from "./support/server";

const dataset = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(PROJECT, "tests/data/f4", name), "utf8")) as Record<string, unknown>;

let ts: TestServer;
let botCatalogs: Catalog[] = [];
beforeAll(async () => {
  ts = await startTestServer(
    {},
    {
      createBot: (o: BotOptions) => {
        botCatalogs.push(o.catalog);
        return new AiBot(o);
      },
    },
  );
});
afterAll(async () => {
  await ts.gs.close();
});

/** Traza HTTP por caso, volcada como evidencia al terminar el test. */
function traced(tc: string) {
  const trace: string[] = [];
  onTestFinished(() => {
    evidence(tc, "http.log", trace.join("\n"));
  });
  return trace;
}

async function publishValid(cookie: string, trace: string[], name?: string) {
  const body = dataset("unit-bundle-valido.json") as { unit: { name: string } };
  if (name) body.unit.name = name;
  const r = await api(ts.url, "/units", { method: "POST", cookie, body, trace });
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return PublishUnitResponseSchema.parse(r.body);
}

describe("DEC-036 catálogo vigente", () => {
  it("TC-302 GET /catalog devuelve el catálogo vigente con ETag; publicar lo recalcula sin reiniciar", async () => {
    const trace = traced("TC-302");
    const before = await api(ts.url, "/catalog", { trace });
    const parsed = CatalogResponseSchema.parse(before.body);
    expect(catalogHash(parsed.catalog)).toBe(parsed.hash);
    const etag = (
      await fetch(`${ts.url}/catalog`, { method: "GET" }).then((r) => r.headers.get("etag"))
    )?.toString();
    expect(etag).toBe(`"${parsed.hash}"`);
    const notModified = await fetch(`${ts.url}/catalog`, {
      headers: { "if-none-match": etag ?? "" },
    });
    trace.push(`GET /catalog If-None-Match ${etag} → ${notModified.status}`);
    expect(notModified.status).toBe(304);

    const ana = await fakeLogin(ts.url, "ana302", trace);
    const pub = await publishValid(ana.cookie, trace, "Ballestero 302");
    const after = CatalogResponseSchema.parse((await api(ts.url, "/catalog", { trace })).body);
    expect(after.hash).toBe(pub.catalogHash);
    expect(after.hash).not.toBe(parsed.hash);
    expect(after.catalog.units[pub.unitId]?.authorAlias).toBe("ana302");
    expect(after.catalog.units["unit.soldier"]?.authorAlias).toBe("PerfectDay");
    evidence("TC-302", "resultado.json", {
      hashAntes: parsed.hash,
      hashDespues: after.hash,
      etag,
      publicada: pub,
      unidadEnCatalogo: after.catalog.units[pub.unitId],
    });
  });

  it("TC-302 una publicación rechazada no cambia el catálogo vigente (camino de error)", async () => {
    const trace = traced("TC-302");
    const ana = await fakeLogin(ts.url, "ana302b", trace);
    const h0 = ts.gs.catalogs.vigente().hash;
    const r = await api(ts.url, "/units", {
      method: "POST",
      cookie: ana.cookie,
      body: dataset("unit-bundle-coste-insuficiente.json"),
      trace,
    });
    expect(r.status).toBe(422);
    expect(ts.gs.catalogs.vigente().hash).toBe(h0);
  });
});

describe("DEC-037 publicación, versiones inmutables y autoría", () => {
  it("TC-133 publicar y editar crea versiones inmutables con autor; ids derivados del autor y de la unidad", async () => {
    const trace = traced("TC-133");
    const ana = await fakeLogin(ts.url, "ana133", trace);
    const v1 = await publishValid(ana.cookie, trace, "Ballestero Ana");
    const key = `p${ana.userId.replace(/-/g, "").slice(0, 10)}`;
    expect(v1).toMatchObject({ version: 1, unitId: `unit.${key}_ballestero_ana` });
    const cat1 = ts.gs.catalogs.vigente().catalog;
    const weaponId = `weapon.${key}_ballestero_ana_ballesta`;
    expect(cat1.units[v1.unitId]?.actions).toEqual([weaponId, "weapon.knife"]);
    expect(cat1.weapons[weaponId]?.strength).toBe(3);

    // Versión 2: arma más fuerte y otra descripción (con baseCost suficiente).
    const body = dataset("unit-bundle-valido.json") as {
      unit: { name: string; description: string; baseCost: number };
      weapons: { strength: number }[];
    };
    body.unit.name = "Ballestero Ana";
    body.unit.description = "Versión 2: ballesta reforzada.";
    body.unit.baseCost = 40;
    if (body.weapons[0]) body.weapons[0].strength = 4;
    const put = await api(ts.url, `/units/${v1.unitId}`, {
      method: "PUT",
      cookie: ana.cookie,
      body,
      trace,
    });
    expect(put.status).toBe(201);
    const v2 = PublishUnitResponseSchema.parse(put.body);
    expect(v2).toMatchObject({ unitId: v1.unitId, version: 2 });
    const cat2 = ts.gs.catalogs.vigente().catalog;
    expect(cat2.weapons[weaponId]?.strength).toBe(4); // la versión vigente trae sus armas
    expect(cat2.units[v1.unitId]?.version).toBe(2);

    const versions = UnitVersionsResponseSchema.parse(
      (await api(ts.url, `/units/${v1.unitId}/versions`, { trace })).body,
    );
    expect(versions.map((v) => [v.version, v.authorAlias])).toEqual([
      [1, "ana133"],
      [2, "ana133"],
    ]);
    const mine = MyUnitsResponseSchema.parse(
      (await api(ts.url, "/units/mine", { cookie: ana.cookie, trace })).body,
    );
    expect(mine).toEqual([expect.objectContaining({ unitId: v1.unitId, version: 2 })]);

    // Inmutables: la fila de la versión 1 no cambia y la base de datos impide modificarla.
    const row = ts.gs.catalogs.versions(v1.unitId)[0];
    expect(row?.bundle.weapons[0]?.strength).toBe(3);
    expect(() =>
      ts.gs.database.raw
        .prepare("UPDATE unit_versions SET min_cost = 1 WHERE unit_id = ?")
        .run(v1.unitId),
    ).toThrow(/inmutables/);
    evidence("TC-133", "versiones.json", { v1, v2, versions, mine, filaV1: row });
  });

  it("TC-134 una unidad manipulada enviada directamente a la API se rechaza por campo y no se guarda", async () => {
    const trace = traced("TC-134");
    const ana = await fakeLogin(ts.url, "ana134", trace);
    const n0 = ts.gs.catalogs.mine(ana.userId).length;
    const cases = {
      costeInsuficiente: dataset("unit-bundle-coste-insuficiente.json"),
      fueraDeBalance: dataset("unit-bundle-fuera-de-balance.json"),
      esquema: dataset("unit-bundle-invalido.json"),
    };
    const out: Record<string, unknown> = {};
    for (const [name, body] of Object.entries(cases)) {
      const r = await api(ts.url, "/units", { method: "POST", cookie: ana.cookie, body, trace });
      expect(r.status, name).toBe(422);
      out[name] = UnitErrorResponseSchema.parse(r.body);
    }
    const codes = (k: string) =>
      (out[k] as { errors: { path: string; code: string }[] }).errors.map(
        (e) => `${e.path}:${e.code}`,
      );
    expect(codes("costeInsuficiente")).toContain("unit.baseCost:COSTE_INSUFICIENTE");
    expect(codes("fueraDeBalance")).toContain("unit.baseAttrs.ATQ:LIMITE_BALANCE");
    expect(codes("esquema")).toContain("unit.baseAttrs.ATQ:ESQUEMA");
    expect(ts.gs.catalogs.mine(ana.userId)).toHaveLength(n0);
    evidence("TC-134", "rechazos.json", out);
  });

  it("TC-305 solo el autor publica versiones nuevas (403) y una unidad inexistente da 404", async () => {
    const trace = traced("TC-305");
    const ana = await fakeLogin(ts.url, "ana305", trace);
    const bruno = await fakeLogin(ts.url, "bruno305", trace);
    const pub = await publishValid(ana.cookie, trace, "Unidad de Ana");
    const forbidden = await api(ts.url, `/units/${pub.unitId}`, {
      method: "PUT",
      cookie: bruno.cookie,
      body: dataset("unit-bundle-valido.json"),
      trace,
    });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body).toMatchObject({ code: "NO_ES_AUTOR" });
    const missing = await api(ts.url, "/units/unit.pnoexiste_x", {
      method: "PUT",
      cookie: ana.cookie,
      body: dataset("unit-bundle-valido.json"),
      trace,
    });
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ code: "UNIDAD_DESCONOCIDA" });
    expect((await api(ts.url, "/units/unit.pnoexiste_x/versions", { trace })).status).toBe(404);
    expect(ts.gs.catalogs.versions(pub.unitId)).toHaveLength(1);
    // El autor sí puede.
    const own = await api(ts.url, `/units/${pub.unitId}`, {
      method: "PUT",
      cookie: ana.cookie,
      body: dataset("unit-bundle-valido.json"),
      trace,
    });
    expect(own.status).toBe(201);
  });

  it("TC-309 un cuerpo demasiado grande se rechaza con 413 CUERPO_DEMASIADO_GRANDE", async () => {
    const trace = traced("TC-309");
    const ana = await fakeLogin(ts.url, "ana309", trace);
    const body = dataset("unit-bundle-valido.json") as { unit: { description: string } };
    body.unit.description = "x".repeat(40 * 1024);
    const r = await api(ts.url, "/units", { method: "POST", cookie: ana.cookie, body, trace });
    expect(r.status).toBe(413);
    expect(r.body).toMatchObject({ code: "CUERPO_DEMASIADO_GRANDE" });
    // Un paquete normal cabe.
    await publishValid(ana.cookie, trace, "Cabe 309");
  });

  it("TC-314 las rutas de unidades con sesión exigen cookie (401) y POST /units/validate no guarda", async () => {
    const trace = traced("TC-314");
    for (const [method, path] of [
      ["POST", "/units"],
      ["POST", "/units/validate"],
      ["PUT", "/units/unit.soldier"],
      ["GET", "/units/mine"],
    ] as const) {
      const r = await api(ts.url, path, {
        method,
        ...(method === "GET" ? {} : { body: dataset("unit-bundle-valido.json") }),
        trace,
      });
      expect(r.status, `${method} ${path}`).toBe(401);
      expect(r.body).toMatchObject({ code: "NO_AUTENTICADO" });
    }
    const ana = await fakeLogin(ts.url, "ana314", trace);
    const h0 = ts.gs.catalogs.vigente().hash;
    const ok = ValidateUnitResponseSchema.parse(
      (
        await api(ts.url, "/units/validate", {
          method: "POST",
          cookie: ana.cookie,
          body: dataset("unit-bundle-valido.json"),
          trace,
        })
      ).body,
    );
    expect(ok.ok).toBe(true);
    const low = ValidateUnitResponseSchema.parse(
      (
        await api(ts.url, "/units/validate", {
          method: "POST",
          cookie: ana.cookie,
          body: dataset("unit-bundle-coste-insuficiente.json"),
          trace,
        })
      ).body,
    );
    expect(low).toMatchObject({ ok: false, minCost: ok.minCost });
    expect(ts.gs.catalogs.vigente().hash).toBe(h0);
    expect(ts.gs.catalogs.mine(ana.userId)).toHaveLength(0);
  });

  it("TC-135 [servidor] el coste mínimo de POST /units/validate es el que calcula el cliente con GET /catalog", async () => {
    const trace = traced("TC-135");
    const ana = await fakeLogin(ts.url, "ana135", trace);
    const res = ValidateUnitResponseSchema.parse(
      (
        await api(ts.url, "/units/validate", {
          method: "POST",
          cookie: ana.cookie,
          body: dataset("unit-bundle-hechicera.json"),
          trace,
        })
      ).body,
    );
    const { catalog } = CatalogResponseSchema.parse(
      (await api(ts.url, "/catalog", { trace })).body,
    );
    const client = validateUnitBundle(dataset("unit-bundle-hechicera.json"), catalog);
    if (!client.ok) throw new Error(JSON.stringify(client.errors));
    expect(res.minCost).toBe(client.minCost);
    expect(res.breakdown).toEqual(client.breakdown);
    expect(minUnitCost(client.resolved.unit, withBundle(catalog, client.resolved))).toBe(
      res.minCost,
    );
    evidence("TC-135", "servidor-vs-cliente.json", { servidor: res, cliente: client.breakdown });
  });
});

describe("DEC-036 instantánea de catálogo, partida y repetición por hash", () => {
  it("TC-303 Bruno juega con la unidad publicada de Ana; la instantánea se guarda y la repetición resuelve por hash", async () => {
    const trace = traced("TC-303");
    const anaS = await fakeLogin(ts.url, "ana303", trace);
    const pub = await publishValid(anaS.cookie, trace, "Ballestero 303");
    const vigente = ts.gs.catalogs.vigente();
    const ana = await new FakePlayer("ana303", ts.url, vigente.catalog).login();
    const bruno = await new FakePlayer("bruno303", ts.url, vigente.catalog).login();
    ana.autoplay = bruno.autoplay = true;
    onTestFinished(() => {
      evidence("TC-303", "ana.log", ana.trace.join("\n"));
      evidence("TC-303", "bruno.log", bruno.trace.join("\n"));
      evidence("TC-303", "server.log", ts.serverLog.join("\n"));
    });
    const armyB: Army = {
      units: [
        { unitId: pub.unitId, rank: 1 },
        { unitId: "unit.archer", rank: 1 },
      ],
    };
    await ana.create({ visibility: "privada", seed: 11 });
    await ana.waitPhase("LOBBY");
    expect(ana.prep?.catalogHash).toBe(vigente.hash);
    // Una publicación durante la preparación no cambia la instantánea de la sala.
    const publishedDuringPrep = (await publishValid(anaS.cookie, trace, "Otra 303")).catalogHash;
    expect(publishedDuringPrep).not.toBe(vigente.hash);
    expect(ts.gs.preps.get(ana.room.roomId)?.catalogHash).toBe(vigente.hash);
    await ana.room.leave();
    await sleep(50);

    await playThroughPrep(
      ana,
      bruno,
      ts.gs.content.map,
      { visibility: "privada", seed: 11 },
      {
        armyB,
      },
    );
    const snapHash = bruno.prep?.catalogHash ?? "";
    expect(snapHash).toBe(publishedDuringPrep); // nueva sala → nueva instantánea (vigente actual)
    const row = ts.gs.database.raw
      .prepare("SELECT hash FROM catalog_snapshots WHERE hash = ?")
      .get(snapHash);
    expect(row).toBeDefined();
    await Promise.all([
      ana.waitFor(() => ana.ended !== null, "fin (Ana)", 30_000),
      bruno.waitFor(() => bruno.ended !== null, "fin (Bruno)", 30_000),
    ]);
    await ts.gs.store.flush();
    const json = (await ts.gs.store.load(ana.matchId)) ?? "";
    const record = JSON.parse(json) as { catalogHash: string; armies: unknown };
    expect(record.catalogHash).toBe(snapHash);

    // Repetición por hash desde catalog_snapshots con un CatalogService «recién arrancado» (sin caché).
    const { CatalogService } = await import("../src/units/CatalogService");
    const fresh = new CatalogService(ts.gs.database.raw, {
      catalog: ts.gs.content.catalog,
      hash: ts.gs.content.catalogHash,
    });
    const replay = replayRecord(json, snapshotResolver(fresh, ts.gs.content));
    expect(replay.ok).toBe(true);
    // Camino de error: un hash que no está en catalog_snapshots no se reproduce.
    const unknown = replayRecord(
      json.replace(snapHash, `sha256:${"0".repeat(64)}`),
      snapshotResolver(fresh, ts.gs.content),
    );
    expect(unknown).toMatchObject({ ok: false, code: "CATALOGO_NO_DISPONIBLE" });
    evidence("TC-304", "repeticion.json", {
      matchId: ana.matchId,
      catalogHash: snapHash,
      ejercitos: record.armies,
      repeticion: replay.ok ? { ok: true, stateHash: replay.stateHash } : replay,
      hashDesconocido: unknown,
    });
    await ana.room.leave();
    await bruno.room.leave();
    await sleep(50);
  }, 60_000);

  it("TC-311 el bot de IA recibe la instantánea de catálogo con las unidades publicadas", async () => {
    const trace = traced("TC-311");
    const anaS = await fakeLogin(ts.url, "ana311", trace);
    const pub = await publishValid(anaS.cookie, trace, "Para la IA");
    botCatalogs = [];
    const ana = await new FakePlayer("ana311", ts.url, ts.gs.catalogs.vigente().catalog).login();
    onTestFinished(() => {
      evidence("TC-311", "ana.log", ana.trace.join("\n"));
    });
    await ana.create({ visibility: "publica", vsAi: true, seed: 3 });
    await ana.waitPhase("EJERCITOS");
    const prep = ts.gs.preps.get(ana.room.roomId);
    expect(botCatalogs).toHaveLength(1);
    expect(botCatalogs[0]).toBe(prep?.catalog);
    expect(botCatalogs[0]?.units[pub.unitId]).toBeDefined();
    evidence("TC-311", "catalogo-bot.json", {
      instantanea: prep?.catalogHash,
      unidadesDelBot: Object.keys(botCatalogs[0]?.units ?? {}),
    });
    await ana.room.leave();
    await sleep(50);
  });

  it("TC-310 un ejército con una unidad manipulada en la base de datos se rechaza (UNIDAD_MANIPULADA)", async () => {
    const trace = traced("TC-310");
    const anaS = await fakeLogin(ts.url, "ana310", trace);
    const pub = await publishValid(anaS.cookie, trace, "Manipulada 310");
    // Manipulación directa en SQLite: versión 2 con coste base 1 (el trigger impide UPDATE, no INSERT).
    const v1 = ts.gs.catalogs.latest(pub.unitId);
    if (!v1) throw new Error("falta la versión 1");
    const bad = { ...v1.bundle, unit: { ...v1.bundle.unit, version: 2, baseCost: 1 } };
    ts.gs.database.raw
      .prepare(
        "INSERT INTO unit_versions (unit_id, version, author_id, bundle_json, min_cost, created_at) VALUES (?, 2, ?, ?, 1, ?)",
      )
      .run(pub.unitId, v1.authorId, JSON.stringify(bad), new Date().toISOString());
    ts.gs.catalogs.refresh();
    const vig = ts.gs.catalogs.vigente().catalog;
    const ana = await new FakePlayer("ana310", ts.url, vig).login();
    const bruno = await new FakePlayer("bruno310", ts.url, vig).login();
    onTestFinished(() => {
      evidence("TC-310", "ana.log", ana.trace.join("\n"));
      evidence("TC-310", "bruno.log", bruno.trace.join("\n"));
    });
    await ana.create({ visibility: "privada" });
    await bruno.joinById(ana.room.roomId);
    await bruno.waitPhase("INVITADO");
    bruno.accept();
    await bruno.waitPhase("EJERCITOS");
    bruno.submitArmy({
      units: [
        { unitId: pub.unitId, rank: 1 },
        { unitId: "unit.archer", rank: 1 },
      ],
    });
    await bruno.waitFor(() => bruno.rejected.length > 0, "rechazo del ejército");
    expect(bruno.rejected[0]?.code).toBe("UNIDAD_MANIPULADA");
    expect(bruno.rejected[0]?.message).toMatch(/COSTE_INSUFICIENTE/);
    // Camino feliz: un ejército de originales sí se acepta en la misma sala.
    bruno.submitArmy({
      units: [
        { unitId: "unit.soldier", rank: 1 },
        { unitId: "unit.archer", rank: 1 },
      ],
    });
    await bruno.waitFor(() => bruno.prep?.me.army !== null, "ejército aceptado");
    evidence("TC-310", "rechazo.json", bruno.rejected);
    await ana.room.leave();
    await bruno.room.leave();
    await sleep(50);
  });
});

describe("DEC-041 historial de publicaciones", () => {
  it("TC-343 GET /units/history lista lo publicado (lo más reciente primero) con autor y descripciones, sin sesión", async () => {
    const trace = traced("TC-343");
    const eva = await fakeLogin(ts.url, "eva343", trace);
    const body = dataset("unit-bundle-valido.json") as {
      unit: { name: string };
      weapons: [{ description?: string }];
    };
    body.unit.name = "Ballestero Eva";
    body.weapons[0].description = "Dispara virotes pesados a media distancia.";
    const r1 = await api(ts.url, "/units", { method: "POST", cookie: eva.cookie, body, trace });
    expect(r1.status, JSON.stringify(r1.body)).toBe(201);
    const v1 = PublishUnitResponseSchema.parse(r1.body);
    const r2 = await api(ts.url, `/units/${v1.unitId}`, {
      method: "PUT",
      cookie: eva.cookie,
      body,
      trace,
    });
    expect(r2.status, JSON.stringify(r2.body)).toBe(201);

    // Sin cookie: el historial es público (DEC-016: autoría visible).
    const h = await api(ts.url, "/units/history?limit=5", { trace });
    expect(h.status).toBe(200);
    const history = PublicationHistoryResponseSchema.parse(h.body);
    const [h0] = history;
    expect(history.length).toBeLessThanOrEqual(5);
    expect(history[0]).toMatchObject({ unitId: v1.unitId, version: 2, authorAlias: eva.alias });
    expect(history[1]).toMatchObject({ unitId: v1.unitId, version: 1 });
    expect(h0?.items[0]).toEqual({
      kind: "unit",
      id: v1.unitId,
      name: "Ballestero Eva",
      description: "Tirador lento y contundente.",
    });
    expect(h0?.items[1]).toMatchObject({
      kind: "weapon",
      name: "Ballesta",
      description: "Dispara virotes pesados a media distancia.",
    });
    // La descripción del arma no entra en el catálogo resuelto: el hash de los originales no cambia.
    const weapon = ts.gs.catalogs.vigente().catalog.weapons[h0?.items[1]?.id ?? ""];
    expect(weapon).toBeDefined();
    expect(weapon && "description" in weapon).toBe(false);
    evidence("TC-343", "historial.json", history);
  });

  it("TC-344 el historial acota el límite y rechaza descripciones de arma no válidas (camino de error)", async () => {
    const trace = traced("TC-344");
    const big = await api(ts.url, "/units/history?limit=9999", { trace });
    expect(PublicationHistoryResponseSchema.parse(big.body).length).toBeLessThanOrEqual(50);
    const bad = await api(ts.url, "/units/history?limit=abc", { trace });
    expect(bad.status).toBe(200);
    expect(PublicationHistoryResponseSchema.parse(bad.body).length).toBeLessThanOrEqual(20);

    const leo = await fakeLogin(ts.url, "leo344", trace);
    const before = PublicationHistoryResponseSchema.parse(
      (await api(ts.url, "/units/history?limit=1", { trace })).body,
    );
    const body = dataset("unit-bundle-valido.json") as {
      unit: { name: string };
      weapons: [{ description?: string }];
    };
    body.unit.name = "Ballestero Leo";
    body.weapons[0].description = "x".repeat(501);
    const r = await api(ts.url, "/units", { method: "POST", cookie: leo.cookie, body, trace });
    expect(r.status).toBe(422);
    const err = UnitErrorResponseSchema.parse(r.body);
    expect(err.errors.some((e) => e.path.startsWith("weapons[0].description"))).toBe(true);
    const after = PublicationHistoryResponseSchema.parse(
      (await api(ts.url, "/units/history?limit=1", { trace })).body,
    );
    expect(after).toEqual(before);
    evidence("TC-344", "rechazo.json", err);
  });
});

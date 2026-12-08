// F3 carril C: lógica no visual del cliente (api, conexiones, servidor falso, ejército, despliegue,
// ficha, barra de coste y registro). TC-027 y la parte cliente de TC-148..TC-159, TC-168..171, TC-174/175.
import { describe, expect, it } from "vitest";
import { chooseIntent } from "@perfectday/ai";
import type { Army, PrepState } from "@perfectday/protocol";
import {
  actionCost,
  advance,
  applyAll,
  attackTargets,
  castCost,
  cellKey,
  initMatch,
  reachableCells,
  step,
  type DomainEvent,
  type MatchState,
  type StrikeEventData,
} from "@perfectday/rules-core";
import { previewArmy, unitCost } from "../src/game/armyPreview";
import { describeEvent, describeEvents } from "../src/game/combatLog";
import { costBar } from "../src/game/costBar";
import {
  autoPlacement,
  deploymentProblem,
  previewState,
  toggleCell,
  zoneCells,
} from "../src/game/deploy";
import { bundledMaps, mapById } from "../src/game/maps";
import { activeUnit } from "../src/game/selection";
import { loadContent } from "../src/game/setup";
import { unitSheet } from "../src/game/unitSheet";
import { ApiError, HttpAccountApi } from "../src/net/api";
import {
  ColyseusLobbyConnection,
  ColyseusPrepConnection,
  joinErrorOf,
} from "../src/net/ColyseusLobby";
import { FakeOnline, type FakePrepConnection } from "../src/net/fake/FakeOnline";
import type { LobbyUpdate, PrepConnection, PrepUpdate } from "../src/net/LobbyConnection";
import { JoinError } from "../src/net/LobbyConnection";
import type { RoomLike } from "../src/net/RemoteConnection";
import { evidence, virtualClock } from "./support";

const { catalog } = loadContent();
const maps = [...bundledMaps().values()];
const DEFAULT_RULES = {
  budget: 100,
  minUnits: 2,
  maxUnits: 8,
  heroRankFrom: 5,
  maxHeroes: 1,
  maxPerClass: 3,
};

// ── Utilidades ───────────────────────────────────────────────────────────────────────────────────

/** Sala Colyseus simulada: registra lo enviado y deja inyectar mensajes del servidor. */
function fakeRoom(roomId = "SALA1") {
  const handlers = new Map<string, Set<(p: unknown) => void>>();
  const sent: { type: string; payload: unknown }[] = [];
  let left = false;
  const room: RoomLike = {
    roomId,
    reconnectionToken: "tok",
    send: (type, payload) => sent.push({ type, payload }),
    onMessage: (type, cb) => {
      const set = handlers.get(type) ?? new Set();
      set.add(cb);
      handlers.set(type, set);
      return () => set.delete(cb);
    },
    onDrop: () => {},
    onReconnect: () => {},
    onLeave: () => {},
    leave: () => {
      left = true;
      return Promise.resolve(1000);
    },
  };
  return {
    room,
    sent,
    left: () => left,
    server: (type: string, payload: unknown) => {
      for (const h of handlers.get(type) ?? []) h(payload);
    },
  };
}

function fakeFetch(routes: Record<string, { status?: number; body?: unknown }>) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fetchImpl = (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const key = `${init?.method ?? "GET"} ${url}`;
    const r = routes[key];
    if (!r) return Promise.resolve(new Response(JSON.stringify({ error: "NO" }), { status: 404 }));
    return Promise.resolve(
      new Response(r.body === undefined ? null : JSON.stringify(r.body), {
        status: r.status ?? 200,
      }),
    );
  };
  return { fetchImpl, calls };
}

function fakeOnline(extra: Partial<ConstructorParameters<typeof FakeOnline>[0]> = {}) {
  const clock = virtualClock();
  const s = new FakeOnline({
    catalog,
    maps,
    rivalDelayMs: 100,
    phaseMs: 10_000,
    aiDelayMs: 10,
    scheduler: clock.scheduler,
    now: clock.now,
    ...extra,
  });
  return { s, clock };
}

async function loggedIn(extra: Partial<ConstructorParameters<typeof FakeOnline>[0]> = {}) {
  const f = fakeOnline(extra);
  await f.s.api.fakeLogin("Ana");
  const lobby = await f.s.openLobby();
  return { ...f, lobby };
}

function record(prep: PrepConnection) {
  const phases: PrepState["phase"][] = [];
  const updates: PrepUpdate[] = [];
  prep.subscribe((u) => {
    updates.push(u);
    if (u.kind === "prep" && phases.at(-1) !== u.state.phase) phases.push(u.state.phase);
  });
  return { phases, updates, rejections: () => updates.filter((u) => u.kind === "rejected") };
}

const ARMY_98: Army = {
  units: [
    { unitId: "unit.archer", rank: 4 }, // capitán: round(18 × 1,8) = 32
    { unitId: "unit.mage", rank: 2 }, // round(20 × 1,2) = 24
    { unitId: "unit.archer", rank: 2 }, // round(18 × 1,2) = 22
    { unitId: "unit.mage", rank: 1 }, // 20
  ],
};

/** Lleva una sala falsa (anfitrión Ana) hasta la fase pedida. */
function advanceTo(
  prep: PrepConnection,
  clock: ReturnType<typeof virtualClock>,
  until: PrepState["phase"],
  army: Army = ARMY_98,
) {
  const order: PrepState["phase"][] = ["INVITADO", "EJERCITOS", "MAPA", "DESPLIEGUE", "LISTOS"];
  for (let i = 0; i < 20 && prep.getState()?.phase !== until; i++) {
    clock.advance(200);
    const s = prep.getState();
    if (!s || s.phase === until) break;
    if (s.phase === "INVITADO" && !s.me.accepted) prep.send("accept", {});
    if (s.phase === "EJERCITOS" && !s.me.army) prep.send("submitArmy", { army });
    if (s.phase === "MAPA" && s.me.isHost) prep.send("chooseMap", { mapId: "map.vado_12x9" });
    if (s.phase === "DESPLIEGUE" && !s.me.deployed) prep.send("autoDeploy", {});
    if (s.phase === "LISTOS" && !s.me.ready) prep.send("ready", {});
    if (!order.includes(s.phase) && s.phase !== "LOBBY" && s.phase !== "ACEPTADO") break;
  }
}

// ── TC-027: api y conexiones ─────────────────────────────────────────────────────────────────────

describe("TC-027 cliente F3: API de cuentas y conexiones de sala", () => {
  it("TC-027 HttpAccountApi valida las respuestas con los esquemas del contrato", async () => {
    const me = { id: "u1", alias: "Ana", provider: "fake" };
    const { fetchImpl, calls } = fakeFetch({
      "GET /api/auth/providers": { body: { providers: ["google", "discord", "fake"] } },
      "POST /api/auth/fake/login": { status: 204 },
      "GET /api/me": { body: me },
      "PUT /api/me/alias": { status: 400, body: { code: "ALIAS_OCUPADO", message: "ocupado" } },
      "GET /api/me/game-token": {
        body: { token: "0123456789abcdef0123", expiresAt: "2026-11-16T10:00:00Z" },
      },
    });
    const visited: string[] = [];
    const api = new HttpAccountApi("/api", fetchImpl, (u) => visited.push(u));
    expect(await api.providers()).toEqual(["google", "discord", "fake"]);
    expect(await api.fakeLogin("  Ana ")).toEqual(me);
    expect(calls.find((c) => c.url === "/api/auth/fake/login")?.init?.body).toBe(
      JSON.stringify({ name: "Ana" }),
    );
    await expect(api.setAlias("Bruno")).rejects.toMatchObject({ code: "ALIAS_OCUPADO" });
    // Alias inválido: ni se envía.
    const before = calls.length;
    await expect(api.setAlias("x")).rejects.toMatchObject({ code: "ALIAS_INVALIDO" });
    expect(calls.length).toBe(before);
    expect((await api.gameToken()).token).toHaveLength(20);
    expect(await api.beginOAuth("discord")).toBeNull();
    expect(visited).toEqual(["/api/auth/discord/start"]);
  });

  it("TC-027 sin sesión /me devuelve null; una respuesta fuera de contrato es un error", async () => {
    const api401 = new HttpAccountApi(
      "/api",
      fakeFetch({ "GET /api/me": { status: 401 } }).fetchImpl,
    );
    expect(await api401.me()).toBeNull();
    const bad = new HttpAccountApi(
      "/api",
      fakeFetch({
        "GET /api/me": { body: { id: "u1", alias: "Ana", provider: "fake", admin: true } },
        "GET /api/me/game-token": { body: { token: "corto", expiresAt: "x" } },
      }).fetchImpl,
    );
    await expect(bad.me()).rejects.toMatchObject({ code: "FUERA_DE_PROTOCOLO" });
    await expect(bad.gameToken()).rejects.toBeInstanceOf(ApiError);
    const f2 = new HttpAccountApi("/api", fakeFetch({}).fetchImpl);
    await expect(f2.providers()).rejects.toMatchObject({ status: 404 });
  });

  it("TC-027 ColyseusPrepConnection: sobres DEC-004 con seq creciente, PrepState validado y rechazos atribuidos", () => {
    const r = fakeRoom("SALA1");
    const prep = new ColyseusPrepConnection(catalog, r.room);
    const rec = record(prep);
    expect(prep.code).toBe("SALA1");
    expect(prep.send("accept", {})).toBe(1);
    expect(prep.send("chooseMap", { mapId: "map.vado_12x9" })).toBe(2);
    expect(r.sent).toEqual([
      { type: "accept", payload: { v: 1, matchId: "SALA1", seq: 1, type: "accept", payload: {} } },
      {
        type: "chooseMap",
        payload: {
          v: 1,
          matchId: "SALA1",
          seq: 2,
          type: "chooseMap",
          payload: { mapId: "map.vado_12x9" },
        },
      },
    ]);
    // Fuera de esquema: no se envía y se avisa como ESQUEMA.
    expect(prep.send("chat", { text: "x".repeat(201) })).toBeNull();
    expect(r.sent).toHaveLength(2);
    // PrepState: uno válido entra, uno fuera de esquema se ignora.
    const st: PrepState = {
      phase: "INVITADO",
      deadline: null,
      visibility: "privada",
      code: "SALA1",
      rules: DEFAULT_RULES,
      mapId: null,
      availableMaps: [{ id: "map.vado_12x9", name: "Vado" }],
      me: {
        side: "A",
        alias: "Ana",
        isHost: true,
        accepted: false,
        army: null,
        armyCost: null,
        deployed: false,
        ready: false,
      },
      rival: null,
      cancelled: null,
    };
    r.server("prep", st);
    r.server("prep", { ...st, phase: "INVENTADA" });
    expect(prep.getState()).toEqual(st);
    // Rechazo de un mensaje nuestro: se atribuye por seq; uno ajeno no se notifica aquí.
    r.server("rejected", { seq: 2, code: "SOLO_ANFITRION", message: "solo el anfitrión" });
    r.server("rejected", { seq: 99, code: "NO_ES_TU_TURNO", message: "x" });
    r.server("chat", {
      channel: "partida",
      from: "Bruno",
      text: "hola",
      at: "2026-11-16T10:00:00Z",
    });
    expect(rec.rejections()).toEqual([
      expect.objectContaining({
        rejection: expect.objectContaining({ code: "ESQUEMA", type: "chat" }),
      }),
      expect.objectContaining({
        rejection: {
          code: "SOLO_ANFITRION",
          message: "solo el anfitrión",
          seq: 2,
          type: "chooseMap",
        },
      }),
    ]);
    expect(prep.getChat().map((m) => m.text)).toEqual(["hola"]);
    expect(prep.getGame()).toBeNull();
    prep.leave();
    expect(r.left()).toBe(true);
  });

  it("TC-027 al llegar EN_PARTIDA la misma sala sirve la partida (RemoteConnection reutilizada) y el seq sigue creciendo", async () => {
    const r = fakeRoom("SALA2");
    const prep = new ColyseusPrepConnection(catalog, r.room);
    const rec = record(prep);
    prep.send("accept", {});
    prep.send("ready", {});
    // Llega el welcome de F2 durante la preparación: la conexión de partida pide resync y sigue el seq.
    r.server("welcome", {
      side: "A",
      playerName: "Ana",
      protocol: 1,
      matchId: "SALA2",
      lastSeq: -1,
    });
    expect(r.sent.at(-1)).toMatchObject({ type: "resync", payload: { seq: 3, matchId: "SALA2" } });
    // Empieza la partida: eventos iniciales (como los difunde la sala).
    const map = mapById("map.vado_12x9");
    if (!map) throw new Error("falta el mapa");
    const init = initMatch(
      catalog,
      map,
      [
        { side: "A", units: [{ unitId: "unit.soldier", rank: 1, pos: [0, 4] }] },
        { side: "B", units: [{ unitId: "unit.soldier", rank: 1, pos: [11, 4] }] },
      ],
      3,
    );
    r.server("events", {
      fromSeq: 0,
      events: [...init.events, ...advance(init.state, catalog)],
    });
    await Promise.resolve();
    expect(rec.updates.some((u) => u.kind === "game")).toBe(true);
    const game = prep.getGame();
    expect(game).not.toBeNull();
    expect(Object.keys(game?.getState().units ?? {})).toEqual(["A1", "B1"]);
    void game?.send({ type: "Wait", unitId: "A1" });
    expect(r.sent.at(-1)).toMatchObject({ type: "intent", payload: { seq: 4, type: "intent" } });
  });

  it("TC-027 ColyseusLobbyConnection valida LobbyState, envía el chat en sobre y traduce errores de entrada", async () => {
    const r = fakeRoom("LOBBY");
    const opened: string[] = [];
    const lobby = new ColyseusLobbyConnection(r.room, (how) => {
      opened.push(how.kind === "create" ? `crear:${how.config.visibility}` : `unirse:${how.code}`);
      return Promise.reject(new JoinError("CODIGO_INVALIDO", "no existe"));
    });
    const updates: LobbyUpdate[] = [];
    lobby.subscribe((u) => updates.push(u));
    const ls = {
      rooms: [{ roomId: "R1", host: "Carla", players: 1, phase: "LOBBY", budget: 100 }],
      online: [{ alias: "Carla", inMatch: false }],
    };
    r.server("lobby", ls);
    r.server("lobby", { rooms: "no" });
    expect(lobby.getState()).toEqual(ls);
    lobby.sendChat("hola a todos");
    lobby.sendChat("   ");
    expect(r.sent).toEqual([
      {
        type: "chat",
        payload: {
          v: 1,
          matchId: "LOBBY",
          seq: 1,
          type: "chat",
          payload: { text: "hola a todos" },
        },
      },
    ]);
    r.server("rejected", { seq: 1, code: "CHAT_DEMASIADO_RAPIDO", message: "despacio" });
    expect(
      updates
        .filter((u) => u.kind === "rejected")
        .map((u) => u.kind === "rejected" && u.rejection.code),
    ).toEqual(["ESQUEMA", "CHAT_DEMASIADO_RAPIDO"]);
    await expect(lobby.joinMatch(" ZZZZ ")).rejects.toMatchObject({ code: "CODIGO_INVALIDO" });
    await expect(lobby.createMatch({ visibility: "privada", vsAi: false })).rejects.toBeInstanceOf(
      JoinError,
    );
    expect(opened).toEqual(["unirse:ZZZZ", "crear:privada"]);
    expect(joinErrorOf(new Error("YA_EN_PARTIDA: estás en otra partida")).code).toBe(
      "YA_EN_PARTIDA",
    );
    expect(joinErrorOf(new Error('room "ZZZZ" not found')).code).toBe("CODIGO_INVALIDO");
    expect(joinErrorOf(new Error("room is locked")).code).toBe("SALA_LLENA");
  });
});

// ── Cuentas y lobby con el servidor falso ───────────────────────────────────────────────────────

describe("TC-148..TC-151 cuentas y lobby (servidor falso)", () => {
  it("TC-148 inicio de sesión con el proveedor falso y alias; sin sesión no hay lobby", async () => {
    const { s } = fakeOnline();
    await expect(s.openLobby()).rejects.toMatchObject({ code: "NO_AUTENTICADO" });
    expect(await s.api.me()).toBeNull();
    await expect(s.api.fakeLogin("A")).rejects.toBeInstanceOf(ApiError);
    const me = await s.api.fakeLogin("Ana");
    expect(me).toMatchObject({ alias: "Ana", provider: "fake" });
    await expect(s.api.setAlias("Carla")).rejects.toMatchObject({ code: "ALIAS_OCUPADO" });
    expect(await s.api.setAlias("Ana la Roja")).toMatchObject({ alias: "Ana la Roja" });
    expect(await s.openLobby()).toBeDefined();
    await s.api.logout();
    expect(await s.api.me()).toBeNull();
  });

  it("TC-150 una sala privada no aparece en la lista pública; una pública aparece y desaparece al llegar el rival", async () => {
    const { s, clock, lobby } = await loggedIn({ rival: "bruno" });
    const pub = await lobby.createMatch({ visibility: "publica", vsAi: false });
    expect(lobby.getState()?.rooms.map((r) => r.host)).toContain("Ana");
    clock.advance(150);
    expect(pub.getState()?.rival?.alias).toBe("Bruno");
    expect(lobby.getState()?.rooms.map((r) => r.host)).not.toContain("Ana");
    pub.leave();
    const priv = await lobby.createMatch({ visibility: "privada", vsAi: false, budget: 150 });
    expect(priv.getState()?.code).toMatch(/^FALSA-/);
    expect(priv.getState()?.rules.budget).toBe(150);
    expect(lobby.getState()?.rooms.map((r) => r.host)).not.toContain("Ana");
    priv.leave();
    // Unirse desde la lista: Ana entra en la sala de Carla como bando B.
    const joined = await lobby.joinMatch("SALA-CARLA");
    clock.advance(10);
    expect(joined.getState()?.me).toMatchObject({ side: "B", isHost: false });
    expect(joined.getState()?.rival?.alias).toBe("Carla");
    expect(s.lobbyState().rooms.map((r) => r.roomId)).not.toContain("SALA-CARLA");
  });

  it("TC-151 unirse con código inválido o estando en otra partida se rechaza con código claro", async () => {
    const { lobby } = await loggedIn();
    await expect(lobby.joinMatch("ZZZZ")).rejects.toMatchObject({ code: "CODIGO_INVALIDO" });
    const first = await lobby.createMatch({ visibility: "privada", vsAi: false });
    await expect(lobby.joinMatch("SALA-DANI")).rejects.toMatchObject({ code: "YA_EN_PARTIDA" });
    first.leave();
    const other = await loggedIn({ alreadyInMatch: true });
    await expect(
      other.lobby.createMatch({ visibility: "publica", vsAi: true }),
    ).rejects.toMatchObject({
      code: "YA_EN_PARTIDA",
    });
  });
});

// ── Preparación con el servidor falso ───────────────────────────────────────────────────────────

describe("TC-152..TC-157 preparación (servidor falso y lógica de cliente)", () => {
  it("TC-152 la preparación recorre todas las fases hasta EN_PARTIDA y la partida termina (TERMINADA)", async () => {
    const { clock, lobby } = await loggedIn();
    const prep = await lobby.createMatch({ visibility: "privada", vsAi: false });
    const rec = record(prep);
    advanceTo(prep, clock, "LISTOS");
    prep.send("ready", {});
    clock.advance(200);
    expect(rec.phases).toEqual([
      "LOBBY",
      "INVITADO",
      "ACEPTADO",
      "EJERCITOS",
      "MAPA",
      "DESPLIEGUE",
      "LISTOS",
      "EN_PARTIDA",
    ]);
    const game = prep.getGame();
    expect(game).not.toBeNull();
    if (!game) return;
    expect(game.controlledSides).toEqual(["A"]);
    expect(game.getState().map.id).toBe("map.vado_12x9");
    // Ejército propio (4) + rival simulado (5) en el mapa elegido, dentro de sus zonas.
    const units = Object.values(game.getState().units);
    expect(units.filter((u) => u.side === "A")).toHaveLength(4);
    const zoneB = new Set(game.getState().map.deployZones.B.map(cellKey));
    expect(units.filter((u) => u.side === "B").every((u) => zoneB.has(cellKey(u.pos)))).toBe(true);
    // Se juega hasta el final: la IA del rival con el reloj virtual, Ana con chooseIntent.
    for (let i = 0; i < 3000 && game.getState().status === "playing"; i++) {
      const st = game.getState();
      const u = activeUnit(st);
      if (u?.side === "A") await game.send(chooseIntent(st, catalog));
      else clock.advance(20);
    }
    expect(game.getState().status).toBe("ended");
    expect(prep.getState()?.phase).toBe("TERMINADA");
    evidence("TC-152", "fases-servidor-falso.json", { fases: [...rec.phases, "TERMINADA"] });
  });

  it("TC-153 rechazo, cancelación y tiempo límite devuelven al lobby; un mensaje fuera de fase se rechaza", async () => {
    const casos: Record<string, unknown> = {};
    // Rechazo en INVITADO.
    {
      const { clock, lobby } = await loggedIn();
      const prep = await lobby.createMatch({ visibility: "privada", vsAi: false });
      clock.advance(150);
      prep.send("submitArmy", { army: ARMY_98 });
      prep.send("decline", {});
      const s = prep.getState();
      expect(s?.phase).toBe("LOBBY");
      expect(s?.cancelled).toMatchObject({ by: "A" });
      expect(record(prep).phases).toEqual([]);
      casos.rechazo = s?.cancelled;
    }
    // Cancelación en EJERCITOS.
    {
      const { clock, lobby } = await loggedIn();
      const prep = await lobby.createMatch({ visibility: "publica", vsAi: false });
      const rec = record(prep);
      advanceTo(prep, clock, "EJERCITOS");
      prep.send("ready", {}); // fuera de fase
      prep.send("cancel", {});
      expect(prep.getState()?.cancelled).toMatchObject({ by: "A" });
      expect(rec.rejections()[0]).toMatchObject({
        rejection: { code: "FASE_INCORRECTA", type: "ready" },
      });
      casos.cancelacion = prep.getState()?.cancelled;
    }
    // Tiempo límite agotado en DESPLIEGUE.
    {
      const { clock, lobby } = await loggedIn({ phaseMs: 2000 });
      const prep = await lobby.createMatch({ visibility: "privada", vsAi: true });
      advanceTo(prep, clock, "DESPLIEGUE");
      expect(Date.parse(prep.getState()?.deadline ?? "")).toBeGreaterThan(clock.now());
      clock.advance(2500);
      expect(prep.getState()).toMatchObject({ phase: "LOBBY", cancelled: { by: "tiempo" } });
      casos.tiempo = prep.getState()?.cancelled;
    }
    // El rival rechaza.
    {
      const { clock, lobby } = await loggedIn({ rival: "rechaza" });
      const prep = await lobby.createMatch({ visibility: "privada", vsAi: false });
      clock.advance(500);
      expect(prep.getState()?.cancelled).toMatchObject({ by: "B" });
      casos.rivalRechaza = prep.getState()?.cancelled;
    }
    evidence("TC-153", "cancelaciones-servidor-falso.json", casos);
  });

  it("TC-154 el coste previsualizado es baseCost × multiplicador de rango: 4 unidades con un capitán = 98", () => {
    expect(unitCost(catalog, "unit.archer", 4)).toBe(32);
    expect(unitCost(catalog, "unit.mage", 2)).toBe(24);
    expect(unitCost(catalog, "unit.soldier", 7)).toBeNull();
    const p = previewArmy(ARMY_98, DEFAULT_RULES, catalog);
    expect(p).toMatchObject({ cost: 98, unitCosts: [32, 24, 22, 20], heroes: 0, valid: true });
    // Todas las unidades y rangos: coste = round(base × mult) (mismo cálculo que hará el módulo compartido).
    const tabla = Object.values(catalog.units).map((u) => ({
      unidad: u.id,
      base: u.baseCost,
      costes: catalog.ranks.map((r) => unitCost(catalog, u.id, r.rank)),
    }));
    for (const fila of tabla)
      expect(fila.costes).toEqual(catalog.ranks.map((r) => Math.round(fila.base * r.costMult)));
    evidence("TC-154", "costes-por-rango.json", { ejercito98: p, tabla });
  });

  it("TC-155 armyPreview detecta presupuesto, héroes, clase, mínimo/máximo y unidad desconocida; el servidor falso rechaza", async () => {
    const codes = (army: Army, rules = DEFAULT_RULES) =>
      previewArmy(army, rules, catalog).errors.map((e) => e.code);
    expect(
      codes({ units: [...ARMY_98.units, { unitId: "unit.soldier", rank: 1 }] }), // 108
    ).toEqual(["PRESUPUESTO_SUPERADO"]);
    expect(
      codes(
        {
          units: [
            { unitId: "unit.soldier", rank: 5 },
            { unitId: "unit.healer", rank: 5 },
            { unitId: "unit.lancer", rank: 6 },
          ],
        },
        { ...DEFAULT_RULES, budget: 1000 },
      ),
    ).toEqual(["DEMASIADOS_HEROES"]);
    expect(
      codes({ units: Array.from({ length: 4 }, () => ({ unitId: "unit.soldier", rank: 1 })) }),
    ).toEqual(["DEMASIADAS_DE_UNA_CLASE"]);
    expect(codes({ units: [{ unitId: "unit.soldier", rank: 1 }] })).toEqual(["POCAS_UNIDADES"]);
    expect(
      codes(
        {
          units: Array.from({ length: 9 }, (_, i) => ({
            unitId: Object.keys(catalog.units)[i % 8] ?? "",
            rank: 1,
          })),
        },
        { ...DEFAULT_RULES, budget: 1000 },
      ),
    ).toEqual(["DEMASIADAS_UNIDADES"]);
    expect(
      codes({
        units: [
          { unitId: "unit.dragon", rank: 1 },
          { unitId: "unit.mage", rank: 1 },
        ],
      }),
    ).toEqual(["UNIDAD_DESCONOCIDA"]);
    // El servidor (falso) decide: el ejército inválido se rechaza y la fase sigue en EJERCITOS.
    const { clock, lobby } = await loggedIn();
    const prep = await lobby.createMatch({ visibility: "privada", vsAi: true });
    const rec = record(prep);
    advanceTo(prep, clock, "EJERCITOS");
    prep.send("submitArmy", {
      army: { units: [...ARMY_98.units, { unitId: "unit.goliath", rank: 1 }] },
    });
    expect(rec.rejections()[0]).toMatchObject({
      rejection: { code: "PRESUPUESTO_SUPERADO", type: "submitArmy" },
    });
    expect(prep.getState()).toMatchObject({ phase: "EJERCITOS", me: { army: null } });
    prep.send("submitArmy", { army: ARMY_98 });
    expect(prep.getState()?.me).toMatchObject({ armyCost: 98 });
  });

  it("TC-156 despliegue en el cliente: solo la zona propia, clic coloca y retira, automático dentro de la zona", () => {
    const map = mapById("map.colinas_14x10");
    if (!map) throw new Error("falta el mapa");
    const zoneA = zoneCells(map, catalog, "A");
    expect(zoneA).toHaveLength(30);
    let p: readonly ([number, number] | readonly [number, number] | null)[] = [null, null];
    p = toggleCell(map, catalog, "A", p, [13, 0]); // zona rival: no coloca
    expect(p).toEqual([null, null]);
    p = toggleCell(map, catalog, "A", p, [0, 0]);
    p = toggleCell(map, catalog, "A", p, [2, 5]);
    expect(p).toEqual([
      [0, 0],
      [2, 5],
    ]);
    expect(deploymentProblem(map, catalog, "A", p)).toBeNull();
    p = toggleCell(map, catalog, "A", p, [0, 0]); // retirar
    expect(p).toEqual([null, [2, 5]]);
    expect(deploymentProblem(map, catalog, "A", p)).toMatch(/falta colocar la unidad 1/);
    expect(
      deploymentProblem(map, catalog, "A", [
        [3, 0],
        [2, 5],
      ]),
    ).toMatch(/fuera de tu zona/);
    expect(
      deploymentProblem(map, catalog, "A", [
        [2, 5],
        [2, 5],
      ]),
    ).toMatch(/ocupada/);
    for (const side of ["A", "B"] as const) {
      const auto = autoPlacement(map, catalog, side, 8);
      expect(new Set(auto.map(cellKey)).size).toBe(8);
      expect(deploymentProblem(map, catalog, side, auto)).toBeNull();
    }
    // El tablero de despliegue solo dibuja las unidades propias colocadas (el rival no se ve).
    const st = previewState(map, catalog, "A", ARMY_98, [[0, 0], null, [1, 1], null]);
    expect(st.unitOrder).toEqual(["A1", "A3"]);
    expect(st.map.id).toBe("map.colinas_14x10");
  });

  it("TC-157 el servidor falso rechaza un despliegue fuera de zona, repetido o incompleto con la casilla culpable", async () => {
    const { clock, lobby } = await loggedIn();
    const prep = (await lobby.createMatch({
      visibility: "privada",
      vsAi: true,
    })) as FakePrepConnection;
    const rec = record(prep);
    advanceTo(prep, clock, "DESPLIEGUE");
    const bad: [number, number][][] = [
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [11, 4],
      ],
      [
        [0, 0],
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      [[0, 0]],
    ];
    for (const positions of bad) prep.send("submitDeployment", { positions });
    expect(rec.rejections().map((u) => u.kind === "rejected" && u.rejection.message)).toEqual([
      "(11,4) está fuera de tu zona",
      "(0,0) está ocupada",
      "hacen falta 4 posiciones y llegaron 1",
    ]);
    expect(prep.getState()?.me.deployed).toBe(false);
    prep.send("submitDeployment", {
      positions: [
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
      ],
    });
    expect(prep.getState()?.me.deployed).toBe(true);
    expect(prep.positions()).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
    ]);
  });
});

// ── Chat ────────────────────────────────────────────────────────────────────────────────────────

describe("TC-158/TC-159 chat (servidor falso)", () => {
  it("TC-158 un mensaje de partida llega a la sala y no al lobby; uno del lobby no llega a la sala", async () => {
    const { s, clock, lobby } = await loggedIn();
    const lobbyMsgs: string[] = [];
    lobby.subscribe((u) => u.kind === "chat" && lobbyMsgs.push(u.message.text));
    const prep = await lobby.createMatch({ visibility: "privada", vsAi: false });
    clock.advance(150);
    prep.send("chat", { text: "buena jugada" });
    lobby.sendChat("¿alguien para jugar?");
    expect(prep.getChat().map((m) => [m.channel, m.from, m.text])).toEqual([
      ["partida", "Bruno", "¡Hola! Suerte en la batalla."],
      ["partida", "Ana", "buena jugada"],
    ]);
    expect(lobbyMsgs).toEqual(["¿alguien para jugar?"]);
    expect(s.lobbyChat.every((m) => m.channel === "lobby")).toBe(true);
  });

  it("TC-159 un mensaje demasiado largo o una ráfaga se rechazan al emisor sin afectar a la sala", async () => {
    const { clock, lobby } = await loggedIn({ chatBurst: 5, chatWindowMs: 10_000 });
    const prep = await lobby.createMatch({ visibility: "privada", vsAi: true });
    const rec = record(prep);
    prep.send("chat", { text: "x".repeat(201) });
    for (let i = 0; i < 6; i++) prep.send("chat", { text: `mensaje ${i}` });
    expect(rec.rejections().map((u) => u.kind === "rejected" && u.rejection.code)).toEqual([
      "ESQUEMA",
      "CHAT_DEMASIADO_RAPIDO",
    ]);
    expect(prep.getChat()).toHaveLength(5);
    // La sala sigue funcionando y, pasada la ventana, se puede volver a escribir.
    advanceTo(prep, clock, "EJERCITOS");
    expect(prep.getState()?.phase).toBe("EJERCITOS");
    clock.advance(10_000);
    prep.send("chat", { text: "otra vez" });
    expect(prep.getChat().at(-1)?.text).toBe("otra vez");
  });
});

// ── Partida: barra de coste, ficha y registro ───────────────────────────────────────────────────

/** Duelo en el mapa original: un arquero A y un soldado B a distancia de tiro. */
function duel(): MatchState {
  const map = mapById("map.original_10x10");
  if (!map) throw new Error("falta el mapa");
  const init = initMatch(
    catalog,
    map,
    [
      {
        side: "A",
        units: [
          { unitId: "unit.archer", rank: 1, pos: [2, 3] },
          { unitId: "unit.soldier", rank: 1, pos: [2, 4] },
        ],
      },
      {
        side: "B",
        units: [
          { unitId: "unit.soldier", rank: 1, pos: [5, 3] },
          { unitId: "unit.lancer", rank: 1, pos: [7, 7] },
        ],
      },
    ],
    5,
  );
  let state = applyAll(init.state, advance(init.state, catalog));
  // Avanza hasta que A1 (arquero) esté activo con el soldado B al alcance.
  for (let i = 0; i < 40; i++) {
    const u = activeUnit(state);
    if (u?.id === "A1" && attackTargets(state, catalog, "A1", "weapon.bow").length > 0)
      return state;
    const r = step(state, { type: "Wait", unitId: u?.id ?? "" }, catalog);
    if (!r.ok) {
      const adv = step(state, { type: "EndActivation", unitId: u?.id ?? "" }, catalog);
      if (!adv.ok) throw new Error(adv.reason);
      state = adv.state;
    } else state = r.state;
  }
  throw new Error("el arquero nunca tuvo objetivo");
}

describe("TC-168/TC-169 barra de coste en UT", () => {
  it("TC-168 la previsualización coincide con el coste que aplica el núcleo al confirmar", () => {
    let s = duel();
    const bar0 = costBar(s, catalog, { kind: "mover" });
    expect(bar0).toMatchObject({ unitId: "A1", spent: 0, endsActivation: false });
    // Mover: el turnTime tras mover = gastado + previsto.
    // Casilla alcanzable desde la que el arco llega a un enemigo.
    const moves = reachableCells(s, catalog, "A1").map((to) =>
      step(s, { type: "Move", unitId: "A1", to }, catalog),
    );
    const moved = moves.find(
      (m) => m.ok && attackTargets(m.state, catalog, "A1", "weapon.bow").length > 0,
    );
    if (!moved?.ok) throw new Error("ninguna casilla con tiro");
    s = moved.state;
    expect(s.active?.turnTime).toBe((bar0?.spent ?? 0) + (bar0?.preview ?? NaN));
    // Atacar tras mover: ActivationEnded.turnTime = gastado + previsto.
    const weapon = "weapon.bow";
    const target = attackTargets(s, catalog, "A1", weapon)[0];
    if (!target) throw new Error("sin objetivo tras mover");
    const bar = costBar(s, catalog, { kind: "arma", actionId: weapon });
    expect(bar?.spent).toBe(bar0?.preview);
    expect(bar?.preview).toBeGreaterThan(0);
    expect(bar?.endsActivation).toBe(true);
    const r = step(s, { type: "Attack", unitId: "A1", actionId: weapon, target }, catalog);
    if (!r.ok) throw new Error(r.reason);
    const ended = r.events.find((e) => e.type === "ActivationEnded");
    expect(ended).toMatchObject({
      unitId: "A1",
      turnTime: (bar?.spent ?? 0) + (bar?.preview ?? 0),
    });
    expect(bar?.max).toBeGreaterThanOrEqual((bar?.spent ?? 0) + (bar?.preview ?? 0));
    evidence("TC-168", "barra-coste.json", {
      antesDeMover: bar0,
      trasMover: bar,
      activacionTerminada: ended,
    });
  });

  it("TC-169 sin acción solo se muestra lo gastado; una acción imposible no se previsualiza", () => {
    const s = duel();
    expect(costBar(s, catalog, null)).toMatchObject({ spent: 0, preview: null, label: null });
    // El cuchillo (alcance 1) no llega al soldado B a 3 casillas: ataque imposible.
    expect(attackTargets(s, catalog, "A1", "weapon.knife")).toEqual([]);
    expect(costBar(s, catalog, { kind: "arma", actionId: "weapon.knife" })?.preview).toBeNull();
    expect(costBar({ ...s, active: null }, catalog, { kind: "mover" })).toBeNull();
  });
});

describe("TC-168 barra de coste con castUt por hechizo (F4 integración, ESP-006 T4.4)", () => {
  /** Mago (A1) activo frente a un soldado a tiro de «Proyectil mágico» (y un lancero lejos: sin victoria). */
  function mageDuel(cat: typeof catalog): MatchState {
    const map = mapById("map.original_10x10");
    if (!map) throw new Error("falta el mapa");
    const init = initMatch(
      cat,
      map,
      [
        { side: "A", units: [{ unitId: "unit.mage", rank: 1, pos: [2, 3] }] },
        {
          side: "B",
          units: [
            { unitId: "unit.soldier", rank: 1, pos: [4, 3] },
            { unitId: "unit.lancer", rank: 1, pos: [7, 7] },
          ],
        },
      ],
      5,
    );
    let state = applyAll(init.state, advance(init.state, cat));
    for (let i = 0; i < 40; i++) {
      const u = activeUnit(state);
      if (u?.id === "A1") return state;
      const r = step(state, { type: "Wait", unitId: u?.id ?? "" }, cat);
      if (!r.ok) throw new Error(r.reason);
      state = r.state;
    }
    throw new Error("el mago nunca se activó");
  }

  it("TC-168 la previsualización de un hechizo usa castCost (castUt del hechizo) y coincide con el núcleo", () => {
    const spellId = "spell.magic_missile";
    const base = catalog.spells[spellId];
    if (!base) throw new Error("falta el proyectil mágico");
    // Variante con castUt propio (25 UT), muy distinto del global rules.costs.cast.
    const slow = { ...catalog, spells: { ...catalog.spells, [spellId]: { ...base, castUt: 25 } } };
    const resultados: Record<string, unknown> = {};
    for (const [nombre, cat] of [
      ["global", catalog],
      ["castUt25", slow],
    ] as const) {
      const s = mageDuel(cat);
      const u = activeUnit(s);
      if (!u) throw new Error("sin unidad activa");
      const spell = cat.spells[spellId];
      if (!spell) throw new Error("sin hechizo");
      const bar = costBar(s, cat, { kind: "hechizo", spellId });
      expect(bar?.preview).toBe(castCost(s, cat, u, spell));
      const r = step(s, { type: "Cast", unitId: "A1", spellId, target: [4, 3] }, cat);
      if (!r.ok) throw new Error(r.reason);
      const ended = r.events.find((e) => e.type === "ActivationEnded");
      expect(ended).toMatchObject({ unitId: "A1", turnTime: bar?.preview });
      expect(bar?.max).toBeGreaterThanOrEqual(bar?.preview ?? Infinity);
      resultados[nombre] = { barra: bar, globalCast: actionCost(s, cat, u, "cast"), ended };
    }
    const g = resultados.global as { barra: { preview: number }; globalCast: number };
    const lento = resultados.castUt25 as { barra: { preview: number }; globalCast: number };
    // Sin castUt, el coste es el global; con castUt 25, la barra lo refleja (antes usaba el global).
    expect(g.barra.preview).toBe(g.globalCast);
    expect(lento.barra.preview).toBeGreaterThan(lento.globalCast);
    evidence("TC-168", "barra-coste-castUt.json", resultados);
  });
});

describe("TC-170/TC-171 ficha de unidad", () => {
  it("TC-170 la ficha muestra ATQ efectivo con apoyo, base, veneno con duración y daño entero 121", () => {
    const s0 = duel();
    // A2 (soldado) da +2 ATQ («Tormenta de espadas») a A1 adyacente; A1 envenenado con 20 UT y 121 de daño.
    const a1 = s0.units.A1;
    if (!a1) throw new Error("sin A1");
    const s: MatchState = {
      ...s0,
      units: {
        ...s0.units,
        A1: {
          ...a1,
          damage: 121,
          states: [
            {
              instanceId: "st-1",
              stateId: "state.poisoned",
              appliedAt: s0.time,
              endsAt: s0.time + 20,
              modifiers: [],
            },
            {
              instanceId: "st-2",
              stateId: "state.paralyzed",
              appliedAt: s0.time,
              endsAt: s0.time + 5,
              modifiers: [{ attr: "MOV", add: -3 }],
            },
          ],
        },
      },
    };
    const sheet = unitSheet(s, catalog, "A1");
    if (sheet.kind !== "viva") throw new Error("debería estar viva");
    const atq = sheet.attrs.find((a) => a.attr === "ATQ");
    const mov = sheet.attrs.find((a) => a.attr === "MOV");
    expect(atq).toEqual({ attr: "ATQ", base: a1.attrs.ATQ, effective: a1.attrs.ATQ + 2 });
    expect(mov).toEqual({
      attr: "MOV",
      base: a1.attrs.MOV,
      effective: Math.max(0, a1.attrs.MOV - 3),
    });
    expect(sheet.damage).toBe(121);
    expect(sheet.pv).toBe(a1.maxPv - 121);
    expect(sheet.states[0]).toMatchObject({ name: "Envenenado", remainingUt: 20 });
    expect(sheet.states[0]?.effect).toMatch(/daño periódico cada 10 UT/);
    expect(sheet.states[1]).toMatchObject({ name: "Paralizado", remainingUt: 5, effect: "-3 MOV" });
    // P-08: quien apoya, por su nombre (sin el código de la partida).
    expect(sheet.supportsReceived[0]).toMatch(/^Tormenta de espadas de Soldado \(/);
    expect(sheet.supportsReceived[0]).not.toMatch(/\b[AB]\d\b/);
    expect(sheet.actions).toEqual(["Arco", "Daga"]);
    expect(JSON.stringify(sheet)).not.toMatch(/1,21|1\.21/);
    evidence("TC-170", "ficha-A1.json", sheet);
  });

  it("TC-171 la ficha de una unidad muerta lo indica y no muestra atributos", () => {
    const s0 = duel();
    const b1 = s0.units.B1;
    if (!b1) throw new Error("sin B1");
    const dead: MatchState = {
      ...s0,
      units: { ...s0.units, B1: { ...b1, alive: false, damage: b1.maxPv } },
    };
    expect(unitSheet(s0, catalog, "B1").kind).toBe("viva");
    expect(unitSheet(dead, catalog, "B1")).toEqual({
      kind: "muerta",
      id: "B1",
      name: b1.name,
      side: "B",
    });
    expect(unitSheet(dead, catalog, "Z9")).toEqual({ kind: "desconocida", id: "Z9" });
  });
});

describe("TC-174/TC-175 registro de combate", () => {
  const s = duel();
  const strike: StrikeEventData = {
    attackerId: "A1",
    defenderId: "B1",
    actionId: "weapon.bow",
    from: [2, 3],
    to: [5, 3],
    attacker: { ...(catalog.units["unit.archer"]?.baseAttrs ?? ({} as never)) },
    defender: { ...(catalog.units["unit.soldier"]?.baseAttrs ?? ({} as never)) },
    distance: 3,
    rolls: [0.4137, 0.95],
    hitMod: 0.8137,
    baseDamage: 1.5,
    multiplier: 1.5,
    crit: true,
    weak: false,
    damage: 121,
    defenderPv: 79,
    prepared: false,
    multi: false,
  };

  it("TC-174 un ataque con crítico y su contraataque aparecen completos: tiradas, impacto, daño entero, crítico y roce", () => {
    const lines = describeEvents(
      [
        { type: "AttackResolved", ...strike },
        {
          type: "CounterAttackResolved",
          ...strike,
          attackerId: "B1",
          defenderId: "A1",
          actionId: "weapon.blade",
          crit: false,
          weak: true,
          multiplier: 0.5,
          damage: 37,
          defenderPv: 63,
          rolls: [0.2, 0.03],
        },
      ],
      s,
      catalog,
    );
    // P-08: nombres sin el código de la partida; el id viaja en actor/target para señalarla en el tablero.
    expect(lines[0]?.text).toMatch(
      /^Arquero ataca a Soldado con .*: 121 PV de daño ¡crítico! · quedan 79 PV/,
    );
    expect(lines[0]?.actor).toMatchObject({ label: "Arquero", id: "A1", side: "A" });
    expect(lines[0]?.target).toMatchObject({ label: "Soldado", id: "B1", side: "B" });
    expect(lines[0]?.detail).toBe(
      "tiradas 41 y 95 de 100 · impacto ×0,81 · ATQ 3 contra DEF 2 · crítico ×1,50 · distancia 3",
    );
    expect(lines[1]?.text).toMatch(/^Soldado contraataca a Arquero .*37 PV de daño \(roce\)/);
    for (const l of lines) expect(l.text).not.toMatch(/\b[AB]\d\b/);
    expect(lines[1]?.detail).toMatch(/roce ×0,50/);
    for (const l of lines) expect(`${l.text} ${l.detail}`).not.toMatch(/\d,\d+ PV|\d\.\d+ PV/);
    evidence(
      "TC-174",
      "registro-critico-contraataque.txt",
      lines.map((l) => `${l.text}\n  ${l.detail}`).join("\n"),
    );
  });

  it("TC-175 varios sucesos seguidos quedan en orden (preparado, estado, muerte) sin perder ninguno", () => {
    const events: DomainEvent[] = [
      {
        type: "PreparedAttackQueued",
        accidentId: "acc-9",
        attackerId: "A1",
        defenderId: "B1",
        actionId: "weapon.bow",
        ut: 30,
      },
      { type: "AttackResolved", ...strike, prepared: true, crit: false, multiplier: 1 },
      {
        type: "StateApplied",
        targetId: "B1",
        stateId: "state.poisoned",
        instanceId: "st-1",
        ut: 30,
        endsAt: 60,
        modifiers: [],
        firstTickUt: 40,
        replacedInstanceId: null,
      },
      {
        type: "StateTicked",
        targetId: "B1",
        instanceId: "st-1",
        ut: 40,
        damageDelta: 20,
      } as DomainEvent,
      { type: "UnitDied", unitId: "B1", cause: "estado", purged: [] },
    ];
    const lines = describeEvents(events, s, catalog);
    expect(lines.map((l) => l.tone)).toEqual([
      "combate",
      "combate",
      "combate",
      "combate",
      "muerte",
    ]);
    expect(lines[0]?.text).toMatch(/prepara .* contra Soldado: impactará en la UT 30/); // P-11
    expect(lines[1]?.text).toMatch(/descarga su ataque preparado sobre/);
    // A-08: el registro nombra el estado con su efecto y su duración.
    expect(lines[2]?.text).toMatch(
      /sufre Envenenado \(pierde el 10 % de su vida cada 10 UT; 30 UT\)/,
    );
    expect(lines[3]?.text).toMatch(/pierde 20 PV/);
    expect(lines[4]?.text).toMatch(/^Soldado muere/);
    expect(describeEvent({ type: "UnitDeployed" } as DomainEvent, s, catalog)).toBeNull();
    evidence("TC-175", "registro-secuencia.txt", lines.map((l) => l.text).join("\n"));
  });
});

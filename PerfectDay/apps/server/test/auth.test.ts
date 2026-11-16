// T3.1 (HU-024, REQ-038, DEC-017): cuentas con OAuth, sesión con cookie firmada y token de juego para las salas.
// TC-148 (parte servidor: API + entrada al lobby) y TC-149 (tokens caducados/manipulados, proveedor falso en producción).
import { Client } from "@colyseus/sdk";
import { sign } from "@fastify/cookie";
import { LobbyStateSchema, MeSchema, type LobbyState } from "@perfectday/protocol";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { Accounts } from "../src/auth/accounts";
import type { OAuthProvider } from "../src/auth/providers";
import { googleProvider } from "../src/auth/providers";
import { GameTokens } from "../src/auth/tokens";
import { configFromEnv } from "../src/config";
import { openDatabase } from "../src/db/db";
import { evidence } from "./support/evidence";
import { sleep } from "./support/FakePlayer";
import { api, cookieFrom, fakeLogin } from "./support/http";
import { TEST_SECRET, startTestServer, testConfig, type TestServer } from "./support/server";

let ts: TestServer;
beforeAll(async () => {
  ts = await startTestServer();
});
afterAll(async () => {
  await ts.gs.close();
});

const errorOf = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return "";
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
};

/** Aplicación HTTP aislada (sin Colyseus) con SQLite en memoria y proveedores a medida. */
function httpOnly(
  over: Partial<ReturnType<typeof testConfig>["auth"]> = {},
  providers: OAuthProvider[] = [],
) {
  const cfg = { ...testConfig().auth, ...over };
  const { db } = openDatabase(":memory:");
  const accounts = new Accounts(db, 3600_000);
  const tokens = new GameTokens(cfg.sessionSecret, 60_000);
  return { app: buildApp({ config: cfg, accounts, tokens, providers }), accounts, tokens, cfg };
}

describe("T3.1 cuentas: camino feliz", () => {
  it("TC-148 [servidor] login con el proveedor falso, alias elegido, token de juego y entrada al lobby con el alias", async () => {
    const trace: string[] = [];
    const providers = await api(ts.url, "/auth/providers", { trace });
    const login = await api(ts.url, "/auth/fake/login", {
      method: "POST",
      body: { name: "ana" },
      trace,
    });
    const cookie = cookieFrom(login.setCookie, "pd_session") ?? "";
    const setCookie = login.setCookie.find((c) => c.startsWith("pd_session=")) ?? "";
    const meBefore = await api(ts.url, "/me", { cookie, trace });
    const alias = await api(ts.url, "/me/alias", {
      method: "PUT",
      cookie,
      body: { alias: "Ana" },
      trace,
    });
    const meAfter = await api(ts.url, "/me", { cookie, trace });
    const tok = await api(ts.url, "/me/game-token", { cookie, trace });
    const token = (tok.body as { token: string }).token;

    const room = await new Client(ts.url).joinOrCreate("lobby", { token });
    const states: LobbyState[] = [];
    room.onMessage("lobby", (s: LobbyState) => states.push(s));
    for (let i = 0; i < 50 && !states.some((s) => s.online.some((o) => o.alias === "Ana")); i++)
      await sleep(20);
    trace.push(`[${new Date().toISOString()}] ← lobby ${JSON.stringify(states.at(-1))}`);

    // Otro jugador no puede quedarse con el mismo alias (sin distinguir mayúsculas).
    const bruno = await fakeLogin(ts.url, "bruno", trace);
    const taken = await api(ts.url, "/me/alias", {
      method: "PUT",
      cookie: bruno.cookie,
      body: { alias: "ANA" },
      trace,
    });
    const bad = await api(ts.url, "/me/alias", {
      method: "PUT",
      cookie: bruno.cookie,
      body: { alias: "<b>" },
      trace,
    });

    evidence("TC-148", "http.log", trace.join("\n"));
    evidence("TC-148", "resultado.json", {
      proveedores: providers.body,
      cookieDeSesion: setCookie.replace(/=[^;]+/, "=<firmada>"),
      meAntesDeElegirAlias: meBefore.body,
      meTrasElegirAlias: meAfter.body,
      tokenDeJuego: { ...(tok.body as object), token: `${token.slice(0, 12)}…` },
      lobby: states.at(-1),
      aliasOcupado: taken,
      aliasInvalido: bad,
    });
    expect(providers.body).toEqual({ providers: ["fake"] });
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toMatch(/Expires=/i);
    expect(MeSchema.parse(meBefore.body)).toMatchObject({
      alias: "ana",
      provider: "fake",
      aliasChosen: false,
    });
    expect(alias.status).toBe(200);
    expect(meAfter.body).toMatchObject({ alias: "Ana", provider: "fake", aliasChosen: true });
    expect(tok.status).toBe(200);
    expect(LobbyStateSchema.parse(states.at(-1)).online).toContainEqual({
      alias: "Ana",
      inMatch: false,
    });
    expect(taken).toMatchObject({ status: 400, body: { error: "ALIAS_OCUPADO" } });
    expect(bad).toMatchObject({ status: 400, body: { error: "ALIAS_INVALIDO" } });
    await room.leave();
  });

  it("TC-148 [OAuth] flujo de código con PKCE: redirección al proveedor, callback con state y sesión creada", async () => {
    const seen: { state?: string; verifier?: string; code?: string } = {};
    const provider: OAuthProvider = {
      name: "google",
      authorizationUrl: (state, verifier) => {
        seen.state = state;
        seen.verifier = verifier;
        return new URL(`https://proveedor.test/auth?state=${state}`);
      },
      profile: async (code, verifier) => {
        seen.code = code;
        expect(verifier).toBe(seen.verifier);
        return { subject: "g-123", displayName: "Ana García" };
      },
    };
    const { app, cfg } = httpOnly({ fake: false }, [provider]);
    const providers = await app.inject({ url: "/auth/providers" });
    const start = await app.inject({ url: "/auth/google/start" });
    const tmp = start.cookies.find((c) => c.name === "pd_oauth");
    const bad = await app.inject({
      url: `/auth/google/callback?code=c1&state=otro`,
      cookies: { pd_oauth: tmp?.value ?? "" },
    });
    const ok = await app.inject({
      url: `/auth/google/callback?code=c1&state=${seen.state}`,
      cookies: { pd_oauth: tmp?.value ?? "" },
    });
    const session = ok.cookies.find((c) => c.name === "pd_session");
    const me = await app.inject({ url: "/me", cookies: { pd_session: session?.value ?? "" } });
    const fake = await app.inject({
      method: "POST",
      url: "/auth/fake/login",
      payload: { name: "x" },
    });
    evidence("TC-148", "oauth-flujo.json", {
      proveedores: providers.json(),
      start: { status: start.statusCode, location: start.headers.location, cookieTemporal: !!tmp },
      callbackStateIncorrecto: { status: bad.statusCode, location: bad.headers.location },
      callbackCorrecto: { status: ok.statusCode, location: ok.headers.location },
      me: me.json(),
      proveedorFalsoSinPD_AUTH_FAKE: fake.statusCode,
    });
    expect(providers.json()).toEqual({ providers: ["google"] });
    expect(start.statusCode).toBe(302);
    expect(tmp?.httpOnly).toBe(true);
    expect(bad.headers.location).toBe(`${cfg.publicUrl}/?authError=ESTADO_INVALIDO`);
    expect(ok.statusCode).toBe(302);
    expect(ok.headers.location).toBe(`${cfg.publicUrl}/`);
    expect(seen.code).toBe("c1");
    expect(me.json()).toMatchObject({
      alias: "Ana García",
      provider: "google",
      aliasChosen: false,
    });
    expect(fake.statusCode).toBe(404);
  });

  it("Google y Discord solo aparecen con credenciales; la URL de Google lleva client_id, redirect_uri y PKCE", async () => {
    const cfg = {
      ...testConfig().auth,
      fake: false,
      google: { clientId: "cid", clientSecret: "sec" },
    };
    const g = googleProvider(cfg);
    const { app } = httpOnly({ fake: false, google: cfg.google }, g ? [g] : []);
    const providers = await app.inject({ url: "/auth/providers" });
    const start = await app.inject({ url: "/auth/google/start" });
    const discord = await app.inject({ url: "/auth/discord/start" });
    const loc = new URL(String(start.headers.location));
    expect(providers.json()).toEqual({ providers: ["google"] });
    expect(loc.host).toBe("accounts.google.com");
    expect(loc.searchParams.get("client_id")).toBe("cid");
    expect(loc.searchParams.get("redirect_uri")).toBe(
      "http://localhost:5173/api/auth/google/callback",
    );
    expect(loc.searchParams.get("code_challenge_method")).toBe("S256");
    expect(discord.statusCode).toBe(404);
  });
});

describe("T3.1 cuentas: caminos de error", () => {
  it("TC-149 token caducado, manipulado o ausente → NO_AUTENTICADO; cookie manipulada, caducada o tras logout → 401", async () => {
    const trace: string[] = [];
    const ana = await fakeLogin(ts.url, "ana149", trace);
    const past = new GameTokens(TEST_SECRET, 60_000, () => Date.now() - 120_000);
    const expired = past.issue({ userId: ana.userId, alias: ana.alias }).token;
    const [body, sig] = ana.token.split(".");
    const forgedBody = Buffer.from(
      JSON.stringify({ v: 1, uid: "otro", alias: "Mallory", exp: Date.now() + 1e6 }),
    ).toString("base64url");
    const tampered = `${forgedBody}.${sig}`;
    const otherKey = new GameTokens("otro-secreto-de-al-menos-32-caracteres!!", 60_000).issue({
      userId: ana.userId,
      alias: ana.alias,
    }).token;
    const errors = {
      lobbyCaducado: await errorOf(new Client(ts.url).joinOrCreate("lobby", { token: expired })),
      lobbyManipulado: await errorOf(new Client(ts.url).joinOrCreate("lobby", { token: tampered })),
      lobbyOtraClave: await errorOf(new Client(ts.url).joinOrCreate("lobby", { token: otherKey })),
      lobbySinToken: await errorOf(new Client(ts.url).joinOrCreate("lobby", {})),
      partidaCaducado: await errorOf(
        new Client(ts.url).create("match", { token: expired, visibility: "publica" }),
      ),
      partidaManipulado: await errorOf(
        new Client(ts.url).create("match", {
          token: `${body}.x${sig?.slice(1)}`,
          visibility: "publica",
        }),
      ),
    };
    // Cookies: firma alterada, sesión caducada (creada en el pasado) y sesión cerrada.
    const tamperedCookie = ana.cookie.replace(/.$/, (c) => (c === "A" ? "B" : "A"));
    const oldAccounts = new Accounts(ts.gs.database.db, 1000, () => Date.now() - 60_000);
    const old = await oldAccounts.createSession(ana.userId, "fake");
    const expiredCookie = `pd_session=${encodeURIComponent(sign(old.id, TEST_SECRET))}`;
    const meTampered = await api(ts.url, "/me", { cookie: tamperedCookie, trace });
    const tokenTampered = await api(ts.url, "/me/game-token", { cookie: tamperedCookie, trace });
    const meExpired = await api(ts.url, "/me", { cookie: expiredCookie, trace });
    const meOk = await api(ts.url, "/me", { cookie: ana.cookie, trace });
    const logout = await api(ts.url, "/auth/logout", { method: "POST", cookie: ana.cookie, trace });
    const meAfterLogout = await api(ts.url, "/me", { cookie: ana.cookie, trace });
    const noCookie = await api(ts.url, "/me/game-token", { trace });

    evidence("TC-149", "http.log", trace.join("\n"));
    evidence("TC-149", "resultado.json", {
      erroresDeSala: errors,
      http: {
        meCookieManipulada: meTampered.status,
        gameTokenCookieManipulada: tokenTampered.status,
        meSesionCaducada: meExpired.status,
        meValida: meOk.status,
        logout: logout.status,
        meTrasLogout: meAfterLogout.status,
        gameTokenSinCookie: noCookie.status,
      },
    });
    for (const [k, v] of Object.entries(errors)) expect(v, k).toBe("NO_AUTENTICADO");
    expect(meTampered.status).toBe(401);
    expect(tokenTampered.status).toBe(401);
    expect(meExpired).toMatchObject({ status: 401, body: { error: "NO_AUTENTICADO" } });
    expect(meOk.status).toBe(200);
    expect(logout.status).toBe(204);
    expect(meAfterLogout.status).toBe(401);
    expect(noCookie.status).toBe(401);
  });

  it("TC-149 el proveedor falso no existe en producción: el arranque con PD_AUTH_FAKE=1 falla y la ruta da 404", async () => {
    const secret = "x".repeat(40);
    const startFake = (() => {
      try {
        configFromEnv({ NODE_ENV: "production", PD_AUTH_FAKE: "1", PD_SESSION_SECRET: secret });
        return "arrancó";
      } catch (e) {
        return (e as Error).message;
      }
    })();
    const noSecret = (() => {
      try {
        configFromEnv({ NODE_ENV: "production" });
        return "arrancó";
      } catch (e) {
        return (e as Error).message;
      }
    })();
    const prod = configFromEnv({ NODE_ENV: "production", PD_SESSION_SECRET: secret });
    const { app } = httpOnly(prod.auth);
    const fake = await app.inject({
      method: "POST",
      url: "/auth/fake/login",
      payload: { name: "ana" },
    });
    const providers = await app.inject({ url: "/auth/providers" });
    evidence("TC-149", "produccion.json", {
      arranqueConPD_AUTH_FAKE: startFake,
      arranqueSinSecreto: noSecret,
      postFakeLoginEnProduccion: fake.statusCode,
      proveedoresEnProduccion: providers.json(),
    });
    expect(startFake).toMatch(/PD_AUTH_FAKE=1 está prohibido/);
    expect(noSecret).toMatch(/PD_SESSION_SECRET/);
    expect(prod.auth.fake).toBe(false);
    expect(fake.statusCode).toBe(404);
    expect(providers.json()).toEqual({ providers: [] });
  });
});

// T3.1 (REQ-038, HU-024, DEC-017): API HTTP de cuentas (contrato en packages/protocol/src/lobby.ts).
// Sesión = cookie httpOnly firmada `pd_session` (SameSite=Lax) con un identificador opaco; en SQLite solo su hash.
// El proveedor falso (POST /auth/fake/login) SOLO existe si PD_AUTH_FAKE=1; en producción el arranque lo impide.
import cookie from "@fastify/cookie";
import { generateCodeVerifier, generateState } from "arctic";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { AuthProviders, GameToken, Me } from "@perfectday/protocol";
import type { AuthConfig } from "../config";
import type { Accounts, SessionUser } from "./accounts";
import type { OAuthProvider } from "./providers";
import type { GameTokens } from "./tokens";

export const SESSION_COOKIE = "pd_session";
const OAUTH_COOKIE = "pd_oauth";
const OAUTH_TTL_S = 600;
const FAKE_NAME = /^[A-Za-z0-9_-]{1,20}$/;

export interface AuthDeps {
  readonly config: AuthConfig;
  readonly accounts: Accounts;
  readonly tokens: GameTokens;
  readonly providers: readonly OAuthProvider[];
  readonly log?: (line: string) => void;
  /** Ola 1 (DEC-046): puntuación Elo de una cuenta; con ella, /me incluye el campo opcional `rating`. */
  readonly ratingOf?: (userId: string) => number;
}

declare module "fastify" {
  interface FastifyRequest {
    /** Usuario de la sesión; lo rellena el preHandler `requireUser` (F4, DEC-037). */
    sessionUser?: SessionUser;
  }
}

/**
 * Usuario de la sesión de una petición (cookie firmada `pd_session`), o null. Requiere el plugin de cookies
 * registrado con el secreto de sesión en el mismo ámbito (lo hace authRoutes).
 */
export function sessionUserOf(accounts: Accounts) {
  return async (req: FastifyRequest): Promise<SessionUser | null> => {
    const raw = req.cookies[SESSION_COOKIE];
    if (!raw) return null;
    const un = req.unsignCookie(raw);
    if (!un.valid || !un.value) return null;
    return accounts.sessionUser(un.value);
  };
}

/**
 * preHandler reutilizable (F4, ESP-006 T4.1): 401 `{ code: "NO_AUTENTICADO" }` sin sesión válida; con sesión,
 * deja el usuario en `req.sessionUser`. Las rutas de unidades lo usan con el cuerpo de error `{ code, message }`.
 */
export function requireUser(accounts: Accounts) {
  const current = sessionUserOf(accounts);
  return async (req: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const u = await current(req);
    if (!u) {
      await reply.code(401).send({ code: "NO_AUTENTICADO", message: "sin sesión válida" });
      return;
    }
    req.sessionUser = u;
  };
}

export async function authRoutes(app: FastifyInstance, deps: AuthDeps): Promise<void> {
  const { config, accounts, tokens } = deps;
  const toMe = (u: SessionUser): Me => ({
    id: u.id,
    alias: u.alias,
    provider: u.provider,
    aliasChosen: u.aliasChosen,
    ...(deps.ratingOf ? { rating: deps.ratingOf(u.id) } : {}), // DEC-046
  });
  const secure = config.publicUrl.startsWith("https://");
  // game-server garantiza un secreto (efímero en desarrollo si falta PD_SESSION_SECRET; obligatorio en producción).
  if (!config.sessionSecret) throw new Error("falta el secreto de sesión");
  await app.register(cookie, { secret: config.sessionSecret });
  const providers = new Map(deps.providers.map((p) => [p.name, p]));
  const baseCookie = { path: "/", httpOnly: true, sameSite: "lax" as const, secure, signed: true };

  const currentUser = sessionUserOf(accounts);
  const unauthorized = (reply: FastifyReply) =>
    reply.code(401).send({ error: "NO_AUTENTICADO", message: "sin sesión válida" });

  const startSession = async (
    reply: FastifyReply,
    userId: string,
    provider: SessionUser["provider"],
  ) => {
    const s = await accounts.createSession(userId, provider);
    reply.setCookie(SESSION_COOKIE, s.id, { ...baseCookie, expires: new Date(s.expiresAt) });
  };

  app.get("/auth/providers", async (): Promise<AuthProviders> => ({
    providers: [...providers.keys(), ...(config.fake ? (["fake"] as const) : [])],
  }));

  app.get<{ Params: { provider: string } }>("/auth/:provider/start", async (req, reply) => {
    const p = providers.get(req.params.provider as OAuthProvider["name"]);
    if (!p) return reply.code(404).send({ error: "PROVEEDOR_DESCONOCIDO" });
    const state = generateState();
    const verifier = generateCodeVerifier();
    reply.setCookie(OAUTH_COOKIE, JSON.stringify({ p: p.name, state, verifier }), {
      ...baseCookie,
      maxAge: OAUTH_TTL_S,
    });
    return reply.redirect(p.authorizationUrl(state, verifier).toString(), 302);
  });

  app.get<{
    Params: { provider: string };
    Querystring: { code?: string; state?: string; error?: string };
  }>("/auth/:provider/callback", async (req, reply) => {
    const fail = (code: string) => {
      reply.clearCookie(OAUTH_COOKIE, { path: "/" });
      return reply.redirect(`${config.publicUrl}/?authError=${code}`, 302);
    };
    const p = providers.get(req.params.provider as OAuthProvider["name"]);
    if (!p) return reply.code(404).send({ error: "PROVEEDOR_DESCONOCIDO" });
    if (req.query.error) return fail("CANCELADO");
    const raw = req.cookies[OAUTH_COOKIE];
    const un = raw ? req.unsignCookie(raw) : null;
    let saved: { p?: unknown; state?: unknown; verifier?: unknown } = {};
    try {
      saved = un?.valid && un.value ? (JSON.parse(un.value) as typeof saved) : {};
    } catch {
      saved = {};
    }
    if (
      saved.p !== p.name ||
      typeof saved.state !== "string" ||
      typeof saved.verifier !== "string" ||
      !req.query.code ||
      req.query.state !== saved.state
    ) {
      return fail("ESTADO_INVALIDO");
    }
    try {
      const profile = await p.profile(req.query.code, saved.verifier);
      const user = await accounts.loginWithIdentity(p.name, profile.subject, profile.displayName);
      await startSession(reply, user.id, p.name);
      reply.clearCookie(OAUTH_COOKIE, { path: "/" });
      deps.log?.(`login ${p.name}: ${user.alias} (${user.id})`);
      return reply.redirect(`${config.publicUrl}/`, 302);
    } catch (e) {
      deps.log?.(`login ${p.name} fallido: ${String(e)}`);
      return fail("PROVEEDOR");
    }
  });

  // DEC-017: proveedor de identidad de pruebas. La ruta ni siquiera se registra sin PD_AUTH_FAKE=1 (→ 404).
  if (config.fake && !config.production) {
    app.post<{ Body: { name?: unknown } }>("/auth/fake/login", async (req, reply) => {
      const name = req.body?.name;
      if (typeof name !== "string" || !FAKE_NAME.test(name)) {
        return reply
          .code(400)
          .send({ error: "NOMBRE_INVALIDO", message: "nombre de 1 a 20 caracteres [A-Za-z0-9_-]" });
      }
      const user = await accounts.loginWithIdentity("fake", name.toLowerCase(), name);
      await startSession(reply, user.id, "fake");
      const me: Me = {
        id: user.id,
        alias: user.alias,
        provider: "fake",
        aliasChosen: user.aliasChosen,
      };
      return me;
    });
  }

  app.post("/auth/logout", async (req, reply) => {
    const raw = req.cookies[SESSION_COOKIE];
    const un = raw ? req.unsignCookie(raw) : null;
    if (un?.valid && un.value) await accounts.deleteSession(un.value);
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return reply.code(204).send();
  });

  app.get("/me", async (req, reply) => {
    const u = await currentUser(req);
    return u ? toMe(u) : unauthorized(reply);
  });

  app.put<{ Body: { alias?: unknown } }>("/me/alias", async (req, reply) => {
    const u = await currentUser(req);
    if (!u) return unauthorized(reply);
    const r = await accounts.setAlias(u.id, req.body?.alias);
    if (!r.ok) return reply.code(400).send({ error: r.code, message: r.message });
    return toMe({ ...r.user, provider: u.provider });
  });

  app.get("/me/game-token", async (req, reply): Promise<GameToken | FastifyReply> => {
    const u = await currentUser(req);
    if (!u) return unauthorized(reply);
    return tokens.issue({ userId: u.id, alias: u.alias });
  });
}

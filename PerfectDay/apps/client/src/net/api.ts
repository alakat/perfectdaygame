/**
 * API HTTP de cuentas (REQ-038, DEC-017) vista desde el cliente. Rutas del contrato
 * packages/protocol/src/lobby.ts, detrás de /api. Toda respuesta se valida con su esquema (DEC-004):
 * lo que no cumple el contrato es un error FUERA_DE_PROTOCOLO, nunca un dato.
 */
import {
  AliasSchema,
  AuthProvidersSchema,
  GameTokenSchema,
  MeSchema,
  type AuthProviders,
  type GameToken,
  type Me,
} from "@perfectday/protocol";

export type Provider = AuthProviders["providers"][number];

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Operaciones de cuenta que usa la interfaz (la implementación HTTP o la falsa en memoria). */
export interface AccountApi {
  /** Proveedores habilitados en este servidor (`fake` solo en test). */
  providers(): Promise<Provider[]>;
  /** Jugador con sesión, o null si no hay sesión (401). */
  me(): Promise<Me | null>;
  /**
   * Inicia sesión con un proveedor OAuth real. La implementación HTTP redirige el navegador al
   * proveedor y devuelve null (la sesión llega al volver a "/"); la falsa devuelve el jugador.
   */
  beginOAuth(provider: Exclude<Provider, "fake">): Promise<Me | null>;
  /** Proveedor de pruebas: crea la sesión con ese nombre y devuelve el jugador. */
  fakeLogin(name: string): Promise<Me>;
  setAlias(alias: string): Promise<Me>;
  logout(): Promise<void>;
  /** Token corto para entrar en salas Colyseus. */
  gameToken(): Promise<GameToken>;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

interface Schema<T> {
  safeParse(v: unknown): { success: true; data: T } | { success: false };
}

async function bodyOf(res: Response): Promise<unknown> {
  try {
    return (await res.json()) as unknown;
  } catch {
    return null;
  }
}

/** Mensaje de error del cuerpo ({code|error, message}) si lo hay. */
function errorFrom(res: Response, body: unknown): ApiError {
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const code =
    typeof b.code === "string"
      ? b.code
      : typeof b.error === "string"
        ? b.error
        : res.status === 401
          ? "NO_AUTENTICADO"
          : `HTTP_${res.status}`;
  const message = typeof b.message === "string" ? b.message : `${res.status} ${res.statusText}`;
  return new ApiError(code, message, res.status);
}

export class HttpAccountApi implements AccountApi {
  constructor(
    private readonly base = "/api",
    private readonly fetchImpl: FetchLike = (i, init) => fetch(i, init),
    private readonly navigate: (url: string) => void = (url) => window.location.assign(url),
  ) {}

  private async call<T>(
    path: string,
    schema: Schema<T> | null,
    init: RequestInit = {},
  ): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.base}${path}`, {
        credentials: "same-origin",
        ...init,
        ...(init.body ? { headers: { "content-type": "application/json" } } : {}),
      });
    } catch (e) {
      throw new ApiError("SIN_CONEXION", e instanceof Error ? e.message : String(e));
    }
    const body = await bodyOf(res);
    if (!res.ok) throw errorFrom(res, body);
    if (!schema) return undefined as T;
    const parsed = schema.safeParse(body);
    if (!parsed.success)
      throw new ApiError(
        "FUERA_DE_PROTOCOLO",
        `respuesta de ${path} fuera de protocolo`,
        res.status,
      );
    return parsed.data;
  }

  async providers(): Promise<Provider[]> {
    return (await this.call("/auth/providers", AuthProvidersSchema)).providers;
  }

  async me(): Promise<Me | null> {
    try {
      return await this.call("/me", MeSchema);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return null;
      throw e;
    }
  }

  beginOAuth(provider: Exclude<Provider, "fake">): Promise<Me | null> {
    this.navigate(`${this.base}/auth/${provider}/start`);
    return Promise.resolve(null);
  }

  async fakeLogin(name: string): Promise<Me> {
    await this.call("/auth/fake/login", null, {
      method: "POST",
      body: JSON.stringify({ name: name.trim() }),
    });
    const me = await this.me();
    if (!me) throw new ApiError("NO_AUTENTICADO", "el servidor no creó la sesión", 401);
    return me;
  }

  async setAlias(alias: string): Promise<Me> {
    const a = AliasSchema.safeParse(alias);
    if (!a.success)
      throw new ApiError(
        "ALIAS_INVALIDO",
        "el alias debe tener de 3 a 20 letras, números, espacios, _ o -",
      );
    return this.call("/me/alias", MeSchema, {
      method: "PUT",
      body: JSON.stringify({ alias: a.data }),
    });
  }

  async logout(): Promise<void> {
    await this.call("/auth/logout", null, { method: "POST" });
  }

  gameToken(): Promise<GameToken> {
    return this.call("/me/game-token", GameTokenSchema);
  }
}

/** Alias elegido ya en este navegador (la primera vez se pide; ver «dudas» del carril C). */
const ALIAS_KEY = "perfectday.aliasElegido.";

export function aliasChosen(me: Me): boolean {
  try {
    return localStorage.getItem(ALIAS_KEY + me.id) === "1";
  } catch {
    return true; // sin almacenamiento no se insiste en cada visita
  }
}

export function markAliasChosen(me: Me): void {
  try {
    localStorage.setItem(ALIAS_KEY + me.id, "1");
  } catch {
    /* sin almacenamiento: se volverá a preguntar */
  }
}

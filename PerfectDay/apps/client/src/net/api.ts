/**
 * API HTTP de cuentas (REQ-038, DEC-017) vista desde el cliente. Rutas del contrato
 * packages/protocol/src/lobby.ts, detrás de /api. Toda respuesta se valida con su esquema (DEC-004):
 * lo que no cumple el contrato es un error FUERA_DE_PROTOCOLO, nunca un dato.
 */
import { FieldErrorSchema, type FieldError, type UnitBundleInput } from "@perfectday/content";
import {
  AliasSchema,
  AuthProvidersSchema,
  CatalogResponseSchema,
  GameTokenSchema,
  MeSchema,
  MyRankingSchema,
  MyUnitsResponseSchema,
  PopularUnitsResponseSchema,
  PublicationHistoryResponseSchema,
  PublishUnitResponseSchema,
  RANKING_ROUTES,
  RankingResponseSchema,
  UNIT_ROUTES,
  UnitVersionsResponseSchema,
  ValidateUnitResponseSchema,
  type AuthProviders,
  type CatalogResponse,
  type GameToken,
  type Me,
  type MyRanking,
  type MyUnitSummary,
  type PopularUnit,
  type Publication,
  type PublishUnitResponse,
  type RankingEntry,
  type UnitVersionSummary,
  type ValidateUnitResponse,
} from "@perfectday/protocol";

export type Provider = AuthProviders["providers"][number];

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number | null = null,
    /** ESP-006: errores por campo de una unidad rechazada (422 UNIDAD_INVALIDA). */
    readonly fieldErrors: readonly FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * API de catálogo vigente y de unidades (ESP-006 §3.2, DEC-016). Rutas de UNIT_ROUTES.
 * Una unidad rechazada lanza ApiError("UNIDAD_INVALIDA", …, 422, fieldErrors).
 */
export interface UnitsApi {
  /** GET /catalog: catálogo resuelto vigente y su hash (DEC-036). */
  catalog(): Promise<CatalogResponse>;
  /** POST /units/validate: valida sin guardar (coste mínimo y errores por campo). */
  validateUnit(bundle: UnitBundleInput): Promise<ValidateUnitResponse>;
  /** POST /units: publica una unidad nueva (versión 1). */
  publishUnit(bundle: UnitBundleInput): Promise<PublishUnitResponse>;
  /** PUT /units/:unitId: publica la versión siguiente de una unidad propia. */
  publishUnitVersion(unitId: string, bundle: UnitBundleInput): Promise<PublishUnitResponse>;
  /** GET /units/mine: unidades publicadas por el jugador con sesión. */
  myUnits(): Promise<MyUnitSummary[]>;
  /** GET /units/:unitId/versions: versiones con autor y fecha. */
  unitVersions(unitId: string): Promise<UnitVersionSummary[]>;
  /** GET /units/history: historial de publicaciones, lo más reciente primero (DEC-041). */
  unitHistory(limit?: number): Promise<Publication[]>;
  /** GET /units/popular: unidades publicadas más usadas en partidas en línea (DEC-047). */
  popularUnits(limit?: number): Promise<PopularUnit[]>;
}

/** API de la clasificación por puntuación Elo (DEC-046). Rutas de RANKING_ROUTES. */
export interface RankingApi {
  /** GET /ranking: los primeros de la clasificación (pública). */
  ranking(limit?: number): Promise<RankingEntry[]>;
  /** GET /ranking/me: fila propia y última partida puntuada (con sesión). */
  myRanking(): Promise<MyRanking>;
}

/** Operaciones de cuenta que usa la interfaz (la implementación HTTP o la falsa en memoria). */
export interface AccountApi extends UnitsApi, RankingApi {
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
  const fieldErrors = FieldErrorSchema.array().safeParse(b.errors);
  return new ApiError(code, message, res.status, fieldErrors.success ? fieldErrors.data : []);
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

  // ── Unidades y catálogo (ESP-006 §3.2) ──
  catalog(): Promise<CatalogResponse> {
    return this.call(UNIT_ROUTES.catalog, CatalogResponseSchema);
  }

  validateUnit(bundle: UnitBundleInput): Promise<ValidateUnitResponse> {
    return this.call(UNIT_ROUTES.validate, ValidateUnitResponseSchema, {
      method: "POST",
      body: JSON.stringify(bundle),
    });
  }

  publishUnit(bundle: UnitBundleInput): Promise<PublishUnitResponse> {
    return this.call(UNIT_ROUTES.publish, PublishUnitResponseSchema, {
      method: "POST",
      body: JSON.stringify(bundle),
    });
  }

  publishUnitVersion(unitId: string, bundle: UnitBundleInput): Promise<PublishUnitResponse> {
    return this.call(UNIT_ROUTES.publishVersion(unitId), PublishUnitResponseSchema, {
      method: "PUT",
      body: JSON.stringify(bundle),
    });
  }

  myUnits(): Promise<MyUnitSummary[]> {
    return this.call(UNIT_ROUTES.mine, MyUnitsResponseSchema);
  }

  unitVersions(unitId: string): Promise<UnitVersionSummary[]> {
    return this.call(UNIT_ROUTES.versions(unitId), UnitVersionsResponseSchema);
  }

  unitHistory(limit = 20): Promise<Publication[]> {
    return this.call(`${UNIT_ROUTES.history}?limit=${limit}`, PublicationHistoryResponseSchema);
  }

  popularUnits(limit = 10): Promise<PopularUnit[]> {
    return this.call(`${UNIT_ROUTES.popular}?limit=${limit}`, PopularUnitsResponseSchema);
  }

  // ── Clasificación (DEC-046) ──
  ranking(limit = 20): Promise<RankingEntry[]> {
    return this.call(`${RANKING_ROUTES.ranking}?limit=${limit}`, RankingResponseSchema);
  }

  myRanking(): Promise<MyRanking> {
    return this.call(RANKING_ROUTES.mine, MyRankingSchema);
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

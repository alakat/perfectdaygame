/**
 * Elección del backend en línea: servidor real (Colyseus + API de cuentas) o servidor FALSO en
 * memoria con `?falso=1` (desarrollo y E2E sin servidor). Si el servidor no expone la API de cuentas
 * de F3 (404 en /api/auth/providers: servidor de F2), la portada ofrece la entrada antigua con nombre.
 */
import { OnlineCatalogProvider, type CatalogProvider } from "../game/catalogProvider";
import { bundledMaps } from "../game/maps";
import { loadContent } from "../game/setup";
import { ApiError, HttpAccountApi, type Provider } from "./api";
import { ColyseusBackend } from "./ColyseusLobby";
import { FakeOnline, type FakeRival } from "./fake/FakeOnline";
import type { OnlineBackend } from "./LobbyConnection";

export type OnlineSetup =
  | {
      readonly kind: "f3";
      readonly backend: OnlineBackend;
      readonly providers: Provider[];
      /** F4: catálogo vigente del servidor (GET /catalog) con recarga por hash. */
      readonly catalogs: CatalogProvider;
    }
  /** Servidor sin cuentas (F2): entrada con nombre. TEMPORAL hasta integrar el carril S. */
  | { readonly kind: "f2" }
  | { readonly kind: "error"; readonly message: string };

/**
 * Opciones del servidor falso por query string:
 * ?falso=1&rival=nadie|rechaza&plazo=5&enPartida=1&proveedores=ninguno&validacion=esquema&clasificado=1
 */
export function fakeFromQuery(search: string): FakeOnline | null {
  const q = new URLSearchParams(search);
  if (q.get("falso") !== "1") return null;
  const { catalog } = loadContent();
  const rival = q.get("rival");
  const num = (k: string) => {
    const v = Number(q.get(k));
    return q.has(k) && Number.isFinite(v) && v >= 0 ? v : undefined;
  };
  const plazo = num("plazo");
  const seed = num("semilla");
  const ia = num("ia");
  const retardo = num("retardo");
  return new FakeOnline({
    catalog,
    maps: [...bundledMaps().values()],
    rival:
      (["bruno", "nadie", "rechaza"] as const).find((r): r is FakeRival => r === rival) ?? "bruno",
    alreadyInMatch: q.get("enPartida") === "1",
    ...(q.get("proveedores") === "ninguno" ? { providers: [] } : {}),
    ...(plazo !== undefined ? { phaseMs: plazo * 1000 } : {}),
    ...(seed !== undefined ? { seed: Math.trunc(seed) } : {}),
    ...(ia !== undefined ? { aiDelayMs: ia } : {}),
    ...(retardo !== undefined ? { rivalDelayMs: retardo } : {}),
    ...(q.get("validacion") === "esquema" ? { serverChecksOnValidate: false } : {}),
    ...(q.get("clasificado") === "1" ? { ranked: true } : {}), // DEC-046
  });
}

let fakeSingleton: FakeOnline | null | undefined;

export async function detectOnline(search: string): Promise<OnlineSetup> {
  if (fakeSingleton === undefined) fakeSingleton = fakeFromQuery(search);
  const embedded = loadContent().catalog;
  if (fakeSingleton)
    return {
      kind: "f3",
      backend: fakeSingleton,
      providers: await fakeSingleton.api.providers(),
      catalogs: new OnlineCatalogProvider(fakeSingleton.api, embedded),
    };
  const api = new HttpAccountApi();
  try {
    const providers = await api.providers();
    const catalogs = new OnlineCatalogProvider(api, embedded);
    return {
      kind: "f3",
      backend: new ColyseusBackend(api, () => catalogs.current().catalog),
      providers,
      catalogs,
    };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { kind: "f2" };
    return { kind: "error", message: e instanceof Error ? e.message : String(e) };
  }
}

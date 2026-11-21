/**
 * Crónica entre sendas (ESP-008 §10.2, ESP-009 §4.5): mejores puntuaciones, días perfectos y sendas perfectas,
 * epitafios de las unidades muertas, desbloqueos (los de `runUnlocks()` al terminar cada senda) y la mejor
 * puntuación local de cada senda del día. Se guarda en `perfectday.senda.cronica.v1`; toda lectura y escritura va
 * en try/catch y una crónica dañada se lee como vacía. Lo que se conserva es variedad, no fuerza: los desbloqueos
 * solo abren compañías, ascensiones y estandartes. DEC-054.
 *
 * v2 (BRIEF-C, regla cerrada 7): la misma clave con `version: 2`; cada entrada y cada epitafio llevan el modo de su
 * senda y la crónica gana `reliquiasVistas`. Una crónica de la versión 1 se lee y se convierte: sus entradas pasan
 * a modo «clasico» y su reloj (en la unidad de v1) se descarta. DEC-080.
 */
import {
  runScore,
  runUnlocks,
  type Efecto,
  type ModoSenda,
  type OpcionPendiente,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import type { StorageLike } from "../dailyChallenge";

export const SENDA_CRONICA_KEY = "perfectday.senda.cronica.v1";

/** Cuántas mejores puntuaciones y epitafios se conservan. */
export const MAX_MEJORES = 10;
export const MAX_EPITAFIOS = 30;
/** Cuántas firmas de sendas registradas se recuerdan para no contar dos veces la misma. */
const MAX_FIRMAS = 200;

export interface EntradaSenda {
  readonly seed: number;
  readonly companyId: string;
  readonly ascension: number;
  /** Senda del día (AAAA-MM-DD) o null. */
  readonly dia: string | null;
  readonly resultado: "victoria" | "derrota" | "abandono";
  readonly puntos: number;
  readonly diasPerfectos: number;
  readonly sendaPerfecta: boolean;
  /** Reloj de la senda al terminar, en tramos; null en las entradas de la versión 1 (estaba en otra unidad). */
  readonly reloj: number | null;
  readonly modo: ModoSenda;
}

export interface Epitafio {
  readonly nombre: string;
  readonly unitId: string;
  readonly rank: number;
  readonly paradaId: string;
  readonly companyId: string;
  readonly seed: number;
  readonly modo: ModoSenda;
}

export interface Cronica {
  readonly version: 2;
  /** Sendas terminadas (con cualquier resultado). */
  readonly sendas: number;
  readonly victorias: number;
  readonly diasPerfectos: number;
  readonly sendasPerfectas: number;
  /** Mejores puntuaciones, de mayor a menor (como mucho MAX_MEJORES). */
  readonly mejores: readonly EntradaSenda[];
  /** Epitafios, del más reciente al más antiguo (como mucho MAX_EPITAFIOS). */
  readonly epitafios: readonly Epitafio[];
  /** Ids de DesbloqueoDef conseguidos, en el orden en que se consiguieron. */
  readonly desbloqueos: readonly string[];
  /** Mejor puntuación local de cada senda del día. */
  readonly mejoresDelDia: Readonly<Record<string, number>>;
  /** Firmas de las sendas ya registradas (para que registrar dos veces la misma no cuente doble). */
  readonly firmas: readonly string[];
  /** Ids de reliquias, pactos y maldiciones que el jugador ha visto alguna vez (BRIEF-C, regla cerrada 16). */
  readonly reliquiasVistas: readonly string[];
}

export const CRONICA_VACIA: Cronica = {
  version: 2,
  sendas: 0,
  victorias: 0,
  diasPerfectos: 0,
  sendasPerfectas: 0,
  mejores: [],
  epitafios: [],
  desbloqueos: [],
  mejoresDelDia: {},
  firmas: [],
  reliquiasVistas: [],
};

/** Estado de la lectura: `danada` si había algo que no se pudo leer; `sinAlmacenamiento` si no hay o lanza. */
export type LecturaCronica =
  | { readonly kind: "ok"; readonly cronica: Cronica }
  | { readonly kind: "vacia"; readonly cronica: Cronica }
  | { readonly kind: "danada"; readonly cronica: Cronica }
  | { readonly kind: "sinAlmacenamiento"; readonly cronica: Cronica };

const esEntero = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x);
const esTexto = (x: unknown): x is string => typeof x === "string";
const RESULTADOS = new Set(["victoria", "derrota", "abandono"]);
const esModo = (x: unknown): x is ModoSenda => x === "permanente" || x === "clasico";

/** Entrada de la crónica; en una de la versión 1 el modo es «clasico» y el reloj (de otra unidad) se descarta. */
function leerEntrada(v: unknown, version: 1 | 2): EntradaSenda | null {
  if (typeof v !== "object" || v === null) return null;
  const e = v as Record<string, unknown>;
  if (
    !esEntero(e.seed) ||
    !esTexto(e.companyId) ||
    !esEntero(e.ascension) ||
    !(e.dia === null || esTexto(e.dia)) ||
    !esTexto(e.resultado) ||
    !RESULTADOS.has(e.resultado) ||
    !esEntero(e.puntos) ||
    !esEntero(e.diasPerfectos) ||
    typeof e.sendaPerfecta !== "boolean" ||
    (version === 2 && !(e.reloj === null || esEntero(e.reloj))) ||
    (version === 1 && !esEntero(e.reloj)) ||
    (version === 2 && !esModo(e.modo))
  )
    return null;
  return {
    seed: e.seed,
    companyId: e.companyId,
    ascension: e.ascension,
    dia: e.dia,
    resultado: e.resultado as EntradaSenda["resultado"],
    puntos: e.puntos,
    diasPerfectos: e.diasPerfectos,
    sendaPerfecta: e.sendaPerfecta,
    reloj: version === 1 ? null : (e.reloj as number | null),
    modo: version === 1 ? "clasico" : (e.modo as ModoSenda),
  };
}

function leerEpitafio(v: unknown, version: 1 | 2): Epitafio | null {
  if (typeof v !== "object" || v === null) return null;
  const e = v as Record<string, unknown>;
  if (
    !esTexto(e.nombre) ||
    !esTexto(e.unitId) ||
    !esEntero(e.rank) ||
    !esTexto(e.paradaId) ||
    !esTexto(e.companyId) ||
    !esEntero(e.seed) ||
    (version === 2 && !esModo(e.modo))
  )
    return null;
  return {
    nombre: e.nombre,
    unitId: e.unitId,
    rank: e.rank,
    paradaId: e.paradaId,
    companyId: e.companyId,
    seed: e.seed,
    modo: version === 1 ? "clasico" : (e.modo as ModoSenda),
  };
}

/**
 * Interpreta el texto guardado; null si no es una crónica de la versión 1 o 2. Una de la versión 1 se convierte a
 * la 2. Lo que no encaja se descarta.
 */
export function parseCronica(texto: string): Cronica | null {
  let v: unknown;
  try {
    v = JSON.parse(texto);
  } catch {
    return null;
  }
  if (typeof v !== "object" || v === null) return null;
  const c = v as Record<string, unknown>;
  if (c.version !== 1 && c.version !== 2) return null;
  const version = c.version;
  const n = (x: unknown) => (esEntero(x) && x >= 0 ? x : 0);
  const lista = <T>(x: unknown, f: (y: unknown) => T | null): T[] =>
    Array.isArray(x) ? x.map(f).filter((y): y is T => y !== null) : [];
  const delDia: Record<string, number> = {};
  if (typeof c.mejoresDelDia === "object" && c.mejoresDelDia !== null)
    for (const [k, p] of Object.entries(c.mejoresDelDia as Record<string, unknown>))
      if (esEntero(p)) delDia[k] = p;
  const cadena = (x: unknown) => (esTexto(x) ? x : null);
  return {
    version: 2,
    sendas: n(c.sendas),
    victorias: n(c.victorias),
    diasPerfectos: n(c.diasPerfectos),
    sendasPerfectas: n(c.sendasPerfectas),
    mejores: lista(c.mejores, (x) => leerEntrada(x, version)).slice(0, MAX_MEJORES),
    epitafios: lista(c.epitafios, (x) => leerEpitafio(x, version)).slice(0, MAX_EPITAFIOS),
    desbloqueos: [...new Set(lista(c.desbloqueos, cadena))],
    mejoresDelDia: delDia,
    firmas: lista(c.firmas, cadena).slice(-MAX_FIRMAS),
    reliquiasVistas: [...new Set(lista(c.reliquiasVistas, cadena))],
  };
}

/** Lee la crónica. Nunca lanza: sin almacenamiento, vacía, dañada u otra versión, devuelve la crónica vacía. */
export function loadCronica(storage: StorageLike | null): LecturaCronica {
  if (!storage) return { kind: "sinAlmacenamiento", cronica: CRONICA_VACIA };
  let texto: string | null;
  try {
    texto = storage.getItem(SENDA_CRONICA_KEY);
  } catch {
    return { kind: "sinAlmacenamiento", cronica: CRONICA_VACIA };
  }
  if (texto === null) return { kind: "vacia", cronica: CRONICA_VACIA };
  const c = parseCronica(texto);
  return c ? { kind: "ok", cronica: c } : { kind: "danada", cronica: CRONICA_VACIA };
}

/** Guarda la crónica; false si no hay almacenamiento o la escritura lanza. */
export function saveCronica(storage: StorageLike | null, cronica: Cronica): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SENDA_CRONICA_KEY, JSON.stringify(cronica));
    return true;
  } catch {
    return false;
  }
}

/** Modo de una senda, tal como lo guarda la crónica. */
export const modoDe = (run: RunState): ModoSenda =>
  run.muertePermanente ? "permanente" : "clasico";

/**
 * Firma de una senda terminada: la misma senda (semilla, compañía, ascensión, día, modo y lo ocurrido) da la misma
 * firma, de modo que registrarla dos veces (StrictMode, recarga en la pantalla de fin) no cuenta doble.
 */
export function firmaSenda(run: RunState): string {
  return [
    modoDe(run),
    run.seed,
    run.companyId,
    run.ascension,
    run.dia ?? "",
    run.resultado,
    run.reloj,
    run.cronica.length,
  ].join(":");
}

const ordenMejores = (a: EntradaSenda, b: EntradaSenda) => b.puntos - a.puntos;

/**
 * Añade a la crónica una senda terminada. Función pura: la puntuación sale de `runScore` y los desbloqueos de
 * `runUnlocks`; la crónica solo los acumula. Una senda en curso o ya registrada no cambia nada.
 */
export function registrarSenda(
  ctx: SendaCtx,
  cronica: Cronica,
  run: RunState,
): { readonly cronica: Cronica; readonly nuevos: readonly string[]; readonly cambiada: boolean } {
  if (run.resultado === "en_curso") return { cronica, nuevos: [], cambiada: false };
  const firma = firmaSenda(run);
  if (cronica.firmas.includes(firma)) return { cronica, nuevos: [], cambiada: false };
  const score = runScore(ctx, run);
  const entrada: EntradaSenda = {
    seed: run.seed,
    companyId: run.companyId,
    ascension: run.ascension,
    dia: run.dia,
    resultado: run.resultado,
    puntos: score.total,
    diasPerfectos: score.diasPerfectos,
    sendaPerfecta: score.sendaPerfecta,
    reloj: run.reloj,
    modo: modoDe(run),
  };
  const muertes = run.cronica.flatMap((e) => (e.tipo === "unidadMuerta" ? [e] : []));
  const epitafios: Epitafio[] = muertes
    .map((e) => {
      const u = run.muertas.find((m) => m.key === e.unidad);
      return {
        nombre: e.nombre,
        unitId: u?.unitId ?? "",
        rank: u?.rank ?? 1,
        paradaId: e.paradaId,
        companyId: run.companyId,
        seed: run.seed,
        modo: modoDe(run),
      };
    })
    .reverse();
  const ganados = runUnlocks(ctx, run);
  const nuevos = ganados.filter((d) => !cronica.desbloqueos.includes(d));
  const delDia = { ...cronica.mejoresDelDia };
  if (run.dia !== null) delDia[run.dia] = Math.max(delDia[run.dia] ?? score.total, score.total);
  return {
    nuevos,
    cambiada: true,
    cronica: {
      ...cronica,
      version: 2,
      sendas: cronica.sendas + 1,
      victorias: cronica.victorias + (run.resultado === "victoria" ? 1 : 0),
      diasPerfectos: cronica.diasPerfectos + score.diasPerfectos,
      sendasPerfectas: cronica.sendasPerfectas + (score.sendaPerfecta ? 1 : 0),
      mejores: [...cronica.mejores, entrada].sort(ordenMejores).slice(0, MAX_MEJORES),
      epitafios: [...epitafios, ...cronica.epitafios].slice(0, MAX_EPITAFIOS),
      desbloqueos: [...cronica.desbloqueos, ...nuevos],
      mejoresDelDia: delDia,
      firmas: [...cronica.firmas, firma].slice(-MAX_FIRMAS),
    },
  };
}

/**
 * Lee la crónica, registra la senda terminada y la guarda. Se llama desde un manejador (nunca en un efecto ni en
 * un actualizador de estado). `guardada` es false si no se pudo escribir; la senda sigue igual.
 */
export function anotarEnCronica(
  ctx: SendaCtx,
  storage: StorageLike | null,
  run: RunState,
): { readonly nuevos: readonly string[]; readonly guardada: boolean } {
  const { cronica } = loadCronica(storage);
  const r = registrarSenda(ctx, cronica, run);
  if (!r.cambiada) return { nuevos: [], guardada: storage !== null };
  return { nuevos: r.nuevos, guardada: saveCronica(storage, r.cronica) };
}

// ── Reliquias descubiertas (BRIEF-C, regla cerrada 16; ESP-012 §12, regla 17) ─────────────────────────

/** Ids de reliquia, pacto o maldición que nombra una lista de efectos (también dentro de un efecto al azar). */
function idsDeEfectos(efectos: readonly Efecto[]): string[] {
  return efectos.flatMap((e): string[] => {
    if (e.kind === "reliquia" || e.kind === "pacto") return [e.id];
    if (e.kind === "maldicion" && e.accion === "poner") return [e.id];
    if (e.kind === "azar") return [...idsDeEfectos(e.si), ...idsDeEfectos(e.no)];
    return [];
  });
}

/**
 * Reliquias, pactos y maldiciones que el jugador ve ahora: las que lleva la compañía y las que se le ofrecen en la
 * fase pendiente (opciones de botín, recompensa, encuentro o mal encuentro y artículos del mercado).
 */
export function reliquiasVisibles(run: RunState): readonly string[] {
  const p = run.pendiente;
  const opciones: readonly OpcionPendiente[] =
    p === null
      ? []
      : p.fase === "mercado"
        ? p.articulos
        : "opciones" in p && Array.isArray(p.opciones)
          ? (p.opciones as readonly OpcionPendiente[])
          : [];
  const ofrecidas = opciones.flatMap((o) => [
    ...idsDeEfectos(o.efectos),
    ...("reliquiaId" in o && typeof o.reliquiaId === "string" ? [o.reliquiaId] : []),
  ]);
  return [...new Set([...run.reliquias, ...ofrecidas])];
}

/** Añade a la crónica los ids vistos que aún no estaban. Función pura: `nuevos` vacío si no cambia nada. */
export function anotarVistas(
  cronica: Cronica,
  ids: readonly string[],
): { readonly cronica: Cronica; readonly nuevos: readonly string[] } {
  const nuevos = [...new Set(ids)].filter((id) => !cronica.reliquiasVistas.includes(id));
  if (nuevos.length === 0) return { cronica, nuevos };
  return {
    cronica: { ...cronica, reliquiasVistas: [...cronica.reliquiasVistas, ...nuevos] },
    nuevos,
  };
}

/**
 * Lee la crónica, anota los ids vistos y la guarda solo si hay alguno nuevo. Se llama desde un manejador (tras cada
 * acción aceptada). Una crónica dañada no se pisa. Devuelve los ids nuevos.
 */
export function guardarVistas(
  storage: StorageLike | null,
  ids: readonly string[],
): readonly string[] {
  const lectura = loadCronica(storage);
  if (lectura.kind === "danada" || lectura.kind === "sinAlmacenamiento") return [];
  const r = anotarVistas(lectura.cronica, ids);
  if (r.nuevos.length > 0) saveCronica(storage, r.cronica);
  return r.nuevos;
}

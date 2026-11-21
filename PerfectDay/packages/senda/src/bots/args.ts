/**
 * Argumentos del simulador de La Senda (BRIEF-S §4, S1-02; ESP-012 §9): funciones puras que validan la línea de
 * órdenes de `pnpm --filter @perfectday/sim senda [sendas] [semillaInicial] [politica] [ronda] [fecha]
 * [--modo=permanente|clasico|ambos] [--set ruta=valor]… [--hilos=N]` y aplican los `--set` sobre una copia de la
 * configuración. DEC-038, DEC-080 (el modo es un argumento).
 */
import { POLITICAS } from "./politicas";

/** Modos que juega el simulador: uno de los dos o los dos (un informe por modo). */
export type ModoSim = "permanente" | "clasico" | "ambos";

/** Un `--set ruta=valor`: sobrescribe en memoria un número de senda.json (misma sintaxis de ruta que las ascensiones). */
export interface AjusteSim {
  readonly ruta: string;
  readonly valor: number;
}

export interface SimArgs {
  readonly sendas: number;
  readonly semillaInicial: number;
  /** Nombre de una política de POLITICAS o "todas". */
  readonly politica: string;
  readonly ronda: 1 | 2 | 3;
  /** AAAA-MM-DD, o null para la fecha del sistema (la pone apps/sim: packages/senda no lee el reloj del sistema). */
  readonly fecha: string | null;
  /** Por defecto, "ambos". */
  readonly modo: ModoSim;
  /** En el orden de la línea de órdenes; uno posterior sobre la misma ruta gana. */
  readonly sets: readonly AjusteSim[];
  /** Hilos del simulador; null = los núcleos menos uno (lo decide apps/sim). No cambia el informe. */
  readonly hilos: number | null;
}

export type SimArgsResult =
  | { readonly ok: true; readonly args: SimArgs }
  | { readonly ok: false; readonly code: "ARGUMENTO_INVALIDO"; readonly message: string };

const MAX_SEED = 4_294_967_295;
const MODOS: readonly ModoSim[] = ["permanente", "clasico", "ambos"];
const invalido = (message: string): { ok: false; code: "ARGUMENTO_INVALIDO"; message: string } => ({
  ok: false,
  code: "ARGUMENTO_INVALIDO",
  message,
});
const entero = (s: string): number | null => (/^\d+$/.test(s) ? Number(s) : null);
/** Número decimal con signo (admite «0.5», «-10», «1e3»); null si no lo es. */
const numero = (s: string): number | null =>
  /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i.test(s) && Number.isFinite(Number(s))
    ? Number(s)
    : null;

/** ¿Es una fecha real AAAA-MM-DD? */
function fechaReal(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const bis = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dias = [31, bis ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return dias !== undefined && d >= 1 && d <= dias;
}

/**
 * Partes de una ruta de `--set`: separadas por puntos; «\.» es un punto dentro de una clave (ampliación de R3 para
 * las claves con punto, como `rivales.catalogo.units.unit\.rival_bruto.baseAttrs.VIT`).
 */
export function partesDeRuta(ruta: string): readonly string[] {
  return ruta.split(/(?<!\\)\./).map((k) => k.replaceAll("\\.", "."));
}

/** Un `ruta=valor` de `--set`. */
function ajuste(s: string): AjusteSim | string {
  const i = s.indexOf("=");
  const ruta = i > 0 ? s.slice(0, i) : "";
  const texto = i > 0 ? s.slice(i + 1) : "";
  if (ruta === "" || partesDeRuta(ruta).some((k) => k === ""))
    return `--set necesita ruta=valor: ${s}`;
  const valor = numero(texto);
  if (valor === null) return `--set ${ruta}: el valor debe ser un número: ${texto}`;
  return { ruta, valor };
}

export function parseSimArgs(argv: readonly string[]): SimArgsResult {
  const posicionales: string[] = [];
  const sets: AjusteSim[] = [];
  let modo: ModoSim = "ambos";
  let hilos: number | null = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? "";
    if (a === "--set" || a.startsWith("--set=")) {
      const valor = a === "--set" ? argv[++i] : a.slice("--set=".length);
      if (valor === undefined) return invalido("--set necesita ruta=valor");
      const r = ajuste(valor);
      if (typeof r === "string") return invalido(r);
      sets.push(r);
    } else if (a.startsWith("--modo=")) {
      const m = a.slice("--modo=".length);
      if (!MODOS.includes(m as ModoSim))
        return invalido(`--modo debe ser ${MODOS.join(", ")}: ${m}`);
      modo = m as ModoSim;
    } else if (a.startsWith("--hilos=")) {
      const h = entero(a.slice("--hilos=".length));
      if (h === null || h < 1)
        return invalido(`--hilos debe ser un entero mayor o igual que 1: ${a.slice(8)}`);
      hilos = h;
    } else if (a.startsWith("--")) {
      return invalido(`opción desconocida: ${a}`);
    } else posicionales.push(a);
  }
  if (posicionales.length > 5)
    return invalido(`sobran argumentos: ${posicionales.slice(5).join(" ")}`);
  const [s = "1000", si = "1", politica = "todas", ro = "1", fecha] = posicionales;
  const sendas = entero(s);
  if (sendas === null || sendas < 1)
    return invalido(`sendas debe ser un entero mayor o igual que 1: ${s}`);
  const semillaInicial = entero(si);
  if (semillaInicial === null || semillaInicial + sendas - 1 > MAX_SEED) {
    return invalido(`semillaInicial debe ser un entero entre 0 y ${MAX_SEED - sendas + 1}: ${si}`);
  }
  if (politica !== "todas" && !Object.hasOwn(POLITICAS, politica)) {
    const validas = [...Object.keys(POLITICAS), "todas"].join(", ");
    return invalido(`política desconocida: ${politica} (valores: ${validas})`);
  }
  const ronda = entero(ro);
  if (ronda !== 1 && ronda !== 2 && ronda !== 3) return invalido(`ronda debe ser 1, 2 o 3: ${ro}`);
  if (fecha !== undefined && !fechaReal(fecha)) {
    return invalido(`fecha debe ser una fecha real AAAA-MM-DD: ${fecha}`);
  }
  return {
    ok: true,
    args: { sendas, semillaInicial, politica, ronda, fecha: fecha ?? null, modo, sets, hilos },
  };
}

/**
 * Aplica los `--set` sobre una copia de la configuración en bruto (el JSON de senda.json, antes de
 * `parseSendaConfig`). Cada ruta debe llevar a un número que ya existe, con la sintaxis de ruta de las ascensiones
 * (claves y posiciones de lista separadas por puntos; «\.» para un punto dentro de una clave). No cambia la entrada.
 */
export function aplicarSets(
  config: unknown,
  sets: readonly AjusteSim[],
): { readonly ok: true; readonly config: unknown } | ReturnType<typeof invalido> {
  const copia: unknown = JSON.parse(JSON.stringify(config));
  for (const { ruta, valor } of sets) {
    const partes = [...partesDeRuta(ruta)];
    const campo = partes.pop() as string;
    let obj: unknown = copia;
    for (const k of partes) {
      obj =
        obj !== null && typeof obj === "object" ? (obj as Record<string, unknown>)[k] : undefined;
    }
    const contenedor =
      obj !== null && typeof obj === "object" ? (obj as Record<string, unknown>) : null;
    if (!contenedor || !Object.hasOwn(contenedor, campo) || typeof contenedor[campo] !== "number") {
      return invalido(`--set ${ruta}: la ruta no lleva a un número de la configuración`);
    }
    contenedor[campo] = valor;
  }
  return { ok: true, config: copia };
}

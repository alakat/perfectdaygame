/**
 * Argumentos del simulador de La Senda (BRIEF-S §5): función pura que valida la línea de órdenes de
 * `pnpm --filter @perfectday/sim senda [sendas] [semillaInicial] [politica] [ronda] [fecha]`. DEC-038.
 */
import { POLITICAS } from "./politicas";

export interface SimArgs {
  readonly sendas: number;
  readonly semillaInicial: number;
  /** Nombre de una política de POLITICAS o "todas". */
  readonly politica: string;
  readonly ronda: 1 | 2 | 3;
  /** AAAA-MM-DD, o null para la fecha del sistema (la pone apps/sim: packages/senda no lee el reloj del sistema). */
  readonly fecha: string | null;
}

export type SimArgsResult =
  | { readonly ok: true; readonly args: SimArgs }
  | { readonly ok: false; readonly code: "ARGUMENTO_INVALIDO"; readonly message: string };

const MAX_SEED = 4_294_967_295;
const invalido = (message: string): SimArgsResult => ({
  ok: false,
  code: "ARGUMENTO_INVALIDO",
  message,
});
const entero = (s: string): number | null => (/^\d+$/.test(s) ? Number(s) : null);

/** ¿Es una fecha real AAAA-MM-DD? */
function fechaReal(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const bis = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dias = [31, bis ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return dias !== undefined && d >= 1 && d <= dias;
}

export function parseSimArgs(argv: readonly string[]): SimArgsResult {
  if (argv.length > 5) return invalido(`sobran argumentos: ${argv.slice(5).join(" ")}`);
  const [s = "1000", si = "1", politica = "todas", ro = "1", fecha] = argv;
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
  return { ok: true, args: { sendas, semillaInicial, politica, ronda, fecha: fecha ?? null } };
}

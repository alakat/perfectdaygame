/**
 * Puntuación, guardado y piezas de R3 de La Senda (ESP-009 §3.2, §3.3 regla 5, §4.6 «Puntuación»).
 */
import { stableHash } from "@perfectday/content";
import { z } from "zod";
import { deadline, effectiveConfig } from "./clock";
import type { RunEvent, RunState, SendaCtx } from "./types";

export function runScore(
  ctx: SendaCtx,
  run: RunState,
): {
  readonly total: number;
  readonly lineas: readonly {
    readonly concepto: string;
    readonly cantidad: number;
    readonly puntos: number;
  }[];
  readonly diasPerfectos: number;
  readonly horasDeMargen: number;
  readonly sendaPerfecta: boolean;
} {
  const config = effectiveConfig(ctx, run.ascension);
  const pts = config.puntuacion;
  const ganadas = { batalla: 0, elite: 0, jefe: 0 };
  for (const e of run.cronica) {
    if (e.tipo !== "batallaResuelta" || !e.ganada) continue;
    const t = run.paradas[e.paradaId]?.tipo;
    if (t === "batalla" || t === "elite" || t === "jefe") ganadas[t] += 1;
  }
  const plazo = deadline(ctx, run);
  const horasDeMargen =
    run.resultado === "victoria" && run.reloj < plazo
      ? Math.min(pts.horasDeMargenMax, Math.floor((plazo - run.reloj) / 60))
      : 0;
  const cicatrices = run.compania.reduce((s, u) => s + u.cicatrices.length, 0);
  const maldiciones = run.reliquias.filter(
    (id) => config.reliquias.lista.find((r) => r.id === id)?.clase === "maldicion",
  ).length;
  const lineas = (
    [
      ["batalla", ganadas.batalla, pts.batalla],
      ["elite", ganadas.elite, pts.elite],
      ["jefe", ganadas.jefe, pts.jefe],
      ["diaPerfecto", run.diasPerfectos, pts.diaPerfecto],
      ["horaDeMargen", horasDeMargen, pts.horaDeMargen],
      ["unidadViva", run.compania.length, pts.unidadViva],
      ["cicatriz", cicatrices, pts.cicatriz],
      ["maldicion", maldiciones, pts.maldicion],
      ["muerte", run.muertas.length, pts.muerte],
    ] as const
  ).map(([concepto, cantidad, p]) => ({ concepto, cantidad, puntos: cantidad * p }));
  const sendaPerfecta =
    run.resultado === "victoria" &&
    run.reloj <= plazo &&
    run.muertas.length === 0 &&
    cicatrices === 0 &&
    run.diasCerrados >= 1 &&
    run.diasPerfectos === run.diasCerrados;
  return {
    total: lineas.reduce((s, l) => s + l.puntos, 0),
    lineas,
    diasPerfectos: run.diasPerfectos,
    horasDeMargen,
    sendaPerfecta,
  };
}

export function serializeRun(run: RunState): string {
  return JSON.stringify(run);
}

const num = z.number().finite();
const attrs = z.strictObject({
  ATQ: num,
  DEF: num,
  FUE: num,
  RES: num,
  INI: num,
  VIT: num,
  AM: num,
  MOV: num,
});
const runUnit = z.strictObject({
  key: z.string(),
  unitId: z.string(),
  nombre: z.string(),
  rank: z.number().int(),
  attrs,
  pv: num,
  galones: num,
  cicatrices: z.array(z.strictObject({ id: z.string(), attr: z.string().nullable() })),
  aflicciones: z.array(z.strictObject({ id: z.string(), restantes: num })),
  ensenanzas: z.array(
    z.strictObject({ tipo: z.enum(["arma", "hechizo", "apoyo"]), id: z.string() }),
  ),
  historial: z.strictObject({ batallas: num, bajas: num, masValiosa: num, caidas: num }),
});
const parada = z.strictObject({
  id: z.string(),
  acto: z.number().int(),
  etapa: z.number().int(),
  tipo: z.enum(["batalla", "elite", "jefe", "encrucijada", "campamento", "mercado"]),
  siguientes: z.array(z.strictObject({ a: z.string(), minutos: num })),
  entrada: num.nullable(),
});
const runStateSchema = z.strictObject({
  version: z.literal(1),
  configHash: z.string(),
  seed: z.number().int().min(0),
  companyId: z.string(),
  ascension: z.number().int().min(0),
  dia: z.string().nullable(),
  fase: z.enum([
    "mapa",
    "malEncuentro",
    "despliegue",
    "batalla",
    "botin",
    "ascenso",
    "campamento",
    "mercado",
    "encrucijada",
    "fin",
  ]),
  resultado: z.enum(["en_curso", "victoria", "derrota", "abandono"]),
  paradas: z.record(z.string(), parada),
  visitadas: z.array(z.string()),
  reloj: num,
  ultimaAcampada: num,
  descansoUsado: z.boolean(),
  marchaSiguiente: num,
  malosEncuentrosActo: num,
  diaEnCurso: z.strictObject({ dia: num, batallas: num, caidas: num }),
  diasCerrados: num,
  diasPerfectos: num,
  provisiones: num,
  compania: z.array(runUnit).min(1),
  muertas: z.array(runUnit),
  unidadesCreadas: num,
  reliquias: z.array(z.string()),
  modificadorSiguiente: z.string().nullable(),
  pendiente: z.looseObject({ fase: z.string() }).nullable(),
  cronica: z.array(z.looseObject({ tipo: z.string() })),
});

/** Lee un guardado sin lanzar: FORMATO, VERSION o CONFIG_DISTINTA (ESP-009 §3.3, regla 5). */
export function parseRun(
  ctx: SendaCtx,
  text: string,
): { ok: true; run: RunState } | { ok: false; code: "FORMATO" | "VERSION" | "CONFIG_DISTINTA" } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, code: "FORMATO" };
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw))
    return { ok: false, code: "FORMATO" };
  const v = (raw as { version?: unknown }).version;
  if (typeof v === "number" && v !== 1) return { ok: false, code: "VERSION" };
  const r = runStateSchema.safeParse(raw);
  if (!r.success) return { ok: false, code: "FORMATO" };
  if (r.data.configHash !== stableHash(ctx.config)) return { ok: false, code: "CONFIG_DISTINTA" };
  return { ok: true, run: raw as RunState };
}

/**
 * Desbloqueos que gana esta senda (ESP-008 §10.2), en el orden de `desbloqueos`. El núcleo no los guarda: los
 * conserva el cliente en su crónica y los devuelve a `createRun`.
 */
export function runUnlocks(ctx: SendaCtx, run: RunState): readonly string[] {
  const config = effectiveConfig(ctx, run.ascension);
  const batallas = run.cronica.filter(
    (e): e is Extract<RunEvent, { tipo: "batallaResuelta" }> => e.tipo === "batallaResuelta",
  );
  const actoVencido = (acto: string) => {
    const n = config.actos.findIndex((a) => a.id === acto) + 1;
    return batallas.some((e) => {
      const p = run.paradas[e.paradaId];
      return e.ganada && p?.tipo === "jefe" && p.acto === n;
    });
  };
  return config.desbloqueos
    .filter((d) => {
      const h = d.hito;
      if (h.kind === "actoTerminado") return actoVencido(h.acto);
      if (run.resultado !== "victoria") return false;
      if (h.ascension !== undefined && run.ascension < h.ascension) return false;
      if (h.companyId !== undefined && run.companyId !== h.companyId) return false;
      if (h.sinLuz !== undefined && batallas.some((e) => e.luz === h.sinLuz)) return false;
      return true;
    })
    .map((d) => d.id);
}

/** Texto para compartir. R3; en R1 y R2, "". */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- firma del contrato; llega en R3
export function shareText(_ctx: SendaCtx, _run: RunState): string {
  return "";
}

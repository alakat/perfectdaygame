/** TC-548 (HU-041, feliz y su error) y TC-549 (HU-046, feliz): senda del día y texto para compartir. */
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { createRun, shareText, type RunEvent, type RunState, type SendaCtx } from "../src";
import { newRun, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const ctx = sendaCtx();

describe("TC-548 senda del día", () => {
  it("TC-548 dos sendas con el mismo día y semillas distintas son la misma", () => {
    const a = createRun(ctx, { seed: 1, companyId: "guardia", dia: "2026-11-19" });
    const b = createRun(ctx, { seed: 200, companyId: "guardia", dia: "2026-11-19" });
    if (!a.ok || !b.ok) throw new Error("createRun");
    expect(stableHash(a.run)).toBe(stableHash(b.run));
    expect(a.run.seed).toBe(20261119);
    expect(a.run.dia).toBe("2026-11-19");
    const otro = createRun(ctx, { seed: 1, companyId: "guardia", dia: "2026-11-20" });
    if (!otro.ok) throw new Error("createRun");
    expect(stableHash(otro.run)).not.toBe(stableHash(a.run));
    evidence("TC-548", "senda-del-dia.json", {
      seed: a.run.seed,
      hash: stableHash(a.run),
      otroDia: { seed: otro.run.seed, hash: stableHash(otro.run) },
    });
  });

  it("TC-548 [alternativo] un día con otra forma o que no existe da DIA_INVALIDO sin lanzar", () => {
    const out: Record<string, string> = {};
    for (const dia of ["2026-02-29", "2026-13-01", "2026-11-31", "19-11-2026", "2026-1-9", ""]) {
      const r = createRun(ctx, { seed: 1, companyId: "guardia", dia });
      expect(r.ok === false && r.code).toBe("DIA_INVALIDO");
      out[dia] = r.ok ? "" : r.code;
    }
    expect(createRun(ctx, { seed: 1, companyId: "guardia", dia: "2028-02-29" }).ok).toBe(true);
    evidence("TC-548", "dias-invalidos.json", out);
  });
});

/**
 * Puntuación de prueba: solo puntúa el jefe (1 234 por jefe), para comprobar el separador de miles; multiplicador
 * del modo 1 y franjas de 10 tramos (día de 40 tramos).
 */
const c: SendaCtx = withConfig(ctx, (x) => {
  for (const k of Object.keys(x.puntuacion)) x.puntuacion[k] = 0;
  x.puntuacion.jefe = 1234;
  x.modos.muertePermanente.multPuntuacion = 1;
  x.reloj.tramosPorFranja = 10;
});
const jefeFinal =
  c.config.rivales.plantillas.find((t) => t.tipo === "jefeFinal")?.name ?? "sin jefe final";

/** Senda terminada a medida: batallas ganadas (las de jefe primero), reloj, muertes y días. */
function terminada(o: {
  resultado: "victoria" | "derrota" | "abandono";
  jefes: number;
  batallas: number;
  reloj: number;
  muertas?: number;
  diasCerrados: number;
  diasPerfectos: number;
  dia?: string;
  rivalDerrota?: string;
  muertePermanente?: boolean;
}): RunState {
  const base =
    o.dia === undefined
      ? newRun(c, 77, "guardia", { muertePermanente: o.muertePermanente ?? true })
      : (() => {
          const r = createRun(c, { seed: 1, companyId: "guardia", dia: o.dia });
          if (!r.ok) throw new Error(r.code);
          return r.run;
        })();
  const r = clone(base);
  const ids = Object.values(base.paradas);
  const jefes = ids.filter((p) => p.tipo === "jefe").map((p) => p.id);
  const normales = ids.filter((p) => p.tipo === "batalla").map((p) => p.id);
  const ev = (paradaId: string, ganada: boolean, rival: string): RunEvent => ({
    tipo: "batallaResuelta",
    paradaId,
    ganada,
    motivo: ganada ? "victoria" : "derrota",
    ut: 40,
    rival,
    masValiosa: null,
    reloj: 15,
    luz: "dia",
    tramos: ganada ? 1 : 0,
    asaltos: 1,
    plantillaId: "prueba",
    unidadesRival: 3,
    participantes: [],
  });
  r.cronica = [
    ...jefes.slice(0, o.jefes).map((id) => ev(id, true, "Jefe")),
    ...normales.slice(0, o.batallas - o.jefes).map((id) => ev(id, true, "Patrulla")),
    ...(o.resultado === "derrota" ? [ev(normales.at(-1) ?? "", false, o.rivalDerrota ?? "")] : []),
  ];
  r.resultado = o.resultado;
  r.fase = "fin";
  r.reloj = o.reloj;
  r.muertas = Array.from({ length: o.muertas ?? 0 }, () => base.compania[0]);
  r.diasCerrados = o.diasCerrados;
  r.diasPerfectos = o.diasPerfectos;
  return r as RunState;
}

/** Día 4, ocaso, tramo 7 y día 2, franja de día, tramo 3 (día de 40 tramos: alba, día, ocaso, noche). */
const D4_OCASO_7 = 3 * 40 + 2 * 10 + 6;
const D2_DIA_3 = 1 * 40 + 1 * 10 + 2;

describe("TC-549 texto para compartir", () => {
  const out: Record<string, string> = {};

  it("TC-549 victoria con días perfectos", () => {
    const run = terminada({
      resultado: "victoria",
      jefes: 3,
      batallas: 9,
      reloj: D4_OCASO_7,
      muertas: 1,
      diasCerrados: 3,
      diasPerfectos: 2,
    });
    const t = shareText(c, run);
    expect(t).toBe(
      [
        "PerfectDay · La Senda · muerte permanente · semilla 77",
        `${jefeFinal} vencida el día 4 (ocaso, tramo 7) · 9 batallas · 1 muertes`,
        "2 días perfectos · 3 702 puntos",
      ].join("\n"),
    );
    out.victoria = t;
  });

  it("TC-549 senda perfecta", () => {
    const run = terminada({
      resultado: "victoria",
      jefes: 3,
      batallas: 10,
      reloj: D2_DIA_3,
      diasCerrados: 1,
      diasPerfectos: 1,
    });
    const t = shareText(c, run);
    expect(t).toBe(
      [
        "PerfectDay · La Senda · muerte permanente · semilla 77",
        `${jefeFinal} vencida el día 2 (día, tramo 3) · 10 batallas · 0 muertes`,
        "Senda perfecta · 1 día perfecto · 3 702 puntos",
      ].join("\n"),
    );
    expect(t.endsWith("\n")).toBe(false);
    out.perfecta = t;
  });

  it("TC-549 victoria con un solo día perfecto (sin senda perfecta)", () => {
    const run = terminada({
      resultado: "victoria",
      jefes: 3,
      batallas: 8,
      reloj: D4_OCASO_7,
      diasCerrados: 3,
      diasPerfectos: 1,
    });
    const t = shareText(c, run);
    expect(t.split("\n")[2]).toBe("1 día perfecto · 3 702 puntos");
    out.unDia = t;
  });

  it("TC-549 derrota y abandono", () => {
    const derrota = terminada({
      resultado: "derrota",
      jefes: 1,
      batallas: 4,
      reloj: D2_DIA_3,
      muertas: 2,
      diasCerrados: 1,
      diasPerfectos: 0,
      rivalDerrota: "La Furia",
    });
    expect(shareText(c, derrota)).toBe(
      [
        "PerfectDay · La Senda · muerte permanente · semilla 77",
        "Derrota ante La Furia el día 2 (día, tramo 3) · 4 batallas · 2 muertes",
        "0 días perfectos · 1 234 puntos",
      ].join("\n"),
    );
    const abandono = terminada({
      resultado: "abandono",
      jefes: 0,
      batallas: 2,
      reloj: D2_DIA_3,
      diasCerrados: 1,
      diasPerfectos: 1,
      muertePermanente: false,
    });
    expect(shareText(c, abandono)).toBe(
      [
        "PerfectDay · La Senda · sin muerte permanente · semilla 77",
        "Senda abandonada el día 2 (día, tramo 3) · 2 batallas · 0 muertes",
        "1 día perfecto · 0 puntos",
      ].join("\n"),
    );
    out.derrota = shareText(c, derrota);
    out.abandono = shareText(c, abandono);
  });

  it("TC-549 senda del día; una senda en curso no se comparte", () => {
    const run = terminada({
      resultado: "victoria",
      jefes: 3,
      batallas: 9,
      reloj: D4_OCASO_7,
      diasCerrados: 3,
      diasPerfectos: 0,
      dia: "2026-11-19",
    });
    const t = shareText(c, run);
    expect(t.split("\n")[0]).toBe(
      "PerfectDay · La Senda · muerte permanente · senda del día 2026-11-19",
    );
    expect(t.split("\n")[2]).toBe("0 días perfectos · 3 702 puntos");
    expect(shareText(c, newRun(c, 77))).toBe("");
    out.sendaDelDia = t;
    evidence("TC-549", "textos.json", out);
  });
});

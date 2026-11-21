/**
 * Humo y determinismo de la calibración de R3 del carril S (BRIEF-S §6; ESP-012 §9). TC-800 (feliz): 20 sendas por
 * política y modo con la configuración final de S3-01. TC-801 (feliz): las seis compañías, con todos los desbloqueos,
 * en los dos modos. TC-806 (feliz): humo de la recalibración de cierre (S3-05) con `experiencia.participaApoyo` en su
 * valor final y las enseñanzas de rival finales. TC-803 (feliz): el informe final de R3 (ascensiones 0 a 7) es idéntico
 * byte a byte con 1 y 2 hilos. No comprueban ningún indicador (ESP-012 §8.1). REQ-082.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { POLITICAS, runSenda } from "../src";
import { evidence, sendaCtx } from "./support";

const ctx = sendaCtx();
const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const iniciales = ctx.config.companias.filter((c) => c.desbloqueo === undefined).map((c) => c.id);
const todas = ctx.config.companias.map((c) => c.id);
const desbloqueos = ctx.config.desbloqueos.map((d) => d.id);

/** Juega `n` sendas por política y modo, repartidas entre `companias`; falla con cualquier error o abandono. */
function humo(
  companias: readonly string[],
  n: number,
  politicas: readonly string[] = Object.keys(POLITICAS),
): Record<string, Record<string, number>> {
  const resumen: Record<string, Record<string, number>> = {};
  for (const nombre of politicas) {
    const politica = POLITICAS[nombre];
    if (!politica) throw new Error(nombre);
    for (const muertePermanente of [true, false]) {
      const r = { victoria: 0, derrota: 0, batallas: 0, asaltos: 0, atascadas: 0 };
      for (let seed = 1; seed <= n; seed++) {
        const companyId = companias[(seed - 1) % companias.length] ?? "guardia";
        const s = runSenda(ctx, { seed, companyId, politica, muertePermanente, desbloqueos });
        expect(s.error, `${nombre} ${companyId} ${seed}`).toBeNull();
        expect(s.run?.fase).toBe("fin");
        expect(s.run?.companyId).toBe(companyId);
        expect(s.run?.muertePermanente).toBe(muertePermanente);
        expect(["victoria", "derrota"]).toContain(s.run?.resultado);
        expect(s.acciones.some((a) => a.type === "abandonar")).toBe(false);
        for (const b of s.batallas) expect(b.metricas).toHaveLength(b.asaltos);
        r[s.run?.resultado as "victoria" | "derrota"] += 1;
        r.batallas += s.batallas.length;
        r.asaltos += s.batallas.reduce((x, b) => x + b.asaltos, 0);
        r.atascadas += s.batallas.filter((b) => b.atascada).length;
      }
      resumen[`${nombre}/${muertePermanente ? "permanente" : "clasico"}`] = r;
    }
  }
  return resumen;
}

/** Números calibrados que se dejan en la evidencia (no se comprueban). */
const calibrados = () => {
  const c = ctx.config;
  return {
    supervivencia: c.compania.supervivencia,
    preciosPlaza: c.compania.preciosPlaza,
    rivales: {
      presupuestoBase: c.rivales.presupuestoBase,
      presupuestoPorParada: c.rivales.presupuestoPorParada,
      maxPorClase: c.rivales.maxPorClase,
      unidadesMin: c.rivales.unidadesMin,
      unidadesMax: c.rivales.unidadesMax,
    },
    reloj: { utPorTramo: c.reloj.utPorTramo, plazo: c.reloj.plazo, marchas: c.reloj.marchas },
    luz: c.luz.reglas,
    economia: c.economia,
    experiencia: c.experiencia,
    ensenables: c.rivales.ensenables,
    hitoNoctambulos: c.desbloqueos.find(
      (d) => d.hito.kind === "victoria" && d.hito.batallasConLuz !== undefined,
    )?.hito,
  };
};

describe("TC-800 humo de la configuración final de S3-01", () => {
  it("TC-800 20 sendas por política y modo con el senda.json real: sin error, sin abandonar y con métricas por asalto", () => {
    const resumen = humo(iniciales, 20);
    evidence("TC-800", "humo.json", { calibrados: calibrados(), porPoliticaYModo: resumen });
  }, 600_000);
});

describe("TC-801 las seis compañías con todos los desbloqueos", () => {
  it("TC-801 «cauto» y «codicioso» juegan 3 sendas por compañía (las seis) y modo sin error", () => {
    expect(todas).toHaveLength(6);
    const resumen = humo(
      todas.flatMap((c) => [c, c, c]),
      18,
      ["cauto", "codicioso"],
    );
    evidence("TC-801", "seis-companias.json", { companias: todas, porPoliticaYModo: resumen });
  }, 600_000);
});

describe("TC-806 humo de la recalibración de cierre", () => {
  it("TC-806 con participaApoyo y las enseñanzas de rival finales, 10 sendas por política y modo sin error", () => {
    expect(typeof ctx.config.experiencia.participaApoyo).toBe("boolean");
    expect(ctx.config.rivales.ensenables.length).toBeGreaterThan(0);
    const resumen = humo(iniciales, 10);
    evidence("TC-806", "humo.json", {
      participaApoyo: ctx.config.experiencia.participaApoyo,
      calibrados: calibrados(),
      porPoliticaYModo: resumen,
    });
  }, 600_000);
});

describe("TC-803 determinismo del informe final", () => {
  it("TC-803 el informe de R3 (ascensiones 0 a 7, seis compañías) es idéntico byte a byte con 1 y 2 hilos", () => {
    const FECHA = "1999-01-02";
    const ficheros = ["json", "md"].map((ext) =>
      join(PROJECT, "tests/results/senda-balance", `${FECHA}-v2-r3-permanente.${ext}`),
    );
    const carpeta = join(
      PROJECT,
      "tests/evidence",
      new Date().toISOString().slice(0, 10),
      "TC-803",
    );
    mkdirSync(carpeta, { recursive: true });
    const simular = (hilos: number) =>
      spawnSync(
        "pnpm",
        [
          "--silent",
          "--filter",
          "@perfectday/sim",
          "senda",
          "1",
          "1",
          "todas",
          "3",
          FECHA,
          "--modo=permanente",
          `--hilos=${hilos}`,
        ],
        { cwd: PROJECT, encoding: "utf8" },
      );
    try {
      const uno = simular(1);
      expect(uno.status, uno.stderr).toBe(0);
      const conUno = ficheros.map((f) => readFileSync(f, "utf8"));
      const dos = simular(2);
      expect(dos.status, dos.stderr).toBe(0);
      const conDos = ficheros.map((f) => readFileSync(f, "utf8"));
      expect(conDos).toEqual(conUno);
      const json = JSON.parse(conUno[0] ?? "{}") as {
        ascensiones: number[];
        tablaFinal: { numero: number }[];
      };
      expect(json.ascensiones).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      expect(json.tablaFinal.map((f) => f.numero)).toEqual(
        Array.from({ length: 35 }, (_, i) => i + 1),
      );
      for (const f of ficheros) copyFileSync(f, join(carpeta, f.split("/").pop() ?? "informe"));
      evidence("TC-803", "determinismo.json", {
        identicos: true,
        bytes: conUno.map((x) => x.length),
      });
    } finally {
      for (const f of ficheros) rmSync(f, { force: true });
    }
  }, 600_000);
});

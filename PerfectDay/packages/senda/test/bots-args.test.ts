/**
 * TC-648 (feliz): argumentos v2 del simulador (`--modo`, `--set`, `--hilos`), `--set` sobre una copia de la
 * configuración y el informe idéntico byte a byte con 1 y 2 hilos. TC-649 (alternativo): `--set` con una ruta que no
 * existe o un valor no numérico y `--hilos` no válido dan un error claro y el simulador sale con código distinto de 0.
 * REQ-082, ESP-012 §9, BRIEF-S §4 (S1-02).
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { aplicarSets, parseSendaConfig, parseSimArgs, runSenda, cauto } from "../src";
import { evidence, sendaCtx } from "./support";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const crudo = (): Record<string, unknown> =>
  JSON.parse(readFileSync(join(PROJECT, "packages/content/data/senda.json"), "utf8"));
/** Fecha ficticia de los informes que escriben estos tests (se borran al terminar). */
const FECHA = "1999-01-01";

/** Lanza el simulador como lo haría una persona; devuelve el código de salida y la salida de error. */
function simular(args: readonly string[]): { status: number | null; stderr: string } {
  const r = spawnSync("pnpm", ["--silent", "--filter", "@perfectday/sim", "senda", ...args], {
    cwd: PROJECT,
    encoding: "utf8",
  });
  return { status: r.status, stderr: r.stderr };
}
const informes = (modo: string) =>
  ["json", "md"].map((ext) =>
    join(PROJECT, "tests/results/senda-balance", `${FECHA}-v2-r1-${modo}.${ext}`),
  );

describe("TC-648 argumentos v2 del simulador", () => {
  it("TC-648 --modo, --set (las dos formas) y --hilos se leen junto a los cinco posicionales", () => {
    const r = parseSimArgs([
      "200",
      "5",
      "cauto",
      "1",
      "2026-11-20",
      "--modo=permanente",
      "--set",
      "reloj.utPorTramo=12",
      "--set=experiencia.umbrales.2=50",
      "--hilos=2",
      "--set",
      "rivales.plantillas.0.mult=0.5",
    ]);
    expect(r).toEqual({
      ok: true,
      args: {
        sendas: 200,
        semillaInicial: 5,
        politica: "cauto",
        ronda: 1,
        fecha: "2026-11-20",
        modo: "permanente",
        sets: [
          { ruta: "reloj.utPorTramo", valor: 12 },
          { ruta: "experiencia.umbrales.2", valor: 50 },
          { ruta: "rivales.plantillas.0.mult", valor: 0.5 },
        ],
        hilos: 2,
      },
    });
    for (const ronda of ["1", "2", "3"])
      expect(parseSimArgs(["5", "1", "todas", ronda]).ok).toBe(true);
    expect(parseSimArgs(["--modo=clasico"]).ok && parseSimArgs(["--modo=clasico"])).toMatchObject({
      args: { modo: "clasico", sendas: 1000 },
    });
    evidence("TC-648", "argumentos.json", r);
  });

  it("TC-648 aplicarSets cambia la copia, no el original, y la configuración resultante es válida y se usa", () => {
    const original = crudo();
    const antes = JSON.stringify(original);
    const r = aplicarSets(original, [
      { ruta: "reloj.utPorTramo", valor: 15 },
      { ruta: "experiencia.umbrales.2", valor: 50 },
      { ruta: "reloj.utPorTramo", valor: 12 },
    ]);
    expect(JSON.stringify(original)).toBe(antes);
    if (!r.ok) throw new Error(r.message);
    const cfg = parseSendaConfig(r.config);
    if (!cfg.ok) throw new Error(JSON.stringify(cfg.errors));
    // El último --set sobre la misma ruta gana.
    expect(cfg.config.reloj.utPorTramo).toBe(12);
    expect(cfg.config.experiencia.umbrales["2"]).toBe(50);
    // Con la configuración cambiada, la senda la usa (los tramos de batalla dependen de utPorTramo).
    const ctx = sendaCtx();
    const conSets = { ...ctx, config: cfg.config };
    const a = runSenda(ctx, { seed: 4, companyId: "guardia", politica: cauto });
    const b = runSenda(conSets, { seed: 4, companyId: "guardia", politica: cauto });
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();
    evidence("TC-648", "aplicar-sets.json", {
      utPorTramo: cfg.config.reloj.utPorTramo,
      umbral2: cfg.config.experiencia.umbrales["2"],
      relojFinal: { original: a.run?.reloj, conSets: b.run?.reloj },
    });
  });

  it("TC-648 --set admite claves con punto escapadas con «\\.» (ampliación de R3 para los duelos del catálogo de rivales)", () => {
    const original = crudo();
    const ruta = "rivales.catalogo.units.unit\\.rival_bruto.baseAttrs.VIT";
    const leida = parseSimArgs([`--set=${ruta}=7`]);
    if (!leida.ok) throw new Error(leida.message);
    expect(leida.args.sets).toEqual([{ ruta, valor: 7 }]);
    const r = aplicarSets(original, leida.args.sets);
    if (!r.ok) throw new Error(r.message);
    const cfg = parseSendaConfig(r.config);
    if (!cfg.ok) throw new Error(JSON.stringify(cfg.errors));
    expect(cfg.config.rivales.catalogo.units["unit.rival_bruto"]?.baseAttrs.VIT).toBe(7);
    // Sin escape, la clave con punto no existe: error claro.
    const sinEscape = aplicarSets(original, [
      { ruta: "rivales.catalogo.units.unit.rival_bruto.baseAttrs.VIT", valor: 7 },
    ]);
    expect(sinEscape.ok).toBe(false);
    evidence("TC-648", "set-con-escape.json", { ruta, vit: 7 });
  });

  it("TC-648 el informe con --hilos=1 y con --hilos=2 es idéntico byte a byte, en los dos modos", () => {
    const carpeta = join(
      PROJECT,
      "tests/evidence",
      new Date().toISOString().slice(0, 10),
      "TC-648",
    );
    mkdirSync(carpeta, { recursive: true });
    const leer = () =>
      ["permanente", "clasico"].flatMap((m) => informes(m).map((f) => readFileSync(f, "utf8")));
    const args = ["3", "1", "todas", "1", FECHA, "--set", "reloj.utPorTramo=12"];
    try {
      const uno = simular([...args, "--hilos=1"]);
      expect(uno.status, uno.stderr).toBe(0);
      const conUno = leer();
      for (const f of informes("permanente"))
        copyFileSync(f, join(carpeta, `hilos-1-${f.split("/").pop()}`));
      const dos = simular([...args, "--hilos=2"]);
      expect(dos.status, dos.stderr).toBe(0);
      const conDos = leer();
      for (const f of informes("permanente"))
        copyFileSync(f, join(carpeta, `hilos-2-${f.split("/").pop()}`));
      expect(conDos).toEqual(conUno);
      expect(conUno[0]).toContain('"modo": "permanente"');
      expect(conUno[0]).toContain('"ruta": "reloj.utPorTramo"');
      evidence("TC-648", "hilos.json", {
        ficheros: ["permanente", "clasico"].flatMap((m) =>
          informes(m).map((f) => f.split("/").pop()),
        ),
        identicos: true,
        bytes: conUno.map((x) => x.length),
      });
    } finally {
      for (const m of ["permanente", "clasico"])
        for (const f of informes(m)) rmSync(f, { force: true });
    }
  }, 600_000); // ola 7: sendas tres veces más largas
});

describe("TC-649 argumentos no válidos del simulador", () => {
  it("TC-649 [alternativo] --set sin ruta, con valor no numérico, --hilos no entero positivo, --modo y opciones desconocidas: error claro", () => {
    const malos: Record<string, readonly string[]> = {
      "set sin igual": ["--set", "reloj.utPorTramo"],
      "set sin ruta": ["--set", "=3"],
      "set sin valor": ["--set"],
      "set no numérico": ["--set", "reloj.utPorTramo=diez"],
      "hilos cero": ["--hilos=0"],
      "hilos decimal": ["--hilos=1.5"],
      "hilos texto": ["--hilos=dos"],
      modo: ["--modo=mixto"],
      "opción desconocida": ["--rapido"],
    };
    const mensajes: Record<string, string> = {};
    for (const [nombre, argv] of Object.entries(malos)) {
      const r = parseSimArgs(argv);
      expect(r.ok, nombre).toBe(false);
      if (!r.ok) {
        expect(r.code).toBe("ARGUMENTO_INVALIDO");
        mensajes[nombre] = r.message;
      }
    }
    expect(mensajes["set no numérico"]).toMatch(
      /^--set reloj.utPorTramo: el valor debe ser un número/,
    );
    expect(mensajes["hilos cero"]).toMatch(/^--hilos debe ser un entero mayor o igual que 1/);
    expect(mensajes.modo).toMatch(/^--modo debe ser permanente, clasico, ambos/);
    evidence("TC-649", "argumentos.json", mensajes);
  });

  it("TC-649 [alternativo] aplicarSets rechaza una ruta que no existe o que no lleva a un número", () => {
    const original = crudo();
    for (const ruta of [
      "reloj.noExiste",
      "noExiste.plazo",
      "reloj",
      "rivales.unidadDeRelleno",
      "reloj.marchas.9",
    ]) {
      const r = aplicarSets(original, [{ ruta, valor: 1 }]);
      expect(r.ok, ruta).toBe(false);
      if (!r.ok)
        expect(r.message).toBe(`--set ${ruta}: la ruta no lleva a un número de la configuración`);
    }
  });

  it("TC-649 [alternativo] el simulador sale con código distinto de 0 y no escribe informe", () => {
    const salidas: Record<string, { status: number | null; stderr: string }> = {};
    for (const [nombre, extra] of [
      ["ruta inexistente", ["--set", "reloj.noExiste=3"]],
      ["valor no numérico", ["--set", "reloj.utPorTramo=diez"]],
      ["hilos no válido", ["--hilos=0"]],
      ["configuración inválida", ["--set", "reloj.tramosPorFranja=0"]],
    ] as const) {
      const r = simular(["1", "1", "cauto", "1", FECHA, ...extra]);
      expect(r.status, nombre).not.toBe(0);
      expect(r.stderr).toMatch(/Argumento no válido/);
      salidas[nombre] = { status: r.status, stderr: r.stderr.trim().split("\n")[0] ?? "" };
    }
    for (const f of [...informes("permanente"), ...informes("clasico")])
      expect(existsSync(f)).toBe(false);
    evidence("TC-649", "simulador.json", salidas);
  }, 120_000);
});

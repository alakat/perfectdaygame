/**
 * CLI de migración del contenido original (T1.2, HU-015, DEC-007, DEC-018).
 *
 *   pnpm --filter @perfectday/content migrate [-- --src <dir> --out <dir> --report <fichero.md>]
 *
 * Valida el catálogo resultante con loadCatalog y cada mapa con tryLoadTiledMap ANTES de escribir; si algo falla,
 * sale con código 1, nombra el fichero culpable y no escribe nada (nunca un catálogo parcial).
 */
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "../src/catalog";
import { tryLoadTiledMap } from "../src/tiled";
import { migrateOriginal } from "./migrate/migrate";
import { MigrationError } from "./migrate/properties";

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT = resolve(PKG, "../..");

export interface CliOptions {
  readonly src: string;
  readonly out: string;
  readonly report?: string;
}

export function defaultOptions(): CliOptions {
  const date = new Date().toISOString().slice(0, 10);
  return {
    src: join(PROJECT, "PerfectDay_MinisDatabase/src/main/data"),
    out: join(PKG, "data"),
    report: join(PROJECT, "tests/evidence", date, "migracion", "informe-migracion.md"),
  };
}

export function parseArgs(argv: readonly string[]): CliOptions {
  const opts: { src: string; out: string; report?: string } = { ...defaultOptions() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = argv[i + 1];
    if (a === "--") continue;
    if ((a === "--src" || a === "--out" || a === "--report") && v !== undefined) {
      opts[a.slice(2) as "src" | "out" | "report"] = resolve(v);
      i++;
    } else {
      throw new Error(`argumento desconocido: ${a ?? ""}`);
    }
  }
  return opts;
}

/** Escribe todos los ficheros o ninguno: primero temporales, luego renombra. */
function writeAll(files: readonly [string, string][]): void {
  const tmp: [string, string][] = [];
  try {
    for (const [path, content] of files) {
      mkdirSync(dirname(path), { recursive: true });
      const t = `${path}.tmp-${process.pid}`;
      writeFileSync(t, content);
      tmp.push([t, path]);
    }
    for (const [t, path] of tmp) renameSync(t, path);
  } catch (e) {
    for (const [t] of tmp) rmSync(t, { force: true });
    throw e;
  }
}

export function run(
  opts: CliOptions,
  log: (s: string) => void = console.log,
  error: (s: string) => void = console.error,
): number {
  let result;
  try {
    result = migrateOriginal(opts.src);
  } catch (e) {
    if (e instanceof MigrationError) {
      error(`ERROR de migración en ${e.file}: ${e.reason}`);
      return 1;
    }
    error(`ERROR inesperado: ${(e as Error).message}`);
    return 2;
  }

  const loaded = loadCatalog(result.catalog, { file: "data/catalog.json" });
  if (!loaded.ok) {
    for (const e of loaded.errors)
      error(`ERROR de catálogo ${e.file ?? ""} ${e.path} [${e.code}]: ${e.message}`);
    return 1;
  }
  for (const m of result.maps) {
    const r = tryLoadTiledMap(m.tmj, loaded.catalog, { file: `data/maps/${m.fileName}` });
    if (!r.ok) {
      for (const e of r.errors)
        error(`ERROR de mapa ${e.file ?? ""} ${e.path} [${e.code}]: ${e.message}`);
      return 1;
    }
  }

  const files: [string, string][] = [
    [join(opts.out, "catalog.json"), `${JSON.stringify(result.catalog, null, 2)}\n`],
    ...result.maps.map((m): [string, string] => [
      join(opts.out, "maps", m.fileName),
      `${JSON.stringify(m.tmj, null, 2)}\n`,
    ]),
  ];
  if (opts.report !== undefined) files.push([opts.report, result.report]);
  writeAll(files);

  log(`Catálogo ${loaded.catalog.version} (${loaded.hash}) → ${join(opts.out, "catalog.json")}`);
  for (const m of result.maps) log(`Mapa ${m.id} → ${join(opts.out, "maps", m.fileName)}`);
  if (opts.report !== undefined) log(`Informe de diferencias → ${opts.report}`);
  return 0;
}

const isMain =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let code: number;
  try {
    code = run(parseArgs(process.argv.slice(2)));
  } catch (e) {
    console.error(`ERROR: ${(e as Error).message}`);
    code = 2;
  }
  process.exit(code);
}

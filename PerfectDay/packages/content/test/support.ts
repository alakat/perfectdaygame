/** Utilidades de test del paquete content: rutas, catálogo migrado y evidencias (DEC-023). */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PKG = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PROJECT = resolve(PKG, "../..");
export const ORIGINAL_DATA = join(PROJECT, "PerfectDay_MinisDatabase/src/main/data");
export const CATALOG_JSON = join(PKG, "data/catalog.json");
export const MAPS_DIR = join(PKG, "data/maps");

/** Catálogo de autoría versionado (data/catalog.json), copia profunda para mutarlo en cada test. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- los tests mutan el JSON libremente
export function migratedRaw(): Record<string, any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return JSON.parse(readFileSync(CATALOG_JSON, "utf8")) as Record<string, any>;
}

/** Guarda una evidencia en tests/evidence/<AAAA-MM-DD>/<TC>/<nombre>. */
export function evidence(tc: string, name: string, content: unknown): string {
  const date = new Date().toISOString().slice(0, 10);
  const file = join(PROJECT, "tests/evidence", date, tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
  );
  return file;
}

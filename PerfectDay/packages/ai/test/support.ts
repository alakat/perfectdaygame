import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, type Catalog, type GameMap } from "@perfectday/content";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");

export function migratedCatalog(): Catalog {
  const r = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.catalog;
}

export function originalMap(catalog: Catalog): GameMap {
  return loadTiledMap(
    JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
    catalog,
  );
}

/** Evidencia en tests/evidence/<AAAA-MM-DD>/<TC>/<nombre> (DEC-023). */
export function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
  );
}

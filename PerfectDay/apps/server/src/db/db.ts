// T3.1: persistencia SQLite con el módulo nativo node:sqlite (Node ≥ 24) y Drizzle ORM vía el driver sqlite-proxy.
// Sin dependencias nativas que compilar (better-sqlite3), que el monorepo bloquea (onlyBuiltDependencies) y que
// complican la imagen Docker alpine. node:sqlite es síncrono: el proxy solo lo envuelve en promesas.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { drizzle, type SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema";

export type Db = SqliteRemoteDatabase<typeof schema>;

export interface Database {
  readonly db: Db;
  readonly raw: DatabaseSync;
  close(): void;
}

export function openDatabase(file: string): Database {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(raw);
  const db = drizzle(
    async (sql, params, method) => {
      const stmt = raw.prepare(sql);
      const args = params as SQLInputValue[];
      if (method === "run") {
        stmt.run(...args);
        return { rows: [] };
      }
      stmt.setReturnArrays(true);
      if (method === "get") {
        const row = stmt.get(...args) as unknown;
        return { rows: row as unknown[] };
      }
      return { rows: stmt.all(...args) as unknown[] };
    },
    { schema },
  );
  return { db, raw, close: () => raw.close() };
}

function migrate(raw: DatabaseSync): void {
  const row = raw.prepare("PRAGMA user_version").get() as { user_version: number };
  for (let v = row.user_version; v < schema.MIGRATIONS.length; v++) {
    raw.exec("BEGIN");
    try {
      raw.exec(schema.MIGRATIONS[v] as string);
      raw.exec(`PRAGMA user_version = ${v + 1}`);
      raw.exec("COMMIT");
    } catch (e) {
      raw.exec("ROLLBACK");
      throw e;
    }
  }
}

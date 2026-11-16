// T3.1 (REQ-038, DEC-017): esquema SQLite con Drizzle. Usuarios, identidades OAuth, sesiones y registros de partida.
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  alias: text("alias").notNull(),
  /** Alias normalizado (minúsculas, sin espacios repetidos): único. */
  aliasKey: text("alias_key").notNull().unique(),
  /** 0 mientras el alias sea el provisional asignado al crear la cuenta. */
  aliasChosen: integer("alias_chosen", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

/** Una identidad por proveedor (google | discord | fake) y sujeto del proveedor. */
export const identities = sqliteTable(
  "identities",
  {
    provider: text("provider").notNull(),
    subject: text("subject").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    displayName: text("display_name").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.subject] }), index("identities_user").on(t.userId)],
);

/** Sesiones: se guarda el hash SHA-256 del identificador, nunca el valor de la cookie. */
export const sessions = sqliteTable(
  "sessions",
  {
    idHash: text("id_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    provider: text("provider").notNull(),
    expiresAt: integer("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (t) => [index("sessions_user").on(t.userId)],
);

/** Registro de partida (DEC-009, DEC-031): el JSON completo es la fuente de verdad de la repetición. */
export const matches = sqliteTable("matches", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  endedAt: text("ended_at"),
  userA: text("user_a"),
  userB: text("user_b"),
  winner: text("winner"),
  record: text("record").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/** DDL equivalente (migración 1). Se aplica con PRAGMA user_version; sin drizzle-kit en tiempo de ejecución. */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE users (
     id TEXT PRIMARY KEY,
     alias TEXT NOT NULL,
     alias_key TEXT NOT NULL UNIQUE,
     alias_chosen INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   );
   CREATE TABLE identities (
     provider TEXT NOT NULL,
     subject TEXT NOT NULL,
     user_id TEXT NOT NULL REFERENCES users(id),
     display_name TEXT NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (provider, subject)
   );
   CREATE INDEX identities_user ON identities(user_id);
   CREATE TABLE sessions (
     id_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id),
     provider TEXT NOT NULL,
     expires_at INTEGER NOT NULL,
     created_at TEXT NOT NULL
   );
   CREATE INDEX sessions_user ON sessions(user_id);
   CREATE TABLE matches (
     id TEXT PRIMARY KEY,
     created_at TEXT NOT NULL,
     ended_at TEXT,
     user_a TEXT,
     user_b TEXT,
     winner TEXT,
     record TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );`,
];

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

/**
 * F4 (DEC-037): versiones inmutables de unidades publicadas. Una fila por versión con el paquete RESUELTO (unidad +
 * armas/hechizos/apoyos nuevos con sus ids definitivos, autoría y versión), tal como entra en el catálogo vigente.
 */
export const unitVersions = sqliteTable(
  "unit_versions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    unitId: text("unit_id").notNull(),
    version: integer("version").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    bundleJson: text("bundle_json").notNull(),
    minCost: integer("min_cost").notNull(),
    createdAt: text("created_at").notNull(),
    /** Migración 3 (DEC-041): descripciones del autor por id definitivo, para el historial de publicaciones. */
    notesJson: text("notes_json"),
  },
  (t) => [index("unit_versions_author").on(t.authorId)],
);

/** F4 (DEC-036): instantáneas de catálogo (catálogo resuelto por hash) para preparar y repetir partidas. */
export const catalogSnapshots = sqliteTable("catalog_snapshots", {
  hash: text("hash").primaryKey(),
  json: text("json").notNull(),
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
  // Migración 2 (F4, DEC-036, DEC-037): unidades publicadas (versiones inmutables) e instantáneas de catálogo.
  `CREATE TABLE unit_versions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     unit_id TEXT NOT NULL,
     version INTEGER NOT NULL,
     author_id TEXT NOT NULL REFERENCES users(id),
     bundle_json TEXT NOT NULL,
     min_cost INTEGER NOT NULL,
     created_at TEXT NOT NULL,
     UNIQUE (unit_id, version)
   );
   CREATE INDEX unit_versions_author ON unit_versions(author_id);
   CREATE TRIGGER unit_versions_inmutables BEFORE UPDATE ON unit_versions
   BEGIN SELECT RAISE(ABORT, 'las versiones de unidad son inmutables (DEC-037)'); END;
   CREATE TABLE catalog_snapshots (
     hash TEXT PRIMARY KEY,
     json TEXT NOT NULL
   );`,
  // Migración 3 (DEC-041): descripciones de armas, hechizos y apoyos nuevos (no entran en el catálogo resuelto) para
  // el historial de publicaciones del lobby. NULL en las versiones publicadas antes.
  `ALTER TABLE unit_versions ADD COLUMN notes_json TEXT;
   CREATE INDEX unit_versions_created ON unit_versions(created_at);`,
  // Migración 4 (Ola 1, carril C): clasificación Elo (DEC-046) y usos de unidades publicadas (DEC-047). La
  // clasificación va en tabla aparte (no en users): solo tienen fila las cuentas que han jugado alguna partida
  // puntuada y la tabla de cuentas no se toca. rated_matches impide por clave primaria puntuar dos veces una partida.
  `CREATE TABLE ratings (
     user_id TEXT PRIMARY KEY REFERENCES users(id),
     rating INTEGER NOT NULL,
     wins INTEGER NOT NULL DEFAULT 0,
     losses INTEGER NOT NULL DEFAULT 0,
     draws INTEGER NOT NULL DEFAULT 0,
     games INTEGER NOT NULL DEFAULT 0,
     updated_at TEXT NOT NULL
   );
   CREATE INDEX ratings_rating ON ratings(rating DESC);
   CREATE TABLE rated_matches (
     match_id TEXT PRIMARY KEY,
     user_a TEXT NOT NULL REFERENCES users(id),
     user_b TEXT NOT NULL REFERENCES users(id),
     winner TEXT,
     delta_a INTEGER NOT NULL,
     delta_b INTEGER NOT NULL,
     rating_a INTEGER NOT NULL,
     rating_b INTEGER NOT NULL,
     rated_at TEXT NOT NULL
   );
   CREATE INDEX rated_matches_a ON rated_matches(user_a);
   CREATE INDEX rated_matches_b ON rated_matches(user_b);
   CREATE TABLE unit_uses (
     match_id TEXT NOT NULL,
     user_id TEXT NOT NULL REFERENCES users(id),
     unit_id TEXT NOT NULL,
     used_at TEXT NOT NULL,
     PRIMARY KEY (match_id, user_id, unit_id)
   );
   CREATE INDEX unit_uses_unit ON unit_uses(unit_id);`,
];

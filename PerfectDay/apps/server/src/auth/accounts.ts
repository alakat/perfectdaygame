// T3.1 (REQ-038, HU-024, DEC-017): cuentas sin contraseñas. Un usuario = una o varias identidades OAuth;
// alias visible único elegido por el jugador (provisional hasta que lo elige); sesiones con caducidad en SQLite.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { AliasSchema, type Me } from "@perfectday/protocol";
import { and, eq, lt } from "drizzle-orm";
import type { Db } from "../db/db";
import { identities, sessions, users } from "../db/schema";

export type Provider = Me["provider"];

export interface User {
  readonly id: string;
  readonly alias: string;
  readonly aliasChosen: boolean;
}

export interface SessionUser extends User {
  readonly provider: Provider;
}

export type AliasResult =
  | { ok: true; user: User }
  | { ok: false; code: "ALIAS_INVALIDO" | "ALIAS_OCUPADO"; message: string };

/** Clave de unicidad del alias: sin distinguir mayúsculas ni espacios repetidos. */
export const aliasKey = (alias: string) =>
  alias.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");

const hashId = (id: string) => createHash("sha256").update(id).digest("hex");

export class Accounts {
  constructor(
    private readonly db: Db,
    private readonly sessionTtlMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Inicio de sesión con un proveedor: busca la identidad o crea el usuario con un alias provisional libre. */
  async loginWithIdentity(provider: Provider, subject: string, displayName: string): Promise<User> {
    const found = await this.db
      .select({ id: users.id, alias: users.alias, aliasChosen: users.aliasChosen })
      .from(identities)
      .innerJoin(users, eq(users.id, identities.userId))
      .where(and(eq(identities.provider, provider), eq(identities.subject, subject)))
      .get();
    if (found) return found;
    const id = randomUUID();
    const alias = await this.freeAlias(displayName);
    const at = new Date(this.now()).toISOString();
    await this.db
      .insert(users)
      .values({ id, alias, aliasKey: aliasKey(alias), aliasChosen: false, createdAt: at });
    await this.db.insert(identities).values({
      provider,
      subject,
      userId: id,
      displayName: displayName.slice(0, 100),
      createdAt: at,
    });
    return { id, alias, aliasChosen: false };
  }

  async user(id: string): Promise<User | null> {
    const u = await this.db
      .select({ id: users.id, alias: users.alias, aliasChosen: users.aliasChosen })
      .from(users)
      .where(eq(users.id, id))
      .get();
    return u ?? null;
  }

  async setAlias(userId: string, alias: unknown): Promise<AliasResult> {
    const parsed = AliasSchema.safeParse(alias);
    if (!parsed.success) {
      return {
        ok: false,
        code: "ALIAS_INVALIDO",
        message: parsed.error.issues[0]?.message ?? "alias inválido",
      };
    }
    const value = parsed.data.replace(/\s+/g, " ");
    const key = aliasKey(value);
    const owner = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.aliasKey, key))
      .get();
    if (owner && owner.id !== userId) {
      return { ok: false, code: "ALIAS_OCUPADO", message: `el alias ${value} ya está en uso` };
    }
    await this.db
      .update(users)
      .set({ alias: value, aliasKey: key, aliasChosen: true })
      .where(eq(users.id, userId));
    const u = await this.user(userId);
    return u
      ? { ok: true, user: u }
      : { ok: false, code: "ALIAS_INVALIDO", message: "usuario inexistente" };
  }

  /** Crea una sesión; devuelve el identificador opaco que va (firmado) en la cookie. */
  async createSession(
    userId: string,
    provider: Provider,
  ): Promise<{ id: string; expiresAt: number }> {
    const id = randomBytes(32).toString("base64url");
    const expiresAt = this.now() + this.sessionTtlMs;
    await this.db.insert(sessions).values({
      idHash: hashId(id),
      userId,
      provider,
      expiresAt,
      createdAt: new Date(this.now()).toISOString(),
    });
    return { id, expiresAt };
  }

  async sessionUser(id: string): Promise<SessionUser | null> {
    const row = await this.db
      .select({
        id: users.id,
        alias: users.alias,
        aliasChosen: users.aliasChosen,
        provider: sessions.provider,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.idHash, hashId(id)))
      .get();
    if (!row) return null;
    if (row.expiresAt <= this.now()) {
      await this.deleteSession(id);
      return null;
    }
    return {
      id: row.id,
      alias: row.alias,
      aliasChosen: row.aliasChosen,
      provider: row.provider as Provider,
    };
  }

  async deleteSession(id: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.idHash, hashId(id)));
  }

  async purgeExpired(): Promise<void> {
    await this.db.delete(sessions).where(lt(sessions.expiresAt, this.now()));
  }

  /** Alias provisional a partir del nombre del proveedor: saneado, 3..20 caracteres y libre (sufijo numérico). */
  private async freeAlias(displayName: string): Promise<string> {
    let base = displayName
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}_ -]+/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 16);
    if (base.length < 3) base = "Jugador";
    for (let n = 0; n < 10_000; n++) {
      const candidate = n === 0 ? base : `${base}${n + 1}`;
      const taken = await this.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.aliasKey, aliasKey(candidate)))
        .get();
      if (!taken) return candidate;
    }
    return `Jugador${randomBytes(4).toString("hex")}`;
  }
}

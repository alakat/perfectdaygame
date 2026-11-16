// T3.1 (REQ-038): token de juego corto y firmado (HMAC-SHA256) que las salas Colyseus verifican en onAuth.
// Formato: base64url(JSON {v, uid, alias, exp}) "." base64url(HMAC). Sin estado en servidor; caduca en minutos.
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** Códigos numéricos de los errores de matchmaking de F3 (el `message` del error es el código de F3_ERRORS). */
export const AUTH_ERROR = { NO_AUTENTICADO: 4401, YA_EN_PARTIDA: 4409 } as const;

export interface GameIdentity {
  readonly userId: string;
  readonly alias: string;
}

const PayloadSchema = z.strictObject({
  v: z.literal(1),
  uid: z.string().min(1).max(64),
  alias: z.string().min(1).max(40),
  exp: z.int(),
});

export class GameTokens {
  private readonly key: Buffer;

  constructor(
    secret: string,
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now,
  ) {
    // Clave derivada: el mismo secreto firma cookies, pero con otro propósito.
    this.key = createHmac("sha256", secret).update("perfectday/game-token/v1").digest();
  }

  issue(id: GameIdentity): { token: string; expiresAt: string } {
    const exp = this.now() + this.ttlMs;
    const body = Buffer.from(
      JSON.stringify({ v: 1, uid: id.userId, alias: id.alias, exp }),
    ).toString("base64url");
    return { token: `${body}.${this.sign(body)}`, expiresAt: new Date(exp).toISOString() };
  }

  /** Identidad del token, o null si falta, está manipulado o ha caducado (NO_AUTENTICADO). */
  verify(token: unknown): GameIdentity | null {
    if (typeof token !== "string" || token.length > 1024) return null;
    const [body, sig, extra] = token.split(".");
    if (!body || !sig || extra !== undefined) return null;
    const expected = Buffer.from(this.sign(body));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    let data: unknown;
    try {
      data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    } catch {
      return null;
    }
    const p = PayloadSchema.safeParse(data);
    if (!p.success || p.data.exp <= this.now()) return null;
    return { userId: p.data.uid, alias: p.data.alias };
  }

  private sign(body: string): string {
    return createHmac("sha256", this.key).update(body).digest("base64url");
  }
}

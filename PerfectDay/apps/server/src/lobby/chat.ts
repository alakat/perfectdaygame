// T3.2 (REQ-037, HU-029): chat servido por el propio servidor. Límite de longitud (esquema del protocolo: 200)
// y de frecuencia por jugador con ventana deslizante (CHAT_DEMASIADO_RAPIDO).

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  /** Registra un intento; false si supera `max` en la ventana (el intento rechazado no cuenta). */
  hit(key: string, now: number): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  forget(key: string): void {
    this.hits.delete(key);
  }
}

/** Texto de chat saneado: sin caracteres de control ni espacios sobrantes (el cliente lo pinta como texto). */
export const cleanChatText = (text: string): string =>
  text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

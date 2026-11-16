// T3.2 (REQ-031, HU-025): estado compartido del lobby en memoria del proceso (sin red, testeable).
// - Salas: resumen de cada sala `match`; el lobby solo lista las públicas que esperan rival.
// - Jugadores: conectados al lobby y/o sentados en una partida activa.
// - Partida activa por usuario: un usuario no puede estar en dos partidas activas a la vez (YA_EN_PARTIDA).
import type { LobbyState, PrepPhase } from "@perfectday/protocol";

export interface RoomInfo {
  readonly roomId: string;
  readonly host: string;
  readonly players: number;
  readonly phase: PrepPhase;
  readonly budget: number;
  /** Pública, sin IA y esperando rival (fase LOBBY). */
  readonly listed: boolean;
}

interface Person {
  alias: string;
  lobbyConnections: number;
}

export class LobbyHub {
  private readonly rooms = new Map<string, RoomInfo>();
  private readonly people = new Map<string, Person>();
  /** userId → roomId de la partida activa. */
  private readonly active = new Map<string, string>();
  private readonly listeners = new Set<() => void>();

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private changed() {
    for (const l of this.listeners) l();
  }

  // ── Salas ────────────────────────────────────────────────────────────────
  upsertRoom(info: RoomInfo): void {
    const prev = this.rooms.get(info.roomId);
    this.rooms.set(info.roomId, info);
    if (JSON.stringify(prev) !== JSON.stringify(info)) this.changed();
  }

  removeRoom(roomId: string): void {
    if (this.rooms.delete(roomId)) this.changed();
  }

  // ── Partida activa por usuario (REQ-031) ─────────────────────────────────
  activeRoomOf(userId: string): string | undefined {
    return this.active.get(userId);
  }

  /** Reserva al usuario para la sala; false si ya está en otra partida activa (o en esta misma). */
  claim(userId: string, alias: string, roomId: string): boolean {
    if (this.active.has(userId)) return false;
    this.active.set(userId, roomId);
    this.person(userId, alias);
    this.changed();
    return true;
  }

  release(userId: string, roomId: string): void {
    if (this.active.get(userId) !== roomId) return;
    this.active.delete(userId);
    this.prune(userId);
    this.changed();
  }

  // ── Presencia en el lobby ────────────────────────────────────────────────
  enterLobby(userId: string, alias: string): void {
    this.person(userId, alias).lobbyConnections++;
    this.changed();
  }

  leaveLobby(userId: string): void {
    const p = this.people.get(userId);
    if (!p) return;
    p.lobbyConnections = Math.max(0, p.lobbyConnections - 1);
    this.prune(userId);
    this.changed();
  }

  private person(userId: string, alias: string): Person {
    let p = this.people.get(userId);
    if (!p) {
      p = { alias, lobbyConnections: 0 };
      this.people.set(userId, p);
    }
    p.alias = alias;
    return p;
  }

  private prune(userId: string) {
    const p = this.people.get(userId);
    if (p && p.lobbyConnections === 0 && !this.active.has(userId)) this.people.delete(userId);
  }

  state(): LobbyState {
    return {
      rooms: [...this.rooms.values()]
        .filter((r) => r.listed)
        .map(({ roomId, host, players, phase, budget }) => ({
          roomId,
          host,
          players,
          phase,
          budget,
        })),
      online: [...this.people.entries()]
        .map(([id, p]) => ({ alias: p.alias, inMatch: this.active.has(id) }))
        .sort((a, b) => a.alias.localeCompare(b.alias)),
    };
  }
}

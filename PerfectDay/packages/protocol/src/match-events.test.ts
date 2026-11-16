import { emptyState } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  MatchJoinOptionsSchema,
  RoomEventSchema,
  ServerMessageSchema,
  applyMatchEvent,
  isRoomEvent,
} from "./index";

describe("T2.2 eventos de sala y mensajes nuevos", () => {
  it("MatchAbandoned termina la partida con motivo abandono sin pasar por el núcleo", () => {
    const e = { type: "MatchAbandoned", side: "B", winner: "A", reason: "abandono" } as const;
    expect(RoomEventSchema.safeParse(e).success).toBe(true);
    expect(isRoomEvent(e)).toBe(true);
    const s = applyMatchEvent({ ...emptyState(), status: "playing" }, e);
    expect(s).toMatchObject({ status: "ended", winner: "A", endReason: "abandono", active: null });
  });

  it("ended, welcome ampliado y accepted de duplicado cumplen el esquema", () => {
    const msgs = [
      { type: "ended", payload: { winner: "A", reason: "abandono", lastEventSeq: 40 } },
      { type: "ended", payload: { winner: null, reason: "aniquilacion", lastEventSeq: 3 } },
      {
        type: "welcome",
        payload: {
          side: "B",
          playerName: "bruno",
          protocol: 1,
          matchId: "m",
          lastSeq: -1,
          lastEventSeq: -1,
        },
      },
      { type: "accepted", payload: { seq: 3, lastSeq: 5, duplicate: true } },
      { type: "presence", payload: { side: "A", connected: false, playerName: "ana" } },
    ];
    for (const m of msgs) expect(ServerMessageSchema.safeParse(m).success, m.type).toBe(true);
  });

  it("opciones de sala: nombre obligatorio y saneado, semilla uint32 opcional", () => {
    expect(MatchJoinOptionsSchema.safeParse({ playerName: "Ana Pérez", seed: 7 }).success).toBe(
      true,
    );
    expect(MatchJoinOptionsSchema.safeParse({ playerName: "" }).success).toBe(false);
    expect(MatchJoinOptionsSchema.safeParse({ playerName: "<b>x</b>" }).success).toBe(false);
    expect(MatchJoinOptionsSchema.safeParse({ playerName: "ana", seed: -1 }).success).toBe(false);
    expect(MatchJoinOptionsSchema.safeParse({ playerName: "ana", admin: true }).success).toBe(
      false,
    );
  });
});

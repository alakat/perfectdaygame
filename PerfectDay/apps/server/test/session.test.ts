// T2.2: MatchSession sin red (DEC-029): resincronización, bienvenida, estados previos al inicio y abandono.
import { chooseIntent } from "@perfectday/ai";
import { stableHash } from "@perfectday/content";
import {
  ServerMessageSchema,
  applyMatchEvents,
  publicView,
  type MatchEvent,
} from "@perfectday/protocol";
import { emptyState, type MatchState } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import type { Delivery } from "../src/match/MatchSession";
import { content, envelope, newSession, playLocal } from "./support/local";

/** Reconstruye el estado de un cliente a partir de las entregas de una resincronización desde 0. */
function rebuild(out: readonly Delivery[]): { state: MatchState; next: number } {
  let base: MatchState = emptyState();
  let next = 0;
  for (const d of out) {
    if (d.msg.type === "snapshot") {
      base = d.msg.payload.state as MatchState;
      next = d.msg.payload.lastEventSeq + 1;
    } else if (d.msg.type === "events") {
      const fresh = (d.msg.payload.events as MatchEvent[]).slice(next - d.msg.payload.fromSeq);
      base = applyMatchEvents(base, fresh);
      next += fresh.length;
    }
  }
  return { state: base, next };
}

describe("T2.2 MatchSession (sin red)", () => {
  it("todas las entregas cumplen ServerMessageSchema", () => {
    const s = playLocal(31);
    const out = [...s.welcome("A"), ...s.catchUp("B", 0), ...s.catchUp("A", 5)];
    for (const d of out)
      expect(ServerMessageSchema.safeParse(d.msg).success, d.msg.type).toBe(true);
  });

  it("resync desde 0 con instantáneas reconstruye el estado exacto y reenvía el fin de partida", () => {
    const s = playLocal(32);
    const out = s.catchUp("B", 0);
    const types = out.map((d) => d.msg.type);
    expect(types[0]).toBe("snapshot");
    expect(types.at(-1)).toBe("ended");
    const { state, next } = rebuild(out);
    expect(next).toBe(s.events.length);
    expect(stableHash(publicView(state))).toBe(s.publicStateHash()); // DEC-008: el cliente no recibe semilla ni generador
  });

  it("resync desde un índice intermedio envía solo los eventos que faltan", () => {
    const s = newSession(33, 1000);
    s.start();
    const n = s.events.length;
    const out = s.catchUp("A", n - 2);
    expect(out).toHaveLength(1);
    expect(out[0]?.msg).toMatchObject({ type: "events", payload: { fromSeq: n - 2 } });
    expect((out[0]?.msg.payload as { events: unknown[] }).events).toHaveLength(2);
  });

  it("intención antes de empezar → SALA_NO_JUGANDO; abandono antes de empezar no hace nada", () => {
    const c = content();
    const s = newSession(34);
    const out = s.handle(
      "A",
      envelope(s.matchId, 1, "intent", { intent: { type: "Wait", unitId: "A1" } }),
    );
    expect(out[0]?.msg).toMatchObject({ type: "rejected", payload: { code: "SALA_NO_JUGANDO" } });
    expect(s.abandon("A")).toEqual([]);
    expect(c.catalogHash).toMatch(/^sha256:/);
  });

  it("la bienvenida informa del último seq aceptado para continuar tras recargar", () => {
    const s = newSession(35);
    s.start();
    const st = s.state;
    const side = st?.active ? st.units[st.active.unitId]?.side : undefined;
    if (!st || !side) throw new Error("sin activación");
    s.handle(
      side,
      envelope(s.matchId, 7, "intent", { intent: chooseIntent(st, content().catalog) }),
    );
    const w = s.welcome(side)[0]?.msg;
    expect(w).toMatchObject({ type: "welcome", payload: { side, lastSeq: 7, matchId: s.matchId } });
    expect(w?.type === "welcome" && w.payload.lastEventSeq).toBe(s.events.length - 1);
  });

  it("la presencia solo se avisa al rival cuando cambia", () => {
    const s = newSession(36);
    expect(s.setConnected("B", false)).toEqual([
      {
        to: "A",
        msg: { type: "presence", payload: { side: "B", connected: false, playerName: "bruno" } },
      },
    ]);
    expect(s.setConnected("B", false)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { PROTOCOL_VERSION, ServerMessageSchema, parseClientMessage } from "./index";

const env = (type: string, payload: unknown, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ v: PROTOCOL_VERSION, matchId: "m-1", seq: 3, type, payload, ...extra });

describe("T2.1 mensajes de cliente", () => {
  it("acepta las seis intenciones válidas", () => {
    const intents = [
      { type: "Move", unitId: "A1", to: [2, 3] },
      { type: "Attack", unitId: "A1", actionId: "weapon.blade", target: [2, 4] },
      { type: "Cast", unitId: "B2", spellId: "spell.heal", target: [7, 7] },
      { type: "Wait", unitId: "A1" },
      { type: "EndActivation", unitId: "A1" },
      { type: "Charge", unitId: "A1" },
    ];
    for (const intent of intents) {
      const r = parseClientMessage(env("intent", { intent }));
      expect(r.ok, JSON.stringify(intent)).toBe(true);
    }
    expect(parseClientMessage(env("resync", { fromSeq: 12 })).ok).toBe(true);
  });

  it("TC-143 [protocolo] rechaza versión incompatible, mensaje sin payload y objeto serializado arbitrario", () => {
    const v99 = parseClientMessage(
      env("intent", { intent: { type: "Wait", unitId: "A1" } }, { v: 99 }),
    );
    expect(v99).toMatchObject({ ok: false, code: "VERSION" });
    const sinPayload = parseClientMessage(
      JSON.stringify({ v: PROTOCOL_VERSION, matchId: "m-1", seq: 4, type: "intent" }),
    );
    expect(sinPayload).toMatchObject({ ok: false, code: "ESQUEMA" });
    const arbitrario = parseClientMessage(
      env("intent", {
        intent: {
          type: "Wait",
          unitId: "A1",
          "@class": "java.lang.ProcessBuilder",
          command: ["rm"],
        },
      }),
    );
    expect(arbitrario).toMatchObject({ ok: false, code: "ESQUEMA" });
    // La validación no deja rastro: una intención válida posterior se acepta.
    expect(parseClientMessage(env("intent", { intent: { type: "Wait", unitId: "A1" } })).ok).toBe(
      true,
    );
  });

  it("rechaza tipos desconocidos, coordenadas fuera de rango, ids mal formados y JSON roto", () => {
    expect(parseClientMessage(env("hack", {}))).toMatchObject({
      ok: false,
      code: "ESQUEMA",
      seq: 3,
    });
    expect(
      parseClientMessage(env("intent", { intent: { type: "Move", unitId: "A1", to: [-1, 2] } })).ok,
    ).toBe(false);
    expect(
      parseClientMessage(env("intent", { intent: { type: "Move", unitId: "A1", to: [1.5, 2] } }))
        .ok,
    ).toBe(false);
    expect(
      parseClientMessage(env("intent", { intent: { type: "Wait", unitId: "../etc" } })).ok,
    ).toBe(false);
    expect(
      parseClientMessage(
        env("intent", {
          intent: { type: "Attack", unitId: "A1", actionId: "unit.x", target: [1, 1] },
        }),
      ).ok,
    ).toBe(false);
    expect(parseClientMessage("{roto")).toMatchObject({ ok: false, code: "ESQUEMA" });
    expect(parseClientMessage("null")).toMatchObject({ ok: false });
  });
});

describe("T2.1 mensajes de servidor", () => {
  it("valida la forma de los mensajes del servidor", () => {
    expect(
      ServerMessageSchema.safeParse({
        type: "rejected",
        payload: { seq: 3, code: "NO_ES_TU_TURNO", message: "…" },
      }).success,
    ).toBe(true);
    expect(
      ServerMessageSchema.safeParse({
        type: "events",
        payload: { fromSeq: 0, events: [{ type: "UnitMoved", unitId: "A1" }] },
      }).success,
    ).toBe(true);
    expect(
      ServerMessageSchema.safeParse({
        type: "events",
        payload: { fromSeq: 0, events: [{ unitId: "A1" }] },
      }).success,
    ).toBe(false);
  });
});

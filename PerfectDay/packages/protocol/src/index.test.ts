import { describe, expect, it } from "vitest";
import { PROTOCOL_VERSION, parseEnvelope } from "./index";

const valido = {
  v: PROTOCOL_VERSION,
  matchId: "m-1",
  seq: 0,
  type: "intent.move",
  payload: { x: 1 },
};

describe("protocolo (TC-023)", () => {
  it("acepta un sobre válido", () => {
    const r = parseEnvelope(JSON.stringify(valido));
    expect(r.ok).toBe(true);
  });

  it.each([
    ["JSON roto", "{no es json"],
    ["versión distinta", JSON.stringify({ ...valido, v: 99 })],
    ["seq negativo", JSON.stringify({ ...valido, seq: -1 })],
    ["campo desconocido", JSON.stringify({ ...valido, "@class": "java.lang.Runtime" })],
    ["falta matchId", JSON.stringify({ v: 1, seq: 0, type: "a", payload: null })],
  ])("rechaza: %s", (_caso, raw) => {
    const r = parseEnvelope(raw);
    expect(r.ok).toBe(false);
  });
});

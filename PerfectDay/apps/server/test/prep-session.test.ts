// T3.2: PrepSession sin red (DEC-029: la lógica de preparación se prueba sin Colyseus) con reloj inyectado.
// Resolución de cada tiempo límite (REQ-032), errores de fase y de anfitrión, y salidas durante la preparación.
import {
  PROTOCOL_VERSION,
  PrepStateSchema,
  type PrepPhase,
  type PrepState,
} from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import { DEFAULT_PREP_TIMEOUTS_S, type TimedPhase } from "../src/config";
import { PrepSession, type Out } from "../src/match/PrepSession";
import { content } from "./support/local";
import { SLICE_ARMY } from "./support/prep";

const TIMEOUTS = Object.fromEntries(
  Object.keys(DEFAULT_PREP_TIMEOUTS_S).map((k) => [k, 1000]),
) as Record<TimedPhase, number>;

function setup() {
  let now = 1_000_000;
  const s = new PrepSession({
    matchId: "m1",
    config: { visibility: "publica", vsAi: false },
    content: content(),
    timeoutsMs: TIMEOUTS,
    seed: 1,
    chatMax: 2,
    chatWindowMs: 1000,
    now: () => now,
  });
  let seq = 0;
  const send = (side: "A" | "B", type: string, payload: unknown = {}) =>
    s.handle(
      side,
      JSON.stringify({ v: PROTOCOL_VERSION, matchId: "m1", seq: ++seq, type, payload }),
    );
  const advance = (ms: number) => {
    now += ms;
    return s.tick();
  };
  return { s, send, advance };
}

const prepOf = (out: readonly Out[], side: "A" | "B"): PrepState | undefined =>
  out
    .filter((d) => d.to === side && d.msg.type === "prep")
    .map((d) => d.msg.payload as PrepState)
    .at(-1);
const codes = (out: readonly Out[]) =>
  out.filter((d) => d.msg.type === "rejected").map((d) => (d.msg.payload as { code: string }).code);

function toPhase(phase: PrepPhase) {
  const t = setup();
  t.s.join({ userId: "u1", alias: "Ana", isAi: false });
  if (phase === "LOBBY") return t;
  t.s.join({ userId: "u2", alias: "Bruno", isAi: false });
  if (phase === "INVITADO") return t;
  t.send("B", "accept");
  if (phase === "EJERCITOS") return t;
  t.send("A", "submitArmy", { army: SLICE_ARMY });
  t.send("B", "submitArmy", { army: SLICE_ARMY });
  if (phase === "MAPA") return t;
  t.send("A", "chooseMap", { mapId: content().map.id });
  if (phase === "DESPLIEGUE") return t;
  t.send("A", "autoDeploy");
  t.send("B", "autoDeploy");
  return t;
}

describe("T3.2 PrepSession (sin red)", () => {
  it.each([
    ["LOBBY", "LOBBY", "tiempo"],
    ["INVITADO", "LOBBY", "tiempo"],
    ["EJERCITOS", "LOBBY", "tiempo"],
    ["MAPA", "DESPLIEGUE", null],
    ["DESPLIEGUE", "LOBBY", "tiempo"],
    ["LISTOS", "EN_PARTIDA", null],
  ] as const)("al vencer %s → %s (cancelado por %s)", (phase, next, by) => {
    const t = toPhase(phase);
    expect(t.s.phase).toBe(phase);
    expect(t.advance(999)).toEqual([]); // aún no
    const out = t.advance(1);
    expect(t.s.phase).toBe(next);
    expect(t.s.cancelled?.by ?? null).toBe(by);
    expect(t.s.closed).toBe(by !== null);
    if (phase === "MAPA") expect(t.s.mapId).toBe(content().map.id);
    if (phase === "LISTOS") expect(out.some((d) => d.msg.type === "welcome")).toBe(true);
    for (const d of out)
      if (d.msg.type === "prep")
        expect(PrepStateSchema.safeParse(d.msg.payload).success).toBe(true);
  });

  it("errores de fase, anfitrión y mapa no cambian la fase", () => {
    const t = toPhase("EJERCITOS");
    expect(codes(t.send("A", "ready"))).toEqual(["FASE_INCORRECTA"]);
    expect(codes(t.send("A", "accept"))).toEqual(["FASE_INCORRECTA"]);
    expect(codes(t.send("A", "intent", { intent: { type: "Wait", unitId: "A1" } }))).toEqual([
      "SALA_NO_JUGANDO",
    ]);
    t.send("A", "submitArmy", { army: SLICE_ARMY });
    t.send("B", "submitArmy", { army: SLICE_ARMY });
    expect(t.s.phase).toBe("MAPA");
    expect(codes(t.send("B", "chooseMap", { mapId: content().map.id }))).toEqual([
      "SOLO_ANFITRION",
    ]);
    expect(codes(t.send("A", "chooseMap", { mapId: "map.no_existe" }))).toEqual([
      "MAPA_DESCONOCIDO",
    ]);
    expect(t.s.phase).toBe("MAPA");
    expect(t.s.join({ userId: "u3", alias: "Carla", isAi: false }).side).toBeNull();
  });

  it("una salida durante la preparación cancela para ambos; el chat se limita por frecuencia", () => {
    const t = toPhase("EJERCITOS");
    const chat1 = t.send("A", "chat", { text: "  hola\u0007  mundo " });
    t.send("A", "chat", { text: "dos" });
    expect(codes(t.send("A", "chat", { text: "tres" }))).toEqual(["CHAT_DEMASIADO_RAPIDO"]);
    expect(chat1[0]).toMatchObject({
      to: "all",
      msg: { type: "chat", payload: { channel: "partida", from: "Ana", text: "hola mundo" } },
    });
    const out = t.s.leave("B");
    expect(prepOf(out, "A")).toMatchObject({ phase: "LOBBY", cancelled: { by: "B" } });
    expect(t.s.finished).toBe(true);
    expect(t.s.leave("A")).toEqual([]);
  });

  it("la vista del rival oculta ejército y despliegue hasta LISTOS", () => {
    const t = toPhase("DESPLIEGUE");
    t.send("A", "autoDeploy");
    expect(t.s.view("B")?.rival).toMatchObject({
      deployed: true,
      positions: null,
      army: null,
      armyReady: true,
    });
    t.send("B", "autoDeploy");
    expect(t.s.phase).toBe("LISTOS");
    expect(t.s.view("B")?.rival?.positions).toEqual(t.s.view("A")?.me.positions);
    expect(t.s.view("B")?.rival?.army).toEqual(SLICE_ARMY);
  });
});

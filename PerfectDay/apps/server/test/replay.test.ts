// T2.2 (HU-022): repetición desde el registro. TC-145: catálogo no disponible o registro corrupto → error, sin estado parcial.
import { stableHash } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { resolverFor } from "../src/content";
import { replayRecord, type ReplayResult } from "../src/match/record";
import { evidence } from "./support/evidence";
import { content, newSession, playLocal } from "./support/local";

describe("T2.2 repetición del registro", () => {
  it("TC-145 un registro con catálogo desconocido o corrupto no se reproduce (CATALOGO_NO_DISPONIBLE, REGISTRO_CORRUPTO) y no deja estado parcial", () => {
    const session = playLocal(21);
    const good = session.record();
    const resolver = resolverFor(content());
    const clone = () => JSON.parse(JSON.stringify(good)) as typeof good;

    const unknownCatalog = clone();
    unknownCatalog.catalogHash = `sha256:${"0".repeat(64)}`;
    const truncatedEvent = clone();
    const k = truncatedEvent.events.findIndex((e) => e.type === "AttackResolved");
    const ev = truncatedEvent.events[k] as unknown as Record<string, unknown>;
    truncatedEvent.events[k] = { type: ev.type, attackerId: ev.attackerId } as never; // evento truncado
    const tamperedIntent = clone();
    const moveIdx = tamperedIntent.intents.findIndex((i) => i.intent.type === "Move");
    const mv = tamperedIntent.intents[moveIdx];
    if (mv) mv.side = mv.side === "A" ? "B" : "A"; // intención atribuida al bando equivocado
    const json = JSON.stringify(good);
    const cutJson = json.slice(0, Math.floor(json.length / 2)); // fichero cortado a medias
    const forgedResult = clone();
    forgedResult.events.push({
      type: "MatchAbandoned",
      side: "A",
      winner: "B",
      reason: "abandono",
    });

    const cases: Record<string, { input: unknown; code: string }> = {
      catalogoDesconocido: { input: unknownCatalog, code: "CATALOGO_NO_DISPONIBLE" },
      eventoTruncado: { input: truncatedEvent, code: "REGISTRO_CORRUPTO" },
      intencionManipulada: { input: tamperedIntent, code: "REGISTRO_CORRUPTO" },
      jsonCortado: { input: cutJson, code: "REGISTRO_CORRUPTO" },
      eventoAnadidoTrasElFin: { input: forgedResult, code: "REGISTRO_CORRUPTO" },
    };
    const results: Record<string, ReplayResult> = {};
    for (const [name, c] of Object.entries(cases)) results[name] = replayRecord(c.input, resolver);
    const ok = replayRecord(good, resolver);

    evidence("TC-145", "registro-valido.json", good);
    evidence("TC-145", "registro-catalogo-desconocido.json", unknownCatalog);
    evidence("TC-145", "registro-evento-truncado.json", truncatedEvent);
    evidence("TC-145", "registro-intencion-manipulada.json", tamperedIntent);
    evidence("TC-145", "registro-json-cortado.txt", cutJson);
    evidence("TC-145", "resultado.json", {
      registroValido: ok.ok ? { ok: true, stateHash: ok.stateHash } : ok,
      casos: results,
    });

    expect(ok.ok && ok.stateHash).toBe(stableHash(session.state));
    for (const [name, c] of Object.entries(cases)) {
      const r = results[name];
      expect(r, name).toMatchObject({ ok: false, code: c.code });
      expect(r && "state" in r, `${name}: sin estado parcial`).toBe(false);
    }
  });

  it("la repetición de un registro con abandono reproduce el evento de sala MatchAbandoned", () => {
    const s = newSession(23);
    s.start();
    s.abandon("B");
    const r = replayRecord(s.record(), resolverFor(content()));
    expect(s.state).toMatchObject({ status: "ended", winner: "A", endReason: "abandono" });
    expect(r.ok && r.stateHash).toBe(stableHash(s.state));
  });
});

// DEC-096 (ESP-013 §8): el servidor carga el conjunto de reglas activo y las partidas grabadas se repiten con el
// catálogo de su hash. TC-991: una partida de v1 se repite con v1 aunque el servidor esté en v2, o se rechaza limpia.
import { chooseIntent } from "@perfectday/ai";
import { PROTOCOL_VERSION } from "@perfectday/protocol";
import type { Side } from "@perfectday/content";
import { afterEach, describe, expect, it } from "vitest";
import { loadContent, resolverFor, verticalSliceArmies, type LoadedContent } from "../src/content";
import { MatchSession } from "../src/match/MatchSession";
import { replayRecord } from "../src/match/record";
import { evidence } from "./support/evidence";

function contenido(conjunto: string): LoadedContent {
  process.env["PD_REGLAS"] = conjunto;
  return loadContent();
}

/** Partida entera con la IA, por el mismo camino que la red, con el contenido dado. */
function jugar(c: LoadedContent, seed: number): MatchSession {
  const s = new MatchSession({
    matchId: `reglas-${seed}`,
    catalog: c.catalog,
    catalogHash: c.catalogHash,
    map: c.map,
    armies: verticalSliceArmies(c.map),
    seed,
    snapshotEvery: 10,
  });
  s.join("ana");
  s.join("bruno");
  s.start();
  const seqs: Record<Side, number> = { A: 0, B: 0 };
  for (let guard = 0; guard < 4000 && s.state?.status === "playing"; guard++) {
    const st = s.state;
    const side = st.active ? st.units[st.active.unitId]?.side : undefined;
    if (!side) throw new Error("sin activación");
    const intent = chooseIntent(st, c.catalog);
    const msg = JSON.stringify({
      v: PROTOCOL_VERSION,
      matchId: s.matchId,
      seq: (seqs[side] += 1),
      type: "intent",
      payload: { intent },
    });
    const out = s.handle(side, msg);
    if (out[0]?.msg.type !== "accepted") throw new Error(JSON.stringify(out[0]));
  }
  return s;
}

afterEach(() => {
  process.env["PD_REGLAS"] = "v1";
});

describe("DEC-096 el servidor y los conjuntos de reglas", () => {
  it("TC-989 el servidor carga el catálogo del conjunto activo: con v1 el original y con v2 el derivado, con hashes distintos", () => {
    const v1 = contenido("v1");
    const v2 = contenido("v2");
    expect(v1.catalog.rules.reglas).toBeUndefined();
    expect(v1.catalog.rules.damageScale).toBe(100);
    expect(v2.catalog.rules.reglas?.id).toBe("v2");
    expect(v2.catalogHash).not.toBe(v1.catalogHash);
    expect(() => contenido("v9")).toThrow(/conjunto de reglas desconocido/);
  });

  it("TC-991 una partida grabada con v1 se repite idéntica con su catálogo aunque el servidor esté en v2; sin él se rechaza sin estado parcial", () => {
    const v1 = contenido("v1");
    const grabada = jugar(v1, 31).record();
    const v2 = contenido("v2");
    // El servidor en v2 conserva el catálogo de la partida (instantánea por hash): la repetición usa reglas v1.
    const conSuCatalogo = replayRecord(grabada, resolverFor(v2, v1));
    expect(conSuCatalogo.ok).toBe(true);
    // Sin su catálogo no se «adapta» a v2: error limpio.
    const sinEl = replayRecord(grabada, resolverFor(v2));
    expect(sinEl).toMatchObject({ ok: false, code: "CATALOGO_NO_DISPONIBLE" });
    expect("state" in sinEl).toBe(false);
    // Y con el catálogo equivocado bajo su hash, los eventos no coinciden: registro rechazado, nunca corrompido.
    const falso = replayRecord(grabada, {
      catalog: () => v2.catalog,
      map: (id) => v2.maps.get(id),
    });
    expect(falso.ok).toBe(false);
    evidence("TC-991", "repeticion-v1-en-servidor-v2.json", {
      hashV1: v1.catalogHash,
      hashV2: v2.catalogHash,
      conSuCatalogo: conSuCatalogo.ok,
      sinCatalogo: sinEl,
      conCatalogoV2: falso.ok ? "ok" : falso.code,
    });
  });

  it("TC-980 una partida entera con v2 termina, no lleva tiradas en los golpes y su repetición coincide", () => {
    const v2 = contenido("v2");
    const s = jugar(v2, 32);
    expect(s.state?.status).toBe("ended");
    const rec = s.record();
    const golpes = rec.events.filter(
      (e) => e.type === "AttackResolved" || e.type === "CounterAttackResolved",
    ) as unknown as { rolls: number[]; weak: boolean; damage: number }[];
    expect(golpes.length).toBeGreaterThan(5);
    for (const g of golpes) {
      expect(g.rolls).toEqual([]);
      expect(g.weak).toBe(false);
      expect(g.damage).toBeLessThan(1000);
    }
    const r = replayRecord(rec, resolverFor(v2));
    expect(r.ok).toBe(true);
  });
});

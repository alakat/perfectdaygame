// F4 carril S (DEC-036, REQ-023): PrepSession con instantánea de catálogo, sin red. La preparación usa el catálogo
// fijado al empezar, lo anuncia con catalogHash y REVALIDA ambos ejércitos contra él al empezar la partida.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  catalogHash,
  renameBundleIds,
  validateUnitBundle,
  type Catalog,
  type Unit,
} from "@perfectday/content";
import { PROTOCOL_VERSION, type PrepState } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import { DEFAULT_PREP_TIMEOUTS_S, type TimedPhase } from "../src/config";
import { PrepSession, type Out } from "../src/match/PrepSession";
import { composeCatalog } from "../src/units/CatalogService";
import { PROJECT, evidence } from "./support/evidence";
import { content } from "./support/local";

const TIMEOUTS = Object.fromEntries(
  Object.keys(DEFAULT_PREP_TIMEOUTS_S).map((k) => [k, 0]),
) as Record<TimedPhase, number>;

/** Instantánea = catálogo base + la unidad del data set DS-006 publicada por «u1». */
function snapshot(): { catalog: Catalog; hash: string; unitId: string } {
  const base = content().catalog;
  const v = validateUnitBundle(
    JSON.parse(
      readFileSync(join(PROJECT, "tests/data/f4/unit-bundle-valido.json"), "utf8"),
    ) as unknown,
    base,
  );
  if (!v.ok) throw new Error(JSON.stringify(v.errors));
  const named = renameBundleIds(v.resolved, (id, kind) => `${kind}.pu1_ballestero_${id.slice(6)}`);
  const unitId = "unit.pu1_ballestero";
  const unit: Unit = { ...named.unit, id: unitId, authorId: "u1", authorAlias: "Ana" };
  const catalog = composeCatalog(base, [{ ...named, unit }]);
  return { catalog, hash: catalogHash(catalog), unitId };
}

function setup(snap: { catalog: Catalog; hash: string }) {
  const s = new PrepSession({
    matchId: "m1",
    config: { visibility: "publica", vsAi: false },
    content: content(),
    catalog: snap,
    timeoutsMs: TIMEOUTS,
    seed: 1,
    chatMax: 5,
    chatWindowMs: 1000,
  });
  let seq = 0;
  const send = (side: "A" | "B", type: string, payload: unknown = {}) =>
    s.handle(
      side,
      JSON.stringify({ v: PROTOCOL_VERSION, matchId: "m1", seq: ++seq, type, payload }),
    );
  s.join({ userId: "u1", alias: "Ana", isAi: false });
  s.join({ userId: "u2", alias: "Bruno", isAi: false });
  send("B", "accept");
  return { s, send };
}

const prepOf = (out: readonly Out[], side: "A" | "B"): PrepState | undefined =>
  out
    .filter((d) => d.to === side && d.msg.type === "prep")
    .map((d) => d.msg.payload as PrepState)
    .at(-1);

describe("DEC-036 PrepSession con instantánea de catálogo", () => {
  it("TC-303 la preparación usa la instantánea: catalogHash en el estado, unidad publicada aceptada y partida con ese hash", () => {
    const snap = snapshot();
    const { s, send } = setup(snap);
    expect(s.catalogHash).toBe(snap.hash);
    expect(s.catalogHash).not.toBe(content().catalogHash);
    const army = {
      units: [
        { unitId: snap.unitId, rank: 1 },
        { unitId: "unit.soldier", rank: 1 },
      ],
    };
    const out = send("A", "submitArmy", { army });
    expect(prepOf(out, "A")?.catalogHash).toBe(snap.hash);
    expect(prepOf(out, "A")?.me.army).toEqual(army);
    send("B", "submitArmy", { army });
    send("A", "chooseMap", { mapId: content().map.id });
    send("A", "autoDeploy");
    send("B", "autoDeploy");
    send("A", "ready");
    send("B", "ready");
    expect(s.phase).toBe("EN_PARTIDA");
    expect(s.match?.record().catalogHash).toBe(snap.hash);
    evidence("TC-303", "prep-session.json", {
      instantanea: snap.hash,
      base: content().catalogHash,
      fases: s.history,
      registro: { catalogHash: s.match?.record().catalogHash, armies: s.match?.record().armies },
    });
  });

  it("TC-310 al empezar la partida se revalidan ambos ejércitos: una unidad que deja de ser válida cancela la preparación", () => {
    const snap = snapshot();
    const { s, send } = setup(snap);
    const army = {
      units: [
        { unitId: snap.unitId, rank: 1 },
        { unitId: "unit.soldier", rank: 1 },
      ],
    };
    send("A", "submitArmy", { army });
    send("B", "submitArmy", {
      army: {
        units: [
          { unitId: "unit.archer", rank: 1 },
          { unitId: "unit.soldier", rank: 1 },
        ],
      },
    });
    send("A", "chooseMap", { mapId: content().map.id });
    send("A", "autoDeploy");
    send("B", "autoDeploy");
    expect(s.phase).toBe("LISTOS");
    // Manipulación en memoria de la instantánea (simula un fallo o una corrupción entre EJERCITOS y LISTOS).
    (s.catalog.units as Record<string, Unit>)[snap.unitId] = {
      ...(s.catalog.units[snap.unitId] as Unit),
      baseCost: 1,
    };
    send("A", "ready");
    const out = send("B", "ready");
    expect(s.match).toBeNull();
    expect(s.closed).toBe(true);
    expect(s.cancelled?.by).toBe("A");
    expect(s.cancelled?.reason).toMatch(/UNIDAD_MANIPULADA/);
    expect(prepOf(out, "B")?.cancelled?.reason).toMatch(/no es válido al empezar/);
    evidence("TC-310", "revalidacion-al-empezar.json", {
      cancelado: s.cancelled,
      fases: s.history,
    });
  });
});

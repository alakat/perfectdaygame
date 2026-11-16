import { describe, expect, it } from "vitest";
import type { Catalog, GameMap } from "@perfectday/content";
import { initMatch, advance, applyAll, replay, type MatchState } from "@perfectday/rules-core";
import { chooseIntent, mirrorArmies, simulate } from "../src";
import { evidence, migratedCatalog, originalMap } from "./support";

const catalog = migratedCatalog();
const map = originalMap(catalog);
const ARMY = ["unit.soldier", "unit.archer", "unit.lancer", "unit.goliath", "unit.healer"];
const SEEDS = Array.from({ length: 100 }, (_, k) => k + 1);

describe("HU-030 simulador IA contra IA", () => {
  it("TC-160 juega 100 partidas IA contra IA deterministas con el catálogo migrado", () => {
    const armies = mirrorArmies(map, ARMY);
    const run = () => SEEDS.map((seed) => simulate(catalog, map, armies, seed));
    const first = run();
    const second = run();
    const resumen = first.map((r) => ({
      seed: r.seed,
      status: r.status,
      winner: r.winner,
      reason: r.reason,
      eventos: r.eventCount,
      ut: r.finalTime,
      hash: r.logHash,
    }));
    evidence("TC-160", "resumen-100-partidas.json", resumen);
    const victorias = {
      A: first.filter((r) => r.winner === "A").length,
      B: first.filter((r) => r.winner === "B").length,
    };
    evidence("TC-160", "estadisticas.json", {
      partidas: first.length,
      victorias,
      eventosMedios: Math.round(first.reduce((a, r) => a + r.eventCount, 0) / first.length),
    });

    expect(first.filter((r) => r.status !== "TERMINADA").map((r) => [r.seed, r.reason])).toEqual(
      [],
    );
    expect(first.every((r) => r.winner === "A" || r.winner === "B")).toBe(true);
    expect(second.map((r) => r.logHash)).toEqual(first.map((r) => r.logHash));
    // Repetición: aplicar el registro reproduce exactamente el estado final (DEC-009).
    for (const r of first.slice(0, 10)) expect(replay(r.events)).toEqual(r.state);
    // Semillas distintas dan partidas distintas.
    expect(new Set(first.map((r) => r.logHash)).size).toBeGreaterThan(90);
  }, 60_000); // 200 partidas completas: holgura para máquinas cargadas
});

function duelState(): MatchState {
  const armies = [
    { side: "A" as const, units: [{ unitId: "unit.soldier", rank: 1, pos: [5, 5] as const }] },
    {
      side: "B" as const,
      units: [
        { unitId: "unit.goliath", rank: 1, pos: [5, 4] as const },
        { unitId: "unit.goliath", rank: 1, pos: [5, 6] as const },
      ],
    },
  ];
  const init = initMatch(catalog, map, armies, 7);
  let s = applyAll(init.state, advance(init.state, catalog));
  const attacker = Object.values(s.units).find((u) => u.side === "A");
  if (!attacker || !s.active) throw new Error("estado de prueba");
  const [b1, b2] = Object.values(s.units).filter((u) => u.side === "B");
  if (!b1 || !b2) throw new Error("estado de prueba");
  s = {
    ...s,
    active: { ...s.active, unitId: attacker.id },
    units: {
      ...s.units,
      [b1.id]: { ...b1, damage: b1.maxPv - 120 },
      [b2.id]: { ...b2, damage: b2.maxPv - 40 },
    },
  };
  return s;
}

describe("HU-030 IA heurística y corte de partidas atascadas", () => {
  it("TC-161 la IA ataca al enemigo con menos PV restantes", () => {
    const s = duelState();
    const weak = Object.values(s.units).find((u) => u.side === "B" && u.maxPv - u.damage === 40);
    const intent = chooseIntent(s, catalog);
    evidence("TC-161", "intencion-elegida.json", { intent, objetivoDebil: weak?.pos });
    expect(intent.type).toBe("Attack");
    expect(intent.type === "Attack" && intent.target).toEqual(weak?.pos);
  });

  it("TC-161 una partida sin forma de terminar se corta como ATASCADA con su semilla", () => {
    // Muro infranqueable en la columna 5: ningún bando puede alcanzar al otro.
    const walled: Catalog = {
      ...catalog,
      terrains: {
        ...catalog.terrains,
        "terrain.wall": {
          id: "terrain.wall",
          name: "Muro",
          moveCost: 1,
          passable: false,
          tags: [],
        },
      },
    };
    const wallMap: GameMap = {
      ...map,
      terrain: map.terrain.map((row) => row.map((t, x) => (x === 5 ? "terrain.wall" : t))),
    };
    const r = simulate(walled, wallMap, mirrorArmies(wallMap, ["unit.soldier"]), 99, {
      maxEvents: 500,
    });
    evidence("TC-161", "partida-atascada.json", {
      seed: r.seed,
      status: r.status,
      reason: r.reason,
      eventos: r.eventCount,
    });
    expect(r.status).toBe("ATASCADA");
    expect(r.seed).toBe(99);
    expect(r.reason).toMatch(/límite de 500 eventos/);
  });
});

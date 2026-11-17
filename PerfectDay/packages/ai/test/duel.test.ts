// F4 carril S (ESP-006 T4.2/T4.4, DEC-038): duelo asimétrico para calibrar el point-buy y uso de hechizos por la IA.
import { describe, expect, it } from "vitest";
import { advance, applyAll, initMatch } from "@perfectday/rules-core";
import { chooseIntent, duel, placeArmy, simulate } from "../src";
import { evidence, migratedCatalog, originalMap } from "./support";

const catalog = migratedCatalog();
const map = originalMap(catalog);
const SEEDS = [1, 2, 3, 4, 5];

describe("ESP-006 T4.2 duelo asimétrico", () => {
  it("TC-312 duel agrega tasas de victoria, cambia de bando y es determinista", () => {
    const r = duel(
      catalog,
      map,
      ["unit.soldier", "unit.soldier", "unit.soldier"],
      ["unit.soldier"],
      SEEDS,
    );
    const again = duel(
      catalog,
      map,
      ["unit.soldier", "unit.soldier", "unit.soldier"],
      ["unit.soldier"],
      SEEDS,
    );
    evidence("TC-312", "duelo-3-contra-1.json", { ...r, results: r.results });
    expect(r.games).toBe(SEEDS.length * 2);
    expect(r.results.filter((g) => g.armyASide === "B")).toHaveLength(SEEDS.length);
    expect(r.winsA + r.winsB + r.undecided).toBe(r.games);
    expect(r.winRateA).toBeGreaterThanOrEqual(0.8); // 3 soldados contra 1
    expect(again).toEqual(r);
  });

  it("TC-312 un ejército que no cabe en la zona de despliegue se rechaza (camino de error)", () => {
    const tooMany = Array.from({ length: 200 }, () => "unit.soldier");
    expect(() => duel(catalog, map, tooMany, ["unit.archer"], [1])).toThrow(/zona/);
    expect(() => placeArmy(map, "A", tooMany)).toThrow(/zona A/);
  });
});

describe("ESP-006 T4.4 la IA usa los hechizos de daño y de estado", () => {
  it("TC-315 el mago lanza el proyectil mágico a distancia y las partidas con magos terminan", () => {
    const armies = [
      placeArmy(map, "A", ["unit.mage", "unit.soldier"]),
      placeArmy(map, "B", ["unit.archer", "unit.soldier"]),
    ];
    const runs = SEEDS.map((seed) => simulate(catalog, map, armies, seed));
    const casts = runs.flatMap((r) =>
      r.events.filter((e) => e.type === "SpellCast" || e.type === "SpellFailed"),
    );
    evidence("TC-315", "partidas-con-mago.json", {
      partidas: runs.map((r) => ({
        seed: r.seed,
        status: r.status,
        winner: r.winner,
        eventos: r.eventCount,
      })),
      lanzamientos: casts.length,
    });
    expect(runs.every((r) => r.status === "TERMINADA")).toBe(true);
    expect(casts.length).toBeGreaterThan(0);
    expect(casts.every((e) => "spellId" in e && e.spellId === "spell.magic_missile")).toBe(true);
  });

  it("TC-315 un hechizo de estado solo se elige si no hay a quién golpear (camino alternativo)", () => {
    const cat = {
      ...catalog,
      units: {
        ...catalog.units,
        "unit.mage": {
          ...(catalog.units["unit.mage"] as NonNullable<(typeof catalog.units)[string]>),
          actions: ["spell.paralyze", "weapon.knife"],
        },
      },
    };
    const init = initMatch(
      cat,
      map,
      [
        { side: "A", units: [{ unitId: "unit.mage", rank: 1, pos: [4, 4] }] },
        { side: "B", units: [{ unitId: "unit.soldier", rank: 1, pos: [4, 6] }] },
      ],
      7,
    );
    let state = applyAll(init.state, advance(init.state, cat));
    // Avanza hasta la activación del mago (con el soldado a distancia 2, sin poder apuñalarlo).
    for (
      let k = 0;
      k < 10 &&
      state.active?.unitId !== state.unitOrder.find((id) => state.units[id]?.side === "A");
      k++
    ) {
      const i = chooseIntent(state, cat);
      if (i.type !== "Wait" && i.type !== "EndActivation") break;
      state = applyAll(state, advance(state, cat));
    }
    const active = state.active ? state.units[state.active.unitId] : undefined;
    expect(active?.side).toBe("A"); // con la semilla 7 el mago actúa primero
    const intent = chooseIntent(state, cat);
    evidence("TC-315", "intencion-paralisis.json", intent);
    expect(intent).toMatchObject({ type: "Cast", spellId: "spell.paralyze", target: [4, 6] });
  });
});

// DEC-045: perfiles de IA con nombre. El perfil por defecto es idéntico a la IA de siempre.
import { describe, expect, it } from "vitest";
import { advance, applyAll, initMatch, type MatchState } from "@perfectday/rules-core";
import {
  aiProfiles,
  chooseIntent,
  DEFAULT_EVALUATORS,
  mirrorArmies,
  PROFILE_IDS,
  profileById,
  simulate,
} from "../src";
import { evidence, migratedCatalog, originalMap } from "./support";

const catalog = migratedCatalog();
const map = originalMap(catalog);
const ARMY = ["unit.soldier", "unit.archer", "unit.mage", "unit.goliath", "unit.healer"];

/** Soldado de A entre un goliat casi muerto y un curandero sano de B. */
function entreGoliatYCurandero(): MatchState {
  const armies = [
    { side: "A" as const, units: [{ unitId: "unit.soldier", rank: 1, pos: [5, 5] as const }] },
    {
      side: "B" as const,
      units: [
        { unitId: "unit.goliath", rank: 1, pos: [5, 4] as const },
        { unitId: "unit.healer", rank: 1, pos: [5, 6] as const },
      ],
    },
  ];
  const init = initMatch(catalog, map, armies, 7);
  const s = applyAll(init.state, advance(init.state, catalog));
  const attacker = Object.values(s.units).find((u) => u.side === "A");
  const goliath = Object.values(s.units).find((u) => u.unitId === "unit.goliath");
  if (!attacker || !goliath || !s.active) throw new Error("estado de prueba");
  return {
    ...s,
    active: { ...s.active, unitId: attacker.id },
    units: { ...s.units, [goliath.id]: { ...goliath, damage: goliath.maxPv - 10 } },
  };
}

/** Curandero de A con un aliado herido al lado y un enemigo a tiro de cuchillo. */
function curanderoConAliadoHerido(): MatchState {
  const armies = [
    {
      side: "A" as const,
      units: [
        { unitId: "unit.healer", rank: 1, pos: [5, 5] as const },
        { unitId: "unit.soldier", rank: 1, pos: [4, 5] as const },
      ],
    },
    { side: "B" as const, units: [{ unitId: "unit.goliath", rank: 1, pos: [5, 4] as const }] },
  ];
  const init = initMatch(catalog, map, armies, 7);
  const s = applyAll(init.state, advance(init.state, catalog));
  const healer = Object.values(s.units).find((u) => u.unitId === "unit.healer");
  const ally = Object.values(s.units).find((u) => u.unitId === "unit.soldier");
  if (!healer || !ally || !s.active) throw new Error("estado de prueba");
  return {
    ...s,
    active: { ...s.active, unitId: healer.id },
    units: { ...s.units, [ally.id]: { ...ally, damage: 5 } },
  };
}

describe("DEC-045 perfiles de IA", () => {
  it("TC-364 el perfil por defecto es idéntico a la IA de siempre", () => {
    expect(profileById("equilibrada").evaluators).toBe(DEFAULT_EVALUATORS);
    expect(profileById(undefined).id).toBe("equilibrada");
    expect(profileById("no-existe").id).toBe("equilibrada");
    const armies = mirrorArmies(map, ARMY);
    const iguales = [1, 2, 3, 4, 5].map((seed) => {
      const base = simulate(catalog, map, armies, seed);
      const perfil = simulate(catalog, map, armies, seed, {
        evaluatorsBySide: {
          A: profileById("equilibrada").evaluators,
          B: profileById(null).evaluators,
        },
      });
      return { seed, base: base.logHash, perfil: perfil.logHash };
    });
    evidence("TC-364", "perfil-por-defecto-identico.json", iguales);
    for (const r of iguales) expect(r.perfil).toBe(r.base);
  });

  it("TC-364 los perfiles deciden distinto en la misma situación", () => {
    const s1 = entreGoliatYCurandero();
    const goliath = Object.values(s1.units).find((u) => u.unitId === "unit.goliath");
    const healer = Object.values(s1.units).find((u) => u.unitId === "unit.healer");
    const porDefecto = chooseIntent(s1, catalog);
    const cazadora = chooseIntent(s1, catalog, profileById("cazadora").evaluators);
    expect(porDefecto.type === "Attack" && porDefecto.target).toEqual(goliath?.pos);
    expect(cazadora.type === "Attack" && cazadora.target).toEqual(healer?.pos);

    const s2 = curanderoConAliadoHerido();
    const elecciones = Object.fromEntries(
      PROFILE_IDS.map((id) => [id, chooseIntent(s2, catalog, profileById(id).evaluators)]),
    );
    evidence("TC-364", "decisiones-por-perfil.json", {
      soldadoEntreGoliatYCurandero: { porDefecto, cazadora },
      curanderoConAliadoHerido: elecciones,
    });
    expect(elecciones.equilibrada?.type).toBe("Attack");
    expect(elecciones.agresiva?.type).toBe("Attack");
    expect(elecciones.prudente?.type).toBe("Cast");
  });

  it("TC-364 todos los perfiles terminan sus partidas (ninguno se atasca)", () => {
    const armies = mirrorArmies(map, ARMY);
    const filas = aiProfiles().flatMap((p) =>
      [11, 12, 13].map((seed) => {
        const r = simulate(catalog, map, armies, seed, { evaluatorsBySide: { B: p.evaluators } });
        return { perfil: p.id, nombre: p.name, seed, status: r.status, ganador: r.winner };
      }),
    );
    evidence("TC-364", "partidas-por-perfil.json", filas);
    expect(filas.filter((f) => f.status !== "TERMINADA")).toEqual([]);
    expect(new Set(aiProfiles().map((p) => p.name)).size).toBe(PROFILE_IDS.length);
  }, 60_000);
});

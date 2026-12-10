/**
 * Ola 5 (DEC-122) con las reglas «v2». TC-1304: la pantalla toma del núcleo la vida que tendrá el objetivo cuando el
 * rival actúe (su veneno ya descontado): la pastilla se recorta a ella y la calavera sale si ese golpe lo derriba; y
 * el rival que cae por su propio veneno antes de actuar dice «cae antes de actuar» en la cola de turnos.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { profileById } from "@perfectday/ai";
import { advance, applyAll, initMatch, type MatchState } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import { intencionesVista, marcasDeRivales } from "../src/game/intenciones";
import { loadContent } from "../src/game/setup";
import { textoIntencionFila } from "../src/game/timeline";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

const { catalog, map } = loadContent();
const IA = { B: profileById(null).evaluators };

/** Soldado de A junto al de B; le toca a A y B actúa 5 UT después. */
function duelo(): { s: MatchState; a: string; b: string } {
  const zA = [...map.deployZones.A][0];
  if (!zA) throw new Error("sin zona");
  const libre = (c: readonly [number, number]) =>
    map.terrain[c[1]]?.[c[0]] !== undefined &&
    !!catalog.terrains[map.terrain[c[1]]?.[c[0]] ?? ""]?.passable;
  const vecina = ([x, y]: readonly [number, number]) =>
    (
      [
        [x, y - 1],
        [x, y + 1],
        [x - 1, y],
        [x + 1, y],
      ] as const
    ).find((c) => libre(c));
  const zB = vecina(zA);
  if (!zB) throw new Error("sin vecina");
  const init = initMatch(
    catalog,
    map,
    [
      { side: "A", units: [{ unitId: "unit.soldier", rank: 1, pos: zA }] },
      { side: "B", units: [{ unitId: "unit.soldier", rank: 1, pos: zB }] },
    ],
    7,
  );
  const s = applyAll(init.state, advance(init.state, catalog));
  const a = Object.values(s.units).find((u) => u.side === "A");
  const b = Object.values(s.units).find((u) => u.side === "B");
  if (!a || !b || !s.active) throw new Error("escena");
  return {
    s: {
      ...s,
      active: { ...s.active, unitId: a.id },
      stack: s.stack
        .filter((x) => !(x.kind === "activation" && x.unitId === a.id))
        .map((x) => (x.kind === "activation" ? { ...x, ut: s.time + 5 } : x)),
    },
    a: a.id,
    b: b.id,
  };
}

function envenenar(s: MatchState, id: string): MatchState {
  const def = catalog.states["state.poisoned"];
  if (!def) throw new Error("sin veneno");
  return applyAll(s, [
    {
      type: "StateApplied",
      targetId: id,
      stateId: def.id,
      instanceId: `st-${s.nextInstance}`,
      ut: s.time,
      endsAt: s.time + def.durationUt,
      modifiers: def.modifiers,
      firstTickUt: s.time + 3,
      replacedInstanceId: null,
    },
  ]);
}

describe("TC-1304 la intención en pantalla parte de la vida que habrá al actuar el rival", () => {
  it("TC-1304 el objetivo envenenado: la cifra se recorta a su vida tras el veneno y la calavera lo dice", () => {
    const { s, a, b } = duelo();
    const au = s.units[a];
    if (!au) throw new Error("sin A");
    const golpe = intencionesVista(s, catalog, IA).find((i) => i.unitId === b)?.golpe;
    if (!golpe) throw new Error("sin golpe");
    // Le deja la vida justa para que el golpe NO lo derribe ahora, pero sí tras el veneno.
    const tick = Math.round(au.maxPv * 0.1);
    const vida = golpe.min + Math.max(1, Math.floor(tick / 2));
    const herido: MatchState = {
      ...s,
      units: { ...s.units, [a]: { ...au, damage: au.maxPv - vida } },
    };
    const sinVeneno = marcasDeRivales(herido, intencionesVista(herido, catalog, IA));
    expect(sinVeneno[0]?.letal).toBe("no");
    const env = envenenar(herido, a);
    const vistas = intencionesVista(env, catalog, IA);
    const i = vistas.find((v) => v.unitId === b);
    expect(i?.golpe?.pv).toBeLessThan(vida);
    const marcas = marcasDeRivales(env, vistas);
    expect(marcas[0]).toMatchObject({ unitId: b, objetivoId: a, letal: "seguro", yaCaida: false });
    expect(Number(marcas[0]?.cifra)).toBe(i?.golpe?.pv);
    evidence("TC-1304", "objetivo-envenenado.json", { vida, tick, sinVeneno, marcas });
  });

  it("TC-1304 [alternativo] el rival cae por su veneno antes de actuar: «cae antes de actuar» y sin pastilla", () => {
    const { s, b } = duelo();
    const bu = s.units[b];
    if (!bu) throw new Error("sin B");
    const env = envenenar({ ...s, units: { ...s.units, [b]: { ...bu, damage: bu.maxPv - 1 } } }, b);
    const vistas = intencionesVista(env, catalog, IA);
    const i = vistas.find((v) => v.unitId === b);
    if (!i) throw new Error("sin intención");
    expect(i.tipo).toBe("cae");
    expect(i.texto).toContain("caerá antes de actuar");
    expect(textoIntencionFila(i)).toBe("cae antes de actuar");
    expect(marcasDeRivales(env, vistas)).toEqual([]);
    evidence("TC-1304", "rival-cae-antes.json", vistas);
  });
});

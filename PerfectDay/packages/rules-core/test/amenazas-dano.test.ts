// A-09 (DEC-100, propuesta): zona de peligro con daño. TC-1012: threatsWithDamage dice quién llega a una casilla,
// cuándo y cuánto le quitaría a la unidad que se deje allí, con la previsión del núcleo (sin fórmula propia).
// TC-1013: casilla vacía sin defensor, casilla ocupada por otra unidad, defensor caído y partida terminada.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog, loadTiledMap, rulesetById, withRuleset } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  advance,
  applyAll,
  initMatch,
  MALLA_AMENAZA,
  previewStrike,
  threatsAt,
  threatsWithDamage,
  type MatchState,
} from "../src";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DATA = join(PROJECT, "packages/content/data");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}
const raw = loadCatalog(JSON.parse(readFileSync(join(DATA, "catalog.json"), "utf8")));
if (!raw.ok) throw new Error("catálogo");
const V1 = raw.catalog;
const V2 = withRuleset(V1, rulesetById("v2"));
const MAP = loadTiledMap(
  JSON.parse(readFileSync(join(DATA, "maps/original-10x10.tmj"), "utf8")),
  V1,
);

/** Soldado A1 en (5,5) y arquero A2 en (4,5); B1 soldado en (5,4) (al lado) y B2 arquero en (5,7). */
function escena(cat = V2): MatchState {
  const init = initMatch(
    cat,
    MAP,
    [
      {
        side: "A",
        units: [
          { unitId: "unit.soldier", rank: 1, pos: [5, 5] },
          { unitId: "unit.archer", rank: 1, pos: [4, 5] },
        ],
      },
      {
        side: "B",
        units: [
          { unitId: "unit.soldier", rank: 1, pos: [5, 4] },
          { unitId: "unit.archer", rank: 1, pos: [5, 7] },
        ],
      },
    ],
    7,
  );
  return applyAll(init.state, advance(init.state, cat));
}

describe("A-09 zona de peligro con daño (DEC-100 propuesta)", () => {
  it("TC-1012 cada amenaza lleva el golpe previsto sobre el ocupante; con v2, una sola cifra", () => {
    const s = escena();
    const ts = threatsWithDamage(s, V2, [5, 5]);
    // Mismas amenazas que threatsAt (quién y cuándo), en el mismo orden.
    expect(
      ts.map((t) => {
        const copia: Record<string, unknown> = { ...t };
        delete copia["golpe"];
        return copia;
      }),
    ).toEqual(threatsAt(s, V2, [5, 5]));
    expect(ts.length).toBeGreaterThan(0);
    for (const t of ts) {
      const p = previewStrike(s, V2, {
        attackerId: t.unitId,
        actionId: t.actionId,
        target: t.apunta,
        from: t.desde,
        desglose: false,
        malla: MALLA_AMENAZA,
      });
      if (!p.ok) throw new Error(p.message);
      expect(t.golpe?.unitId).toBe("A1");
      expect(t.golpe?.min).toBe(p.objetivo?.min);
      expect(t.golpe?.min).toBe(t.golpe?.max); // v2: sin azar
      expect(t.golpe?.min ?? 0).toBeGreaterThan(0);
    }
    evidence("TC-1012", "amenazas-con-dano.json", ts);
  });

  it("TC-1012 defensor hipotético: la unidad activa en una casilla libre recibe el daño de quien llega allí", () => {
    const s = escena();
    const libre: [number, number] = [6, 5];
    const ts = threatsWithDamage(s, V2, libre, { defenderId: "A1" });
    expect(ts.length).toBeGreaterThan(0);
    expect(ts.every((t) => t.golpe?.unitId === "A1")).toBe(true);
    // No toca el estado: A1 sigue donde estaba.
    expect(s.units.A1?.pos).toEqual([5, 5]);
    // Con v1 el golpe es una banda (mínimo ≤ máximo) y el aviso de letal es una probabilidad.
    const s1 = escena(V1);
    const t1 = threatsWithDamage(s1, V1, [5, 5]);
    expect(t1.some((t) => (t.golpe?.max ?? 0) >= (t.golpe?.min ?? 0))).toBe(true);
    evidence("TC-1012", "defensor-hipotetico.json", { v2: ts, v1: t1 });
  });

  it("TC-1013 [alternativo] sin defensor, casilla de otra unidad, defensor caído o partida terminada", () => {
    const s = escena();
    // Casilla vacía sin defensor: quién y cuándo, sin daño.
    const vacia = threatsWithDamage(s, V2, [6, 5], { side: "A" });
    expect(vacia.length).toBeGreaterThan(0);
    expect(vacia.every((t) => t.golpe === null)).toBe(true);
    // La casilla la ocupa A2: no se puede poner a A1 encima.
    expect(
      threatsWithDamage(s, V2, [4, 5], { defenderId: "A1" }).every((t) => t.golpe === null),
    ).toBe(true);
    // Defensor caído.
    const a1 = s.units.A1;
    if (!a1) throw new Error("sin A1");
    const caido: MatchState = { ...s, units: { ...s.units, A1: { ...a1, alive: false } } };
    expect(
      threatsWithDamage(caido, V2, [6, 5], { defenderId: "A1", side: "A" }).every(
        (t) => t.golpe === null,
      ),
    ).toBe(true);
    // Partida terminada o fuera del mapa: nada.
    expect(threatsWithDamage({ ...s, status: "ended" }, V2, [5, 5])).toEqual([]);
    expect(threatsWithDamage(s, V2, [40, 4])).toEqual([]);
    evidence("TC-1013", "sin-defensor.json", vacia);
  });
});

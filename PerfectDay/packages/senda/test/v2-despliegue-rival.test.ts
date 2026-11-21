/**
 * Despliegue rival (ESP-012 §4.4, regla 10; DEC-068): TC-684 (los cuatro despliegues y los ajustes de asalto) y
 * TC-685 [alternativo] (no caben: se completa con la zona).
 */
import { describe, expect, it } from "vitest";
import type { Catalog, DespliegueRival, GameMap } from "@perfectday/content";
import { autoDeploy } from "@perfectday/protocol";
import { battleSetup, rivalDeployment } from "../src/battle";
import { rivalCatalog } from "../src/catalog";
import type { RunState } from "../src/types";
import { enFase } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

const base = sendaCtx();
const MODOS: readonly DespliegueRival[] = ["zona", "flancos", "dosBordes", "adelantado"];
const key = (c: readonly [number, number]) => `${c[0]},${c[1]}`;

function comprobar(
  catalog: Catalog,
  map: GameMap,
  cells: readonly (readonly [number, number])[],
  n: number,
) {
  expect(cells).toHaveLength(n);
  expect(new Set(cells.map(key)).size).toBe(n);
  const enA = new Set(map.deployZones.A.map(key));
  for (const [x, y] of cells) {
    expect(x >= 0 && x < map.width && y >= 0 && y < map.height).toBe(true);
    const t = map.terrain[y]?.[x];
    expect(t !== undefined && catalog.terrains[t]?.passable).toBe(true);
    expect(enA.has(key([x, y]))).toBe(false);
  }
}

describe("TC-684 despliegue rival", () => {
  it("TC-684 en los mapas de La Senda, con 3 a 8 unidades, las casillas son transitables, libres, distintas y deterministas", () => {
    const catalog = rivalCatalog(base);
    const out: Record<string, unknown> = {};
    for (const map of base.maps) {
      const cx = (map.width - 1) / 2;
      const enB = new Set(map.deployZones.B.map(key));
      for (const modo of MODOS) {
        for (let n = 3; n <= 8; n++) {
          const cells = rivalDeployment(catalog, map, modo, n);
          comprobar(catalog, map, cells, n);
          expect(rivalDeployment(catalog, map, modo, n)).toEqual(cells);
          if (modo === "zona") expect(cells).toEqual(autoDeploy(catalog, map, "B", n));
          if (modo === "flancos") {
            for (const [, y] of cells) expect(y === 0 || y === map.height - 1).toBe(true);
          }
          if (modo === "dosBordes") {
            const propias = cells.filter((c) => enB.has(key(c))).length;
            expect(propias).toBe(Math.ceil(n / 2));
          }
          if (modo === "adelantado") {
            // Más cerca del centro que la zona propia.
            const media = (cs: readonly (readonly [number, number])[]) =>
              cs.reduce((s, c) => s + Math.abs(c[0] - cx), 0) / cs.length;
            expect(media(cells)).toBeLessThan(media(autoDeploy(catalog, map, "B", n)));
          }
          out[`${map.id}|${modo}|${n}`] = cells;
        }
      }
    }
    evidence("TC-684", "casillas.json", out);
  });

  it("TC-684 battleSetup coloca al rival según el despliegue del asalto y aplica sus ajustes (atrincherados: +2 DEF, −1 MOV)", () => {
    const run = enFase(base, "batalla", { seed: 3 });
    const p = run.pendiente;
    if (p?.fase !== "batalla") throw new Error("sin batalla");
    const con = (despliegue: DespliegueRival, plantillaId: string): RunState => {
      const r = clone(run);
      r.pendiente.rival.asaltos[0].despliegue = despliegue;
      r.pendiente.rival.plantillaId = plantillaId;
      r.pendiente.rival.asaltos = r.pendiente.rival.asaltos.slice(0, 1);
      r.pendiente.asaltos = 1;
      return r as RunState;
    };
    const filas: Record<string, unknown> = {};
    for (const modo of MODOS) {
      const s = battleSetup(base, con(modo, "patrulla"));
      const b = s.armies[1]?.units ?? [];
      expect(b.map((u) => u.pos)).toEqual(rivalDeployment(s.catalog, s.map, modo, b.length));
      filas[modo] = b.map((u) => u.pos);
    }
    const llano = battleSetup(base, con("zona", "patrulla")).armies[1]?.units ?? [];
    const atr = battleSetup(base, con("zona", "atrincherados")).armies[1]?.units ?? [];
    llano.forEach((u, i) => {
      const a = atr[i]?.attrs;
      expect(a?.DEF).toBe((u.attrs?.DEF ?? 0) + 2);
      expect(a?.MOV).toBe(Math.max(1, (u.attrs?.MOV ?? 0) - 1));
      expect(a?.ATQ).toBe(u.attrs?.ATQ);
    });
    evidence("TC-684", "battle-setup.json", { posiciones: filas, llano, atrincherados: atr });
  });
});

describe("TC-685 [alternativo] despliegue que no cabe", () => {
  it("TC-685 [alternativo] sin casillas fuera de las zonas, los cuatro despliegues se completan con la zona propia", () => {
    const real = rivalCatalog(base);
    const grass = real.terrains["terrain.grass"];
    if (!grass) throw new Error("sin hierba");
    const catalog: Catalog = {
      ...real,
      terrains: {
        ...real.terrains,
        "terrain.muro": { ...grass, id: "terrain.muro", passable: false },
      },
    };
    const out: Record<string, unknown> = {};
    for (const m of base.maps) {
      const zonas = new Set([...m.deployZones.A, ...m.deployZones.B].map(key));
      const map: GameMap = {
        ...m,
        terrain: m.terrain.map((fila, y) =>
          fila.map((t, x) => (zonas.has(`${x},${y}`) ? t : "terrain.muro")),
        ),
      };
      for (const modo of MODOS) {
        const cells = rivalDeployment(catalog, map, modo, 6);
        comprobar(catalog, map, cells, 6);
        const enB = new Set(map.deployZones.B.map(key));
        for (const c of cells) expect(enB.has(key(c))).toBe(true);
        out[`${m.id}|${modo}`] = cells;
      }
    }
    // Y con más unidades de las que caben en las filas extremas, «flancos» completa con la zona.
    const map = base.maps[0] as GameMap;
    const n = map.deployZones.B.length;
    const cells = rivalDeployment(real, map, "flancos", n);
    comprobar(real, map, cells, n);
    evidence("TC-685", "completado-con-zona.json", out);
  });
});

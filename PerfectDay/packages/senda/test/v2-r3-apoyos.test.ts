/**
 * Apoyos que participan (N3-02; ESP-012 §4.4, regla 4; ESP-010 §3.2): TC-774. Con `experiencia.participaApoyo`,
 * `participants` añade a la portadora de un apoyo defensivo cuya aura cubría a una aliada en el momento en que esta
 * fue atacada por el bando B; con el indicador en `false`, no.
 */
import { describe, expect, it } from "vitest";
import { initMatch, type DomainEvent } from "@perfectday/rules-core";
import { battleSetup, participants, playBattle } from "../src/battle";
import type { BattleSetup, RunState, SendaCtx } from "../src/types";
import { act, enFase, lineal, withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const real = sendaCtx();
const con = withConfig(lineal(real), (c) => (c.experiencia.participaApoyo = true));
const sin = withConfig(lineal(real), (c) => (c.experiencia.participaApoyo = false));
type Cell = readonly [number, number];

const idDe = (setup: BattleSetup, key: string) =>
  Object.entries(setup.unidades).find(([, k]) => k === key)?.[0] ?? "";
const ataque = (de: string, a: string, tipo = "AttackResolved") =>
  ({ type: tipo, attackerId: de, defenderId: a, damage: 100 }) as unknown as DomainEvent;

/** Dos casillas de la zona en cruz (adyacentes) y una tercera lejos de ambas. */
function juntas(zona: readonly Cell[]): Cell[] {
  for (const p of zona) {
    for (const q of zona) {
      if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) continue;
      const lejos = zona.find(
        (r) =>
          Math.abs(r[0] - q[0]) + Math.abs(r[1] - q[1]) > 1 &&
          Math.abs(r[0] - p[0]) + Math.abs(r[1] - p[1]) > 1,
      );
      if (lejos) return [p, q, lejos];
    }
  }
  throw new Error("zona sin casillas adyacentes");
}
/** Tres casillas de la zona sin ninguna pareja adyacente. */
function separadas(zona: readonly Cell[]): Cell[] {
  const out: Cell[] = [];
  for (const p of zona) {
    if (out.every((q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1)) out.push(p);
    if (out.length === 3) return out;
  }
  throw new Error("zona pequeña");
}

describe("TC-774 apoyos que participan", () => {
  it("TC-774 la portadora de un apoyo defensivo que cubría a la aliada atacada participa; con el indicador en false, no", () => {
    const salida: Record<string, unknown> = {};
    for (const [nombre, c] of [
      ["con", con],
      ["sin", sin],
    ] as const) {
      const run = batallaGuardia(c, juntas);
      const setup = battleSetup(c, run);
      const init = initMatch(setup.catalog, setup.map, setup.armies, setup.seed).events;
      // El rival ataca al soldado (u1), en cruz con el lancero (u2, Escudos); el lancero no hace nada.
      const p = participants(setup, [...init, ataque("B1", idDe(setup, "u1"))]);
      salida[nombre] = p;
      expect(p).toEqual(nombre === "con" ? ["u1", "u2"] : ["u1"]);
      // Un hechizo de daño del rival sobre el soldado también cuenta.
      const h = {
        type: "SpellEffectResolved",
        casterId: "B1",
        targetId: idDe(setup, "u1"),
        effect: "damage",
      } as unknown as DomainEvent;
      expect(participants(setup, [...init, h])).toEqual(nombre === "con" ? ["u1", "u2"] : ["u1"]);
    }
    evidence("TC-774", "portadora-participa.json", salida);
  });

  it("TC-774 no participa si su aura no cubría a la atacada, si la portadora había muerto o si la atacada es ella misma", () => {
    const lejos = batallaGuardia(con, separadas);
    const s1 = battleSetup(con, lejos);
    const i1 = initMatch(s1.catalog, s1.map, s1.armies, s1.seed).events;
    expect(participants(s1, [...i1, ataque("B1", idDe(s1, "u1"))])).toEqual(["u1"]);
    const juntos = batallaGuardia(con, juntas);
    const s2 = battleSetup(con, juntos);
    const i2 = initMatch(s2.catalog, s2.map, s2.armies, s2.seed).events;
    const muerta = { type: "UnitDied", unitId: idDe(s2, "u2") } as unknown as DomainEvent;
    expect(participants(s2, [...i2, muerta, ataque("B1", idDe(s2, "u1"))])).toEqual(["u1"]);
    // Atacada la propia portadora: participa por ser objetivo, y nadie más por su aura.
    expect(participants(s2, [...i2, ataque("B1", idDe(s2, "u2"))])).toEqual(["u2"]);
    // Si la aliada se mueve fuera del aura antes del golpe, la portadora no participa.
    const u1 = idDe(s2, "u1");
    const desde = s2.armies[0]?.units[0]?.pos as Cell;
    const fuera = juntas(s2.map.deployZones.A)[2] as Cell;
    const mov = {
      type: "UnitMoved",
      unitId: u1,
      from: desde,
      to: fuera,
      path: [],
    } as unknown as DomainEvent;
    expect(participants(s2, [...i2, mov, ataque("B1", u1)])).toEqual(["u1"]);
  });

  it("TC-774 coste: con el indicador activo, participants añade menos de 5 ms de media por batalla jugada", () => {
    const partidas: { setup: BattleSetup; events: readonly DomainEvent[] }[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const run = enFase(con, "batalla", { seed });
      const setup = battleSetup(con, run);
      partidas.push({ setup, events: playBattle(con, setup).events });
    }
    const medir = (activo: boolean) => {
      const t0 = performance.now();
      for (let k = 0; k < 5; k++) {
        for (const p of partidas) participants({ ...p.setup, participaApoyo: activo }, p.events);
      }
      return (performance.now() - t0) / (5 * partidas.length);
    };
    medir(true);
    const conApoyo = medir(true);
    const sinApoyo = medir(false);
    evidence("TC-774", "coste.json", { msPorBatallaCon: conApoyo, msPorBatallaSin: sinApoyo });
    expect(conApoyo - sinApoyo).toBeLessThan(5);
  });
});

/** Guardia (u1 soldado, u2 lancero con Escudos, u3 sanador) desplegada en su primera batalla con esas casillas. */
function batallaGuardia(c: SendaCtx, casillas: (zona: readonly Cell[]) => Cell[]): RunState {
  const run = enFase(c, "despliegue", { seed: 11 });
  const p = run.pendiente;
  if (p?.fase !== "despliegue") throw new Error(`fase ${run.fase}`);
  const map = c.maps.find((m) => m.id === p.mapId);
  if (!map) throw new Error("mapa");
  return act(c, run, {
    type: "desplegar",
    unidades: ["u1", "u2", "u3"],
    casillas: casillas(map.deployZones.A),
  });
}

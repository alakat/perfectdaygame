// DEC-095 «previsión de golpes en el núcleo»: TC-949, el pronóstico del cliente es un adaptador de previewStrike.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  previewStrike,
  shapeCells,
  unitAt,
  type Cell,
  type MatchState,
} from "@perfectday/rules-core";
import { combatForecast, type ForecastAction } from "../src/game/forecast";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

/** Duelo preparado: la unidad `atacante` del bando A, activa, con la `defensor` del bando B (o una aliada) al alcance. */
function escena(atacante: string, defensor: string, accion: string, aliado = false, dano = 0) {
  const opts = parseOptions(`?modo=hotseat&semilla=7&ejercito=${atacante},${defensor}`);
  const s = new LocalConnection({
    ...connectionOptions(opts),
    scheduler: manualScheduler(),
  }).getState();
  const unidades = s.unitOrder.map((id) => s.units[id]);
  const att = unidades.find((u) => u?.side === "A" && u.unitId === `unit.${atacante}`);
  const def = aliado
    ? unidades.find((u) => u?.side === "A" && u.id !== att?.id)
    : unidades.find((u) => u?.side === "B" && u.unitId === `unit.${defensor}`);
  const reach = (catalog.weapons[accion] ?? catalog.spells[accion])?.reach;
  if (!att || !def || !reach || !s.active) throw new Error("escena imposible");
  const cell = shapeCells(reach, att.pos, s.map).find((c) => !unitAt(s, c));
  if (!cell) throw new Error("sin casilla libre");
  const state: MatchState = {
    ...s,
    stack: s.stack.filter((a) => !(a.kind === "activation" && a.unitId === att.id)),
    active: { ...s.active, unitId: att.id, turnTime: 0, moved: false },
    units: { ...s.units, [def.id]: { ...def, pos: cell, damage: dano } },
  };
  return { state, attackerId: att.id, defenderId: def.id, cell: cell as Cell };
}

describe("TC-949 el pronóstico del cliente es un adaptador de la previsión del núcleo", () => {
  it("TC-949 arma con contraataque: las cifras del panel salen de previewStrike", () => {
    const e = escena("soldier", "lancer", "weapon.blade");
    const f = combatForecast(e.state, catalog, { kind: "arma", actionId: "weapon.blade" }, e.cell);
    const p = previewStrike(e.state, catalog, {
      attackerId: e.attackerId,
      actionId: "weapon.blade",
      target: e.cell,
    });
    if (!f || !p.ok || !p.objetivo || !p.contraataque) throw new Error("sin pronóstico");
    const t = f.targets[0];
    expect(t).toMatchObject({
      unitId: e.defenderId,
      pv: p.objetivo.pv,
      maxPv: p.objetivo.maxPv,
      heal: false,
      min: p.objetivo.min,
      max: p.objetivo.max,
      pvAfterMin: p.objetivo.pvRestantes.min,
      pvAfterMax: p.objetivo.pvRestantes.max,
    });
    expect(t?.expected).toBeCloseTo(p.objetivo.tipico.esperado, 9);
    expect(t?.killChance).toBeCloseTo(p.objetivo.letal.probabilidad, 12);
    expect(t?.critChance).toBeCloseTo(p.objetivo.critico, 12);
    expect(t?.pvAfter).toBeCloseTo(p.objetivo.pvRestantes.tipico.esperado, 9);
    const c = p.contraataque;
    expect(f.counter).toMatchObject({ defenderId: e.defenderId, min: c.min, max: c.max });
    expect(f.counter?.chance).toBeCloseTo(c.probabilidad, 12);
    expect(f.counter?.expected).toBeCloseTo(c.probabilidad * c.tipico.esperado, 9);
    expect(f.counter?.attackerKillChance).toBeCloseTo(c.probabilidad * c.letal.probabilidad, 12);
    expect(f.samples).toBe(p.muestras);
    expect(f.failChance).toBe(0);
    evidence("TC-949", "adaptador-espada.json", { pronostico: f, prevision: p });
  });

  it("TC-949 [alternativo] hechizo con fallo, cura y ataque preparado conservan la forma del panel", () => {
    const m = escena("mage", "soldier", "spell.magic_missile");
    const accion: ForecastAction = { kind: "hechizo", spellId: "spell.magic_missile" };
    const f = combatForecast(m.state, catalog, accion, m.cell);
    const p = previewStrike(m.state, catalog, {
      attackerId: m.attackerId,
      actionId: "spell.magic_missile",
      target: m.cell,
    });
    if (!f || !p.ok || !p.objetivo || !p.fallo) throw new Error("sin pronóstico");
    // Las cifras del panel no van condicionadas: el fallo del hechizo cuenta como «no le pasa nada».
    const exito = p.objetivo.probabilidad;
    expect(f.failChance).toBeCloseTo(p.fallo.probabilidad, 12);
    expect(exito).toBeCloseTo(1 - p.fallo.probabilidad, 12);
    expect(f.targets[0]?.expected).toBeCloseTo(exito * p.objetivo.tipico.esperado, 9);
    expect(f.targets[0]?.min).toBe(0);
    expect(f.targets[0]?.max).toBe(p.objetivo.max);
    expect(f.targets[0]?.pvAfterMax).toBe(p.objetivo.pv);

    const h = escena("healer", "soldier", "spell.heal", true, 60);
    const cura = combatForecast(
      h.state,
      catalog,
      { kind: "hechizo", spellId: "spell.heal" },
      h.cell,
    );
    expect(cura?.targets[0]).toMatchObject({ heal: true, killChance: 0 });

    const g = escena("goliath", "soldier", "weapon.axe");
    const hacha = combatForecast(
      g.state,
      catalog,
      { kind: "arma", actionId: "weapon.axe" },
      g.cell,
    );
    const previa = previewStrike(g.state, catalog, {
      attackerId: g.attackerId,
      actionId: "weapon.axe",
      target: g.cell,
    });
    if (!hacha || !previa.ok) throw new Error("sin pronóstico");
    // El panel sigue anunciando «se resolverá en UT N» sin daño ahora; el núcleo ya da además el golpe diferido.
    expect(hacha.preparedUt).toBe(previa.preparado?.ut);
    expect(hacha.targets[0]).toMatchObject({ expected: 0, min: 0, max: 0, killChance: 0 });
    expect(hacha.counter).toBeNull();
    expect(previa.objetivo?.max ?? 0).toBeGreaterThan(0);
    // Un arma pedida como hechizo (o al revés) no se pronostica.
    expect(
      combatForecast(g.state, catalog, { kind: "hechizo", spellId: "weapon.axe" }, g.cell),
    ).toBeNull();
  });

  it("TC-949 ejemplo de referencia con el catálogo real: Soldado con Espada contra Soldado, con un apoyo", () => {
    const e = escena("soldier", "soldier", "weapon.blade");
    const att = e.state.units[e.attackerId];
    const aliada = e.state.unitOrder
      .map((id) => e.state.units[id])
      .find((u) => u?.side === "A" && u.id !== e.attackerId);
    if (!att || !aliada) throw new Error("escena imposible");
    // La otra soldado del bando A, pegada a la atacante: su «Tormenta de espadas» la apoya.
    const hueco = shapeCells({ kind: "cross", min: 1, max: 1 }, att.pos, e.state.map).find(
      (c) => !unitAt(e.state, c) && !(c[0] === e.cell[0] && c[1] === e.cell[1]),
    );
    // Sin hueco libre, la aliada ya está pegada.
    const state: MatchState = hueco
      ? { ...e.state, units: { ...e.state.units, [aliada.id]: { ...aliada, pos: hueco } } }
      : e.state;
    const p = previewStrike(state, catalog, {
      attackerId: e.attackerId,
      actionId: "weapon.blade",
      targetId: e.defenderId,
    });
    if (!p.ok || !p.objetivo?.desglose) throw new Error("sin previsión");
    const apoyo = p.objetivo.desglose.sumandos.find((x) => x.clave === "apoyo");
    expect(apoyo?.origen).toMatchObject({ tipo: "apoyo", unitId: aliada.id });
    expect(p.objetivo.min).toBeLessThanOrEqual(p.objetivo.tipico.p10);
    expect(p.objetivo.tipico.p90).toBeLessThanOrEqual(p.objetivo.max);
    evidence("TC-949", "ejemplo-soldado-vs-soldado-con-apoyo.json", p);
  });

  it("TC-949 forecast.ts no resuelve el motor ni tiene fórmulas: delega en previewStrike (DEC-079)", () => {
    const src = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../src/game/forecast.ts"),
      "utf8",
    );
    expect(src).toContain("previewStrike(");
    const importado = [
      ...src.matchAll(/import (?:type )?\{([^}]*)\} from "@perfectday\/rules-core";/g),
    ]
      .flatMap((m) => (m[1] ?? "").split(","))
      .map((x) => x.trim())
      .filter((x) => x.length > 0)
      .sort();
    expect(importado).toEqual(
      // D-8: `PreviewSources` y `StrikePreviewOk` son tipos (los orígenes de La Senda y la previsión tal cual).
      [
        "Cell",
        "MatchState",
        "PreviewSources",
        "PrevisionGolpe",
        "StrikePreviewOk",
        "previewStrike",
        "unitAt",
      ].sort(),
    );
  });
});

/**
 * TC-543 (HU-047, feliz) y TC-544 (HU-047, error): enseñanzas de luz y «de noche se ve peor» en el catálogo
 * derivado de cada batalla (ESP-008 §7.4, ESP-009 §4.4).
 */
import { stableHash, type Catalog, type EnsenanzaLuzDef, type Luz } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import {
  battleSetup,
  rivalCatalog,
  runCatalog,
  validateRunCatalog,
  type RunState,
  type SendaCtx,
} from "../src";
import { lineal, newRun, toBattle, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

// Sin apoyos de luz del catálogo de rivales (N2-02, TC-677): aquí solo cuentan las enseñanzas y la noche.
const base = withConfig(lineal(sendaCtx()), (c) => (c.luz.apoyosDeLuz = {}));
const LUCES: readonly Luz[] = ["dia", "crepusculo", "noche"];
const derivadoId = (d: EnsenanzaLuzDef) =>
  `${{ arma: "weapon", hechizo: "spell", apoyo: "support" }[d.tipo]}.senda_${d.id.slice(4)}`;

/** Senda en fase de batalla con la luz indicada y u1 enseñada con las ids dadas. */
function enBatalla(c: SendaCtx, luz: Luz, ensenanzas: readonly string[] = []): RunState {
  const r = clone(toBattle(c, newRun(c, 4, "guardia")));
  r.pendiente.luz = luz;
  r.compania[0].ensenanzas = ensenanzas.map((id) => ({
    tipo: c.config.ensenanzas.deLuz.find((d) => d.id === id)?.tipo ?? "arma",
    id,
  }));
  return r as RunState;
}

/** Lo que la tabla de ESP-008 §7.4 espera de una enseñanza de luz con una luz, sin la regla de la noche. */
function esperado(c: SendaCtx, d: EnsenanzaLuzDef, luz: Luz) {
  const a = d.porLuz[luz] ?? {};
  const cat = c.catalog;
  if (d.tipo === "arma") {
    const w = cat.weapons[d.baseId];
    if (!w) throw new Error(d.baseId);
    return {
      strength: Math.min(10, Math.max(0, w.strength + (a.fuerza ?? 0))),
      reachMax: w.reach.max + (a.alcance ?? 0),
    };
  }
  if (d.tipo === "hechizo") {
    const s = cat.spells[d.baseId];
    if (!s) throw new Error(d.baseId);
    const coef = s.effect.kind === "heal" ? s.effect.coef * (a.efectoFactor ?? 1) : null;
    return { pmCost: Math.round(s.pmCost * (a.pmFactor ?? 1)), coef };
  }
  const s = cat.supports[d.baseId];
  if (!s) throw new Error(d.baseId);
  return {
    add: s.modifiers.map((m) =>
      m.add === undefined ? null : m.add * (a.modificadoresFactor ?? 1),
    ),
  };
}

function leido(cat: Catalog, d: EnsenanzaLuzDef) {
  const id = derivadoId(d);
  if (d.tipo === "arma") {
    const w = cat.weapons[id];
    return { strength: w?.strength, reachMax: w?.reach.max };
  }
  if (d.tipo === "hechizo") {
    const s = cat.spells[id];
    return { pmCost: s?.pmCost, coef: s?.effect.kind === "heal" ? s.effect.coef : null };
  }
  return { add: cat.supports[id]?.modifiers.map((m) => m.add ?? null) };
}

/** Configuración sin la regla de la noche, para leer solo los números de la enseñanza. */
const sinNoche = withConfig(base, (c) => (c.luz.alcanceNoche.delta = 0));

describe("TC-543 enseñanzas de luz", () => {
  it("TC-543 senda.json trae enseñanzas de luz con ids distintos y su base del catálogo", () => {
    const ids = base.config.ensenanzas.deLuz.map((d) => d.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of base.config.ensenanzas.deLuz) {
      const col = { arma: "weapons", hechizo: "spells", apoyo: "supports" } as const;
      expect(base.catalog[col[d.tipo]][d.baseId]).toBeDefined();
    }
  });

  it("TC-543 cada una lleva en el catálogo derivado los números de su luz, y sin entrada los de la base", () => {
    const out: Record<string, unknown> = {};
    for (const d of sinNoche.config.ensenanzas.deLuz) {
      out[d.id] = {};
      for (const luz of LUCES) {
        const run = enBatalla(sinNoche, luz, [d.id]);
        const cat = runCatalog(sinNoche, run, luz);
        expect(leido(cat, d)).toEqual(esperado(sinNoche, d, luz));
        if (!d.porLuz[luz])
          expect(leido(cat, d)).toEqual(esperado(sinNoche, { ...d, porLuz: {} }, luz));
        expect(validateRunCatalog(cat)).toEqual({ ok: true });
        (out[d.id] as Record<string, unknown>)[luz] = leido(cat, d);
      }
    }
    evidence("TC-543", "numeros-por-luz.json", out);
  });

  it("TC-543 una unidad con «Hoja del alba» lleva en battleSetup la fuerza de pendiente.luz", () => {
    const hoja = base.config.ensenanzas.deLuz.find((d) => d.id === "luz.hoja_del_alba");
    if (!hoja) throw new Error("sin Hoja del alba");
    const fuerzas: Record<string, number | undefined> = {};
    for (const luz of LUCES) {
      const setup = battleSetup(base, enBatalla(base, luz, [hoja.id]));
      const w = setup.catalog.weapons[derivadoId(hoja)];
      fuerzas[luz] = w?.strength;
      expect(w?.strength).toBe(esperado(base, hoja, luz).strength);
      expect(setup.armies[0]?.units[0]?.unitId).toBe("unit.senda_u1");
      expect(setup.catalog.units["unit.senda_u1"]?.actions).toContain(derivadoId(hoja));
    }
    expect(new Set(Object.values(fuerzas)).size).toBeGreaterThan(1);
    evidence("TC-543", "hoja-del-alba.json", fuerzas);
  });

  it("TC-543 el catálogo base no cambia", () => {
    const antes = stableHash(base.catalog);
    for (const luz of LUCES) {
      runCatalog(
        base,
        enBatalla(
          base,
          luz,
          base.config.ensenanzas.deLuz.map((d) => d.id),
        ),
        luz,
      );
    }
    expect(stableHash(base.catalog)).toBe(antes);
    expect(Object.keys(base.catalog.weapons).some((id) => id.includes("senda_"))).toBe(false);
  });
});

describe("TC-544 [alternativo] de noche se ve peor y recortes", () => {
  const out: Record<string, unknown> = {};

  it("TC-544 [alternativo] de noche las armas largas pierden alcance, para los dos bandos; de día y en el crepúsculo no", () => {
    const { desde, delta } = base.config.luz.alcanceNoche;
    const largas = Object.values(base.catalog.weapons).filter((w) => w.reach.max >= desde);
    expect(largas.map((w) => w.id)).toContain("weapon.bow");
    // Una batalla nocturna sin ninguna enseñanza también usa el derivado (sobre el catálogo con los rivales).
    const conRivales = rivalCatalog(base);
    const noche = battleSetup(base, enBatalla(base, "noche"));
    expect(noche.catalog).not.toBe(conRivales);
    for (const w of Object.values(base.catalog.weapons)) {
      const n = noche.catalog.weapons[w.id];
      const max = w.reach.max >= desde ? Math.max(w.reach.min, w.reach.max + delta) : w.reach.max;
      expect(n?.reach.max).toBe(max);
    }
    // El catálogo de la batalla es el de los dos bandos: el rival juega con las mismas armas.
    expect(noche.armies[1]?.units.every((u) => noche.catalog.units[u.unitId])).toBe(true);
    for (const luz of ["dia", "crepusculo"] as const) {
      const s = battleSetup(base, enBatalla(base, luz));
      expect(s.catalog).toBe(conRivales);
    }
    // Los hechizos no cambian.
    expect(noche.catalog.spells).toEqual(conRivales.spells);
    // También las armas de luz: el Arco del ocaso, de noche, pierde alcance sobre su base.
    const arco = base.config.ensenanzas.deLuz.find((d) => d.id === "luz.arco_del_ocaso");
    if (arco) {
      const cat = runCatalog(base, enBatalla(base, "noche", [arco.id]), "noche");
      const b = base.catalog.weapons[arco.baseId];
      const conAjuste = (b?.reach.max ?? 0) + (arco.porLuz.noche?.alcance ?? 0);
      expect(cat.weapons[derivadoId(arco)]?.reach.max).toBe(
        conAjuste >= desde ? Math.max(b?.reach.min ?? 0, conAjuste + delta) : conAjuste,
      );
    }
    out.noche = largas.map((w) => ({
      id: w.id,
      antes: w.reach.max,
      noche: noche.catalog.weapons[w.id]?.reach.max,
    }));
  });

  it("TC-544 [alternativo] reach.max no baja de reach.min", () => {
    const c = withConfig(
      base,
      (x) => (x.luz.alcanceNoche = { desde: 1, delta: -50, excluidas: [] }),
    );
    const cat = runCatalog(c, enBatalla(c, "noche"), "noche");
    for (const w of Object.values(cat.weapons)) expect(w.reach.max).toBe(w.reach.min);
    expect(validateRunCatalog(cat)).toEqual({ ok: true });
  });

  it("TC-544 [alternativo] strength, pmCost, coef y add se recortan a los límites del esquema", () => {
    const c = withConfig(base, (x) => {
      x.luz.alcanceNoche.delta = 0;
      x.ensenanzas.deLuz = [
        {
          id: "luz.fuerte",
          name: "Fuerte",
          description: "",
          tipo: "arma",
          baseId: "weapon.blade",
          porLuz: { dia: { fuerza: 50 }, noche: { fuerza: -50 } },
        },
        {
          id: "luz.cara",
          name: "Cara",
          description: "",
          tipo: "hechizo",
          baseId: "spell.heal",
          porLuz: { dia: { pmFactor: 1000, efectoFactor: 1000 }, noche: { pmFactor: 0.333 } },
        },
        {
          id: "luz.aura",
          name: "Aura",
          description: "",
          tipo: "apoyo",
          baseId: "support.shields",
          porLuz: { dia: { modificadoresFactor: 100 }, noche: { modificadoresFactor: -100 } },
        },
      ];
    });
    const ids = ["luz.fuerte", "luz.cara", "luz.aura"];
    const run = (luz: Luz) => {
      const r = clone(enBatalla(c, luz));
      r.compania[0].ensenanzas = [
        { tipo: "arma", id: "luz.fuerte" },
        { tipo: "hechizo", id: "luz.cara" },
        { tipo: "apoyo", id: "luz.aura" },
      ];
      return r as RunState;
    };
    const dia = runCatalog(c, run("dia"), "dia");
    const noche = runCatalog(c, run("noche"), "noche");
    expect(dia.weapons["weapon.senda_fuerte"]?.strength).toBe(10);
    expect(noche.weapons["weapon.senda_fuerte"]?.strength).toBe(0);
    expect(dia.spells["spell.senda_cara"]?.pmCost).toBe(1000);
    const heal = dia.spells["spell.senda_cara"]?.effect;
    expect(heal?.kind === "heal" && heal.coef).toBe(10);
    const pmNoche = noche.spells["spell.senda_cara"]?.pmCost;
    expect(Number.isInteger(pmNoche)).toBe(true);
    expect(
      dia.supports["support.senda_aura"]?.modifiers.every(
        (m) => m.add === undefined || m.add === 10,
      ),
    ).toBe(true);
    expect(
      noche.supports["support.senda_aura"]?.modifiers.every(
        (m) => m.add === undefined || m.add === -10,
      ),
    ).toBe(true);
    expect(validateRunCatalog(dia)).toEqual({ ok: true });
    expect(validateRunCatalog(noche)).toEqual({ ok: true });
    // «Daga de sombra» de día: −1 sobre una base de fuerza 0 queda en 0.
    const daga = base.config.ensenanzas.deLuz.find((d) => d.id === "luz.daga_de_sombra");
    if (daga) {
      const cat = runCatalog(base, enBatalla(base, "dia", [daga.id]), "dia");
      expect(cat.weapons[derivadoId(daga)]?.strength).toBe(
        Math.max(
          0,
          (base.catalog.weapons[daga.baseId]?.strength ?? 0) + (daga.porLuz.dia?.fuerza ?? 0),
        ),
      );
    }
    out.recortes = { ids, fuerzaDia: 10, fuerzaNoche: 0, pmDia: 1000, pmNoche };
    evidence("TC-544", "noche-y-recortes.json", out);
  });
});

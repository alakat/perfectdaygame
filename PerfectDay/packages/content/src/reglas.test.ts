/**
 * Conjuntos de reglas conmutables (DEC-096, ESP-013 §7): TC-989 el conmutador (`withRuleset`, piezas, idempotencia),
 * TC-990 el rollback (v1 es el catálogo original, sin tocar) y TC-994 la resolución de senda.json por conjunto.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { evidence, migratedRaw, PKG } from "../test/support";
import { catalogHash, loadCatalog } from "./catalog";
import {
  activeRulesetId,
  isOriginalRules,
  maxPvFor,
  parseRulesets,
  pvScaleOf,
  rulesetById,
  rulesetTag,
  RULESETS,
  setNumbersByPath,
  withRuleset,
} from "./reglas";
import { applySendaRuleset, parseSendaConfig } from "./senda";
import type { Catalog, Ruleset } from "./types";

function base(): Catalog {
  const r = loadCatalog(migratedRaw());
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.catalog;
}
const rawSenda = (): Record<string, unknown> =>
  JSON.parse(readFileSync(join(PKG, "data/senda.json"), "utf8")) as Record<string, unknown>;
const V2 = rulesetById("v2");
const con = (piezas: Partial<Ruleset["piezas"]>): Ruleset => ({
  ...V2,
  piezas: { ...V2.piezas, ...piezas },
});

afterEach(() => {
  delete process.env["PD_REGLAS"];
});

describe("TC-989 el conmutador de conjuntos de reglas", () => {
  it("TC-989 reglas.json trae v1 (sin piezas) y v2 (las cuatro piezas), y un conjunto activo que existe", () => {
    expect(Object.keys(RULESETS.conjuntos).sort()).toEqual(["v1", "v2"]);
    expect(RULESETS.conjuntos["v1"]?.piezas).toEqual({
      d1: false,
      d2: false,
      d3: false,
      p03: false,
    });
    expect(RULESETS.conjuntos["v2"]?.piezas).toEqual({ d1: true, d2: true, d3: true, p03: true });
    expect(isOriginalRules(rulesetById("v1"))).toBe(true);
    expect(isOriginalRules(V2)).toBe(false);
    expect(RULESETS.conjuntos[RULESETS.activo]).toBeDefined();
    expect(activeRulesetId()).toBe(RULESETS.activo);
    evidence("TC-989", "conjuntos.json", RULESETS);
  });

  it("TC-989 PD_REGLAS fuerza el conjunto sin editar el fichero; un id desconocido lanza", () => {
    process.env["PD_REGLAS"] = "v1";
    expect(activeRulesetId()).toBe("v1");
    process.env["PD_REGLAS"] = "v2";
    expect(activeRulesetId()).toBe("v2");
    expect(withRuleset(base()).rules.reglas?.id).toBe("v2");
    process.env["PD_REGLAS"] = "v9";
    expect(() => activeRulesetId()).toThrow(/conjunto de reglas desconocido/);
  });

  it("TC-989 con v2 el catálogo derivado lleva el conjunto, las escalas y las funciones transformadas", () => {
    const b = base();
    const c = withRuleset(b, V2);
    expect(c).not.toBe(b);
    expect(c.rules.reglas).toEqual(V2);
    expect(rulesetTag(c.rules)).toBe("v2");
    expect(c.rules.damageScale).toBe(V2.escala.dano);
    expect(pvScaleOf(c.rules)).toBe(V2.escala.pv);
    expect(maxPvFor(c.rules, 2)).toBe(2 * V2.escala.pv);
    for (const w of Object.values(c.weapons)) {
      expect(w.hit.luck, w.id).toBe(0);
      expect(w.hit.base, w.id).toBe(V2.formula.impactoBase);
      expect(w.damage.critAt, w.id).toBe(1);
      expect(w.damage.critMult, w.id).toBe(V2.critico.mult);
      expect(w.damage.weakAt, w.id).toBe(0);
      expect(w.damage.weakMult, w.id).toBe(1);
      expect(w.damage.min, w.id).toBe(V2.formula.danoMin);
    }
    const proyectil = c.spells["spell.magic_missile"]?.effect;
    expect(proyectil?.kind === "damage" && proyectil.hit.luck).toBe(0);
    // Lo que no es fórmula de daño no cambia: unidades, apoyos, alcances, costes.
    expect(c.units).toEqual(b.units);
    expect(c.supports).toEqual(b.supports);
    expect(c.rules.costs).toEqual(b.rules.costs);
    expect(c.weapons["weapon.blade"]?.strength).toBe(b.weapons["weapon.blade"]?.strength);
    expect(c.weapons["weapon.bow"]?.reach).toEqual(b.weapons["weapon.bow"]?.reach);
    // El original no se ha tocado.
    expect(b.weapons["weapon.blade"]?.hit.luck).toBe(1);
    expect(b.rules.damageScale).toBe(100);
    expect(catalogHash(c)).not.toBe(catalogHash(b));
  });

  it("TC-989 los ajustes de catálogo del conjunto llevan todos a un número del catálogo real", () => {
    const b = base();
    const c = withRuleset(b, V2);
    expect(V2.catalogo.length).toBeGreaterThan(0);
    for (const a of V2.catalogo) {
      const r = setNumbersByPath(
        {
          units: c.units,
          weapons: c.weapons,
          spells: c.spells,
          supports: c.supports,
          states: c.states,
        },
        [a],
      );
      expect(r.ok, a.ruta).toBe(true);
    }
    // El hacha pierde el doble coeficiente de FUE: su fuerza viene del crítico por ataque preparado.
    expect(b.weapons["weapon.axe"]?.damage.sourceCoef).toBe(2);
    expect(c.weapons["weapon.axe"]?.damage.sourceCoef).toBe(1);
    // Un ajuste que no lleva a un número es un error de datos, no algo que ignorar.
    expect(() =>
      withRuleset(b, {
        ...V2,
        catalogo: [{ ruta: "weapons.weapon\\.axe.damage.noExiste", valor: 1 }],
      }),
    ).toThrow(/no lleva a un número/);
  });

  it("TC-989 es idempotente, se memoriza y el catálogo derivado pasa la validación del catálogo", () => {
    const b = base();
    const c = withRuleset(b, V2);
    expect(withRuleset(b, V2)).toBe(c);
    expect(withRuleset(c, V2)).toBe(c);
    // Reaplicado a un catálogo ampliado con datos originales (rivales de La Senda, unidades publicadas), los alinea.
    const garrote = { ...(b.weapons["weapon.knife"] as NonNullable<Catalog["weapons"][string]>) };
    const ampliado: Catalog = {
      ...c,
      weapons: {
        ...c.weapons,
        "weapon.nueva": { ...garrote, id: "weapon.nueva", hit: { ...garrote.hit, base: 0.4 } },
      },
    };
    const otra = withRuleset(ampliado, V2);
    expect(otra.weapons["weapon.nueva"]?.hit.base).toBe(1);
    expect(otra.weapons["weapon.nueva"]?.hit.luck).toBe(0);
    expect(otra.weapons["weapon.blade"]).toEqual(c.weapons["weapon.blade"]);
    const doc = {
      schemaVersion: 1,
      version: c.version,
      presets: { shapes: {}, hit: {}, damage: {} },
      classes: c.classes,
      units: c.units,
      weapons: c.weapons,
      spells: c.spells,
      supports: c.supports,
      states: c.states,
      terrains: c.terrains,
      ranks: c.ranks,
      rules: c.rules,
      missions: {},
    };
    const cargado = loadCatalog(doc);
    expect(cargado.ok ? [] : cargado.errors).toEqual([]);
    if (cargado.ok) expect(catalogHash(cargado.catalog)).toBe(catalogHash(c));
  });

  it("TC-989 cada pieza transforma solo lo suyo", () => {
    const b = base();
    const d1 = withRuleset(b, con({ d2: false, d3: false, p03: false }));
    expect(d1.weapons["weapon.blade"]?.hit).toEqual({ ...b.weapons["weapon.blade"]?.hit, luck: 0 });
    expect(d1.weapons["weapon.blade"]?.damage).toEqual(b.weapons["weapon.blade"]?.damage);
    expect(d1.rules.damageScale).toBe(100);
    expect(pvScaleOf(d1.rules)).toBe(100);
    const d2 = withRuleset(b, con({ d1: false, d3: false, p03: false }));
    expect(d2.weapons["weapon.blade"]?.hit).toEqual(b.weapons["weapon.blade"]?.hit);
    expect(d2.weapons["weapon.axe"]?.damage.critMult).toBe(V2.critico.mult);
    expect(d2.weapons["weapon.axe"]?.damage.sourceCoef).toBe(2);
    const d3 = withRuleset(b, con({ d1: false, d2: false, p03: false }));
    expect(d3.weapons["weapon.blade"]?.hit.luck).toBe(1);
    expect(d3.weapons["weapon.blade"]?.damage.critAt).toBe(0.9);
    expect(d3.rules.damageScale).toBe(V2.escala.dano);
    expect(pvScaleOf(d3.rules)).toBe(V2.escala.pv);
    const p03 = withRuleset(b, con({ d1: false, d2: false, d3: false }));
    expect(p03.weapons).toEqual(b.weapons);
    expect(p03.rules.damageScale).toBe(100);
    expect(p03.rules.reglas?.piezas.p03).toBe(true);
  });

  it("TC-989 [error] un reglas.json mal formado o con un activo inexistente no arranca", () => {
    expect(() => parseRulesets({ version: 1, activo: "v3", conjuntos: {} })).toThrow(/no existe/);
    expect(() => parseRulesets({ version: 2, activo: "v1", conjuntos: {} })).toThrow(/inválido/);
    expect(() =>
      parseRulesets({
        version: 1,
        activo: "x",
        conjuntos: { x: { name: "x", piezas: { d1: true, d2: true, d3: true } } },
      }),
    ).toThrow(/inválido/);
  });
});

describe("TC-990 rollback del catálogo: v1 es el catálogo original", () => {
  it("TC-990 con v1, withRuleset devuelve el mismo objeto: mismo hash, sin conjunto de reglas", () => {
    const b = base();
    const hash = catalogHash(b);
    const v1 = withRuleset(b, rulesetById("v1"));
    expect(v1).toBe(b);
    expect(v1.rules.reglas).toBeUndefined();
    expect(rulesetTag(v1.rules)).toBe("v1");
    expect(pvScaleOf(v1.rules)).toBe(100);
    expect(maxPvFor(v1.rules, 2)).toBe(200);
    // Derivar v2 no altera el original: se puede volver.
    withRuleset(b, V2);
    expect(catalogHash(b)).toBe(hash);
    process.env["PD_REGLAS"] = "v1";
    expect(withRuleset(b)).toBe(b);
    evidence("TC-990", "hash-catalogo.json", { v1: hash, v2: catalogHash(withRuleset(b, V2)) });
  });
});

describe("TC-994 senda.json resuelto para un conjunto de reglas", () => {
  it("TC-994 con las reglas originales se retiran el bloque de reglas y el refuerzo diario", () => {
    const raw = rawSenda();
    expect(raw["reglas"]).toBeDefined();
    const r = applySendaRuleset(raw, undefined);
    if (!r.ok) throw new Error(r.errors.join("; "));
    const c = r.config as Record<string, Record<string, unknown>>;
    expect("reglas" in c).toBe(false);
    expect("refuerzoDiario" in (c["rivales"] ?? {})).toBe(false);
    // No muta la entrada y es idempotente.
    expect(raw["reglas"]).toBeDefined();
    expect(applySendaRuleset(r.config, undefined)).toEqual(r);
    const v1 = parseSendaConfig(raw);
    expect(v1.ok ? [] : v1.errors).toEqual([]);
  });

  it("TC-994 con v2 se aplican los ajustes de D-3 y queda el refuerzo diario", () => {
    const raw = rawSenda();
    const ajustes = (raw["reglas"] as { d3: { ajustes: { ruta: string; valor: number }[] } }).d3
      .ajustes;
    expect(ajustes.length).toBeGreaterThan(0);
    const v2 = parseSendaConfig(raw, V2);
    expect(v2.ok ? [] : v2.errors).toEqual([]);
    if (!v2.ok) return;
    expect(v2.config.compania.supervivencia.vitMin).toBe(1);
    expect(v2.config.rivales.refuerzoDiario?.porDia).toBeGreaterThan(0);
    // Cada ajuste lleva a un número y queda con su valor.
    const r = applySendaRuleset(raw, V2);
    if (!r.ok) throw new Error(r.errors.join("; "));
    for (const a of ajustes)
      expect(setNumbersByPath(r.config, [a]), a.ruta).toEqual({ ok: true, doc: r.config });
    // Solo P-03: sin ajustes de D-3, con refuerzo.
    const soloP03 = parseSendaConfig(raw, con({ d1: false, d2: false, d3: false }));
    expect(soloP03.ok && soloP03.config.compania.supervivencia.vitMin).toBe(2);
    expect(soloP03.ok && soloP03.config.rivales.refuerzoDiario).toBeDefined();
    evidence("TC-994", "ajustes-d3.json", ajustes);
  });

  it("TC-994 [error] un ajuste que no lleva a un número y un bloque mal formado se rechazan con su causa", () => {
    const raw = rawSenda();
    const malo = { ...raw, reglas: { d3: { ajustes: [{ ruta: "rivales.noExiste", valor: 1 }] } } };
    const r = parseSendaConfig(malo, V2);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(" ")).toMatch(/rivales\.noExiste no lleva a un número/);
    // Con las reglas originales ese ajuste ni se mira: v1 no depende de los datos de v2.
    expect(parseSendaConfig(malo).ok).toBe(true);
    const roto = parseSendaConfig({ ...raw, reglas: { d9: {} } }, V2);
    expect(roto.ok).toBe(false);
    const refuerzoMalo = {
      ...raw,
      rivales: { ...(raw["rivales"] as object), refuerzoDiario: { porDia: -1 } },
    };
    expect(parseSendaConfig(refuerzoMalo, V2).ok).toBe(false);
  });
});

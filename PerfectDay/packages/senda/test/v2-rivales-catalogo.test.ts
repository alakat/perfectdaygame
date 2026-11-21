/**
 * Catálogo de rivales (ESP-010 §4.2 y §4.3; ESP-012 §4.1; DEC-067): TC-675 (catálogo válido), TC-676
 * [alternativo] (una entrada inválida se rechaza con CONFIG_INVALIDA) y TC-677 (tanda 2: cuentas y piezas).
 */
import { describe, expect, it } from "vitest";
import { ATTRS, checkUnitBalance, minUnitCost } from "@perfectday/content";
import { unitCost } from "@perfectday/protocol";
import { rivalCatalog, validateRunCatalog } from "../src/catalog";
import { createRun } from "../src/run";
import { withConfig } from "./helpers";
import { evidence, sendaCtx } from "./support";

const base = sendaCtx();
const rv = () => base.config.rivales.catalogo;

/** Clase de cada arquetipo (regla cerrada 18 del carril N). */
const CLASE: Readonly<Record<string, string>> = {
  morralla: "class.soldier",
  bruto: "class.soldier",
  verdugo: "class.soldier",
  campeon: "class.soldier",
  hondero: "class.archer",
  tirador: "class.archer",
  artillero: "class.archer",
  escudero: "class.lancer",
  portaestandarte: "class.lancer",
  hostigador: "class.assassin",
  acechador: "class.assassin",
  chaman: "class.healer",
  hechicero: "class.mage",
};
/** Arquetipo de una entrada: «portaestandarte_tambor» → «portaestandarte»; «tirador_sombras» → «tirador». */
const arquetipo = (id: string): string => {
  const k = id.slice("unit.rival_".length);
  return Object.keys(CLASE).find((a) => k === a || k.startsWith(`${a}_`)) ?? k;
};

describe("TC-675 catálogo de rivales válido", () => {
  it("TC-675 rivalCatalog con el catálogo de rivales pasa validateRunCatalog y createRun lo acepta", () => {
    const cat = rivalCatalog(base);
    const v = validateRunCatalog(cat);
    expect(v).toEqual({ ok: true });
    const r = createRun(base, { seed: 1, companyId: "guardia" });
    expect(r.ok).toBe(true);
    evidence("TC-675", "validacion.json", { validacion: v, unidades: Object.keys(rv().units) });
  });

  it("TC-675 cada arquetipo cumple los límites de balance y su coste es el de la fórmula de point-buy", () => {
    const cat = rivalCatalog(base);
    const bal = cat.rules.balance;
    const tabla: Record<string, unknown>[] = [];
    for (const u of Object.values(rv().units)) {
      expect(checkUnitBalance(u, cat), u.id).toEqual([]);
      for (const a of ATTRS) expect(u.baseAttrs[a], `${u.id} ${a}`).toBeLessThanOrEqual(6);
      const suma = ATTRS.reduce((s, a) => s + u.baseAttrs[a], 0);
      expect(suma, u.id).toBeLessThanOrEqual(bal?.attrSumMax ?? 20);
      // El coste no es un número escrito: es el mínimo de point-buy (DEC-038).
      expect(u.baseCost, u.id).toBe(minUnitCost(u, cat));
      tabla.push({
        id: u.id,
        clase: u.classId,
        coste: u.baseCost,
        costeRango1: unitCost(cat, u.id, 1),
        acciones: u.actions,
        apoyo: u.supportId ?? null,
        sprite: u.spriteId ?? null,
      });
    }
    evidence("TC-675", "arquetipos.json", tabla);
  });

  it("TC-675 cada arquetipo declara su clase (regla cerrada 18), su sprite de variante 2 y su afinidad de luz", () => {
    const cat = rivalCatalog(base);
    for (const u of Object.values(rv().units)) {
      const a = arquetipo(u.id);
      expect(u.classId, u.id).toBe(CLASE[a]);
      expect(cat.classes[u.classId], u.id).toBeDefined();
      expect(u.spriteId, u.id).toBe(`sprite.${u.classId.slice("class.".length)}.2`);
      expect(base.config.luz.porUnidad[u.id], u.id).toBeDefined();
    }
    const af = (k: string) => base.config.luz.porUnidad[`unit.rival_${k}`]?.afinidad;
    expect(af("tirador")).toBe("diurna");
    expect(af("escudero")).toBe("diurna");
    expect(af("chaman")).toBe("crepuscular");
    expect(af("morralla")).toBe("neutra");
    expect(af("bruto")).toBe("neutra");
  });

  it("TC-675 la tanda 1: morralla, hondero, bruto, escudero, tirador, chamán y un portaestandarte por apoyo", () => {
    const ids = Object.keys(rv().units);
    for (const k of ["morralla", "hondero", "bruto", "escudero", "tirador", "chaman"]) {
      expect(ids).toContain(`unit.rival_${k}`);
    }
    const apoyos = {
      tambor: "tambor_de_guerra",
      sangre: "estandarte_de_sangre",
      manada: "furia_de_la_manada",
      halcon: "ojo_del_halcon",
      foco: "foco_arcano",
      piel: "piel_de_piedra",
      custodia: "custodia_arcana",
      alba: "guardia_del_alba",
      manto: "manto_nocturno",
    };
    const porta = rv().units["unit.rival_portaestandarte_tambor"];
    expect(porta).toBeDefined();
    for (const [k, apoyo] of Object.entries(apoyos)) {
      const u = rv().units[`unit.rival_portaestandarte_${k}`];
      expect(u?.supportId, k).toBe(`support.rival_${apoyo}`);
      // Mismos atributos, arma y clase; solo cambia el apoyo.
      expect(u?.baseAttrs).toEqual(porta?.baseAttrs);
      expect(u?.actions).toEqual(porta?.actions);
      expect(u?.classId).toBe(porta?.classId);
    }
    // Las acciones de cada arquetipo existen en el catálogo de rivales.
    const cat = rivalCatalog(base);
    for (const u of Object.values(rv().units)) {
      for (const a of u.actions)
        expect(cat.weapons[a] ?? cat.spells[a], `${u.id} ${a}`).toBeDefined();
    }
  });
});

describe("TC-676 entrada inválida del catálogo de rivales", () => {
  it("TC-676 [alternativo] un arquetipo con un atributo por encima del límite de balance → CONFIG_INVALIDA", () => {
    const ctx = withConfig(base, (c) => {
      c.rivales.catalogo.units["unit.rival_morralla"].baseAttrs.ATQ = 7;
    });
    const r = createRun(ctx, { seed: 1, companyId: "guardia" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("CONFIG_INVALIDA");
    evidence("TC-676", "atributo-invalido.json", r);
  });

  it("TC-676 [alternativo] un arquetipo con un arma que no existe → CONFIG_INVALIDA", () => {
    const ctx = withConfig(base, (c) => {
      c.rivales.catalogo.units["unit.rival_morralla"].actions = ["weapon.rival_inexistente"];
    });
    const r = createRun(ctx, { seed: 1, companyId: "guardia" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("CONFIG_INVALIDA");
    evidence("TC-676", "arma-inexistente.json", r);
  });

  it("TC-676 [alternativo] un arquetipo con un coste declarado menor que el de point-buy → CONFIG_INVALIDA", () => {
    const ctx = withConfig(base, (c) => {
      c.rivales.catalogo.units["unit.rival_bruto"].baseCost = 1;
    });
    const r = createRun(ctx, { seed: 1, companyId: "guardia" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("CONFIG_INVALIDA");
    evidence("TC-676", "coste-insuficiente.json", r);
  });
});

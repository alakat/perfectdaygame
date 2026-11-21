/**
 * Catálogo de rivales (ESP-010 §4.2 y §4.3; ESP-012 §4.1; DEC-067): TC-675 (catálogo válido), TC-676
 * [alternativo] (una entrada inválida se rechaza con CONFIG_INVALIDA) y TC-677 (tanda 2: cuentas y piezas).
 */
import { describe, expect, it } from "vitest";
import { ATTRS, checkUnitBalance, minUnitCost, stableHash } from "@perfectday/content";
import { unitCost } from "@perfectday/protocol";
import { unitAffinity } from "../src/attrs";
import { battleSetup } from "../src/battle";
import { rivalCatalog, runCatalog, validateRunCatalog, variantId } from "../src/catalog";
import { mulberry32 } from "../src/rng";
import { createRun, legalActions } from "../src/run";
import type { SendaCtx } from "../src/types";
import { act, newRun, winFake, withConfig } from "./helpers";
import { clone, evidence, sendaCtx } from "./support";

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

describe("TC-677 catálogo de rivales, tanda 2", () => {
  it("TC-677 al menos 13 arquetipos, 22 armas, 10 hechizos y 13 apoyos (los de luz cuentan una vez)", () => {
    const c = rv();
    const arquetipos = new Set(Object.keys(c.units).map(arquetipo));
    const inactivos = new Set(Object.values(base.config.luz.apoyosDeLuz).map((a) => a.inactivo));
    const apoyos = Object.keys(c.supports).filter((id) => !inactivos.has(id));
    expect(arquetipos.size).toBeGreaterThanOrEqual(13);
    expect(Object.keys(c.weapons).length).toBeGreaterThanOrEqual(22);
    expect(Object.keys(c.spells).length).toBeGreaterThanOrEqual(10);
    expect(apoyos.length).toBeGreaterThanOrEqual(13);
    for (const k of ["hostigador", "hechicero", "artillero", "acechador", "verdugo", "campeon"]) {
      expect(c.units[`unit.rival_${k}`], k).toBeDefined();
    }
    expect(c.spells[base.config.rivales.sentencia.spellId]).toBeDefined();
    expect(c.units["unit.rival_tirador_sombras"]?.actions[0]).toBe("weapon.rival_arco_de_sombras");
    const af = (k: string) => base.config.luz.porUnidad[`unit.rival_${k}`]?.afinidad;
    expect(af("acechador")).toBe("nocturna");
    expect(af("hechicero")).toBe("nocturna");
    evidence("TC-677", "recuento.json", {
      arquetipos: [...arquetipos].sort(),
      armas: Object.keys(c.weapons),
      hechizos: Object.keys(c.spells),
      apoyos,
      estados: Object.keys(c.states),
    });
  });

  it("TC-677 de noche el arco de sombras conserva su alcance y el arco largo lo pierde", () => {
    const run = newRun(base, 1);
    const dia = runCatalog(base, run, "dia");
    const noche = runCatalog(base, run, "noche");
    const sombras = "weapon.rival_arco_de_sombras";
    const largo = "weapon.rival_arco_largo";
    expect(base.config.luz.alcanceNoche.excluidas).toContain(sombras);
    expect(noche.weapons[sombras]?.reach.max).toBe(dia.weapons[sombras]?.reach.max);
    expect(noche.weapons[largo]?.reach.max).toBe(
      Math.max(
        dia.weapons[largo]?.reach.min ?? 0,
        (dia.weapons[largo]?.reach.max ?? 0) + base.config.luz.alcanceNoche.delta,
      ),
    );
    evidence("TC-677", "arco-de-sombras.json", {
      dia: dia.weapons[sombras]?.reach,
      noche: noche.weapons[sombras]?.reach,
      largoDia: dia.weapons[largo]?.reach,
      largoNoche: noche.weapons[largo]?.reach,
    });
  });

  it("TC-677 los apoyos de luz actúan solo con su luz y el catálogo derivado valida con las tres luces", () => {
    const run = newRun(base, 1);
    const rcat = rivalCatalog(base);
    const filas: Record<string, unknown>[] = [];
    for (const luz of ["dia", "crepusculo", "noche"] as const) {
      const cat = runCatalog(base, run, luz);
      expect(validateRunCatalog(cat), luz).toEqual({ ok: true });
      for (const [id, a] of Object.entries(base.config.luz.apoyosDeLuz)) {
        const esperado = a.luces.includes(luz) ? rcat.supports[id] : rcat.supports[a.inactivo];
        expect(cat.supports[id]?.modifiers, `${id} ${luz}`).toEqual(esperado?.modifiers);
        expect(cat.supports[id]?.id).toBe(id);
        filas.push({ luz, id, modificadores: cat.supports[id]?.modifiers });
      }
    }
    evidence("TC-677", "apoyos-de-luz.json", filas);
  });
});

/** Catálogos de las 200 primeras batallas de sendas al azar (ganadas con un resultado fabricado). */
function catalogosDeBatalla(ctx: SendaCtx, n: number): { hashes: string[]; invalidos: string[] } {
  const hashes: string[] = [];
  const invalidos: string[] = [];
  for (let seed = 1; hashes.length < n && seed <= 200; seed++) {
    const rand = mulberry32(seed * 31 + 5);
    let run = newRun(ctx, seed, ["guardia", "cazadores", "circulo"][seed % 3] ?? "guardia");
    for (let g = 0; g < 2000 && run.fase !== "fin" && hashes.length < n; g++) {
      if (run.fase === "batalla") {
        const setup = battleSetup(ctx, run);
        const v = validateRunCatalog(setup.catalog);
        if (!v.ok) invalidos.push(`${seed}: ${v.errors.join("; ")}`);
        hashes.push(stableHash(setup.catalog));
        run = winFake(ctx, run, 40 + Math.floor(rand() * 60));
        continue;
      }
      const legales = legalActions(ctx, run).filter((a) => a.type !== "abandonar");
      const a = legales[Math.floor(rand() * legales.length)];
      if (!a) break;
      run = act(ctx, run, a);
    }
  }
  return { hashes, invalidos };
}

describe("TC-678 catálogo derivado con rivales", () => {
  it("TC-678 el catálogo derivado de 200 batallas de sendas al azar valida y su stableHash es estable entre dos ejecuciones", () => {
    const a = catalogosDeBatalla(base, 200);
    const b = catalogosDeBatalla(base, 200);
    expect(a.hashes.length).toBe(200);
    expect(a.invalidos).toEqual([]);
    expect(b.hashes).toEqual(a.hashes);
    evidence("TC-678", "catalogos.json", {
      batallas: a.hashes.length,
      distintos: new Set(a.hashes).size,
      invalidos: a.invalidos,
    });
  }, 120_000);

  it("TC-678 el druida y su variante con una enseñanza llevan el spriteId de config.sprites; los arquetipos, el suyo", () => {
    const cat = rivalCatalog(base);
    const sprite = base.config.sprites["unit.druid"];
    expect(base.catalog.units["unit.druid"]?.spriteId).toBeUndefined();
    expect(cat.units["unit.druid"]?.spriteId).toBe(sprite);
    // Una senda con un druida enseñado: su variante unit.senda_<clave> hereda el sprite.
    const run = clone(newRun(base, 3, "cazadores"));
    const druida = run.compania.find((u: { unitId: string }) => u.unitId === "unit.druid");
    expect(druida).toBeDefined();
    druida.ensenanzas = [{ tipo: "arma", id: "weapon.blade" }];
    const derivado = runCatalog(base, run, "dia");
    const variante = derivado.units[variantId(druida.key)];
    expect(variante?.spriteId).toBe(sprite);
    expect(validateRunCatalog(derivado)).toEqual({ ok: true });
    expect(cat.units["unit.rival_morralla"]?.spriteId).toBe(
      base.config.rivales.catalogo.units["unit.rival_morralla"]?.spriteId,
    );
    evidence("TC-678", "sprites.json", {
      druida: cat.units["unit.druid"]?.spriteId,
      variante: { id: variante?.id, spriteId: variante?.spriteId },
    });
  });

  it("TC-678 unitAffinity conoce los arquetipos de rival", () => {
    for (const id of Object.keys(base.config.rivales.catalogo.units)) {
      expect(unitAffinity(base, id)).toEqual(base.config.luz.porUnidad[id]);
    }
    // Sin entrada propia, la de su clase en el catálogo de rivales.
    const ctx = withConfig(base, (c) => {
      delete c.luz.porUnidad["unit.rival_bruto"];
      c.luz.porClase = { "class.soldier": { afinidad: "nocturna", attr: "FUE" } };
    });
    expect(unitAffinity(ctx, "unit.rival_bruto")).toEqual({ afinidad: "nocturna", attr: "FUE" });
  });
});

describe("TC-679 unidad de plantilla inexistente", () => {
  it("TC-679 [alternativo] una plantilla con una unidad que no está en el catálogo de rivales → CONFIG_INVALIDA", () => {
    const ctx = withConfig(base, (c) => {
      c.rivales.plantillas[0].asaltos[0].cantera = ["unit.rival_fantasma"];
    });
    const r = createRun(ctx, { seed: 1, companyId: "guardia" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("CONFIG_INVALIDA");
      expect(r.message).toContain("unit.rival_fantasma");
    }
    const n = withConfig(base, (c) => {
      c.rivales.plantillas[0].asaltos[0].nucleo = [{ unitId: "unit.rival_fantasma", rank: 1 }];
    });
    const r2 = createRun(n, { seed: 1, companyId: "guardia" });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.code).toBe("CONFIG_INVALIDA");
    evidence("TC-679", "unidad-inexistente.json", { cantera: r, nucleo: r2 });
  });
});

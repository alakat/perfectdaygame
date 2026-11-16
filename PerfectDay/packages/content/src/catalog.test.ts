import { describe, expect, it } from "vitest";
import { evidence, migratedRaw } from "../test/support";
import { catalogHash, loadCatalog, type CatalogError } from "./catalog";
import { canonicalJson, sha256Hex } from "./hash";
import { ATTRS } from "./types";

const FILE = "data/catalog.json";

function errorsOf(raw: unknown): readonly CatalogError[] {
  const r = loadCatalog(raw, { file: FILE });
  if (r.ok) throw new Error("se esperaba un catálogo inválido");
  return r.errors;
}

describe("hash estable", () => {
  it("SHA-256 coincide con los vectores de referencia", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    expect(sha256Hex("a".repeat(1000))).toBe(
      "41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3",
    );
  });

  it("el JSON canónico no depende del orden de las claves", () => {
    expect(canonicalJson({ b: 1, a: { d: [1, 2], c: null } })).toBe(
      canonicalJson({ a: { c: null, d: [1, 2] }, b: 1 }),
    );
  });
});

describe("HU-014 cargar un catálogo de contenido validado", () => {
  it("TC-127 un catálogo válido carga con versión y hash estables y admite una unidad nueva sin código", () => {
    const raw = migratedRaw();
    raw.units["unit.swordsman"] = {
      name: "Espadachín",
      classId: "class.soldier",
      baseAttrs: { ATQ: 3, DEF: 2, FUE: 2, RES: 1, INI: 2, VIT: 2, AM: 0, MOV: 3 },
      actions: ["weapon.blade"],
      counterAction: "weapon.blade",
      baseCost: 14,
      description: "Unidad nueva que reutiliza la espada y la cruz de radio 1.",
    };
    const a = loadCatalog(raw, { file: FILE });
    const b = loadCatalog(structuredClone(raw), { file: FILE });
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(a.catalog.version).toBe("1.0.0");
    expect(a.hash).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(a.hash).toBe(b.hash);
    expect(a.hash).toBe(catalogHash(b.catalog));
    const u = a.catalog.units["unit.swordsman"];
    expect(u?.version).toBe(1);
    expect(a.catalog.weapons["weapon.blade"]?.reach).toEqual({ kind: "cross", min: 1, max: 1 });

    // Cambiar un dato cambia el hash.
    raw.units["unit.swordsman"].baseCost = 15;
    const c = loadCatalog(raw);
    expect(c.ok && c.hash).not.toBe(a.hash);
    evidence("TC-127", "resultado.json", {
      version: a.catalog.version,
      hash: a.hash,
      hashSegundaCarga: b.hash,
      unidadNueva: u,
    });
  });

  it("TC-127 resuelve referencias {ref, override} a los presets de formas y fórmulas", () => {
    const raw = migratedRaw();
    raw.weapons["weapon.crossbow"] = {
      name: "Ballesta",
      strength: 3,
      reach: { ref: "shape.bow", override: { max: 4 } },
      hit: { ref: "hit.simple" },
      damage: { ref: "damage.simple", override: { critMult: 2.5 } },
      preparationUt: 6,
    };
    const r = loadCatalog(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const w = r.catalog.weapons["weapon.crossbow"];
    expect(w?.reach.max).toBe(4);
    expect(w?.reach.kind).toBe("manhattan");
    expect(w?.damage.critMult).toBe(2.5);
    expect(w?.damage.critAt).toBe(0.9);
    expect(r.catalog.weapons["weapon.axe"]?.damage.sourceCoef).toBe(2);
  });

  it("TC-128 una referencia rota produce un error con fichero, ruta y causa", () => {
    const raw = migratedRaw();
    raw.weapons["weapon.axe"].reach = { ref: "shape.cruz-radio-9" };
    const errors = errorsOf(raw);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toEqual({
      file: FILE,
      path: "weapons.weapon.axe.reach.ref",
      code: "REFERENCIA_INEXISTENTE",
      message: 'referencia inexistente: forma "shape.cruz-radio-9"',
    });
    evidence("TC-128", "errores.json", errors);
  });

  it("TC-128 referencias rotas de unidad (clase, acción, apoyo) y contraataque con hechizo se informan todas", () => {
    const raw = migratedRaw();
    raw.units["unit.archer"].classId = "class.ninja";
    raw.units["unit.archer"].actions = ["weapon.bow", "weapon.laser"];
    raw.units["unit.archer"].supportId = "support.none";
    raw.units["unit.lancer"].counterAction = "spell.heal";
    raw.weapons["weapon.poisoned_knife"].onHitState = "state.frozen";
    const errors = errorsOf(raw);
    expect(errors.map((e) => [e.path, e.code])).toEqual(
      expect.arrayContaining([
        ["units.unit.archer.classId", "REFERENCIA_INEXISTENTE"],
        ["units.unit.archer.actions.1", "REFERENCIA_INEXISTENTE"],
        ["units.unit.archer.supportId", "REFERENCIA_INEXISTENTE"],
        ["units.unit.lancer.counterAction", "TIPO_REFERENCIA"],
        ["weapons.weapon.poisoned_knife.onHitState", "REFERENCIA_INEXISTENTE"],
      ]),
    );
    expect(errors.every((e) => e.file === FILE && e.message.length > 0)).toBe(true);
  });

  it("TC-128 errores de esquema e ids: prefijo incorrecto, id distinto de la clave, atributo fuera de 0-10, probabilidad fuera de [0,1]", () => {
    const raw = migratedRaw();
    raw.units["soldier2"] = { ...raw.units["unit.soldier"] };
    raw.units["unit.mage"].id = "unit.wizard";
    raw.units["unit.goliath"].baseAttrs.VIT = 11;
    raw.spells["spell.heal"].failChance = 1.5;
    const errors = errorsOf(raw);
    expect(errors.map((e) => [e.path, e.code])).toEqual(
      expect.arrayContaining([
        ["units.unit.goliath.baseAttrs.VIT", "ESQUEMA"],
        ["spells.spell.heal.failChance", "ESQUEMA"],
      ]),
    );
    // Los errores de esquema detienen la carga antes de comprobar ids; se corrigen y aparecen los de ids.
    raw.units["unit.goliath"].baseAttrs.VIT = 3;
    raw.spells["spell.heal"].failChance = 0.1;
    expect(errorsOf(raw).map((e) => [e.path, e.code])).toEqual(
      expect.arrayContaining([
        ["units.soldier2", "PREFIJO_ID"],
        ["units.unit.mage.id", "ID_NO_COINCIDE"],
      ]),
    );
  });

  it("TC-128 una sobrescritura fuera de rango, una forma min>max y un rango no consecutivo se rechazan", () => {
    const raw = migratedRaw();
    raw.weapons["weapon.axe"].damage = { ref: "damage.high", override: { critAt: 2 } };
    expect(errorsOf(raw)[0]?.path).toBe("weapons.weapon.axe.damage.override.critAt");
    raw.weapons["weapon.axe"].damage = { ref: "damage.high" };
    raw.weapons["weapon.axe"].reach = { ref: "shape.spear", override: { min: 3 } };
    raw.ranks[2].rank = 7;
    const errors = errorsOf(raw);
    expect(errors.map((e) => [e.path, e.code])).toEqual(
      expect.arrayContaining([
        ["weapons.weapon.axe.reach", "FORMA_INVALIDA"],
        ["ranks.2.rank", "RANGOS_INVALIDOS"],
      ]),
    );
  });

  it("TC-128 nunca lanza: JSON mal formado o valores arbitrarios devuelven errores", () => {
    for (const raw of ["{no es json", null, 42, [], { schemaVersion: 1 }]) {
      const r = loadCatalog(raw, { file: FILE });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
    }
    const r = loadCatalog("{no es json", { file: FILE });
    expect(!r.ok && r.errors[0]?.code).toBe("JSON_INVALIDO");
  });
});

describe("HU-013 progresar por rango según la clase de unidad (datos)", () => {
  it("TC-126 una clase de unidad cuyos pesos suman 0.95 (MAGICAN original) se rechaza al validar el catálogo", () => {
    const raw = migratedRaw();
    raw.classes["class.mage"].growthWeights = {
      ATQ: 0.15,
      DEF: 0.0917,
      FUE: 0.0917,
      RES: 0.0917,
      INI: 0.0917,
      VIT: 0.0917,
      AM: 0.25,
      MOV: 0.0915,
    };
    const errors = errorsOf(raw);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      file: FILE,
      path: "classes.class.mage.growthWeights",
      code: "PESOS_NO_SUMAN_1",
    });
    expect(errors[0]?.message).toContain("deben sumar 1");
    evidence("TC-126", "errores.json", errors);
  });

  it("TC-126 una suma que difiere de 1 en menos de 1e-9 se acepta", () => {
    const raw = migratedRaw();
    raw.classes["class.archer"].growthWeights.MOV = 0.2 + 1e-10;
    expect(loadCatalog(raw).ok).toBe(true);
  });

  it("TC-125 el catálogo migrado define el rango capitán con 9 puntos y 7 clases cuyos pesos suman 1", () => {
    const r = loadCatalog(migratedRaw());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.catalog.ranks.map((x) => x.attrPoints)).toEqual([3, 5, 7, 9, 13, 17]);
    expect(r.catalog.ranks.map((x) => x.costMult)).toEqual([1, 1.2, 1.6, 1.8, 2, 2.5]);
    expect(r.catalog.ranks[3]).toEqual({ rank: 4, attrPoints: 9, costMult: 1.8 });
    expect(Object.keys(r.catalog.classes).sort()).toEqual([
      "class.archer",
      "class.assassin",
      "class.goliath",
      "class.healer",
      "class.lancer",
      "class.mage",
      "class.soldier",
    ]);
    for (const c of Object.values(r.catalog.classes)) {
      const sum = ATTRS.reduce((s, a) => s + c.growthWeights[a], 0);
      expect(Math.abs(sum - 1)).toBeLessThanOrEqual(1e-9);
    }
    expect(r.catalog.classes["class.archer"]?.growthWeights).toMatchObject({ ATQ: 0.2, MOV: 0.2 });
    expect(r.catalog.units["unit.archer"]?.classId).toBe("class.archer");
  });
});

describe("HU-019 definir terrenos en datos (validación)", () => {
  it("TC-137 un terreno nuevo 'pantano' de coste 2 se añade solo con datos", () => {
    const raw = migratedRaw();
    raw.terrains["terrain.swamp"] = {
      name: "Pantano",
      moveCost: 2,
      passable: true,
      tags: ["agua"],
    };
    const r = loadCatalog(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.catalog.terrains["terrain.swamp"]).toEqual({
      id: "terrain.swamp",
      name: "Pantano",
      moveCost: 2,
      passable: true,
      tags: ["agua"],
    });
    expect(r.catalog.terrains["terrain.rock"]?.moveCost).toBe(3);
  });

  it("TC-138 un terreno con coste -1 o sin campo transitable se rechaza con su ruta", () => {
    const raw = migratedRaw();
    raw.terrains["terrain.swamp"] = { name: "Pantano", moveCost: -1, passable: true };
    raw.terrains["terrain.water"] = { name: "Agua", moveCost: 1 };
    const errors = errorsOf(raw);
    expect(errors.map((e) => [e.path, e.code])).toEqual([
      ["terrains.terrain.swamp.moveCost", "ESQUEMA"],
      ["terrains.terrain.water.passable", "ESQUEMA"],
    ]);
    evidence("TC-138", "errores.json", errors);
  });

  it("TC-138 un terreno no transitable es válido en datos y queda marcado passable=false", () => {
    const raw = migratedRaw();
    raw.terrains["terrain.water"] = { name: "Agua", moveCost: 1, passable: false };
    const r = loadCatalog(raw);
    expect(r.ok && r.catalog.terrains["terrain.water"]?.passable).toBe(false);
  });
});

// F4 carril C (ESP-006 §4): lógica del editor de unidades, catálogo en línea, biblioteca de sprites
// procedural (DEC-039) y servidor falso con la API de unidades. Data set DS-006 (tests/data/f4/).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  catalogHash,
  costBreakdown,
  UnitBundleSchema,
  UnitDraftSchema,
  validateUnitBundle,
  WeaponDraftSchema,
  SpellDraftSchema,
  type Catalog,
  type UnitBundleInput,
} from "@perfectday/content";
import { strikeOutcome } from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import { ART_CLASSES, artById, artFor, iconsForClass, spritesForClass } from "../src/art/library";
import {
  bundleFromUnit,
  baseItems,
  editorCost,
  newBundle,
  newWeaponDraft,
  playerOwnedIds,
} from "../src/editor/draft";
import { expectedStrike, shapeGrid } from "../src/editor/preview";
import { sheetPreview } from "../src/editor/sheetPreview";
import { unitSheet } from "../src/game/unitSheet";
import { ApiError } from "../src/net/api";
import {
  clientFieldErrors,
  describeSchema,
  errorsByPath,
  type FieldSpec,
} from "../src/editor/schemaForm";
import { OnlineCatalogProvider, staticCatalogProvider } from "../src/game/catalogProvider";
import { bundledMaps } from "../src/game/maps";
import { loadContent } from "../src/game/setup";
import { FakeOnline } from "../src/net/fake/FakeOnline";
import { evidence, virtualClock } from "./support";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const dataset = (name: string) =>
  JSON.parse(readFileSync(join(PROJECT, "tests/data/f4", name), "utf8")) as UnitBundleInput;

const find = (spec: FieldSpec, path: string): FieldSpec | undefined => {
  if (spec.path === path) return spec;
  if (spec.kind === "object") {
    for (const f of spec.fields) {
      const r = find(f, path);
      if (r) return r;
    }
  }
  if (spec.kind === "union") {
    for (const v of spec.variants) {
      const r = find(v.spec, path);
      if (r) return r;
    }
  }
  return undefined;
};

describe("TC-320 formulario generado desde el esquema Zod del paquete de unidad", () => {
  it("deduce tipos, rangos, longitudes, enumerados y opcionales del esquema", () => {
    const unit = describeSchema(UnitDraftSchema, "unit");
    expect(unit.kind).toBe("object");
    expect(find(unit, "unit.baseAttrs.ATQ")).toMatchObject({
      kind: "number",
      int: true,
      min: 0,
      max: 10,
    });
    expect(find(unit, "unit.name")).toMatchObject({ kind: "string", minLength: 1, maxLength: 40 });
    expect(find(unit, "unit.description")).toMatchObject({ kind: "string", maxLength: 500 });
    expect(find(unit, "unit.baseCost")).toMatchObject({ kind: "number", min: 1, max: 1000 });
    expect(find(unit, "unit.actions")).toMatchObject({ kind: "array", minItems: 1, maxItems: 4 });
    expect(find(unit, "unit.counterAction")).toMatchObject({ optional: true, nullable: true });

    const weapon = describeSchema(WeaponDraftSchema, "weapons[0]");
    expect(find(weapon, "weapons[0].reach.kind")).toMatchObject({
      kind: "enum",
      options: ["cross", "manhattan", "square"],
    });
    expect(find(weapon, "weapons[0].hit.base")).toMatchObject({ kind: "number", int: false });
    expect(find(weapon, "weapons[0].area")).toMatchObject({ kind: "object", optional: true });
    expect(find(weapon, "weapons[0].hit.attack")).toMatchObject({ kind: "enum" });

    const spell = describeSchema(SpellDraftSchema, "spells[0]");
    const effect = find(spell, "spells[0].effect");
    expect(effect?.kind).toBe("union");
    if (effect?.kind === "union") {
      expect(effect.discriminator).toBe("kind");
      expect(effect.variants.map((v) => v.value)).toContain("damage");
    }
    evidence("TC-320", "formulario-unidad.json", unit);
  });

  it("traduce los errores del esquema a mensajes en español por campo", () => {
    const errors = clientFieldErrors(dataset("unit-bundle-invalido.json"));
    const by = errorsByPath(errors);
    expect(by.get("unit.baseAttrs.ATQ")?.[0]?.message).toBe("Como máximo 10.");
    expect(by.get("weapons[0].strength")?.[0]?.message).toBe("Como máximo 10.");
    const empty = clientFieldErrors({
      ...dataset("unit-bundle-valido.json"),
      unit: { ...dataset("unit-bundle-valido.json").unit, name: "" },
    });
    expect(errorsByPath(empty).get("unit.name")?.[0]?.message).toBe("Al menos 1 carácter.");
    expect(clientFieldErrors(dataset("unit-bundle-valido.json"))).toEqual([]);
    evidence("TC-320", "errores-por-campo.json", errors);
  });
});

describe("TC-321 catálogo en línea con recarga por hash", () => {
  it("los modos locales usan el catálogo embebido; en línea se descarga y se recarga si cambia el hash", async () => {
    const embedded = loadContent().catalog;
    const local = staticCatalogProvider(embedded);
    expect(local.current().catalog).toBe(embedded);

    const s = new FakeOnline({ catalog: embedded, maps: [...bundledMaps().values()] });
    let calls = 0;
    const api = {
      catalog: () => {
        calls += 1;
        return s.api.catalog();
      },
    };
    const p = new OnlineCatalogProvider(api, embedded);
    const first = await p.ensure();
    expect(calls).toBe(1);
    expect(first.hash).toBe(catalogHash(first.catalog));
    await p.ensure(first.hash); // mismo hash: no vuelve a pedirlo
    expect(calls).toBe(1);

    await s.api.fakeLogin("Ana");
    const pub = await s.api.publishUnit(dataset("unit-bundle-valido.json"));
    let notified = 0;
    p.subscribe(() => (notified += 1));
    const after = await p.ensure(pub.catalogHash);
    expect(calls).toBe(2);
    expect(notified).toBe(1);
    expect(after.catalog.units[pub.unitId]?.authorAlias).toBe("Ana");
    evidence("TC-321", "recarga-por-hash.json", {
      inicial: first.hash,
      trasPublicar: after.hash,
      peticiones: calls,
      avisos: notified,
    });
  });

  it("un catálogo cuyo hash no coincide se rechaza y se conserva el anterior", async () => {
    const embedded = loadContent().catalog;
    const bad = { hash: `sha256:${"0".repeat(64)}`, catalog: embedded };
    const p = new OnlineCatalogProvider({ catalog: () => Promise.resolve(bad) }, embedded);
    await expect(p.ensure()).rejects.toThrow(/hash/);
    expect(p.current().catalog).toBe(embedded);
  });
});

describe("TC-322 borradores: crear, duplicar y armas propias", () => {
  const catalog = loadContent().catalog;

  it("una unidad nueva y un duplicado de una original son paquetes válidos con armas del catálogo base", () => {
    const fresh = newBundle(catalog, "class.archer");
    expect(UnitBundleSchema.safeParse(fresh).success).toBe(true);
    expect(fresh.unit.spriteId).toBe("sprite.archer.1");
    const dup = bundleFromUnit(catalog, "unit.archer");
    expect(dup.unit.name).toBe("Arquero (copia)");
    expect(dup.unit.actions).toEqual(["weapon.bow", "weapon.knife"]);
    expect(dup.weapons ?? []).toEqual([]);
    expect(UnitBundleSchema.safeParse(dup).success).toBe(true);
  });

  it("las armas de unidades de otros jugadores no se ofrecen; las de la unidad propia vuelven a ser borradores", async () => {
    const s = new FakeOnline({ catalog, maps: [...bundledMaps().values()] });
    await s.api.fakeLogin("Ana");
    const pub = await s.api.publishUnit(dataset("unit-bundle-valido.json"));
    const cat = (await s.api.catalog()).catalog;
    const owned = playerOwnedIds(cat);
    const ballesta = cat.units[pub.unitId]?.actions[0] ?? "";
    expect(owned.has(ballesta)).toBe(true);
    expect(owned.has("weapon.knife")).toBe(false);
    expect(baseItems(cat).weapons.map((w) => w.id)).not.toContain(ballesta);
    expect(baseItems(cat).weapons.map((w) => w.id)).toContain("weapon.bow");

    const again = bundleFromUnit(cat, pub.unitId, { keepName: true });
    expect(again.unit.name).toBe("Ballestero");
    expect(again.weapons?.[0]?.id).toBe("draft.ballesta");
    expect(again.unit.actions).toEqual(["draft.ballesta", "weapon.knife"]);
    expect(UnitBundleSchema.safeParse(again).success).toBe(true);
    evidence("TC-322", "nueva-version-desde-propia.json", again);
  });

  it("un arma nueva recibe un id local único y el coste mínimo usa costBreakdown compartido", () => {
    const b = newBundle(catalog, "class.archer");
    const w1 = newWeaponDraft(b, "Arco largo");
    expect(w1.id).toBe("draft.arco_largo");
    const b2 = { ...b, weapons: [w1] };
    expect(newWeaponDraft(b2, "Arco largo").id).toBe("draft.arco_largo_2");
    const cost = editorCost(catalog, { ...b2, unit: { ...b2.unit, actions: [w1.id] } });
    expect(cost.ok).toBe(true);
    if (cost.ok) {
      expect(cost.breakdown.actions.map((a) => a.id)).toEqual([w1.id]);
      expect(cost.minCost).toBe(cost.breakdown.total);
    }
    expect(editorCost(catalog, dataset("unit-bundle-invalido.json")).ok).toBe(false);
    void costBreakdown;
  });

  it("con el coste declarado por debajo del mínimo el editor sigue mostrando el mínimo (integración F4)", () => {
    const b = newBundle(catalog, "class.archer");
    const w1 = newWeaponDraft(b, "Arco largo");
    const corto = { ...b, weapons: [w1], unit: { ...b.unit, actions: [w1.id], baseCost: 1 } };
    const r = validateUnitBundle(corto, catalog);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => e.code)).toContain("COSTE_INSUFICIENTE");
    const cost = editorCost(catalog, corto);
    expect(cost.ok).toBe(true);
    if (cost.ok) expect(cost.minCost).toBeGreaterThan(1);
    evidence("TC-322", "coste-minimo-con-coste-insuficiente.json", {
      errores: r.ok ? [] : r.errors,
      cost,
    });
  });
});

describe("TC-323 previsualización de alcance y área en rejilla 9×9", () => {
  it("dibuja el alcance centrado en la unidad y el área centrada en el objetivo", () => {
    const g = shapeGrid({ kind: "manhattan", min: 2, max: 4 });
    expect(g.cells).toHaveLength(81);
    // manhattan 2..4 con radio 4: 4·(2+3+4) = 36 casillas; todas caben en 9×9.
    expect(g.reachCount).toBe(36);
    expect(g.clipped).toBe(false);
    const withArea = shapeGrid(
      { kind: "cross", min: 1, max: 2 },
      { kind: "square", min: 0, max: 1 },
      [4, 2],
    );
    expect(withArea.areaCount).toBe(9);
    expect(withArea.cells.find((c) => c.x === 4 && c.y === 2)?.target).toBe(true);
    const big = shapeGrid({ kind: "square", min: 1, max: 6 });
    expect(big.clipped).toBe(true);
    evidence("TC-323", "rejilla-manhattan-2-4.txt", g.ascii);
  });

  it("un objetivo fuera del alcance no tiene área", () => {
    const g = shapeGrid(
      { kind: "cross", min: 1, max: 1 },
      { kind: "square", min: 0, max: 1 },
      [0, 0],
    );
    expect(g.areaCount).toBe(0);
    expect(g.targetInReach).toBe(false);
  });
});

describe("TC-324 calculadora de daño esperado", () => {
  const catalog = loadContent().catalog;
  const bow = catalog.weapons["weapon.bow"];
  const archer = catalog.units["unit.archer"];
  const goliath = catalog.units["unit.goliath"];

  it("es la media de strikeOutcome de rules-core sobre las tiradas y crece con la fuerza", () => {
    if (!bow || !archer || !goliath) throw new Error("catálogo sin arquero/goliat/arco");
    const scale = catalog.rules.damageScale;
    const r = expectedStrike(bow, archer.baseAttrs, goliath.baseAttrs, scale, 0, 20);
    let sum = 0;
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 20; j++)
        sum += strikeOutcome(
          bow.hit,
          bow.damage,
          bow.strength,
          archer.baseAttrs,
          goliath.baseAttrs,
          (i + 0.5) / 20,
          (j + 0.5) / 20,
          scale,
        ).damage;
    expect(r.expected).toBeCloseTo(sum / 400, 6);
    expect(r.targetPv).toBe(goliath.baseAttrs.VIT * scale);
    expect(r.min).toBeLessThanOrEqual(r.expected);
    expect(r.max).toBeGreaterThanOrEqual(r.expected);
    const stronger = expectedStrike(
      { ...bow, strength: bow.strength + 3 },
      archer.baseAttrs,
      goliath.baseAttrs,
      scale,
    );
    expect(stronger.expected).toBeGreaterThan(r.expected);
    evidence("TC-324", "calculadora-arco-vs-goliat.json", r);
  });

  it("sin daño posible devuelve 0 golpes para matar como «nunca» (null)", () => {
    if (!bow || !archer || !goliath) throw new Error("catálogo incompleto");
    const r = expectedStrike(
      { ...bow, strength: 0, damage: { ...bow.damage, min: 0, sourceCoef: 0 } },
      archer.baseAttrs,
      { ...goliath.baseAttrs, RES: 10 },
      catalog.rules.damageScale,
    );
    expect(r.expected).toBe(0);
    expect(r.hitsToKill).toBeNull();
  });
});

describe("TC-325 biblioteca de sprites procedural (DEC-039)", () => {
  it("tres sprites y tres iconos por clase con ids sprite.<clase>.<n> e icon.<clase>.<n>", () => {
    const catalog = loadContent().catalog;
    for (const classId of Object.keys(catalog.classes)) {
      const key = classId.replace(/^class\./, "");
      expect(ART_CLASSES).toContain(key);
      const sprites = spritesForClass(classId);
      expect(sprites.map((s) => s.id)).toEqual([1, 2, 3].map((n) => `sprite.${key}.${n}`));
      expect(iconsForClass(classId).map((s) => s.id)).toEqual(
        [1, 2, 3].map((n) => `icon.${key}.${n}`),
      );
      for (const s of sprites) expect(s.ops.length).toBeGreaterThan(2);
    }
    // Variantes distintas entre sí (no la misma figura repetida).
    const archers = spritesForClass("class.archer").map((s) => JSON.stringify(s.ops));
    expect(new Set(archers).size).toBe(3);
    evidence(
      "TC-325",
      "biblioteca.json",
      ART_CLASSES.map((k) => spritesForClass(`class.${k}`).map((s) => s.id)),
    );
  });

  it("un id desconocido no rompe: el tablero vuelve a la ficha por defecto", () => {
    expect(artById("sprite.dragon.9")).toBeUndefined();
    const catalog = loadContent().catalog;
    const u = catalog.units["unit.archer"];
    if (!u) throw new Error("sin arquero");
    expect(artFor(u)).toBeUndefined(); // las originales no traen spriteId
    expect(artFor({ ...u, spriteId: "sprite.archer.2" })?.id).toBe("sprite.archer.2");
    expect(artFor({ ...u, spriteId: "sprite.dragon.9" })).toBeUndefined();
  });
});

describe("TC-326 servidor falso: catálogo con autoría e instantánea de catálogo en la preparación", () => {
  const catalog: Catalog = loadContent().catalog;

  it("el catálogo falso trae una unidad de Carla con autor y versión, y las originales con autor «PerfectDay» (ESP-006 §3.2)", async () => {
    const s = new FakeOnline({ catalog, maps: [...bundledMaps().values()] });
    const { catalog: cat } = await s.api.catalog();
    const carla = Object.values(cat.units).filter((u) => u.authorAlias === "Carla");
    expect(carla).toHaveLength(1);
    expect(carla[0]?.version).toBeGreaterThanOrEqual(1);
    expect(cat.units["unit.archer"]?.authorAlias).toBe("PerfectDay");
  });

  it("la preparación fija el catalogHash y el rival usa la unidad publicada por el jugador", async () => {
    const clock = virtualClock();
    const s = new FakeOnline({
      catalog,
      maps: [...bundledMaps().values()],
      scheduler: clock.scheduler,
      now: clock.now,
      rivalDelayMs: 10,
    });
    await s.api.fakeLogin("Ana");
    const pub = await s.api.publishUnit(dataset("unit-bundle-valido.json"));
    const prep = await s.openMatch({
      kind: "create",
      config: { visibility: "privada", vsAi: false, budget: 100 },
    });
    clock.advance(50);
    expect(prep.getState()?.catalogHash).toBe(pub.catalogHash);
    expect(prep.getState()?.phase).toBe("INVITADO");
    prep.send("accept", {});
    clock.advance(50);
    expect(prep.getState()?.phase).toBe("EJERCITOS");
    expect(prep.getState()?.rival?.armyReady).toBe(true);
    expect(s.rivalArmyOf(prep)?.units.map((u) => u.unitId)).toContain(pub.unitId);
    evidence("TC-326", "preparacion-instantanea.json", {
      catalogHash: prep.getState()?.catalogHash,
      ejercitoRival: s.rivalArmyOf(prep),
    });
    prep.leave();
  });
});

describe("TC-327 ficha del editor: la misma ficha de la partida con el borrador", () => {
  it("crea un estado de una unidad con sus atributos base, armas nuevas y apoyo", () => {
    const { catalog, map } = loadContent();
    const prev = sheetPreview(catalog, map, dataset("unit-bundle-valido.json"));
    expect(prev).not.toBeNull();
    if (!prev) return;
    const sheet = unitSheet(prev.state, prev.catalog, prev.unitId);
    expect(sheet.kind).toBe("viva");
    if (sheet.kind === "viva") {
      expect(sheet.name).toBe("Ballestero");
      expect(sheet.attrs.find((a) => a.attr === "ATQ")?.base).toBe(3);
      expect(sheet.actions[0]).toContain("Ballesta");
      expect(sheet.maxPv).toBe(2 * catalog.rules.damageScale);
      evidence("TC-327", "ficha-ballestero.json", sheet);
    }
    expect(sheetPreview(catalog, map, dataset("unit-bundle-invalido.json"))).toBeNull();
  });
});

describe("TC-328 servidor falso: errores que solo detecta el servidor, por campo", () => {
  const catalog = loadContent().catalog;
  const bad = (): UnitBundleInput => {
    const b = dataset("unit-bundle-valido.json");
    return { ...b, unit: { ...b.unit, name: "Arquero idiota" } };
  };

  it("validate devuelve el error en unit.name y publicar responde 422 con el mismo campo", async () => {
    const s = new FakeOnline({ catalog, maps: [...bundledMaps().values()] });
    await s.api.fakeLogin("Ana");
    expect(clientFieldErrors(bad())).toEqual([]); // el esquema lo admite
    const v = await s.api.validateUnit(bad());
    expect(v.ok).toBe(false);
    expect(v.errors).toEqual([
      expect.objectContaining({ path: "unit.name", code: "TEXTO_NO_PERMITIDO" }),
    ]);
    const err = (await s.api.publishUnit(bad()).catch((e: unknown) => e)) as ApiError;
    expect(err.status).toBe(422);
    expect(err.fieldErrors.map((e) => e.path)).toEqual(["unit.name"]);
    evidence("TC-328", "errores-servidor.json", { validate: v, publish: err.fieldErrors });
  });

  it("con validacion=esquema el validador no ve el error y solo la publicación lo rechaza", async () => {
    const s = new FakeOnline({
      catalog,
      maps: [...bundledMaps().values()],
      serverChecksOnValidate: false,
    });
    await s.api.fakeLogin("Ana");
    expect((await s.api.validateUnit(bad())).ok).toBe(true);
    await expect(s.api.publishUnit(bad())).rejects.toMatchObject({ code: "UNIDAD_INVALIDA" });
    expect(await s.api.myUnits()).toEqual([]);
  });
});

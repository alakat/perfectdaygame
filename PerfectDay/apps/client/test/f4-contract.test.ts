// Contrato de F4 (ESP-006 §3.2-3.3): API de unidades en HttpAccountApi y en el servidor falso.
// Data set DS-006: tests/data/f4/unit-bundle-{valido,invalido}.json.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogHash, type UnitBundleInput } from "@perfectday/content";
import { CatalogResponseSchema, PrepStateSchema } from "@perfectday/protocol";
import { describe, expect, it } from "vitest";
import { bundledMaps } from "../src/game/maps";
import { loadContent } from "../src/game/setup";
import { ApiError, HttpAccountApi } from "../src/net/api";
import { FakeOnline } from "../src/net/fake/FakeOnline";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const dataset = (name: string) =>
  JSON.parse(readFileSync(join(PROJECT, "tests/data/f4", name), "utf8")) as UnitBundleInput;

describe("ESP-006 §3.3 servidor falso: API de unidades en memoria", () => {
  it("publica una unidad válida en el catálogo vigente y rechaza la inválida por campo", async () => {
    const s = new FakeOnline({ catalog: loadContent().catalog, maps: [...bundledMaps().values()] });
    const before = await s.api.catalog();
    expect(CatalogResponseSchema.safeParse(before).success).toBe(true);
    await s.api.fakeLogin("Bruno");

    const pub = await s.api.publishUnit(dataset("unit-bundle-valido.json"));
    expect(pub.version).toBe(1);
    expect(pub.unitId).toMatch(/^unit\.p[a-z0-9_]+$/);
    const after = await s.api.catalog();
    expect(after.hash).not.toBe(before.hash);
    expect(after.hash).toBe(catalogHash(after.catalog));
    const unit = after.catalog.units[pub.unitId];
    expect(unit?.authorAlias).toBe("Bruno");
    expect(unit?.actions[0]).toMatch(/^weapon\.p/);
    expect(after.catalog.weapons[unit?.actions[0] ?? ""]).toBeDefined();

    const v2 = await s.api.publishUnitVersion(pub.unitId, dataset("unit-bundle-valido.json"));
    expect(v2).toMatchObject({ unitId: pub.unitId, version: 2 });
    expect((await s.api.unitVersions(pub.unitId)).map((v) => v.version)).toEqual([1, 2]);
    expect(await s.api.myUnits()).toHaveLength(1);

    const err = await s.api.publishUnit(dataset("unit-bundle-invalido.json")).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe("UNIDAD_INVALIDA");
    expect((err as ApiError).fieldErrors.map((e) => e.path)).toEqual(
      expect.arrayContaining(["unit.baseAttrs.ATQ", "weapons[0].strength"]),
    );
  });
});

describe("ESP-006 §3.2 HttpAccountApi: rutas de unidades", () => {
  it("un 422 de POST /units llega como ApiError con errores por campo", async () => {
    const calls: string[] = [];
    const api = new HttpAccountApi("/api", (url, init) => {
      calls.push(`${init?.method ?? "GET"} ${url}`);
      return Promise.resolve(
        new Response(
          JSON.stringify({
            code: "UNIDAD_INVALIDA",
            message: "la unidad no es válida",
            errors: [{ path: "unit.baseAttrs.ATQ", code: "ESQUEMA", message: "máximo 10" }],
          }),
          { status: 422 },
        ),
      );
    });
    const err = (await api
      .publishUnit(dataset("unit-bundle-invalido.json"))
      .catch((e: unknown) => e)) as ApiError;
    expect(calls).toEqual(["POST /api/units"]);
    expect(err.status).toBe(422);
    expect(err.fieldErrors[0]?.path).toBe("unit.baseAttrs.ATQ");
  });

  it("catalogHash en el estado de preparación es opcional", () => {
    const shape = PrepStateSchema.shape.catalogHash;
    expect(shape.safeParse(undefined).success).toBe(true);
    expect(shape.safeParse("sha256:abc").success).toBe(true);
  });
});

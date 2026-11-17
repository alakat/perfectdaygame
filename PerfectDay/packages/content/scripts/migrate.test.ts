import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadCatalog } from "../src/catalog";
import { stableHash } from "../src/hash";
import { CATALOG_JSON, MAPS_DIR, ORIGINAL_DATA, PKG, evidence } from "../test/support";
import { run } from "./migrate-properties";
import { migrateOriginal } from "./migrate/migrate";
import { parseProperties } from "./migrate/properties";

const tmpDirs: string[] = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), "pd-migrate-"));
  tmpDirs.push(d);
  return d;
};
afterAll(() => {
  for (const d of tmpDirs) rmSync(d, { recursive: true, force: true });
});

describe("lector de .properties", () => {
  it("entiende separadores, comentarios, escapes unicode y continuaciones", () => {
    const p = parseProperties(
      "# comentario\n! otro\na = 1\nb=2\nc: tres\nd cuatro\nname = Proyectil M\\u00E1gico\nlargo = uno \\\n  dos\n",
      "x.properties",
    );
    expect(Object.fromEntries(p)).toEqual({
      a: "1",
      b: "2",
      c: "tres",
      d: "cuatro",
      name: "Proyectil Mágico",
      largo: "uno dos",
    });
  });

  it("rechaza claves duplicadas nombrando el fichero", () => {
    expect(() => parseProperties("a=1\na=2\n", "dup.properties")).toThrow(/dup\.properties/);
  });
});

describe("HU-015 migrar el contenido original", () => {
  it("TC-129 la migración produce un catálogo válido, completo, reproducible y con informe de diferencias", () => {
    const a = migrateOriginal(ORIGINAL_DATA);
    const b = migrateOriginal(ORIGINAL_DATA);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));

    const loaded = loadCatalog(a.catalog, { file: "data/catalog.json" });
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    const c = loaded.catalog;
    const counts = {
      unidades: Object.keys(c.units).length,
      armas: Object.keys(c.weapons).length,
      hechizos: Object.keys(c.spells).length,
      apoyos: Object.keys(c.supports).length,
      estados: Object.keys(c.states).length,
      alcances: Object.keys(a.catalog.presets.shapes ?? {}).length,
      terrenos: Object.keys(c.terrains).length,
      misiones: Object.keys(loaded.missions).length,
    };
    // F4 (ESP-006 T4.4): + spell.paralyze, hechizo de estado de ejemplo.
    expect(Object.values(counts)).toEqual([8, 8, 3, 3, 2, 3, 3, 3]);

    // Curandero y Cañón corregidos y marcados (ANA-006 §9).
    const healer = a.catalog.units["unit.healer"];
    expect(healer?.classId).toBe("class.healer");
    expect(healer?.migration?.corrected?.join(" ")).toMatch(/indexa/);
    expect(c.units["unit.healer"]?.actions).toEqual(["weapon.knife", "spell.heal"]);
    const cannon = a.catalog.weapons["weapon.cannon"];
    expect(cannon?.migration?.corrected?.join(" ")).toMatch(/cargable/);
    expect(c.weapons["weapon.cannon"]).toMatchObject({
      preparationUt: 18,
      strength: 5,
      area: { kind: "manhattan", min: 2, max: 3 },
      hit: { distanceFalloff: 1 },
      damage: { source: "AM", defense: "AM", distanceFalloff: 1 },
    });

    // DEC-007: valores de la ruta data-driven y bugs corregidos.
    expect(c.weapons["weapon.axe"]).toMatchObject({
      strength: 4,
      preparationUt: 8,
      damage: { sourceCoef: 2, critMult: 4, weakMult: 0.1 },
    });
    expect(c.weapons["weapon.spear"]?.reach).toEqual({ kind: "cross", min: 1, max: 2 });
    expect(c.weapons["weapon.bow"]?.reach.exclude).toHaveLength(4);
    expect(c.states["state.paralyzed"]).toMatchObject({
      modifiers: [{ attr: "MOV", add: -3 }],
      durationUt: 20,
    });
    expect(c.states["state.poisoned"]?.tick).toEqual({
      everyUt: 10,
      effect: { kind: "percentVitDamage", target: "self", percent: 10 },
    });
    expect(c.spells["spell.heal"]).toMatchObject({
      pmCost: 100,
      failChance: 0.1,
      effect: { kind: "heal", attr: "AM" },
    });
    expect(c.units["unit.soldier"]).toMatchObject({
      baseAttrs: { ATQ: 2, DEF: 2, FUE: 1, RES: 1, INI: 1, VIT: 2, AM: 1, MOV: 3 },
      actions: ["weapon.blade", "weapon.blade"],
      counterAction: "weapon.blade",
      supportId: "support.blader",
      baseCost: 10,
    });
    expect(c.units["unit.druid"]?.classId).toBe("class.healer");
    expect(c.units["unit.assassin"]?.classId).toBe("class.assassin");
    // DEC-018 y reglas.
    expect(c.rules).toMatchObject({
      costs: { move: 10, combat: 12, wait: 5, cast: 8, chargeFail: 22 },
      charge: { p0: 0.45, decay: 0.45, maxTries: 3 },
      damageScale: 100,
    });
    // DEC-038: point-buy y límites de balance en datos; el mago lanza el proyectil mágico (T4.4).
    expect(c.rules.pointBuy?.attrWeights.VIT).toBeGreaterThan(0);
    expect(c.rules.balance?.nameMax).toBe(40);
    expect(c.units["unit.mage"]?.actions).toEqual(["spell.magic_missile", "weapon.knife"]);
    expect(c.units["unit.mage"]?.authorAlias).toBe("PerfectDay");
    expect(c.spells["spell.paralyze"]).toMatchObject({
      castUt: 10,
      effect: { kind: "applyState" },
    });

    // El catálogo y los mapas versionados están al día con la migración.
    expect(JSON.parse(readFileSync(CATALOG_JSON, "utf8"))).toEqual(
      JSON.parse(JSON.stringify(a.catalog)),
    );
    for (const m of a.maps) {
      expect(JSON.parse(readFileSync(join(MAPS_DIR, m.fileName), "utf8"))).toEqual(m.tmj);
    }

    expect(a.report).toContain("# Informe de migración");
    expect(a.report).toContain("Valores legacy descartados");
    expect(a.report).toContain("unit.healer");
    evidence("TC-129", "informe-migracion.md", a.report);
    evidence("TC-129", "resultado.json", {
      recuentos: counts,
      hash: loaded.hash,
      hashSegundaEjecucion: stableHash(b.catalog) === stableHash(a.catalog),
    });
  });

  it("TC-129 la CLI escribe catálogo, mapas e informe y dos ejecuciones dan ficheros idénticos", () => {
    const out1 = tmp();
    const out2 = tmp();
    const logs: string[] = [];
    expect(
      run(
        { src: ORIGINAL_DATA, out: out1, report: join(out1, "informe.md") },
        (s) => logs.push(s),
        (s) => logs.push(s),
      ),
    ).toBe(0);
    expect(
      run(
        { src: ORIGINAL_DATA, out: out2 },
        () => undefined,
        () => undefined,
      ),
    ).toBe(0);
    expect(readFileSync(join(out1, "catalog.json"), "utf8")).toBe(
      readFileSync(join(out2, "catalog.json"), "utf8"),
    );
    expect(readFileSync(join(out1, "catalog.json"), "utf8")).toBe(
      readFileSync(CATALOG_JSON, "utf8"),
    );
    expect(existsSync(join(out1, "maps/original-10x10.tmj"))).toBe(true);
    expect(existsSync(join(out1, "informe.md"))).toBe(true);
    expect(logs.join("\n")).toMatch(/sha256:[0-9a-f]{64}/);
  });

  it("TC-130 un .properties de arma truncado aborta la migración con exit ≠ 0, nombra el fichero y no escribe catálogo", () => {
    const src = tmp();
    cpSync(ORIGINAL_DATA, src, { recursive: true });
    const axe = join(src, "minis/weapons/Axe.properties");
    const text = readFileSync(axe, "latin1");
    writeFileSync(axe, text.slice(0, text.indexOf("strength")));
    const out = tmp();

    const res = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        join(PKG, "scripts/migrate-properties.ts"),
        "--src",
        src,
        "--out",
        out,
        "--report",
        join(out, "informe.md"),
      ],
      { cwd: PKG, encoding: "utf8" },
    );
    expect(res.status).not.toBe(0);
    expect(res.stderr).toContain("minis/weapons/Axe.properties");
    expect(res.stderr).toContain('"strength"');
    expect(existsSync(join(out, "catalog.json"))).toBe(false);
    expect(existsSync(join(out, "maps"))).toBe(false);
    expect(existsSync(join(out, "informe.md"))).toBe(false);
    evidence(
      "TC-130",
      "salida.log",
      `exit=${String(res.status)}\n--- stderr ---\n${res.stderr}\n--- stdout ---\n${res.stdout}`,
    );
  });

  it("TC-130 un fichero de origen ausente, un mapa con símbolo desconocido o una referencia rota también abortan sin escribir", () => {
    const cases: [string, (src: string) => void, RegExp][] = [
      [
        "unidad ausente",
        (s) => rmSync(join(s, "minis/minis/lancer.properties")),
        /minis\.properties.*lancer/,
      ],
      [
        "símbolo de mapa",
        (s) => {
          const f = join(s, "quest/defensa/battlefield_defensa.properties");
          writeFileSync(
            f,
            readFileSync(f, "latin1").replace(
              "battlefield.row.0=----------",
              "battlefield.row.0=-----?----",
            ),
          );
        },
        /battlefield_defensa\.properties.*símbolo/,
      ],
      [
        "arma inexistente",
        (s) => {
          const f = join(s, "minis/minis/archer.properties");
          writeFileSync(f, readFileSync(f, "latin1").replace("SimpleBow", "LaserBow"));
        },
        /archer\.properties.*LaserBow/,
      ],
    ];
    for (const [, mutate, expected] of cases) {
      const src = tmp();
      cpSync(ORIGINAL_DATA, src, { recursive: true });
      mutate(src);
      const out = tmp();
      const errors: string[] = [];
      expect(
        run(
          { src, out },
          () => undefined,
          (s) => errors.push(s),
        ),
      ).toBe(1);
      expect(errors.join("\n")).toMatch(expected);
      expect(existsSync(join(out, "catalog.json"))).toBe(false);
    }
  });
});

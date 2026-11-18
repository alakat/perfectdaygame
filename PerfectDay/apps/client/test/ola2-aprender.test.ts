// Ola 2, carril F: enciclopedia autogenerada (DEC-051) y tutorial jugable (DEC-052). Lógica pura del cliente.
import { describe, expect, it } from "vitest";
import type { Catalog, Unit } from "@perfectday/content";
import {
  buildEncyclopedia,
  ENC_SECTIONS,
  entriesOf,
  entryKey,
  findEntry,
  isCommunityUnit,
  normalizeText,
  searchEntries,
  sectionCounts,
  usersOfAction,
} from "../src/game/encyclopedia";
import { learnScreenFromSearch } from "../src/game/learn";
import { loadContent } from "../src/game/setup";
import { evidence } from "./support";

const { catalog } = loadContent();

describe("DEC-051 enciclopedia autogenerada: índice y búsqueda", () => {
  it("TC-400 el índice cubre todo el catálogo, enlaza en los dos sentidos y busca sin acentos", () => {
    const enc = buildEncyclopedia(catalog);
    const counts = sectionCounts(enc.entries);
    // Cobertura: una entrada por cada definición del catálogo, sin nada escrito a mano.
    expect(counts).toEqual({
      unidades: Object.keys(catalog.units).length,
      armas: Object.keys(catalog.weapons).length,
      hechizos: Object.keys(catalog.spells).length,
      apoyos: Object.keys(catalog.supports).length,
      estados: Object.keys(catalog.states).length,
      terrenos: Object.keys(catalog.terrains).length,
    });
    expect(new Set(enc.entries.map(entryKey)).size).toBe(enc.entries.length);
    for (const s of ENC_SECTIONS) {
      const names = entriesOf(enc.entries, s).map((e) => e.name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "es")));
    }

    // Enlaces cruzados: todo enlace apunta a una entrada existente.
    for (const e of enc.entries)
      for (const g of e.groups)
        for (const l of g.links) expect(findEntry(enc, l.section, l.id)?.name).toBe(l.name);

    // De la unidad a sus armas y del arma a las unidades que la usan (acción o contraataque).
    const archer = findEntry(enc, "unidades", "unit.archer");
    expect(archer?.groups.find((g) => g.label === "Acciones")?.links.map((l) => l.id)).toEqual([
      "weapon.bow",
      "weapon.knife",
    ]);
    const knife = findEntry(enc, "armas", "weapon.knife");
    const users = knife?.groups.find((g) => g.label === "La usan")?.links.map((l) => l.id) ?? [];
    for (const u of Object.values(catalog.units)) {
      const uses = u.actions.includes("weapon.knife") || u.counterAction === "weapon.knife";
      expect(users.includes(u.id)).toBe(uses);
    }
    expect(usersOfAction(catalog, "weapon.knife").map((l) => l.id)).toEqual(users);
    // Acción repetida (Soldado: dos espadas) enlazada una sola vez.
    const soldier = findEntry(enc, "unidades", "unit.soldier");
    expect(soldier?.groups.find((g) => g.label === "Acciones")?.links).toHaveLength(1);
    // Estado -> quién lo aplica; arma -> estado.
    const poisoned = findEntry(enc, "estados", "state.poisoned");
    expect(poisoned?.groups[0]?.links.map((l) => l.id)).toContain("weapon.poisoned_knife");
    // Armas y hechizos llevan su forma de alcance para la rejilla; los apoyos, su influencia.
    for (const e of enc.entries)
      expect(e.shape !== undefined).toBe(["armas", "hechizos", "apoyos"].includes(e.section));
    expect(archer?.unit).toMatchObject({ community: false, author: "PerfectDay", version: 1 });
    expect(archer?.attrs).toEqual(catalog.units["unit.archer"]?.baseAttrs);

    // Búsqueda por nombre: sin mayúsculas ni acentos; vacía = todo; sin resultados = lista vacía.
    expect(normalizeText("  Cañón ")).toBe("canon");
    expect(searchEntries(enc, "canon").map((e) => e.id)).toEqual(["weapon.cannon"]);
    expect(searchEntries(enc, "DAGA").map((e) => e.section)).toEqual(["armas", "armas", "armas"]);
    expect(searchEntries(enc, "   ")).toHaveLength(enc.entries.length);
    expect(searchEntries(enc, "zzz-no-existe")).toEqual([]);
    expect(sectionCounts(searchEntries(enc, "zzz-no-existe")).unidades).toBe(0);

    evidence("TC-400", "indice.json", {
      catalogo: enc.catalogVersion,
      entradas: counts,
      arquero: archer,
      daga: knife,
    });
  });

  it("TC-400 un catálogo con una unidad de la comunidad genera su entrada con autor y versión, sin tocar código", () => {
    const base = catalog.units["unit.lancer"];
    if (!base) throw new Error("falta el lancero");
    const nueva: Unit = {
      ...base,
      id: "unit.u-123",
      name: "Guardia de Carla",
      version: 3,
      authorId: "user-1",
      authorAlias: "Carla",
    };
    const vigente: Catalog = { ...catalog, units: { ...catalog.units, [nueva.id]: nueva } };
    const enc = buildEncyclopedia(vigente);
    const e = findEntry(enc, "unidades", nueva.id);
    expect(e?.unit).toMatchObject({ community: true, author: "Carla", version: 3 });
    expect(e?.facts).toContainEqual(["Autor", "Carla (comunidad)"]);
    expect(isCommunityUnit(base)).toBe(false);
    expect(isCommunityUnit({ authorAlias: "Carla" })).toBe(true);
    // El arma que usa la enlaza de vuelta.
    const spear = findEntry(enc, "armas", "weapon.spear");
    expect(spear?.groups.find((g) => g.label === "La usan")?.links.map((l) => l.id)).toContain(
      nueva.id,
    );
    expect(searchEntries(enc, "carla").map((x) => x.id)).toEqual([nueva.id]);
    evidence("TC-400", "unidad-comunidad.json", e);
  });

  it("TC-400 la URL ?modo=enciclopedia abre la enciclopedia y no una partida", () => {
    expect(learnScreenFromSearch("?modo=enciclopedia")).toEqual({ kind: "enciclopedia" });
    expect(learnScreenFromSearch("?modo=practica")).toBeNull();
    expect(learnScreenFromSearch("")).toBeNull();
  });
});

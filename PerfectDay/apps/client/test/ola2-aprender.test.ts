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
import type { StorageLike } from "../src/game/dailyChallenge";
import { bundledMaps } from "../src/game/maps";
import { connectionOptions, loadContent, parseOptions, withChallengeSeed } from "../src/game/setup";
import {
  lessonByNumber,
  LESSONS,
  loadCompleted,
  parseLesson,
  saveCompleted,
  TUTORIAL_STORAGE_KEY,
  tutorialProgress,
} from "../src/game/tutorial";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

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
    expect(learnScreenFromSearch("?modo=enciclopedia&leccion=1")).toEqual({ kind: "enciclopedia" });
    expect(learnScreenFromSearch("?modo=practica")).toBeNull();
    expect(learnScreenFromSearch("")).toBeNull();
  });
});

describe("DEC-052 tutorial jugable: motor de pasos y progreso", () => {
  /** Partida real de una lección, con la IA rival parada (planificador manual). */
  function partida(n: number) {
    const lesson = lessonByNumber(n);
    if (!lesson) throw new Error(`lección ${n}`);
    const options = withChallengeSeed({
      ...parseOptions("?anim=0&ia=0"),
      modo: "tutorial",
      leccion: n,
    });
    const ia = manualScheduler();
    const conn = new LocalConnection({ ...connectionOptions(options), scheduler: ia });
    const paso = () => tutorialProgress(lesson, conn.eventLog()).paso;
    /** Deja jugar a la IA hasta que vuelva a tocarle al jugador (o acabe la partida). */
    const rival = () => {
      for (let i = 0; i < 200 && ia.pending() > 0; i++) ia.run();
    };
    return { lesson, options, conn, paso, rival };
  }

  it("TC-405 lección 1 sobre el motor real: cada paso avanza solo con su condición", async () => {
    const { lesson, options, conn, paso, rival } = partida(1);
    expect(options.seed).toBe(lesson.semilla);
    expect(bundledMaps().has(lesson.mapId)).toBe(true);
    const s0 = conn.getState();
    // Ejércitos mínimos con atributos fijos (no dependen de las tiradas de rango) y empieza el jugador.
    expect(Object.values(s0.units).map((u) => [u.side, u.unitId, u.pos])).toEqual([
      ["A", "unit.soldier", [3, 2]],
      ["B", "unit.goliath", [7, 2]],
    ]);
    expect(s0.units.A1?.attrs).toEqual(lesson.ejercitos.A[0]?.attrs);
    expect(s0.active?.unitId).toBe("A1");
    expect(tutorialProgress(lesson, conn.eventLog())).toEqual({ paso: 0, completa: false });

    // Movimiento rechazado (casilla inalcanzable): el paso no avanza.
    expect((await conn.send({ type: "Move", unitId: "A1", to: [9, 9] })).ok).toBe(false);
    expect(paso()).toBe(0);
    // Paso 1: mover junto al Goliath.
    expect((await conn.send({ type: "Move", unitId: "A1", to: [6, 2] })).ok).toBe(true);
    expect(paso()).toBe(1);
    // Paso 2 y 3: atacar (que además cierra la activación).
    expect(
      (await conn.send({ type: "Attack", unitId: "A1", actionId: "weapon.blade", target: [7, 2] }))
        .ok,
    ).toBe(true);
    expect(tutorialProgress(lesson, conn.eventLog())).toEqual({ paso: 3, completa: true });
    rival();
    expect(tutorialProgress(lesson, conn.eventLog()).completa).toBe(true);
    evidence(
      "TC-405",
      "leccion-1-eventos.json",
      conn.eventLog().map((e) => e.type),
    );
    conn.close();
  });

  it("TC-405 hacer otra cosa no avanza: terminar sin mover deja la lección 1 en el paso 1", async () => {
    const { lesson, conn, paso, rival } = partida(1);
    expect((await conn.send({ type: "EndActivation", unitId: "A1" })).ok).toBe(true);
    rival();
    expect(paso()).toBe(0);
    // El ataque del rival tampoco cuenta como «ataca» del jugador (condición por bando).
    const log = conn.eventLog();
    expect(log.some((e) => e.type === "ActivationEnded")).toBe(true);
    expect(tutorialProgress(lesson, log).completa).toBe(false);
    conn.close();
  });

  it("TC-405 lección 2: esperar cuesta menos UT que mover y la guía lo distingue", async () => {
    const { lesson, conn, paso, rival } = partida(2);
    const ended = () =>
      conn.eventLog().filter((e) => e.type === "ActivationEnded" && e.unitId === "A1");
    expect(conn.getState().active?.unitId).toBe("A1");
    // Terminar tras mover (caro) NO cumple el paso 1 («espera»); esperar sí.
    expect((await conn.send({ type: "Wait", unitId: "A1" })).ok).toBe(true);
    expect(paso()).toBe(1);
    rival();
    for (let i = 0; i < 20 && conn.getState().active?.unitId !== "A1"; i++) rival();
    expect(conn.getState().active?.unitId).toBe("A1");
    const s = conn.getState();
    const a1 = s.units.A1;
    if (!a1) throw new Error("A1");
    // Terminar sin mover no es el paso 2.
    expect(
      (await conn.send({ type: "Move", unitId: "A1", to: [a1.pos[0] + 1, a1.pos[1]] })).ok,
    ).toBe(true);
    expect(paso()).toBe(2);
    expect((await conn.send({ type: "EndActivation", unitId: "A1" })).ok).toBe(true);
    expect(paso()).toBe(3);
    const [espera, mover] = ended();
    if (espera?.type !== "ActivationEnded" || mover?.type !== "ActivationEnded")
      throw new Error("faltan activaciones");
    expect(espera.turnTime).toBeLessThan(mover.turnTime);
    for (let i = 0; i < 20 && conn.getState().active?.unitId !== "A1"; i++) rival();
    expect(tutorialProgress(lesson, conn.eventLog())).toEqual({ paso: 4, completa: true });
    evidence("TC-405", "leccion-2-tiempos.json", {
      espera: espera.turnTime,
      mover: mover.turnTime,
    });
    conn.close();
  });

  it("TC-405 lecciones como datos, URL y progreso guardado con y sin almacenamiento", () => {
    expect(LESSONS.map((l) => l.n)).toEqual([1, 2]);
    for (const l of LESSONS) {
      expect(l.pasos.length).toBeGreaterThanOrEqual(3);
      for (const side of ["A", "B"] as const)
        for (const u of l.ejercitos[side]) expect(catalog.units[u.unitId]).toBeDefined();
    }
    // URL: lección válida = partida; sin lección = menú; desconocida = menú con aviso.
    expect(parseLesson("2")).toBe(lessonByNumber(2));
    expect(parseLesson(null)).toBeNull();
    for (const mal of ["99", "0", "abc", "1.5", "-1"]) expect(parseLesson(mal)).toBe("desconocida");
    expect(parseOptions("?modo=tutorial&leccion=2")).toMatchObject({
      modo: "tutorial",
      leccion: 2,
    });
    expect(parseOptions("?modo=tutorial&leccion=99").modo).toBe("practica");
    expect(learnScreenFromSearch("?modo=tutorial&leccion=2")).toBeNull();
    expect(learnScreenFromSearch("?modo=tutorial")).toEqual({
      kind: "tutorial",
      desconocida: false,
    });
    expect(learnScreenFromSearch("?modo=tutorial&leccion=99")).toEqual({
      kind: "tutorial",
      desconocida: true,
    });

    const data = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
    };
    expect(loadCompleted(storage)).toEqual([]);
    expect(saveCompleted(storage, 2)).toBe(true);
    expect(saveCompleted(storage, 1)).toBe(true);
    expect(saveCompleted(storage, 2)).toBe(true); // idempotente
    expect(loadCompleted(storage)).toEqual([1, 2]);
    // Sin almacenamiento, con almacenamiento que lanza y con el dato corrupto: no rompe.
    expect(saveCompleted(null, 1)).toBe(false);
    expect(loadCompleted(null)).toEqual([]);
    const roto: StorageLike = {
      getItem: () => {
        throw new Error("denegado");
      },
      setItem: () => {
        throw new Error("denegado");
      },
    };
    expect(saveCompleted(roto, 1)).toBe(false);
    expect(loadCompleted(roto)).toEqual([]);
    data.set(TUTORIAL_STORAGE_KEY, "{no es json");
    expect(loadCompleted(storage)).toEqual([]);
    data.set(TUTORIAL_STORAGE_KEY, JSON.stringify({ version: 1, completadas: [2, 77, "x", 2] }));
    expect(loadCompleted(storage)).toEqual([2]);
  });
});

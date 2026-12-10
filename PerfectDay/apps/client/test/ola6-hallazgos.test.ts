// Ola 6 (hallazgos de combate), lógica del cliente. Solo presentación de cifras del núcleo (DEC-079).
// TC-1404: textos del combate sin jerga (A-14), terrenos (A-12), Esperar/Terminar/«¡A por ellos!» (A-13) y textos de
// la batalla de La Senda (A-05, A-15, A-16). TC-1405: tutorial con el vocabulario nuevo y las lecciones 6 a 8 (A-11).
import { describe, expect, it } from "vitest";
import {
  reachableCells,
  threatsAt,
  type DomainEvent,
  type MatchState,
} from "@perfectday/rules-core";
import type { PrevisionRecompensa } from "@perfectday/senda";
import { describeEvent } from "../src/game/combatLog";
import { bundledMaps } from "../src/game/maps";
import { connectionOptions, loadContent, parseOptions, withChallengeSeed } from "../src/game/setup";
import {
  causaMuerte,
  describirTerreno,
  nombreBando,
  terrenosDelMapa,
  textoCargar,
  textoEsperar,
  textoRechazo,
  textoTerminar,
} from "../src/game/textosCombate";
import {
  reglaParticipacion,
  textoParticipa,
  textoRecompensa,
  textoRiesgo,
} from "../src/game/senda/textosBatalla";
import { lessonByNumber, LESSONS, tutorialProgress } from "../src/game/tutorial";
import { LocalConnection } from "../src/net/LocalConnection";
import { accionesDe } from "../src/ui/combate/acciones";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();
/** Jerga prohibida en un texto para el jugador: coordenadas, ids del catálogo, códigos del núcleo y «bando A/B». */
const JERGA =
  /\(\d+,\s*\d+\)|\b(state|unit|weapon|spell|terrain)\.[a-z_]+|\b[A-Z]{2,}_[A-Z_]+\b|bando [AB]\b/;

function partida(q = "?modo=hotseat&semilla=7&ejercito=soldier,assassin") {
  return new LocalConnection({
    ...connectionOptions(parseOptions(q)),
    scheduler: manualScheduler(),
  });
}

describe("TC-1404 textos del combate sin jerga y explicados", () => {
  it("TC-1404 A-14: el registro no lleva coordenadas, ids ni «bando A/B»; los bandos por su color", () => {
    const conn = partida();
    const s = conn.getState();
    const a = s.active?.unitId ?? "A1";
    const eventos: DomainEvent[] = [
      { type: "UnitMoved", unitId: a, from: [0, 0], to: [3, 4], utCost: 8, charge: false },
      { type: "UnitMoved", unitId: a, from: [3, 4], to: [3, 5], utCost: 0, charge: true },
      { type: "UnitDied", unitId: a, cause: "estado state.poisoned", purged: [] },
      { type: "UnitDied", unitId: a, cause: "combate", purged: [] },
      { type: "MatchEnded", winner: "B", reason: "aniquilacion", time: 40 },
    ] as unknown as DomainEvent[];
    const textos = eventos.map((e) => describeEvent(e, s, catalog)?.text ?? "");
    evidence("TC-1404", "registro.json", textos);
    for (const t of textos) expect(t).not.toMatch(JERGA);
    expect(textos[0]).toMatch(/se mueve · 8 UT$/);
    expect(textos[1]).toMatch(/avanza un paso con «¡A por ellos!»/);
    expect(textos[2]).toMatch(/muere por Envenenado$/);
    expect(textos[3]).toMatch(/muere en combate$/);
    expect(textos[4]).toBe("Fin de la partida: gana el bando rojo");
    expect(nombreBando("A")).toBe("bando azul");
    conn.close();
  });

  it("TC-1404 [error] A-14: un rechazo se explica sin su código; uno desconocido, con un texto genérico", () => {
    for (const code of [
      "FUERA_DE_ALCANCE",
      "CASILLA_OCUPADA",
      "NO_ES_SU_ACTIVACION",
      "PM_INSUFICIENTES",
      "MAX_INTENTOS",
      "OTRO_CODIGO",
    ]) {
      const t = textoRechazo(code);
      expect(t).not.toMatch(JERGA);
      expect(t.length).toBeGreaterThan(10);
    }
    expect(textoRechazo("OTRO_CODIGO")).toBe("No se ha podido hacer esa acción.");
    // Un motivo de otra fuente (puzle) ya viene en palabras; con jerga, el genérico.
    expect(textoRechazo("INTENCION_PROHIBIDA", "en este puzle no se puede cargar")).toBe(
      "En este puzle no se puede cargar",
    );
    expect(textoRechazo("OTRO", "la unidad activa es A1, no B2")).toBe(
      "No se ha podido hacer esa acción.",
    );
    expect(causaMuerte("estado state.desconocido", catalog)).toBe("por un estado alterado");
  });

  it("TC-1404 A-12: cada terreno dice qué hace; el árbol es transitable y cuesta como la hierba", () => {
    const arbol = describirTerreno(catalog, "terrain.tree");
    const roca = describirTerreno(catalog, "terrain.rock");
    const hierba = describirTerreno(catalog, "terrain.grass");
    evidence("TC-1404", "terrenos.json", { arbol, roca, hierba });
    expect(arbol).toMatchObject({
      transitable: true,
      coste: catalog.terrains["terrain.tree"]?.moveCost,
    });
    expect(arbol?.efecto).toMatch(/^Transitable/);
    expect(arbol?.efecto).toMatch(/lo mismo que una casilla de hierba/);
    expect(roca?.efecto).toMatch(/lento: entrar cuesta 3 puntos/);
    expect(arbol?.nota).toMatch(/No tapa ni protege/);
    expect(describirTerreno(catalog, "terrain.nada")).toBeNull();
    // La leyenda lista solo los del mapa: el original no tiene árboles.
    const original = bundledMaps().get("map.original_10x10");
    if (!original) throw new Error("sin mapa");
    expect(terrenosDelMapa(catalog, original).map((t) => t.id)).toEqual([
      "terrain.grass",
      "terrain.rock",
    ]);
  });

  it("TC-1404 A-13: Esperar suma, Terminar no suma tras actuar y «¡A por ellos!» da probabilidad y premio", async () => {
    const conn = partida();
    let s: MatchState = conn.getState();
    const id = s.active?.unitId ?? "";
    const u = () => {
      const x = s.units[id];
      if (!x) throw new Error(`sin ${id}`);
      return x;
    };
    const de = (k: string) => accionesDe(s, catalog, u()).find((a) => a.id === k);
    // Sin actuar: Terminar cuesta como Esperar y lo dice.
    expect(de("terminar")?.ut).toBe(de("esperar")?.ut);
    expect(de("terminar")?.detalle).toBe("sin actuar: como Esperar");
    expect(de("esperar")?.detalle).toBe(`suma ${de("esperar")?.ut} UT`);
    expect(de("cargar")?.detalle).toMatch(/^\d+ %: 1 paso extra$/);
    expect(de("cargar")?.ayuda).toMatch(/Si falla, la activación acaba con \d+ UT/);
    // Tras mover: Terminar no suma nada; Esperar sí.
    const destino = reachableCells(s, catalog, id)[0];
    if (!destino) throw new Error("sin destino");
    expect((await conn.send({ type: "Move", unitId: id, to: destino })).ok).toBe(true);
    s = conn.getState();
    expect(de("terminar")?.ut).toBe(0);
    expect(de("terminar")?.detalle).toBe("no suma UT");
    expect(de("terminar")?.ayuda).toMatch(/sin sumar nada/);
    expect(de("esperar")?.ayuda).toMatch(/suma \d+ UT a lo que ya has gastado/);
    evidence(
      "TC-1404",
      "acciones.json",
      accionesDe(s, catalog, u()).map((a) => ({
        id: a.id,
        ut: a.ut,
        detalle: a.detalle,
        ayuda: a.ayuda,
      })),
    );
    conn.close();
  });

  it("TC-1404 [alternativo] A-13: textos con las cifras que da el núcleo", () => {
    expect(textoEsperar(3, 11).detalle).toBe("suma 3 UT");
    expect(textoTerminar(8, 8).ayuda).toMatch(/las 8 UT que ya has gastado/);
    expect(textoCargar(null)).toBeNull();
    expect(
      textoCargar({ intento: 2, maxIntentos: 3, probabilidad: 0.2025, pasos: 1, utSiFalla: 30 }),
    ).toMatchObject({ detalle: "20 %: 1 paso extra" });
  });

  it("TC-1404 A-05, A-15 y A-16: textos de la batalla de La Senda", () => {
    const p: PrevisionRecompensa = {
      base: 20,
      rapidez: 4,
      reliquias: 0,
      nocturno: 6,
      total: 30,
      tipoParada: "batalla",
      ut: 12,
      rapidezMax: 4,
      rapidezSinBonoUt: 71,
      rapidezPaso: 10,
      rapidezHastaUt: 40,
      noche: true,
      botinNoche: 0.25,
    };
    const t = textoRecompensa(p);
    expect(t.corto).toBe("+30");
    expect(t.lineas).toContain(
      "Bono de rapidez: +4 si ganas hasta la UT 40; después, +3. Sin bono desde la UT 71.",
    );
    expect(t.lineas).toContain("Botín nocturno: +25 % por ganar de noche (+6).");
    const dia = textoRecompensa({
      ...p,
      noche: false,
      nocturno: 0,
      rapidez: 0,
      rapidezHastaUt: null,
      ut: 90,
      total: 20,
    });
    expect(dia.lineas).toContain("Sin bono de rapidez: se pierde al llegar a la UT 71.");
    expect(dia.lineas).toContain("De noche, ganar daría un +25 % más (botín nocturno).");
    expect(reglaParticipacion(false)).toMatch(/ataca, lanza un hechizo o recibe un ataque/);
    expect(reglaParticipacion(true)).toMatch(/cubre con su apoyo/);
    expect(reglaParticipacion(false)).toMatch(/Moverse o esperar no cuenta/);
    expect(textoParticipa(true)).toMatch(/Ya ha participado/);
    expect(textoRiesgo("muerte")).toMatch(/cicatrices llenas: si cae en esta batalla, muere/);
    expect(textoRiesgo("cicatriz")).toMatch(/se llevará una cicatriz/);
    evidence("TC-1404", "senda.json", { recompensa: t, dia, regla: reglaParticipacion(true) });
  });
});

describe("TC-1405 A-11 tutorial con el vocabulario nuevo y las lecciones que faltan", () => {
  function leccion(n: number) {
    const lesson = lessonByNumber(n);
    if (!lesson) throw new Error(`lección ${n}`);
    const options = withChallengeSeed({
      ...parseOptions("?anim=0&ia=0"),
      modo: "tutorial",
      leccion: n,
    });
    const ia = manualScheduler();
    const conn = new LocalConnection({ ...connectionOptions(options), scheduler: ia });
    const rival = () => {
      for (let i = 0; i < 200 && ia.pending() > 0; i++) ia.run();
    };
    const progreso = () => tutorialProgress(lesson, conn.eventLog());
    return { lesson, conn, rival, progreso };
  }

  it("TC-1405 ocho lecciones; ningún texto usa el vocabulario antiguo (pila, fila fantasma, línea de tiempo, bando A)", () => {
    expect(LESSONS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const textos = LESSONS.flatMap((l) => [
      l.titulo,
      l.texto,
      l.cierre,
      ...l.pasos.flatMap((p) => [p.titulo, p.texto]),
    ]);
    for (const t of textos) expect(t).not.toMatch(/pila|fantasma|línea de tiempo|bando [AB]\b/i);
    const todo = textos.join(" ");
    for (const palabra of [
      "cola de turnos",
      "intención",
      "zona de peligro",
      "estado alterado",
      "¡A por ellos!",
    ])
      expect(todo).toContain(palabra);
  });

  it("TC-1405 lección 6: las casillas «fuera de peligro» lo están según el núcleo y la guía avanza al salir y terminar", async () => {
    const { lesson, conn, rival, progreso } = leccion(6);
    const s = conn.getState();
    expect(s.active?.unitId).toBe("A1");
    // Al empezar, el Soldado está en peligro.
    const soldado = s.units.A1;
    if (!soldado) throw new Error("sin A1");
    expect(threatsAt(s, catalog, soldado.pos, { side: "A" }).length).toBeGreaterThan(0);
    const alcanzables = reachableCells(s, catalog, "A1").map((c) => c.join(","));
    const destinos = lesson.pasos[0]?.avanza.destino ?? [];
    let validas = 0;
    for (const c of destinos) {
      expect(threatsAt(s, catalog, c, { side: "A" }), `peligro en ${c.join(",")}`).toEqual([]);
      if (alcanzables.includes(c.join(","))) validas++;
    }
    expect(validas).toBeGreaterThanOrEqual(5);
    // Esperar tras mover (suma) no cumple el paso 2; Terminar sí.
    expect((await conn.send({ type: "Move", unitId: "A1", to: [2, 2] })).ok).toBe(true);
    expect(progreso().paso).toBe(1);
    expect((await conn.send({ type: "EndActivation", unitId: "A1" })).ok).toBe(true);
    // Terminar cumple el paso 2; la activación del Goliath (paso 3) puede empezar en el mismo lote.
    expect(progreso().paso).toBeGreaterThanOrEqual(2);
    rival();
    expect(progreso()).toEqual({ paso: 3, completa: true });
    evidence("TC-1405", "leccion-6.json", {
      destinos,
      alcanzables,
      eventos: conn.eventLog().map((e) => e.type),
    });
    conn.close();
  });

  it("TC-1405 [error] lección 6: moverse a una casilla en peligro o esperar no hace avanzar", async () => {
    const { conn, progreso } = leccion(6);
    expect((await conn.send({ type: "Move", unitId: "A1", to: [5, 2] })).ok).toBe(true);
    expect(progreso().paso).toBe(0);
    conn.close();
    const otra = leccion(6);
    expect((await otra.conn.send({ type: "Move", unitId: "A1", to: [2, 2] })).ok).toBe(true);
    expect((await otra.conn.send({ type: "Wait", unitId: "A1" })).ok).toBe(true);
    expect(otra.progreso().paso).toBe(1);
    otra.conn.close();
  });

  it("TC-1405 lección 7: envenenar y ver el veneno actuar", async () => {
    const { conn, rival, progreso } = leccion(7);
    expect(conn.getState().active?.unitId).toBe("A1");
    for (let i = 0; i < 6 && progreso().paso === 0; i++) {
      const s = conn.getState();
      if (s.active?.unitId === "A1")
        await conn.send({
          type: "Attack",
          unitId: "A1",
          actionId: "weapon.poisoned_knife",
          target: s.units.B1?.pos ?? [0, 0],
        });
      rival();
    }
    expect(progreso().paso).toBe(1);
    for (let i = 0; i < 20 && !progreso().completa; i++) {
      if (conn.getState().active?.unitId === "A1") await conn.send({ type: "Wait", unitId: "A1" });
      rival();
    }
    expect(progreso().completa).toBe(true);
    conn.close();
  });

  it("TC-1405 lección 8: mover, intentar «¡A por ellos!» y cerrar la activación", async () => {
    const { conn, progreso } = leccion(8);
    expect((await conn.send({ type: "Move", unitId: "A1", to: [5, 2] })).ok).toBe(true);
    expect(progreso().paso).toBe(1);
    expect((await conn.send({ type: "Charge", unitId: "A1" })).ok).toBe(true);
    // Si falla, la carga ya cierra la activación (paso 3 en el mismo lote).
    expect(progreso().paso).toBeGreaterThanOrEqual(2);
    if (conn.getState().active?.unitId === "A1")
      expect((await conn.send({ type: "EndActivation", unitId: "A1" })).ok).toBe(true);
    expect(progreso().completa).toBe(true);
    conn.close();
  });
});

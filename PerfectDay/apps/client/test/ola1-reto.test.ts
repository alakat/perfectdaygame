// Ola 1, carril B: reto diario (DEC-043) e informe de batalla (DEC-044). Lógica pura del cliente.
import { describe, expect, it } from "vitest";
import { profileById, PROFILE_IDS, simulate } from "@perfectday/ai";
import { armyCost, validateArmy } from "@perfectday/protocol";
import type { DomainEvent, MatchState, StrikeEventData } from "@perfectday/rules-core";
import { battleReport, VALOR_BAJA } from "../src/game/battleReport";
import {
  applyResult,
  armyKey,
  challengeArmies,
  challengeNumber,
  challengeScore,
  currentStreak,
  daySeed,
  EMPTY_RECORD,
  generateChallenge,
  loadRecord,
  resolveDay,
  resultFromState,
  RETO_INICIO,
  RETO_RULES,
  RETO_STORAGE_KEY,
  saveRecord,
  shareText,
  utcDay,
  type ChallengeResult,
  type StorageLike,
} from "../src/game/dailyChallenge";
import { bundledMaps } from "../src/game/maps";
import {
  challengeFor,
  connectionOptions,
  loadContent,
  parseOptions,
  withChallengeSeed,
} from "../src/game/setup";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();
const maps = [...bundledMaps().values()];

/** Días consecutivos desde el inicio del reto. */
function dias(n: number): string[] {
  const start = Date.UTC(2026, 10, 18);
  return Array.from({ length: n }, (_, k) => utcDay(new Date(start + k * 86_400_000)));
}

/** Juega el reto de un día con la IA en los dos bandos (el jugador con la IA por defecto, como «IA juega por mí»). */
function jugar(day: string) {
  const c = generateChallenge(catalog, maps, day);
  const map = bundledMaps().get(c.mapId);
  if (!map) throw new Error("mapa del reto");
  const sim = simulate(catalog, map, challengeArmies(catalog, map, c), c.seed, {
    evaluatorsBySide: { B: profileById(c.rivalProfile).evaluators },
  });
  return { c, sim, result: resultFromState(c, sim.state) };
}

describe("DEC-043 reto diario: generador puro", () => {
  it("TC-360 el reto de un día es determinista, con ejércitos válidos y distintos y mapa disponible", () => {
    const filas = dias(120).map((day) => {
      const c = generateChallenge(catalog, maps, day);
      // Determinista y puro: no depende del orden de los mapas ni de llamadas anteriores.
      expect(generateChallenge(catalog, [...maps].reverse(), day)).toEqual(c);
      expect(maps.map((m) => m.id)).toContain(c.mapId);
      expect(PROFILE_IDS).toContain(c.rivalProfile);
      for (const army of [c.player, c.rival]) {
        const v = validateArmy(catalog, army, RETO_RULES);
        expect(v.ok).toBe(true);
        expect(v.cost).toBeLessThanOrEqual(RETO_RULES.budget);
      }
      expect(armyKey(c.player)).not.toBe(armyKey(c.rival));
      expect(c.seed).toBe(daySeed(day));
      return {
        dia: day,
        numero: c.number,
        mapa: c.mapId,
        rival: c.rivalProfile,
        jugador: armyKey(c.player),
        costeJugador: armyCost(catalog, c.player),
        ejercitoRival: armyKey(c.rival),
        costeRival: armyCost(catalog, c.rival),
      };
    });
    evidence("TC-360", "retos-120-dias.json", filas);
    expect(filas[0]?.numero).toBe(1);
    expect(filas[119]?.numero).toBe(120);
    // Variedad: salen todos los mapas y todos los rivales, y los retos no se repiten de un día a otro.
    expect(new Set(filas.map((f) => f.mapa)).size).toBe(maps.length);
    expect(new Set(filas.map((f) => f.rival)).size).toBe(PROFILE_IDS.length);
    expect(new Set(filas.map((f) => `${f.mapa}|${f.jugador}|${f.ejercitoRival}`)).size).toBe(120);
  });

  it("TC-360 la partida del reto arranca con el mapa, la semilla y los ejércitos del día y termina", () => {
    const resumen = dias(10).map((day) => {
      const { c, sim, result } = jugar(day);
      expect(sim.status).toBe("TERMINADA");
      return { dia: day, rival: c.rivalProfile, ganador: sim.winner, ...result };
    });
    evidence("TC-360", "partidas-ia-contra-ia-10-dias.json", resumen);
    // Los E2E TC-365 y TC-366 dependen de estos dos resultados (misma IA, mismo reto).
    expect(resumen.find((r) => r.dia === "2026-11-18")?.ganador).toBe("A");
    expect(resumen.find((r) => r.dia === "2026-11-19")?.ganador).toBe("B");

    const opts = connectionOptions(parseOptions("?modo=reto&dia=2026-11-20&semilla=5"));
    const c = generateChallenge(catalog, maps, "2026-11-20");
    expect(opts.seed).toBe(20261120); // la semilla de la URL no cuenta en el reto
    const conUrl = parseOptions("?modo=reto&dia=2026-11-20&semilla=5");
    expect(withChallengeSeed(conUrl).seed).toBe(20261120);
    expect(withChallengeSeed(parseOptions("?modo=practica&semilla=5")).seed).toBe(5);
    expect(opts.map.id).toBe(c.mapId);
    expect(opts.controllers).toEqual({ A: "humano", B: "ia" });
    expect(opts.aiEvaluators).toBe(profileById(c.rivalProfile).evaluators);
    const conn = new LocalConnection({ ...opts, scheduler: manualScheduler() });
    const units = Object.values(conn.getState().units);
    expect(units.filter((u) => u.side === "A").map((u) => u.unitId)).toEqual(
      c.player.units.map((u) => u.unitId),
    );
    expect(units.filter((u) => u.side === "B").map((u) => u.unitId)).toEqual(
      c.rival.units.map((u) => u.unitId),
    );
    conn.close();
  });
});

describe("DEC-043 reto diario: día, puntuación, racha y almacenamiento", () => {
  it("TC-361 un día inválido (formato, fecha imposible o anterior al inicio) se sustituye por hoy", () => {
    const hoy = "2026-12-01";
    const casos = [
      null,
      "2026-11-20",
      RETO_INICIO,
      "2026-11-17",
      "2026-02-30",
      "2026-13-01",
      "20261120",
      "mañana",
      "",
    ].map((pedido) => ({ pedido, ...resolveDay(pedido, hoy) }));
    evidence("TC-361", "resolucion-de-dias.json", casos);
    expect(casos.map((c) => [c.day, c.invalid])).toEqual([
      [hoy, false],
      ["2026-11-20", false],
      [RETO_INICIO, false],
      [hoy, true],
      [hoy, true],
      [hoy, true],
      [hoy, true],
      [hoy, true],
      [hoy, true],
    ]);
    expect(challengeNumber(RETO_INICIO)).toBe(1);
    expect(challengeNumber("2027-11-18")).toBe(366);
    expect(challengeNumber("2026-11-17")).toBeNull();
    expect(() => generateChallenge(catalog, maps, "2026-02-30")).toThrow(/no válido/);
    // La URL con un día incorrecto juega el reto de hoy (UTC) y lo avisa.
    const ahora = new Date("2026-12-01T23:30:00Z");
    expect(utcDay(ahora)).toBe(hoy);
    const r = challengeFor("ayer", ahora);
    expect(r.invalidDay).toBe(true);
    expect(r.challenge.day).toBe(hoy);
    expect(parseOptions("?modo=reto&dia=ayer").modo).toBe("reto");
    expect(connectionOptions(parseOptions("?modo=reto&dia=ayer"), ahora).seed).toBe(20261201);
  });

  const res = (
    day: string,
    won: boolean,
    extra: Partial<ChallengeResult> = {},
  ): ChallengeResult => {
    const base = { won, ut: 40, alive: won ? 2 : 0, enemyDown: won ? 4 : 1 };
    return {
      day,
      number: challengeNumber(day) ?? 0,
      total: 4,
      ...base,
      score: challengeScore(base),
      ...extra,
    };
  };

  it("TC-362 puntuación, mejor marca, racha (la derrota la rompe) y texto para compartir", () => {
    // Fórmula: victoria 1000 + 150 × supervivientes + 5 × max(0, 100 − UT); derrota 50 × bajas causadas.
    expect(challengeScore({ won: true, ut: 40, alive: 2, enemyDown: 4 })).toBe(1000 + 300 + 300);
    expect(challengeScore({ won: true, ut: 250, alive: 1, enemyDown: 4 })).toBe(1150);
    expect(challengeScore({ won: false, ut: 40, alive: 0, enemyDown: 3 })).toBe(150);

    const pasos: unknown[] = [];
    let rec = EMPTY_RECORD;
    const apunta = (r: ChallengeResult, hoy: string) => {
      rec = applyResult(rec, r);
      pasos.push({ dia: r.day, victoria: r.won, puntos: r.score, racha: currentStreak(rec, hoy) });
      return currentStreak(rec, hoy);
    };
    expect(apunta(res("2026-11-18", true), "2026-11-18")).toBe(1);
    expect(apunta(res("2026-11-19", true), "2026-11-19")).toBe(2);
    // Idempotente: apuntar otra vez el mismo resultado no alarga la racha.
    expect(apunta(res("2026-11-19", true), "2026-11-19")).toBe(2);
    // Reintentar y perder un día ya ganado no rompe la racha ni baja la mejor marca.
    expect(apunta(res("2026-11-19", false), "2026-11-19")).toBe(2);
    expect(rec.days["2026-11-19"]).toMatchObject({ won: true, score: 1600 });
    // Mejor marca: un intento mejor la sube.
    rec = applyResult(rec, res("2026-11-19", true, { score: 1900 }));
    expect(rec.days["2026-11-19"]?.score).toBe(1900);
    // Al día siguiente sin jugar la racha sigue viva; dos días después se ha perdido.
    expect(currentStreak(rec, "2026-11-20")).toBe(2);
    expect(currentStreak(rec, "2026-11-21")).toBe(0);
    // Derrota en un día sin ganar: racha a 0. Ganarlo después empieza de nuevo en 1.
    expect(apunta(res("2026-11-20", false), "2026-11-20")).toBe(0);
    expect(rec.days["2026-11-20"]).toMatchObject({ won: false, score: 50 });
    expect(apunta(res("2026-11-20", true), "2026-11-20")).toBe(1);
    // Un hueco de un día reinicia la racha.
    expect(apunta(res("2026-11-22", true), "2026-11-22")).toBe(1);
    expect(rec.bestStreak).toBe(2);
    evidence("TC-362", "racha-paso-a-paso.json", { pasos, registro: rec });

    const victoria = res("2026-11-18", true, { number: 123, ut: 87, alive: 3 });
    const textos = [shareText(victoria, 5), shareText(res("2026-11-19", false), 0)];
    evidence("TC-362", "textos-para-compartir.txt", textos.join("\n"));
    expect(textos[0]).toBe("PerfectDay — Reto #123 · Victoria en 87 UT · 3/4 en pie · racha 5");
    expect(textos[1]).toBe("PerfectDay — Reto #2 · Derrota en 40 UT · 0/4 en pie · racha 0");
  });

  it("TC-362 sin almacenamiento, con datos corruptos o con un almacenamiento que lanza, el reto sigue funcionando", () => {
    const mem = new Map<string, string>();
    const ok: StorageLike = {
      getItem: (k) => mem.get(k) ?? null,
      setItem: (k, v) => void mem.set(k, v),
    };
    const roto: StorageLike = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    const rec = applyResult(EMPTY_RECORD, res("2026-11-18", true));
    expect(saveRecord(ok, rec)).toBe(true);
    expect(loadRecord(ok)).toEqual(rec);
    expect(saveRecord(null, rec)).toBe(false);
    expect(loadRecord(null)).toEqual(EMPTY_RECORD);
    expect(saveRecord(roto, rec)).toBe(false);
    expect(loadRecord(roto)).toEqual(EMPTY_RECORD);
    for (const basura of ["{no es json", "null", '{"version":2}', '{"version":1,"days":7}']) {
      mem.set(RETO_STORAGE_KEY, basura);
      expect(loadRecord(ok)).toEqual(EMPTY_RECORD);
    }
    // Entradas de día incorrectas se descartan; el resto se conserva.
    mem.set(
      RETO_STORAGE_KEY,
      JSON.stringify({
        ...rec,
        streak: -3,
        days: { ...rec.days, "no-es-un-dia": 1, "2026-11-19": {} },
      }),
    );
    expect(loadRecord(ok)).toEqual({ ...rec, streak: 0 });
    evidence("TC-362", "almacenamiento.json", { guardado: rec, clave: RETO_STORAGE_KEY });
  });
});

describe("DEC-044 informe de batalla", () => {
  const strike = (
    type: "AttackResolved" | "CounterAttackResolved",
    attackerId: string,
    defenderId: string,
    damage: number,
  ): DomainEvent =>
    ({ type, attackerId, defenderId, damage }) as Partial<StrikeEventData> as DomainEvent;

  it("TC-363 calcula por unidad daño, bajas, curación y fallos, y elige la más valiosa de cada bando", () => {
    const { sim } = jugar("2026-11-18");
    const ids = sim.state.unitOrder;
    const [a1, a2] = ids.filter((id) => sim.state.units[id]?.side === "A");
    const [b1, b2] = ids.filter((id) => sim.state.units[id]?.side === "B");
    if (!a1 || !a2 || !b1 || !b2) throw new Error("estado de prueba");
    const events: DomainEvent[] = [
      strike("AttackResolved", a1, b1, 30),
      strike("CounterAttackResolved", b1, a1, 12),
      strike("AttackResolved", a1, b2, 0), // golpe sin daño: fallo
      { type: "SpellFailed", casterId: b2 } as DomainEvent,
      {
        type: "SpellEffectResolved",
        casterId: a2,
        targetId: a1,
        effect: "heal",
        damageDelta: -10,
      } as DomainEvent,
      {
        type: "SpellEffectResolved",
        casterId: a2,
        targetId: b1,
        effect: "damage",
        damageDelta: 25,
      } as DomainEvent,
      // Estado aplicado a b2 justo después de que a1 lo golpeara: sus ticks cuentan para a1.
      { type: "StateApplied", targetId: b2, instanceId: "st-1" } as DomainEvent,
      { type: "StateTicked", targetId: b2, instanceId: "st-1", damageDelta: 7 } as DomainEvent,
      { type: "UnitDied", unitId: b2, cause: "estado", purged: [] },
      { type: "UnitDied", unitId: b1, cause: "combate", purged: [] },
    ];
    const r = battleReport(events, sim.state);
    const u = (id: string) => r.units.find((x) => x.id === id);
    expect(u(a1)).toMatchObject({ dealt: 37, taken: 12, kills: 1, healing: 0, misses: 1 });
    expect(u(a2)).toMatchObject({ dealt: 25, taken: 0, kills: 1, healing: 10, misses: 0 });
    expect(u(b1)).toMatchObject({ dealt: 12, taken: 55, kills: 0, misses: 0 });
    expect(u(b2)).toMatchObject({ dealt: 0, taken: 7, kills: 0, misses: 1 });
    expect(u(a1)?.value).toBe(37 + VALOR_BAJA);
    expect(u(a2)?.value).toBe(25 + 10 + VALOR_BAJA);
    expect(r.mvp).toEqual({ A: a1, B: b1 });
    expect(r.units.map((x) => x.id)).toEqual(ids);
    // Sin eventos no hay unidad más valiosa, pero la tabla sigue teniendo todas las unidades.
    const vacio = battleReport([], sim.state);
    expect(vacio.mvp).toEqual({ A: null, B: null });
    expect(vacio.units).toHaveLength(ids.length);
    evidence("TC-363", "informe-registro-sintetico.json", { events, informe: r });
  });

  it("TC-363 en una partida real el daño infligido cuadra con el recibido y las bajas con los muertos", () => {
    const cuadres = ["2026-11-18", "2026-11-19", "2026-11-20", "2026-11-23"].map((day) => {
      const { sim } = jugar(day);
      const state: MatchState = sim.state;
      const r = battleReport(sim.events, state);
      const sum = (f: (x: (typeof r.units)[number]) => number) =>
        r.units.reduce((acc, x) => acc + f(x), 0);
      const muertos = r.units.filter((x) => !x.alive).length;
      const fila = {
        dia: day,
        ganador: sim.winner,
        infligido: sum((x) => x.dealt),
        recibido: sum((x) => x.taken),
        bajas: sum((x) => x.kills),
        muertos,
        mvp: r.mvp,
        informe: r.units,
      };
      // Todo el daño recibido tiene autor salvo el de estados sin origen conocido (nunca más del recibido).
      expect(fila.infligido).toBeLessThanOrEqual(fila.recibido);
      expect(fila.infligido).toBeGreaterThan(0);
      expect(fila.bajas).toBeLessThanOrEqual(muertos);
      expect(fila.bajas).toBeGreaterThan(0);
      // El bando ganador tiene unidad más valiosa y pertenece a ese bando.
      const ganador = sim.winner;
      if (!ganador) throw new Error("partida sin ganador");
      expect(state.units[r.mvp[ganador] ?? ""]?.side).toBe(ganador);
      return fila;
    });
    evidence("TC-363", "informe-partidas-reales.json", cuadres);
  });
});
